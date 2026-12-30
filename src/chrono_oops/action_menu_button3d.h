#ifndef CHRONO_ACTION_MENU_BUTTON3D_H
#define CHRONO_ACTION_MENU_BUTTON3D_H
#include "raylib.h"
#include "viewport3d.h"

static inline void chrono_draw_actions_button(Font font, bool en, bool open,
                                              bool enabled, bool hover)
{
    Color fill=enabled?(hover||open?(Color){56,83,108,255}:(Color){27,42,58,255})
                      :(Color){36,48,62,255};
    DrawRectangle(CHRONO_ACTIONS_BUTTON_X,CHRONO_ACTIONS_BUTTON_Y,
        CHRONO_ACTIONS_BUTTON_WIDTH,CHRONO_ACTIONS_BUTTON_HEIGHT,fill);
    DrawRectangleLines(CHRONO_ACTIONS_BUTTON_X,CHRONO_ACTIONS_BUTTON_Y,
        CHRONO_ACTIONS_BUTTON_WIDTH,CHRONO_ACTIONS_BUTTON_HEIGHT,
        enabled?(Color){114,154,187,255}:GRAY);
    const char *label=open?(en?"TAB | Close":"TAB | Chiudi"):(en?"TAB | Actions":"TAB | Azioni");
    DrawTextEx(font,label,(Vector2){CHRONO_ACTIONS_BUTTON_X+9,CHRONO_ACTIONS_BUTTON_Y+12},
               17,0.3f,enabled?RAYWHITE:GRAY);
}
#endif
