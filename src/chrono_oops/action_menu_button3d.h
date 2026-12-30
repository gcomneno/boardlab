#ifndef CHRONO_ACTION_MENU_BUTTON3D_H
#define CHRONO_ACTION_MENU_BUTTON3D_H
#include "raylib.h"
#include "viewport3d.h"

static inline void chrono_draw_footer_button(Font font,int x,int width,
                                              const char *label,bool enabled,bool hover)
{
    Color fill=enabled?(hover?(Color){56,83,108,255}:(Color){27,42,58,255})
                      :(Color){36,48,62,255};
    DrawRectangle(x,CHRONO_ACTIONS_BUTTON_Y,width,CHRONO_ACTIONS_BUTTON_HEIGHT,fill);
    DrawRectangleLines(x,CHRONO_ACTIONS_BUTTON_Y,width,CHRONO_ACTIONS_BUTTON_HEIGHT,
        enabled?(Color){114,154,187,255}:GRAY);
    DrawTextEx(font,label,(Vector2){x+9,CHRONO_ACTIONS_BUTTON_Y+12},
               17,0.3f,enabled?RAYWHITE:GRAY);
}

static inline void chrono_draw_footer(Font font,bool en,bool open,
                                       bool enabled,bool exit_enabled,
                                       bool actions_hover,bool space_hover,bool exit_hover)
{
    chrono_draw_footer_button(font,CHRONO_ACTIONS_BUTTON_X,CHRONO_ACTIONS_BUTTON_WIDTH,
        open?(en?"TAB | Close":"TAB | Chiudi"):(en?"TAB | Actions":"TAB | Azioni"),
        enabled,actions_hover||open);
    chrono_draw_footer_button(font,CHRONO_SPACE_BUTTON_X,CHRONO_SPACE_BUTTON_WIDTH,
        en?"SPACE | End turn":"SPAZIO | Fine turno",enabled,space_hover);
    chrono_draw_footer_button(font,CHRONO_EXIT_BUTTON_X,CHRONO_EXIT_BUTTON_WIDTH,
        en?"ESC | Exit":"ESC | Esci",exit_enabled,exit_hover);
}

static inline void chrono_draw_menu_keys(Font font,bool en)
{
    DrawTextEx(font,en?"Arrows select | ENTER act":"Frecce scegli | INVIO agisci",
               (Vector2){172,562},16,0.3f,LIGHTGRAY);
}
#endif
