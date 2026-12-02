#ifndef CHRONO_M002_3D_H
#define CHRONO_M002_3D_H
#include "mission002.h"
#include "replay3d.h"
typedef struct {
    ChronoM002State state;
    ChronoM002Trace trace;
    Chrono3DReplay replay;
    uint64_t run_id;
    bool observed, store_enabled, save_error;
    int selected;
    bool menu;
    char path[4096];
    /* Presentation only: never serialized into REPLAY or engine state. */
    ChronoM002Action animation_action;
    ChronoPlayer animation_player;
    float animation_elapsed;
    ChronoM002Result result;
} ChronoM002Session;
void chrono_m002_3d_open(ChronoM002Session *session);
void chrono_m002_3d_restart(ChronoM002Session *session);
void chrono_m002_3d_action(ChronoM002Session *session, ChronoM002Action action);
void chrono_m002_3d_end(ChronoM002Session *session);
#endif
