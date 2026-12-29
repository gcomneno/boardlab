"""EXP004: reduced adjacent-population pattern databases."""

import json
import tracemalloc
from collections import Counter, deque
from itertools import product
from pathlib import Path
from time import monotonic, perf_counter_ns

from boardlab.games.hyperdomino import (
    Configuration,
    Operator,
    successors,
)
from boardlab.games.hyperdomino_heuristics import h01, h03

ROOT = Path(__file__).resolve().parent
PROTOCOL = json.loads((ROOT / "PROTOCOL.json").read_text())
DOMAIN = tuple(product(range(9), repeat=2))


def project(configuration, index):
    return (
        configuration.cells[index].bit_count(),
        configuration.cells[index + 1].bit_count(),
    )


def abstract_neighbors(state, index, allowed):
    a, b = state
    result = set()

    if Operator.S in allowed:
        result.add((b, a))

        if index > 0:
            result.update((v, b) for v in range(9))

        if index < 6:
            result.update((a, v) for v in range(9))

    if Operator.T in allowed:
        if a > 0 and b < 8:
            result.add((a - 1, b + 1))

        if b > 0 and a < 8:
            result.add((a + 1, b - 1))

        if index > 0:
            result.update((a + delta, b) for delta in (-1, 1) if 0 <= a + delta <= 8)

        if index < 6:
            result.update((a, b + delta) for delta in (-1, 1) if 0 <= b + delta <= 8)

    result.discard(state)
    return result


def build_database(index, allowed, target):
    graph = {state: abstract_neighbors(state, index, allowed) for state in DOMAIN}

    edge_checks = 0

    for source, neighbors in graph.items():
        for neighbor in neighbors:
            assert source in graph[neighbor]
            edge_checks += 1

    distances = {target: 0}
    queue = deque([target])

    while queue:
        source = queue.popleft()

        for neighbor in graph[source]:
            if neighbor not in distances:
                distances[neighbor] = distances[source] + 1
                queue.append(neighbor)

    assert distances[target] == 0

    consistency_checks = 0

    for source, distance in distances.items():
        for neighbor in graph[source]:
            assert neighbor in distances
            assert abs(distance - distances[neighbor]) <= 1
            consistency_checks += 1

    return distances, edge_checks, consistency_checks


def h08(current, target, allowed):
    value = h01(current, target)

    if Operator.T in allowed:
        value = max(value, h03(current, target))

    return value


def lookup(current, databases):
    values = [database.get(project(current, index)) for index, database in enumerate(databases)]

    if any(value is None for value in values):
        return None

    return max(values)


