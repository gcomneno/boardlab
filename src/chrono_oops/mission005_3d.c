#include "mission005_3d.h"
#include <errno.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#ifdef __EMSCRIPTEN__
#include "web_storage.h"
#endif
#ifdef _WIN32
#include <direct.h>
#endif
#if defined(__EMSCRIPTEN__) || defined(CHRONO_WEB_QUALIFICATION)
// Deterministic state trace for browser/native parity; no user or save data.
static void trace_state(const ChronoM005Session *s, const char *event,
                        int action, int changed)
{
    printf("WEB_TRACE m=5 event=%s action=%d result=%d turn=%u ap=%u player=%d finished=%d victory=%d causal=%d,%d,%d,%d changed=%d\n",
           event, action, s->result, s->state.turn, s->state.action_points,
           s->state.active_player, s->state.finished, s->state.victory,
           s->state.evidence_propagation_pending, s->state.independent_evidence_available, s->state.timestamps_show_inversion, s->state.real_order_reconstructed, changed);
    fflush(stdout);
}
#define WEB_TRACE(s, event, action, changed) trace_state(s, event, action, changed)
#else
#define WEB_TRACE(s, event, action, changed) ((void)0)
#endif

static bool replay_ensure_directory(const char *path)
{
    struct stat info;
#ifdef _WIN32
    if (_mkdir(path) != 0 && errno != EEXIST)
#else
    if (mkdir(path, 0700) != 0 && errno != EEXIST)
#endif
        return false;
    return stat(path, &info) == 0 && S_ISDIR(info.st_mode);
}

static bool replay_prepare_save_path(char *path, size_t capacity)
{
#ifdef __EMSCRIPTEN__
    if (!chrono_web_storage_ready()) return false;
#endif
    char base[4096];
    char directory[4096];
    int count;

#ifdef _WIN32
    const char *local_app_data = getenv("LOCALAPPDATA");
    if (local_app_data == NULL || *local_app_data == '\0')
        return false;
    count = snprintf(base, sizeof(base), "%s", local_app_data);
    if (count < 0 || (size_t)count >= sizeof(base))
        return false;
#else
    const char *xdg = getenv("XDG_DATA_HOME");
    const char *home = getenv("HOME");

    if (xdg != NULL && *xdg == '/') {
        count = snprintf(base, sizeof(base), "%s", xdg);
        if (count < 0 || (size_t)count >= sizeof(base))
            return false;
    } else {
        if (home == NULL || *home != '/')
            return false;

        count = snprintf(base, sizeof(base), "%s/.local", home);
        if (count < 0 || (size_t)count >= sizeof(base))
            return false;
        if (!replay_ensure_directory(base))
            return false;

        count = snprintf(base, sizeof(base),
                         "%s/.local/share", home);
        if (count < 0 || (size_t)count >= sizeof(base))
            return false;
    }

#endif
    if (!replay_ensure_directory(base))
        return false;

    count = snprintf(directory, sizeof(directory),
                     "%s/chrono-oops", base);
    if (count < 0 || (size_t)count >= sizeof(directory))
        return false;
    if (!replay_ensure_directory(directory))
        return false;

    count = snprintf(path, capacity,
                     "%s/progress.v1", directory);
    return count >= 0 && (size_t)count < capacity;
}


void chrono_m005_3d_restart(ChronoM005Session *s)
{
    chrono_m005_init(&s->state);
    memset(&s->trace, 0, sizeof(s->trace));
    s->run_id = chrono_3d_replay_begin(&s->replay);
    s->observed = false;
    s->save_error = false;
    s->animation_elapsed = 2.4f;
    s->causal_animation = false;
    s->selected = 0;
    s->menu = false; /* Show the objective and diorama before the menu. */
    s->result = CHRONO_M005_OK;
    WEB_TRACE(s, "restart", -1, 0);
}
void chrono_m005_3d_open(ChronoM005Session *s)
{
    memset(s, 0, sizeof(*s));
    chrono_3d_replay_init(&s->replay);
    s->store_enabled = replay_prepare_save_path(s->path, sizeof(s->path));
    if (s->store_enabled) {
        ChronoStoreResult r = chrono_3d_replay_load(&s->replay, s->path);
        s->store_enabled = r == CHRONO_STORE_OK || r == CHRONO_STORE_NOT_FOUND;
    }
    chrono_m005_3d_restart(s);
}
void chrono_m005_3d_action(ChronoM005Session *s, ChronoM005Action action)
{
    const ChronoPlayer player = s->state.active_player;
    s->result = chrono_m005_apply(&s->state, action);
    WEB_TRACE(s, "action", action, 0);
    if (s->result == CHRONO_M005_OK) {
        s->menu = false; /* Uncover the diorama during the accepted action. */
        s->animation_action = action;
        s->animation_player = player;
        s->causal_animation = false;
        s->animation_elapsed = 0;
    }
}
void chrono_m005_3d_end(ChronoM005Session *s)
{
    s->result = chrono_m005_end_turn(&s->state, &s->trace);
    WEB_TRACE(s, "end", -1, s->trace.changed);
    if (s->result == CHRONO_M005_OK && s->trace.changed) {
        s->menu = false; /* Also reveal turn-end causal propagation. */
        s->causal_animation = true;
        s->animation_action = s->trace.cause;
        s->animation_player = CHRONO_PLAYER_A;
        s->animation_elapsed = 0;
    }
    if (s->state.finished && !s->observed) {
        s->observed = true;
        ChronoReplayResult r = chrono_3d_replay_record(&s->replay, 5,
            s->run_id, s->state.victory, s->state.turn, s->state.insufficiency_recognized ? CHRONO_REPLAY_CORRECTION_RECOVERED : 0);
        if (r == CHRONO_REPLAY_RECORDED && s->store_enabled)
            s->save_error = chrono_3d_replay_save(&s->replay, s->path) != CHRONO_STORE_OK;
    }
}
