#ifndef CHRONO_WEB_INPUT_H
#define CHRONO_WEB_INPUT_H

/* Browser-only input adapter. The game loop still uses the original
 * raylib input semantics and authoritative C11 gameplay rules. */
#include "raylib.h"

bool chrono_web_touch_mode(void);
void chrono_web_input_begin_frame(void);
bool chrono_web_key_pressed(int key);
bool chrono_web_mouse_pressed(int button);
Vector2 chrono_web_mouse_position(void);
int chrono_web_char_pressed(void);

#ifndef CHRONO_WEB_INPUT_IMPLEMENTATION
#define IsKeyPressed chrono_web_key_pressed
#define IsMouseButtonPressed chrono_web_mouse_pressed
#define GetMousePosition chrono_web_mouse_position
#define GetCharPressed chrono_web_char_pressed
#endif
#endif
