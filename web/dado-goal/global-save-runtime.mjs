// A document's runtime belongs to the replacement generation it hydrated.
// Reading newer persistent bytes must never silently admit its older gameplay.
export function createGlobalSaveRuntime(coordinator, { generation, onState = () => {} }) {
  if (!Number.isSafeInteger(generation) || generation < 0) throw new TypeError("Invalid runtime generation");
  let epoch = generation;
  let state = "active";
  let lifetime = new AbortController();
  let revision = 0;
  const failure = code => Object.assign(new Error(code), { code });
  function block(cause) {
    if (state !== "blocked") {
      state = "blocked";
      revision += 1;
      lifetime.abort(cause);
      onState(state, cause);
    }
    return cause;
  }
  function active() {
    if (state !== "active") throw failure(state === "blocked" ? "STALE_GENERATION" : "RUNTIME_SUSPENDED");
  }
  function verify(snapshot) {
    if (snapshot?.generation !== epoch) throw block(failure("STALE_GENERATION"));
    return snapshot;
  }
  function check(snapshot) {
    active();
    return verify(snapshot);
  }
  function options(value = {}) {
    active();
    return { ...value, signal: value.signal
      ? AbortSignal.any([value.signal, lifetime.signal]) : lifetime.signal };
  }
  async function observe(operation) {
    try { return await operation(); }
    catch (cause) {
      if (cause?.code === "STALE_GENERATION" || cause?.decision === "committed") block(cause);
      throw cause;
    }
  }
  function replacement(method, expected, plan, opts) {
    check(expected);
    return observe(async () => {
      const result = await coordinator[method](expected, plan, options(opts));
      // Only our own journaled replacement may advance this runtime's epoch.
      // The caller must finish hydration or block the document on failure.
      if (result.status === "committed" || result.status === "noop") epoch = result.generation;
      return result;
    });
  }
  const guarded = Object.freeze({
    read(project = value => value, opts) {
      return observe(() => coordinator.read(snapshot => project(check(snapshot)), options(opts)));
    },
    recover(opts) {
      return observe(async () => check(await coordinator.recover(options(opts))));
    },
    write(expected, command, opts) {
      check(expected);
      return observe(() => coordinator.write(expected, value => {
        check(value.snapshot);
        return command(value);
      }, options(opts)));
    },
    bindWriter(initialize) {
      const run = coordinator.bindWriter(initialize);
      return (expected, command, opts) => {
        check(expected);
        return observe(() => run(expected, value => {
          check(value.snapshot);
          return command(value);
        }, options(opts)));
      };
    },
    transact: (expected, plan, opts) => replacement("transact", expected, plan, opts),
    archive: (expected, plan, opts) => replacement("archive", expected, plan, opts),
    withCupOwnership: (lock, callback) => coordinator.withCupOwnership(lock, callback),
  });
  return Object.freeze({
    coordinator: guarded,
    get active() { return state === "active"; },
    get generation() { return epoch; },
    get revision() { return revision; },
    revalidate: check,
    suspend() {
      if (state !== "active") return;
      state = "suspended";
      revision += 1;
      lifetime.abort(failure("RUNTIME_SUSPENDED"));
      onState(state);
    },
    resume(snapshot) {
      if (state === "blocked") throw failure("STALE_GENERATION");
      verify(snapshot);
      lifetime = new AbortController();
      state = "active";
      onState(state);
    },
    block,
  });
}
