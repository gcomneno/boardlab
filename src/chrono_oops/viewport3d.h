#ifndef CHRONO_VIEWPORT3D_H
#define CHRONO_VIEWPORT3D_H

/* One logical P3 canvas for projection, HUD and pointer hit testing. */
typedef struct { float x, y, width, height, scale; } ChronoViewport3D;

static inline ChronoViewport3D chrono_viewport3d(int width, int height)
{
    if (width < 1) width = 1;
    if (height < 1) height = 1;
    float scale = (float)width / 1280.0f;
    if ((float)height / 720.0f < scale) scale = (float)height / 720.0f;
    return (ChronoViewport3D){
        ((float)width - 1280.0f * scale) / 2.0f,
        ((float)height - 720.0f * scale) / 2.0f,
        1280.0f * scale, 720.0f * scale, scale
    };
}

static inline int chrono_viewport3d_pointer(
    ChronoViewport3D v, float x, float y, float *logical_x, float *logical_y)
{
    *logical_x = (x - v.x) / v.scale;
    *logical_y = (y - v.y) / v.scale;
    return x >= v.x && y >= v.y &&
        x < v.x + v.width && y < v.y + v.height;
}

/* Mission 001 is the canonical central menu; shorter lists keep the
 * same row/column coordinates but use their own balanced row count. */
enum {
    CHRONO_MENU_LEFT=167, CHRONO_MENU_TOP=180,
    CHRONO_MENU_COLUMN=485, CHRONO_MENU_ROW=29, CHRONO_MENU_WIDTH=464,
    CHRONO_DIORAMA_TOP=88, CHRONO_DIORAMA_HEIGHT=452
};

static inline float chrono_menu_left(int index, int rows)
{
    return CHRONO_MENU_LEFT + (float)(index / rows) * CHRONO_MENU_COLUMN;
}

static inline float chrono_menu_top(int index, int rows)
{
    return CHRONO_MENU_TOP + (float)(index % rows) * CHRONO_MENU_ROW;
}

static inline int chrono_viewport3d_menu_action(float x, float y, int count, int rows)
{
    if (rows <= 0) return -1;
    for (int i = 0; i < count; ++i) {
        float left = chrono_menu_left(i, rows);
        float top = chrono_menu_top(i, rows);
        if (x >= left && x < left + CHRONO_MENU_WIDTH &&
            y >= top && y < top + CHRONO_MENU_ROW) return i;
    }
    return -1;
}

static inline int chrono_viewport3d_action(float x, float y)
{
    return chrono_viewport3d_menu_action(x, y, 26, 13);
}
#endif
