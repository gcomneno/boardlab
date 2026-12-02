#ifndef CHRONO_GRAPHICS3D_M002_H
#define CHRONO_GRAPHICS3D_M002_H
#include "mission002_3d.h"
#include "raylib.h"
/* Borrow M001 assets. overlay=false draws only 3D into the scene texture;
 * overlay=true draws labels in the final logical HUD viewport (scene y=70). */
typedef void (*ChronoM002Diorama)(const ChronoM002Session *, bool, Font, bool, void *);
void chrono_m002_3d_renderer(ChronoM002Diorama draw, void *context);
/* Returns true when ESC requests the mission selector. */
bool chrono_m002_3d_frame(ChronoM002Session *s, bool english,
                         Font font, Font heading, RenderTexture2D canvas, RenderTexture2D scene);
void chrono_m002_3d_present(RenderTexture2D canvas);
#endif
