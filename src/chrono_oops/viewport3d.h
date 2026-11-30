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

static inline int chrono_viewport3d_action(float x, float y)
{
    for (int i = 0; i < 26; ++i) {
        float left = 167.0f + (float)(i / 13) * 485.0f;
        float top = 180.0f + (float)(i % 13) * 29.0f;
        if (x >= left && x < left + 464.0f &&
            y >= top && y < top + 29.0f) return i;
    }
    return -1;
}
#endif
