#ifndef CHRONO_M004_3D_H
#define CHRONO_M004_3D_H
#include "mission004.h"
#include "replay3d.h"
typedef struct {
    ChronoM004State state;
    ChronoM004Trace trace;
    Chrono3DReplay replay;
    uint64_t run_id;
    bool observed, store_enabled, save_error;
    int selected;
    bool menu;
    char path[4096];
    /* Presentation only: never serialized into REPLAY or engine state. */
    ChronoM004Action animation_action;
    ChronoPlayer animation_player;
    float animation_elapsed;
    bool causal_animation;
    ChronoM004Result result;
} ChronoM004Session;
void chrono_m004_3d_open(ChronoM004Session *session);
void chrono_m004_3d_restart(ChronoM004Session *session);
void chrono_m004_3d_action(ChronoM004Session *session, ChronoM004Action action);
void chrono_m004_3d_end(ChronoM004Session *session);
#endif