def main():
    started = monotonic()
    deadline = started + 57

    previous = json.loads((ROOT.parent / "exp002" / "evidence_exp002.json").read_text())

    certified = {}

    for row in previous["primary_results"]:
        if row["status"] == "optimal":
            fid = row["fixture_id"]
            distance = row["distance"]
            assert certified.setdefault(fid, distance) == distance

    assert len(certified) == 57

    cache = {}
    stats = Counter()
    cases = []
    violations = []
    interrupted = False

    def guard():
        if monotonic() >= deadline:
            raise TimeoutError("Campaign deadline")

    def databases_for(target, allowed):
        databases = []

        for index in range(7):
            projected_target = project(target, index)
            key = (allowed, index, projected_target)

            if key not in cache:
                guard()
                begin = perf_counter_ns()

                tracemalloc.start()

                try:
                    database, edges, checks = build_database(index, allowed, projected_target)
                    _, peak = tracemalloc.get_traced_memory()
                finally:
                    tracemalloc.stop()

                stats["construction_ns"] += perf_counter_ns() - begin
                stats["peak_single_construction_bytes"] = max(
                    stats["peak_single_construction_bytes"],
                    peak,
                )
                stats["abstract_reversibility_checks"] += edges
                stats["abstract_consistency_checks"] += checks
                cache[key] = database

            databases.append(cache[key])

        return databases

    try:
        for fixture in previous["fixtures"]:
            guard()
            fid = fixture["id"]

            if fid not in certified:
                continue

            current = Configuration.from_hex(fixture["initial"])
            target = Configuration.from_hex(fixture["target"])
            allowed = frozenset(Operator[name] for name in fixture["alphabet"])
            distance = certified[fid]
            databases = databases_for(target, allowed)

            begin = perf_counter_ns()
            baseline = h08(current, target, allowed)
            baseline_ns = perf_counter_ns() - begin

            begin = perf_counter_ns()
            bound = lookup(current, databases)
            lookup_ns = perf_counter_ns() - begin

            if bound is None:
                violations.append((fid, "abstract_unreachable"))
                break

            composite = max(baseline, bound)

            if type(bound) is not int or not 0 <= bound <= distance:
                violations.append((fid, "admissibility"))

            if lookup(target, databases) != 0:
                violations.append((fid, "goal"))

            if not baseline <= composite <= distance:
                violations.append((fid, "composite"))

            for move, neighbor in successors(current):
                if move.operator not in allowed:
                    continue

                for index in range(7):
                    source = project(current, index)
                    destination = project(neighbor, index)

                    stats["concrete_projection_checks"] += 1

                    if source != destination and destination not in abstract_neighbors(
                        source, index, allowed
                    ):
                        violations.append((fid, "projection_coverage", index))

                neighbor_bound = lookup(neighbor, databases)
                stats["concrete_consistency_checks"] += 1

                if neighbor_bound is None:
                    violations.append((fid, "neighbor_abstract_unreachable"))
                    continue

                if abs(bound - neighbor_bound) > 1:
                    violations.append((fid, "pdb_consistency"))

                neighbor_composite = max(
                    h08(neighbor, target, allowed),
                    neighbor_bound,
                )

                if abs(composite - neighbor_composite) > 1:
                    violations.append((fid, "composite_consistency"))

            cases.append(
                {
                    "fixture_id": fid,
                    "family": fixture["family"],
                    "alphabet": fixture["alphabet"],
                    "distance": distance,
                    "H08": baseline,
                    "POPULATION_PAIR_PDB": bound,
                    "MAX_H08_PDB": composite,
                    "H08_ns": baseline_ns,
                    "PDB_lookup_ns": lookup_ns,
                }
            )

            if violations:
                break

    except TimeoutError:
        interrupted = True

    count = len(cases)
    summaries = {}

    for name in PROTOCOL["comparators"]:
        summaries[name] = {
            "mean_tightness": (
                sum(r[name] / r["distance"] for r in cases) / count if count else None
            ),
            "strict_improvements": sum(r[name] > r["H08"] for r in cases),
            "exact_bounds": sum(r[name] == r["distance"] for r in cases),
        }

    finite_states = sum(len(db) for db in cache.values())
    assert all(0 <= distance <= 80 for db in cache.values() for distance in db.values())

    gain = (
        summaries["MAX_H08_PDB"]["mean_tightness"] - summaries["H08"]["mean_tightness"]
        if count
        else None
    )

    acceptance = PROTOCOL["acceptance"]

    if violations:
        verdict = "FAIL_CORRECTNESS"
    elif interrupted or count < acceptance["minimum_certified_fixtures"]:
        verdict = "INCONCLUSIVE"
    elif gain < acceptance["minimum_absolute_mean_tightness_gain"]:
        verdict = acceptance["insufficient_gain"]
    else:
        verdict = acceptance["sufficient_gain"]

    evidence = {
        "experiment": "EXP004",
        "qualification_scope": "PARTIAL",
        "verdict": verdict,
        "elapsed_seconds": monotonic() - started,
        "interrupted": interrupted,
        "database_count": len(cache),
        "finite_abstract_states": finite_states,
        "unreachable_abstract_entries": (81 * len(cache) - finite_states),
        "logical_distance_payload_bytes": finite_states,
        "statistics": dict(stats),
        "summaries": summaries,
        "absolute_mean_tightness_gain": gain,
        "violations": violations,
        "cases": cases,
        "production_promotion": "NONE",
    }

    with (ROOT / "evidence_exp004.json").open("x") as handle:
        json.dump(evidence, handle, indent=2)
        handle.write("\n")

    print(f"CERTIFIED_FIXTURES={count}/57")
    print(f"DATABASES={len(cache)}")
    print(f"FINITE_ABSTRACT_STATES={finite_states}")
    print(f"LOGICAL_PAYLOAD_BYTES={finite_states}")

    for name, value in stats.items():
        print(f"{name.upper()}={value}")

    for name, summary in summaries.items():
        print(f"{name}: {summary}")

    if count:
        print(f"H08_MEAN_NS={sum(r['H08_ns'] for r in cases) / count:.1f}")
        print(f"PDB_LOOKUP_MEAN_NS={sum(r['PDB_lookup_ns'] for r in cases) / count:.1f}")

    print(f"ABSOLUTE_TIGHTNESS_GAIN={gain}")
    print(f"VIOLATIONS={len(violations)}")
    print(f"ELAPSED_SECONDS={evidence['elapsed_seconds']:.6f}")
    print(f"SCIENTIFIC_VERDICT={verdict}")
    print("PRODUCTION_PROMOTION=NONE")

    return 1 if violations or interrupted else 0


if __name__ == "__main__":
    raise SystemExit(main())
