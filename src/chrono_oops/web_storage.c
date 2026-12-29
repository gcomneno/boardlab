#define _POSIX_C_SOURCE 200809L
#include "web_storage.h"
#include <emscripten.h>
#include <stdlib.h>

static bool ready = false;

EM_ASYNC_JS(int, mount_storage, (), {
    const report = (state) => Module['storageStatus'](state);
    report('loading');
    try {
        // A single owner of this origin's versioned save namespace. Do not
        // load stale data or offer writes if another tab owns the lock.
        if (!navigator.locks || !globalThis.indexedDB) {
            report('unavailable'); return 0;
        }
        const acquired = await new Promise((resolve) => {
            navigator.locks.request('chrono-oops-web-saves-v1',
                {ifAvailable: true}, async (lock) => {
                    resolve(!!lock);
                    if (lock) await new Promise(() => {});
                }).catch(() => resolve(false));
        });
        if (!acquired) { report('other-tab'); return 0; }
        FS.mkdir('/chrono-web-saves-v1');
        FS.mount(IDBFS, {}, '/chrono-web-saves-v1');
        await new Promise((resolve, reject) =>
            FS.syncfs(true, err => err ? reject(err) : resolve()));
        report('ready'); return 1;
    } catch (error) {
        report('unavailable'); return 0;
    }
});

EM_ASYNC_JS(int, flush_storage, (), {
    Module['storageStatus']('saving');
    try {
        await new Promise((resolve, reject) =>
            FS.syncfs(false, err => err ? reject(err) : resolve()));
        Module['storageStatus']('saved'); return 1;
    } catch (error) {
        // No subsequent sync can accidentally persist a failed in-memory
        // rename. The old durable transaction remains authoritative.
        Module['storageStatus']('failed'); return 0;
    }
});

void chrono_web_storage_init(void)
{
    ready = mount_storage() != 0;
    if (ready && setenv("XDG_DATA_HOME", "/chrono-web-saves-v1", 1) != 0)
        ready = false;
}

bool chrono_web_storage_ready(void)
{
    return ready;
}

bool chrono_web_storage_flush(void)
{
    if (!ready) return false;
    ready = flush_storage() != 0;
    return ready;
}
