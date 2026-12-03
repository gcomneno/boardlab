#ifndef CHRONO_M003_3D_H
#define CHRONO_M003_3D_H
#include "mission003.h"
#include "replay3d.h"
typedef struct {
    ChronoM003State state;
    ChronoM003Trace trace;
    Chrono3DReplay replay;
    uint64_t run_id;
    bool observed, store_enabled, save_error;
    int selected;
    bool menu;
    char path[4096];
    /* Presentation only: never serialized into REPLAY or engine state. */
    ChronoM003Action animation_action;
    ChronoPlayer animation_player;
    float animation_elapsed;
    ChronoM003Result result;
} ChronoM003Session;
void chrono_m003_3d_open(ChronoM003Session *session);
void chrono_m003_3d_restart(ChronoM003Session *session);
void chrono_m003_3d_action(ChronoM003Session *session, ChronoM003Action action);
void chrono_m003_3d_end(ChronoM003Session *session);
#endif
