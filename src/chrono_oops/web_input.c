#define CHRONO_WEB_INPUT_IMPLEMENTATION
#include "web_input.h"
#include <emscripten.h>

enum { WEB_KEY = 1, WEB_TAP = 2, WEB_CHAR = 3 };
static int kind, key;
static float x, y;

/* Consume at most one touch event per frame. Ordinary keyboard/mouse
 * input is still polled by raylib. Screen-normalized tap coordinates
 * preserve the existing viewport projection after rotation or resize. */
EM_JS(int, next_touch, (int *key_out, float *x_out, float *y_out), {
    const queue = Module['touchInputs'];
    if (!queue || !queue.length) return 0;
    const event = queue.shift();
    HEAP32[key_out >> 2] = event.key || 0;
    HEAPF32[x_out >> 2] = event.x || 0;
    HEAPF32[y_out >> 2] = event.y || 0;
    return event.kind;
});

EM_JS(int, touch_mode, (void), {
    return window.matchMedia('(pointer:coarse)').matches ? 1 : 0;
});

bool chrono_web_touch_mode(void)
{
    return touch_mode() != 0;
}

void chrono_web_input_begin_frame(void)
{
    kind = next_touch(&key, &x, &y);
}

bool chrono_web_key_pressed(int requested)
{
    return (kind == WEB_KEY && key == requested) || IsKeyPressed(requested);
}

bool chrono_web_mouse_pressed(int button)
{
    return (kind == WEB_TAP && button == MOUSE_BUTTON_LEFT) ||
           IsMouseButtonPressed(button);
}

Vector2 chrono_web_mouse_position(void)
{
    if (kind == WEB_TAP)
        return (Vector2){x * GetScreenWidth(), y * GetScreenHeight()};
    return GetMousePosition();
}

int chrono_web_char_pressed(void)
{
    if (kind == WEB_CHAR) {
        kind = 0;
        return key;
    }
    return GetCharPressed();
}
