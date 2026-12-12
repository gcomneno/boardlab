#ifndef CHRONO_M005_3D_H
#define CHRONO_M005_3D_H
#include "mission005.h"
#include "replay3d.h"
typedef struct {
    ChronoM005State state;
    ChronoM005Trace trace;
    Chrono3DReplay replay;
    uint64_t run_id;
    bool observed, store_enabled, save_error;
    int selected;
    bool menu;
    char path[4096];
    /* Presentation only: never serialized into REPLAY or engine state. */
    ChronoM005Action animation_action;
    ChronoPlayer animation_player;
    float animation_elapsed;
    bool causal_animation;
    ChronoM005Result result;
} ChronoM005Session;
void chrono_m005_3d_open(ChronoM005Session *session);
void chrono_m005_3d_restart(ChronoM005Session *session);
void chrono_m005_3d_action(ChronoM005Session *session, ChronoM005Action action);
void chrono_m005_3d_end(ChronoM005Session *session);
#endif
