#include "action_menu3d.h"
#include "action_menu_button3d.h"
#include "graphics3d_m002.h"
#include "graphics3d_m003.h"
#include "graphics3d_m004.h"
#include "graphics3d_m005.h"
#include "score3d.h"
#include "hall_runtime3d.h"
#include "effects3d.h"
#include "input3d.h"
#include <math.h>
#include <string.h>
#include <stdio.h>
#include <stdlib.h>
#include "viewport3d.h"
#include "mission_objective3d.h"
#include "raylib.h"
#include "rlgl.h"
#include "raymath.h"
#include "chrono.h"
#include "presentation3d.h"
#ifdef __EMSCRIPTEN__
#include "web_storage.h"
#include "web_input.h"
#endif




/* Hover targets use the rendered object's actual pose/size; no gameplay
 * state is changed by pointing at a sensitive prop. */
static void label_offer(Vector3 center, Vector3 size, const char *en, const char *it);

static void archive_walk_pose(float elapsed, float start, float destination,
                              float *x, float *bob, float *yaw)
{
    const float t = elapsed / 2.4f;

    /* Turn toward the archive before walking. */
    float turn_in = fminf(t / 0.16f, 1.0f);
    turn_in = turn_in * turn_in *
        (3.0f - 2.0f * turn_in);

    /* Face forward again after reaching the archive. */
    float turn_out = fminf(
        fmaxf((t - 0.83f) / 0.17f, 0.0f), 1.0f
    );
    turn_out = turn_out * turn_out *
        (3.0f - 2.0f * turn_out);

    *yaw = 90.0f * turn_in * (1.0f - turn_out);

    const float walk = fminf(
        fmaxf((t - 0.16f) / 0.67f, 0.0f), 1.0f
    );
    const float eased = walk * walk *
        (3.0f - 2.0f * walk);

    *x = start + (destination - start) * eased;
    *bob =
        0.075f * fabsf(sinf(walk * 14.0f * PI)) *
        sinf(walk * PI);
}

static void inspection_pose(float progress, Vector3 home, Vector3 target,
                            float *x, float *z, float *pitch)
{
    const float t = progress;

    /* Approach the ruins, inspect them, then return. */
    float approach = fminf(
        fmaxf((t - 0.08f) / 0.38f, 0.0f), 1.0f
    );
    approach = approach * approach *
        (3.0f - 2.0f * approach);

    float retreat = fminf(
        fmaxf((t - 0.77f) / 0.23f, 0.0f), 1.0f
    );
    retreat = retreat * retreat *
        (3.0f - 2.0f * retreat);

    const float proximity = approach * (1.0f - retreat);

    *x = home.x + (target.x - home.x) * proximity;
    *z = home.z + (target.z - home.z) * proximity;

    float bend = fminf(
        fmaxf((t - 0.46f) / 0.13f, 0.0f), 1.0f
    );
    bend = bend * bend * (3.0f - 2.0f * bend);

    float straighten = fminf(
        fmaxf((t - 0.69f) / 0.08f, 0.0f), 1.0f
    );
    straighten = straighten * straighten *
        (3.0f - 2.0f * straighten);

    *pitch = 28.0f * bend * (1.0f - straighten);
}

static void draw_plan_pages(float elapsed, float base_x)
{
    const float t = elapsed / 2.4f;
    const float envelope = sinf(t * PI);

    /* A folder opens and three pages turn in sequence. */
    label_offer((Vector3){base_x,1.35f,1.45f},(Vector3){0.9f,0.7f,0.7f},"Plans / documents","Progetti / documenti");
    DrawCubeV(
        (Vector3){base_x, 1.02f + envelope * 0.25f, 1.45f},
        (Vector3){0.82f, 0.065f, 0.57f},
        (Color){126, 82, 48, 255}
    );

    for (int page = 0; page < 3; ++page) {
        const float phase = t * 3.0f - (float)page * 0.55f;
        const float lift = fmaxf(0.0f, sinf(phase * PI));
        const float offset = (float)page * 0.055f;

        DrawCubeV(
            (Vector3){
                base_x + offset,
                1.11f + envelope * 0.25f + lift * 0.42f,
                1.45f - lift * 0.24f
            },
            (Vector3){0.72f, 0.025f, 0.48f},
            (Color){247, 235, 193, 255}
        );
    }
}

static void draw_wait_bubble(Font font, Vector2 pos)
{
    DrawRectangleRounded(
        (Rectangle){pos.x - 39.0f, pos.y - 27.0f,
                    103.0f, 45.0f},
        0.38f, 8, (Color){249, 245, 224, 245}
    );
    DrawTextEx(
        font, "ZzZzZ...",
        (Vector2){pos.x - 28.0f, pos.y - 17.0f},
        17.0f, 0.3f, (Color){57, 75, 108, 255}
    );
}

static void village_tree(float x, float z, float scale)
{
    const Color bark = {111, 74, 49, 255};
    const Color foliage = {62, 119, 76, 255};
    const Color foliage_light = {91, 153, 91, 255};

    /* Raised crown leaves the trunk clearly visible. */
    DrawCylinder(
        (Vector3){x, 0.67f * scale, z},
        0.17f * scale, 0.13f * scale, 1.34f * scale,
        10, bark
    );

    DrawSphere(
        (Vector3){x, 1.88f * scale, z},
        0.67f * scale, foliage
    );

    DrawSphere(
        (Vector3){x - 0.19f * scale, 2.15f * scale,
                  z - 0.13f * scale},
        0.38f * scale, foliage_light
    );
}

static void village_lamp(float x, float z)
{
    const Color iron = {48, 55, 59, 255};
    const Color brass = {165, 133, 76, 255};
    const Color glass = {255, 218, 143, 255};

    DrawCylinder((Vector3){x, 0.10f, z},
                 0.15f, 0.11f, 0.20f, 8, iron);
    DrawCylinder((Vector3){x, 0.96f, z},
                 0.075f, 0.045f, 1.72f, 8, iron);
    DrawCylinder((Vector3){x, 1.84f, z},
                 0.16f, 0.16f, 0.06f, 8, brass);
    DrawCylinder((Vector3){x, 2.02f, z},
                 0.13f, 0.13f, 0.30f, 6, glass);
    DrawCylinder((Vector3){x, 2.19f, z},
                 0.18f, 0.04f, 0.12f, 8, iron);
    DrawSphere((Vector3){x, 2.27f, z}, 0.045f, brass);
}

static Camera3D chrono_diorama_camera(void)
{
    return (Camera3D){
        .position = {18.0f, 25.0f, 32.0f},
        .target = {0.0f, 0.0f, 0.0f},
        .up = {0.0f, 1.0f, 0.0f},
        .fovy = 25.0f,
        .projection = CAMERA_ORTHOGRAPHIC
    };
}

static void draw_selector_card(Font regular, Font heading, Rectangle rect,
                               const char *key, const char *label, bool hover)
{
    const Color edge = hover ? (Color){222,190,126,255} : (Color){92,120,145,255};
    const Color fill = hover ? (Color){52,76,99,255} : (Color){27,42,58,255};
    DrawRectangleRounded(rect,0.12f,8,edge);
    DrawRectangleRounded((Rectangle){rect.x+1,rect.y+1,rect.width-2,rect.height-2},0.12f,8,fill);
    DrawRectangleRounded((Rectangle){rect.x+14,rect.y+7,48,rect.height-14},
                         0.18f,8,(Color){45,59,76,255});
    const float key_width = MeasureTextEx(heading,key,20,0.3f).x;
    DrawTextEx(heading,key,(Vector2){rect.x+38-key_width/2,rect.y+(rect.height-20)/2},
               20,0.3f,GOLD);
    DrawTextEx(regular,label,(Vector2){rect.x+80,rect.y+(rect.height-25)/2},25,0.3f,RAYWHITE);
    DrawTextEx(heading,">",(Vector2){rect.x+rect.width-36,rect.y+(rect.height-22)/2},
               22,0.3f,hover?GOLD:LIGHTGRAY);
}

static void draw_menu_back(Font font, Rectangle rect, const char *label, bool hover)
{
    DrawRectangleRounded(rect,0.15f,8,hover?(Color){76,103,127,255}:(Color){56,83,108,255});
    DrawTextEx(font,label,(Vector2){rect.x+14,rect.y+(rect.height-19)/2},19,0.3f,RAYWHITE);
}

static void begin_selector_draw(ChronoViewport3D v)
{
    BeginDrawing();
    ClearBackground(BLACK);
    BeginScissorMode((int)ceilf(v.x),(int)ceilf(v.y),(int)floorf(v.width),(int)floorf(v.height));
    BeginMode2D((Camera2D){.offset={v.x,v.y},.zoom=v.scale});
    DrawRectangle(0,0,1280,720,(Color){24,36,49,255});
}

static void end_selector_draw(void)
{
    EndMode2D();
    EndScissorMode();
    EndDrawing();
}

/* The pointer is transformed once per frame to the same viewport as
 * the projected objects. Touch taps retain their location briefly. */
static Vector2 label_pointer;
static bool label_pointer_visible;
static const char *label_this_frame;
static const char *label_previous_frame;
static const char *label_candidate;
static Vector3 label_candidate_anchor;
static float label_candidate_distance;
static bool label_ray_ready;
static Ray label_ray;
static bool label_english;

static void label_begin_frame(ChronoViewport3D viewport, bool enabled, bool english)
{
    if(label_this_frame!=label_previous_frame) {
        TraceLog(LOG_INFO,"P2_HOVER label=%s",label_this_frame?label_this_frame:"none");
        label_previous_frame=label_this_frame;
    }
    label_this_frame=NULL;
    label_candidate=NULL;
    label_candidate_distance=1.0e9f;
    label_ray_ready=false;
    label_english=english;
    Vector2 mouse=GetMousePosition();
    float x,y;
    const bool inside=chrono_viewport3d_pointer(viewport,mouse.x,mouse.y,&x,&y);
#ifdef __EMSCRIPTEN__
    if(chrono_web_touch_mode()) {
        static float remaining;
        remaining=fmaxf(0,remaining-GetFrameTime());
        if(!enabled) remaining=0;
        else if(IsMouseButtonPressed(MOUSE_BUTTON_LEFT)) {
            remaining=inside?2.0f:0;
            label_pointer=(Vector2){x,y};
        }
        label_pointer_visible=enabled&&remaining>0;
        return;
    }
#endif
    label_pointer=(Vector2){x,y};
    label_pointer_visible=enabled&&inside;
}

static void label_offer(Vector3 center, Vector3 size, const char *en, const char *it)
{
    if(!label_pointer_visible) return;
    if(!label_ray_ready) {
        label_ray=GetScreenToWorldRayEx(label_pointer,chrono_diorama_camera(),1280,720);
        label_ray_ready=true;
    }
    const Vector3 half={size.x/2,size.y/2,size.z/2};
    const BoundingBox box={{center.x-half.x,center.y-half.y,center.z-half.z},
                           {center.x+half.x,center.y+half.y,center.z+half.z}};
    RayCollision hit=GetRayCollisionBox(label_ray,box);
    if(hit.hit&&hit.distance<label_candidate_distance) {
        label_candidate_distance=hit.distance;
        label_candidate=label_english?en:it;
        label_candidate_anchor=(Vector3){center.x,center.y+half.y,center.z};
    }
}

static void draw_label_at(Camera3D camera, Vector3 anchor, const char *name)
{
    const Vector2 pos = GetWorldToScreenEx(anchor, camera, 1280, 720);
    label_this_frame=name;
    const int font_size = 17;
    const int text_width = MeasureText(name, font_size);
    const int width = text_width + 18;
    const int left = (int)pos.x - width / 2;
    const int top = (int)pos.y - 28;

    DrawRectangle(
        left, top, width, 26,
        (Color){27, 40, 54, 225}
    );
    DrawText(
        name, left + 9, top + 4, font_size,
        (Color){246, 236, 204, 255}
    );
}

static void draw_sensitive_label(Camera3D camera)
{
    if(label_pointer_visible&&label_candidate&&!label_this_frame)
        draw_label_at(camera,label_candidate_anchor,label_candidate);
}

static void draw_building_label(Camera3D camera, Vector3 anchor, const char *name)
{
    if(!label_pointer_visible || label_this_frame) return;
    const Vector2 pos=GetWorldToScreenEx(anchor,camera,1280,720);
    const Vector2 base=GetWorldToScreenEx((Vector3){anchor.x,0,anchor.z},camera,1280,720);
    if(chrono_viewport3d_label_hover(label_pointer.x,label_pointer.y,
                                    pos.x,pos.y,base.x,base.y))
        draw_label_at(camera,anchor,name);
}

static void diorama_1985(
    const Model *municipality, const Model *archive,
    const Model *clerk,
    const Model *kenney_oak, const Model *kenney_bush,
    float character_x, float character_bob,
    float character_yaw
)
{
    const float x = -8.0f;

    /* Layered miniature island: stone foundation and grass. */
    DrawCubeV(
        (Vector3){x, -0.52f, 0.0f},
        (Vector3){12.2f, 0.36f, 10.2f},
        (Color){91, 88, 79, 255}
    );
    DrawCubeV(
        (Vector3){x, -0.28f, 0.0f},
        (Vector3){12.0f, 0.50f, 10.0f},
        (Color){112, 156, 106, 255}
    );

    /* Cobblestone piazza and entrance paths. */
    DrawCubeV(
        (Vector3){x, 0.015f, 1.25f},
        (Vector3){9.7f, 0.055f, 3.3f},
        (Color){190, 176, 153, 255}
    );
    DrawCubeV(
        (Vector3){x, 0.022f, 3.7f},
        (Vector3){1.75f, 0.065f, 2.5f},
        (Color){202, 189, 164, 255}
    );

    /* Soft contact shadows anchor buildings to the piazza. */

    /* External glTF municipality, positioned on the existing piazza. */
    DrawModel(
        *municipality,
        (Vector3){x - 2.5f, 0.0f, -1.4f},
        1.0f,
        WHITE
    );

    /* Dedicated 1985 archive asset. */
    DrawModel(
        *archive,
        (Vector3){x + 2.5f, 0.0f, -1.4f},
        1.0f, WHITE
    );

    /* Street furniture, greenery and a central planter. */
    /* Kenney CC0 oak, with procedural fallback. */
    if (kenney_oak->meshCount > 0) {
        DrawModel(
            *kenney_oak,
            (Vector3){x - 5.0f, 0.05f, 3.45f},
            2.1f, WHITE
        );
    } else {
        village_tree(x - 5.0f, 3.45f, 1.05f);
    }

    /* Optional Kenney CC0 bush near the oak. */
    if (kenney_bush->meshCount > 0) {
        DrawModel(
            *kenney_bush,
            (Vector3){x - 4.25f, 0.05f, 3.25f},
            1.2f, WHITE
        );
    }

    if (kenney_oak->meshCount > 0) {
        DrawModel(*kenney_oak, (Vector3){x + 5.0f, 0.05f, 3.40f}, 1.8f, WHITE);
        DrawModel(*kenney_oak, (Vector3){x + 5.2f, 0.05f, -3.3f}, 1.7f, WHITE);
    } else {
        village_tree(x + 5.0f, 3.40f, 0.90f);
        village_tree(x + 5.2f, -3.3f, 0.85f);
    }
    village_lamp(x - 4.35f, 0.9f);
    village_lamp(x + 4.45f, 0.9f);

    DrawCubeV(
        (Vector3){x, 0.14f, 2.25f},
        (Vector3){1.8f, 0.28f, 1.10f},
        (Color){160, 123, 92, 255}
    );
    DrawCubeV(
        (Vector3){x, 0.30f, 2.25f},
        (Vector3){1.55f, 0.08f, 0.90f},
        (Color){73, 119, 73, 255}
    );
    if (kenney_bush->meshCount > 0) {
        DrawModel(*kenney_bush,
                  (Vector3){x, 0.39f, 2.25f}, 1.35f, WHITE);
    } else {
        DrawSphere((Vector3){x, 0.52f, 2.25f},
                   0.27f, (Color){91, 151, 87, 255});
    }

    /* Animated display position; destination remains C11-authoritative. */
    label_offer((Vector3){character_x,character_bob+0.9f,1.05f},
                (Vector3){1.25f,1.8f,1.25f},"Character 1985","Personaggio 1985");
    DrawModelEx(
        *clerk,
        (Vector3){character_x, character_bob, 1.05f},
        (Vector3){0.0f, 1.0f, 0.0f},
        character_yaw,
        (Vector3){0.75f, 0.75f, 0.75f},
        WHITE
    );
}



/* Physical action props for the 1985 character.
 * The engine decides outcomes; this code only illustrates accepted actions.
 */
static void draw_1985_action_props(
    ChronoAction action, float elapsed, float character_x
)
{
    const float t = fminf(elapsed / 2.4f, 1.0f);
    const float presence = sinf(t * PI);
    const float x = character_x;
    const float z = 1.82f;
    const Color paper = {244, 233, 195, 255};
    const Color ink = {53, 83, 111, 255};
    const Color wood = {126, 84, 56, 255};

    switch (action) {
    case CHRONO_ACTION_CHECK_HOROSCOPE: {
        label_offer((Vector3){x,1.5f,z},(Vector3){1.1f,1.0f,0.9f},"Temporal horoscope","Oroscopo temporale");
        /* A ridiculous 1985 temporal horoscope apparatus. */
        const float height = 1.65f + 0.13f * presence;
        const Vector3 center = {x, height, z};
        DrawSphere(center, 0.23f, (Color){179, 132, 238, 255});
        DrawSphere(
            (Vector3){x - 0.055f, height + 0.075f, z + 0.17f},
            0.075f, (Color){239, 222, 255, 255}
        );
        for (int i = 0; i < 3; ++i) {
            const float angle = t * 9.0f + (float)i * 2.0944f;
            const Vector3 orbit = {
                x + 0.41f * cosf(angle),
                height + 0.15f * sinf(angle * 1.7f),
                z + 0.32f * sinf(angle)
            };
            DrawSphere(
                orbit, 0.055f,
                (Color){255, 230, 121, 255}
            );
            DrawLine3D(center, orbit, (Color){143, 114, 196, 255});
        }
        DrawCubeV(
            (Vector3){x, 1.24f, z},
            (Vector3){0.34f, 0.07f, 0.34f}, wood
        );
        break;
    }
    case CHRONO_ACTION_SELECT_BRIDGE:
    case CHRONO_ACTION_SELECT_DUCK: {
        label_offer((Vector3){x,1.5f,z},(Vector3){1.1f,1.0f,0.9f},"Project model","Modello progetto");
        /* A blueprint unfolds and displays the chosen miniature. */
        const float unfold = fminf(t / 0.28f, 1.0f);
        DrawCubeV(
            (Vector3){x, 1.28f, z},
            (Vector3){1.05f * unfold, 0.035f, 0.75f},
            (Color){90, 155, 193, 255}
        );
        if (action == CHRONO_ACTION_SELECT_BRIDGE) {
            for (int i = -2; i <= 2; ++i) {
                DrawCubeV(
                    (Vector3){x + (float)i * 0.15f,
                              1.35f + presence * 0.10f, z},
                    (Vector3){0.13f, 0.10f, 0.42f},
                    wood
                );
            }
        } else {
            DrawSphere(
                (Vector3){x, 1.53f + presence * 0.10f, z},
                0.24f, GOLD
            );
            DrawSphere(
                (Vector3){x + 0.18f, 1.70f + presence * 0.10f, z},
                0.14f, GOLD
            );
            DrawCubeV(
                (Vector3){x + 0.32f, 1.67f, z},
                (Vector3){0.17f, 0.07f, 0.14f},
                ORANGE
            );
        }
        break;
    }

    case CHRONO_ACTION_APPROVE_BRIDGE:
    case CHRONO_ACTION_APPROVE_DUCK: {
        label_offer((Vector3){x,1.5f,z},(Vector3){1.1f,1.0f,0.9f},"Approval and seal","Approvazione e sigillo");
        /* A heavy approval stamp comes down on the signed sheet. */
        const float strike = fminf(
            fmaxf((t - 0.24f) / 0.24f, 0.0f), 1.0f
        );
        const float rebound = fminf(
            fmaxf((t - 0.56f) / 0.18f, 0.0f), 1.0f
        );
        const float press = strike * (1.0f - rebound);
        DrawCubeV(
            (Vector3){x, 1.18f, z},
            (Vector3){0.94f, 0.035f, 0.69f}, paper
        );
        DrawCylinder(
            (Vector3){x, 2.03f - press * 0.63f, z},
            0.12f, 0.20f, 0.48f, 12, wood
        );
        DrawCylinder(
            (Vector3){x, 1.74f - press * 0.63f, z},
            0.27f, 0.27f, 0.12f, 12, ink
        );
        if (t > 0.49f) {
            DrawCylinder(
                (Vector3){x, 1.21f, z},
                0.22f, 0.22f, 0.012f, 18,
                (Color){181, 59, 54, 255}
            );
        }
        break;
    }

    case CHRONO_ACTION_VERIFY_PLAN:
    case CHRONO_ACTION_VERIFY_INTERVENTION: {
        label_offer((Vector3){x,1.5f,z},(Vector3){1.1f,1.0f,0.9f},"Verification documents","Documenti di verifica");
        /* A checklist is inspected with a moving magnifying glass. */
        DrawCubeV(
            (Vector3){x, 1.27f, z},
            (Vector3){0.91f, 0.045f, 0.73f}, paper
        );
        for (int i = 0; i < 3; ++i) {
            const float zz = z - 0.19f + 0.19f * (float)i;
            DrawCubeV(
                (Vector3){x - 0.03f, 1.30f, zz},
                (Vector3){0.50f, 0.009f, 0.025f}, ink
            );
            if (t > 0.25f + 0.18f * (float)i) {
                DrawCubeV(
                    (Vector3){x - 0.36f, 1.31f, zz},
                    (Vector3){0.11f, 0.025f, 0.09f},
                    (Color){70, 163, 107, 255}
                );
            }
        }
        const Vector3 lens = {
            x + 0.24f * sinf(t * 6.0f),
            1.57f,
            z + 0.16f * cosf(t * 6.0f)
        };
        DrawCircle3D(
            lens, 0.23f,
            (Vector3){1.0f, 0.0f, 0.0f},
            90.0f, ink
        );
        DrawLine3D(
            (Vector3){lens.x + 0.17f, lens.y, lens.z},
            (Vector3){lens.x + 0.38f, lens.y - 0.24f, lens.z},
            wood
        );
        break;
    }

    case CHRONO_ACTION_READ_MANUAL: {
        label_offer((Vector3){x,1.5f,z},(Vector3){1.1f,1.0f,0.9f},"Manual","Manuale");
        /* An opened book with pages lifting one after another. */
        DrawCubeV(
            (Vector3){x - 0.25f, 1.36f, z},
            (Vector3){0.48f, 0.055f, 0.67f}, paper
        );
        DrawCubeV(
            (Vector3){x + 0.25f, 1.36f, z},
            (Vector3){0.48f, 0.055f, 0.67f}, paper
        );
        DrawCubeV(
            (Vector3){x, 1.32f, z},
            (Vector3){0.035f, 0.09f, 0.70f}, wood
        );
        for (int i = 0; i < 3; ++i) {
            const float lift = fmaxf(
                0.0f, sinf((t * 3.0f - (float)i * 0.55f) * PI)
            );
            DrawCubeV(
                (Vector3){x + 0.22f - 0.31f * lift,
                          1.43f + lift * 0.34f, z},
                (Vector3){0.42f, 0.018f, 0.59f}, paper
            );
        }
        break;
    }

    case CHRONO_ACTION_CALIBRATE_DUCK: {
        label_offer((Vector3){x,1.5f,z},(Vector3){1.1f,1.0f,0.9f},"Calibration instrument","Strumento di taratura");
        /* Visible calibration instrument beside the 1985 character. */
        const float z = 1.35f;
        DrawSphereWires(
            (Vector3){x, 1.75f, z},
            0.62f + 0.10f * presence,
            10, 16, (Color){255, 215, 75, 255}
        );
        /* Turn a calibration dial while the indicator sweeps. */
        DrawCubeV(
            (Vector3){x, 1.33f, z},
            (Vector3){0.85f, 0.38f, 0.58f},
            (Color){86, 111, 124, 255}
        );
        DrawCylinder(
            (Vector3){x, 1.59f, z},
            0.30f, 0.30f, 0.035f, 24, paper
        );
        const float angle = -1.2f + 2.4f * t;
        DrawLine3D(
            (Vector3){x, 1.62f, z},
            (Vector3){x + 0.21f * sinf(angle),
                      1.64f, z + 0.21f * cosf(angle)},
            RED
        );
        DrawSphere(
            (Vector3){x + 0.34f, 1.61f + 0.05f * sinf(t * 8.0f), z},
            0.11f, GOLD
        );
        break;
    }

    default:
        break;
    }
}

static void river_reeds(float x, float z)
{
    for (int i = 0; i < 3; ++i) {
        const float dx = (float)i * 0.17f;
        DrawCylinder(
            (Vector3){x + dx, 0.32f, z},
            0.035f, 0.025f, 0.65f, 6,
            (Color){79, 132, 74, 255}
        );
        DrawSphere(
            (Vector3){x + dx, 0.70f, z},
            0.075f, (Color){126, 102, 64, 255}
        );
    }
}



static void diorama_2025(
    const Chrono3DScene *scene, const Model *tower,
    const Model *explorer, float bridge_progress,
    float inspect_progress, ChronoAction action,
    float motion_progress, ChronoLocation previous_location
)
{
    const float x = 8.0f;

    /* Stone-edged floating island and grassy banks. */
    DrawCubeV(
        (Vector3){x, -0.54f, 0.0f},
        (Vector3){12.2f, 0.36f, 10.2f},
        (Color){82, 89, 91, 255}
    );
    DrawCubeV(
        (Vector3){x, -0.28f, 0.0f},
        (Vector3){12.0f, 0.50f, 10.0f},
        (Color){112, 153, 105, 255}
    );

    label_offer((Vector3){x,0.085f,0},(Vector3){3.2f,0.16f,9.6f},"River","Fiume");

    /* Meandering river: triangulated surface, not a rectangular slab. */
    for (int i = 0; i < 16; ++i) {
        const float z0 = -4.8f + (float)i * 0.6f;
        const float z1 = z0 + 0.6f;

        const float s0 = sinf(z0 * 0.72f) * 0.24f;
        const float s1 = sinf(z1 * 0.72f) * 0.24f;

        const float w0 = 1.43f + 0.11f * cosf(z0 * 0.85f);
        const float w1 = 1.43f + 0.11f * cosf(z1 * 0.85f);

        const Vector3 a = {x + s0 - w0, 0.085f, z0};
        const Vector3 b = {x + s0 + w0, 0.085f, z0};
        const Vector3 c = {x + s1 - w1, 0.085f, z1};
        const Vector3 d = {x + s1 + w1, 0.085f, z1};

        const Color water = (i % 3 == 0)
            ? (Color){44, 116, 156, 255}
            : (i % 3 == 1)
                ? (Color){57, 140, 169, 255}
                : (Color){68, 151, 176, 255};

        DrawTriangle3D(a, c, b, water);
        DrawTriangle3D(b, c, d, water);

        /* Narrow shoreline strips follow the same changing banks. */
        const Vector3 al = {a.x - 0.19f, 0.092f, z0};
        const Vector3 cl = {c.x - 0.19f, 0.092f, z1};
        const Vector3 br = {b.x + 0.19f, 0.092f, z0};
        const Vector3 dr = {d.x + 0.19f, 0.092f, z1};

        const Color shore = {168, 174, 124, 255};
        DrawTriangle3D(al, cl, a, shore);
        DrawTriangle3D(a, cl, c, shore);
        DrawTriangle3D(b, d, br, shore);
        DrawTriangle3D(br, d, dr, shore);
    }

    /* Animated, staggered water reflections. */
    const float water_time = (float)GetTime();
    for (int i = 0; i < 18; ++i) {
        const float z = -4.5f + (float)i * 0.52f;
        const float center = x + sinf(z * 0.72f) * 0.24f;
        const float drift = 0.12f * sinf(water_time * 1.4f + i);
        const float start = center - 0.72f + drift;
        const float length = 0.32f + 0.18f * sinf(i * 2.1f);
        DrawLine3D(
            (Vector3){start, 0.105f, z},
            (Vector3){start + length, 0.105f, z},
            (Color){164, 214, 218, 255}
        );
    }

    /* Paths approaching the water and the tower. */
    DrawCubeV(
        (Vector3){x - 3.6f, 0.025f, 1.25f},
        (Vector3){2.75f, 0.055f, 2.0f},
        (Color){194, 177, 143, 255}
    );
    DrawCubeV(
        (Vector3){x + 3.6f, 0.025f, 1.25f},
        (Vector3){2.7f, 0.055f, 2.0f},
        (Color){187, 177, 159, 255}
    );


    /* Dedicated 2025 tower asset. */
    DrawModel(
        *tower,
        (Vector3){x + 3.75f, 0.0f, -1.5f},
        1.0f, WHITE
    );

    /* Reeds, rocks, trees and shoreline vegetation. */
    for (int i = 0; i < 4; ++i) {
        float z = -3.2f + (float)i * 2.1f;
        river_reeds(x - 1.8f, z);
        river_reeds(x + 1.7f, z + 0.5f);
    }

    village_tree(x - 4.9f, -3.25f, 0.85f);
    village_tree(x - 4.85f, 3.75f, 0.72f);
    village_tree(x + 5.0f, 3.65f, 0.77f);

    DrawSphere(
        (Vector3){x - 2.05f, 0.13f, -1.5f},
        0.34f, (Color){123, 130, 126, 255}
    );
    DrawSphere(
        (Vector3){x + 2.08f, 0.12f, 3.6f},
        0.25f, (Color){146, 144, 133, 255}
    );

    /* The 1985 Duck project replaces the old ruins in 2025.
       Before approval, both broken abutments remain visible. */
    const Color old_stone = {125, 119, 106, 255};
    const Color broken_stone = {157, 148, 128, 255};

    if (!scene->world.duck_exists) {
    for (int side = 0; side < 2; ++side) {
        const float bank_x = side == 0 ? 5.92f : 10.08f;
        const float z = -0.65f;
        label_offer((Vector3){bank_x,0.45f,z},(Vector3){1.5f,0.9f,1.5f},
                    "Bridge ruins","Resti del ponte");

        DrawCubeV(
            (Vector3){bank_x, 0.24f, z},
            (Vector3){0.96f, 0.46f, 1.25f}, old_stone
        );
        DrawCubeV(
            (Vector3){bank_x - 0.22f, 0.69f, z - 0.24f},
            (Vector3){0.39f, 0.48f, 0.48f}, broken_stone
        );
        DrawCubeV(
            (Vector3){bank_x + 0.25f, 0.53f, z + 0.28f},
            (Vector3){0.34f, 0.23f, 0.38f}, old_stone
        );

        /* Scattered masonry along each bank. */
        DrawCubeV(
            (Vector3){bank_x - 0.72f, 0.12f, z + 0.63f},
            (Vector3){0.37f, 0.20f, 0.31f}, broken_stone
        );
        DrawCubeV(
            (Vector3){bank_x + 0.54f, 0.10f, z - 0.66f},
            (Vector3){0.30f, 0.16f, 0.44f}, old_stone
        );
    }
    }

    /* Only authoritative world events materialize these objects. */
    if (scene->world.bridge_exists) {
        const float rise = (1.0f - bridge_progress) * 1.2f;
        label_offer((Vector3){x,0.65f-rise,-0.65f},(Vector3){5.15f,0.7f,1.75f},
                    "Bridge","Ponte");
        DrawCubeV(
            (Vector3){x, 0.57f - rise, -0.65f},
            (Vector3){5.15f, 0.30f, 1.75f},
            (Color){155, 108, 72, 255}
        );
        for (int i = 0; i < 5; ++i) {
            float px = x - 2.0f + (float)i;
            DrawCubeV(
                (Vector3){px, 0.96f - rise, -1.50f},
                (Vector3){0.14f, 0.76f, 0.14f},
                (Color){111, 73, 53, 255}
            );
        }
    }

    if (scene->world.duck_exists) {
        /*
         * The 1985 experimental duck survives as a commemorative
         * machine on the 2025 lawn. Its world-state remains C11-owned.
         */
        /*
         * The duck itself navigates during CROSS_RIVER.
         * After arrival it remains docked on the eastern bank.
         */
        float dx = x - 2.5f;
        const float dz = -0.65f;
        const bool running = scene->world.duck_running;
        if (running &&
            scene->location_b >= CHRONO_LOCATION_EAST_BANK) {
            dx = 10.5f;
            if (action == CHRONO_ACTION_CROSS_RIVER &&
                motion_progress >= 0.0f) {
                /* Same normalized timeline used by the passenger. */
                const float walk = fminf(fmaxf(
                    (motion_progress - 0.12f) / 0.76f,
                    0.0f), 1.0f);
                const float eased =
                    walk * walk * (3.0f - 2.0f * walk);
                float sail = fminf(fmaxf(
                    (eased - 0.22f) / 0.53f,
                    0.0f), 1.0f);
                sail = sail * sail * (3.0f - 2.0f * sail);
                dx = 5.5f + 5.0f * sail;
            }
        }
        label_offer((Vector3){dx,0.8f,dz},(Vector3){1.9f,1.6f,1.5f},"Duck","Papera");
        const Color plumage = running
            ? (Color){255, 229, 88, 255}
            : (Color){232, 184, 76, 255};
        const Color wing = running
            ? (Color){255, 244, 161, 255}
            : (Color){247, 211, 117, 255};
        const Color metal = {85, 107, 117, 255};
        const Color bill = {248, 140, 55, 255};
        const Color dark = {29, 42, 53, 255};

        /* Small museum-style plinth and two pontoon supports. */
        DrawCubeV(
            (Vector3){dx, 0.09f, dz},
            (Vector3){1.83f, 0.17f, 1.40f}, metal
        );
        DrawCubeV(
            (Vector3){dx, 0.19f, dz + 0.61f},
            (Vector3){0.92f, 0.16f, 0.08f},
            (Color){183, 160, 103, 255}
        );
        for (int side = -1; side <= 1; side += 2) {
            DrawCubeV(
                (Vector3){dx, 0.29f, dz + (float)side * 0.36f},
                (Vector3){1.30f, 0.17f, 0.21f},
                (Color){124, 143, 149, 255}
            );
        }

        /* Distinct duck silhouette: breast, raised head and tail. */
        DrawSphere((Vector3){dx, 0.76f, dz}, 0.54f, plumage);
        DrawSphere(
            (Vector3){dx + 0.30f, 1.23f, dz},
            0.32f, plumage
        );
        DrawSphere(
            (Vector3){dx - 0.48f, 0.91f, dz},
            0.24f, wing
        );
        DrawSphere(
            (Vector3){dx - 0.63f, 1.08f, dz},
            0.17f, wing
        );

        /* Both wings remain readable from the isometric camera. */
        for (int side = -1; side <= 1; side += 2) {
            float wz = dz + (float)side * 0.39f;
            DrawSphere(
                (Vector3){dx - 0.12f, 0.78f, wz},
                0.29f, wing
            );
            DrawLine3D(
                (Vector3){dx - 0.38f, 0.80f, wz},
                (Vector3){dx + 0.10f, 0.70f, wz},
                metal
            );
        }

        /* Orange beak points toward the river crossing. */
        DrawCubeV(
            (Vector3){dx + 0.66f, 1.18f, dz},
            (Vector3){0.46f, 0.13f, 0.37f}, bill
        );
        DrawCubeV(
            (Vector3){dx + 0.58f, 1.09f, dz},
            (Vector3){0.31f, 0.055f, 0.31f},
            (Color){184, 91, 40, 255}
        );

        /* High-contrast eyes on both sides of the head. */
        for (int side = -1; side <= 1; side += 2) {
            float ez = dz + (float)side * 0.255f;
            DrawSphere(
                (Vector3){dx + 0.41f, 1.34f, ez},
                0.105f, RAYWHITE
            );
            DrawSphere(
                (Vector3){dx + 0.45f, 1.34f,
                          ez + (float)side * 0.082f},
                0.055f, dark
            );
        }

        /* Visible retro-industrial fittings on the pedestal. */
        DrawCubeV(
            (Vector3){dx - 0.42f, 0.18f, dz + 0.666f},
            (Vector3){0.09f, 0.07f, 0.02f}, dark
        );
        DrawCubeV(
            (Vector3){dx + 0.42f, 0.18f, dz + 0.666f},
            (Vector3){0.09f, 0.07f, 0.02f},
            running ? LIME : dark
        );
    }

    /* Canonical 2025 locations, aligned with the physical bridge. */
    const Vector3 west_bank = {4.5f, 0.0f, 2.6f};
    const Vector3 bridge_center = {8.0f, 0.72f, -0.65f};
    const Vector3 east_bank = {11.0f, 0.0f, 2.6f};
    const Vector3 tower_approach = {11.75f, 0.0f, -0.35f};
    const Vector3 tower_interior = {11.55f, 0.0f, -1.20f};

    Vector3 player_position = west_bank;
    if (scene->location_b == CHRONO_LOCATION_BRIDGE) {
        player_position = bridge_center;
    } else if (scene->location_b == CHRONO_LOCATION_TOWER) {
        player_position = scene->tower_entered
            ? tower_interior : tower_approach;
    } else if (scene->location_b >= CHRONO_LOCATION_EAST_BANK) {
        player_position = east_bank;
    }

    const float player_x = player_position.x;
    float explorer_x = player_position.x;
    float explorer_z = player_position.z;
    float explorer_height =
        scene->location_b == CHRONO_LOCATION_BRIDGE
            ? bridge_center.y : 0.0f;
    float explorer_pitch = 0.0f;
    float explorer_yaw = 0.0f;
    float explorer_bob = 0.0f;

    if (motion_progress >= 0.0f) {
        const float t = motion_progress;
        if (action == CHRONO_ACTION_CROSS_BRIDGE ||
            action == CHRONO_ACTION_CROSS_RIVER ||
            action == CHRONO_ACTION_REACH_TOWER) {
            const float walk = fminf(
                fmaxf((t - 0.12f) / 0.76f, 0.0f), 1.0f
            );
            const float eased = walk * walk * (3.0f - 2.0f * walk);

            if (action == CHRONO_ACTION_CROSS_BRIDGE) {
                /* Approach the western bridge entrance before crossing. */
                const float approach = fminf(eased / 0.38f, 1.0f);
                const float crossing = fmaxf(
                    (eased - 0.38f) / 0.62f, 0.0f
                );
                explorer_x = west_bank.x +
                    (5.45f - west_bank.x) * approach +
                    (bridge_center.x - 5.45f) * crossing;
                explorer_z = west_bank.z +
                    (bridge_center.z - west_bank.z) * approach;
                /* Climb onto the deck during approach, not underneath it. */
                explorer_height = bridge_center.y * approach;
            } else if (action == CHRONO_ACTION_REACH_TOWER) {
                /* Finish crossing the deck, then approach the tower. */
                const float crossing = fminf(eased / 0.72f, 1.0f);
                const float approach = fmaxf(
                    (eased - 0.72f) / 0.28f, 0.0f
                );
                explorer_x = bridge_center.x +
                    (10.55f - bridge_center.x) * crossing +
                    (tower_approach.x - 10.55f) * approach;
                explorer_z = bridge_center.z +
                    (tower_approach.z - bridge_center.z) * approach;
                explorer_height =
                    bridge_center.y * (1.0f - approach);
            } else {
                /* Board, ride the duck across, then disembark. */
                float board = fminf(eased / 0.22f, 1.0f);
                float sail = (eased - 0.22f) / 0.53f;
                float disembark = (eased - 0.75f) / 0.25f;

                board = fminf(fmaxf(board, 0.0f), 1.0f);
                sail = fminf(fmaxf(sail, 0.0f), 1.0f);
                disembark =
                    fminf(fmaxf(disembark, 0.0f), 1.0f);

                sail = sail * sail * (3.0f - 2.0f * sail);
                disembark = disembark * disembark *
                    (3.0f - 2.0f * disembark);

                const float duck_x = 5.5f + 5.0f * sail;
                const float duck_z = -0.65f;

                explorer_x = west_bank.x +
                    (duck_x - west_bank.x) * board;
                explorer_z = west_bank.z +
                    (duck_z - west_bank.z) * board;
                explorer_height = 1.05f * board;

                explorer_x +=
                    (east_bank.x - explorer_x) * disembark;
                explorer_z +=
                    (east_bank.z - explorer_z) * disembark;
                explorer_height *= 1.0f - disembark;
            }

            const float facing = fminf(t / 0.12f, 1.0f);
            const float settle = fminf(
                fmaxf((t - 0.88f) / 0.12f, 0.0f), 1.0f
            );
            explorer_yaw = 90.0f * facing * (1.0f - settle);
            explorer_bob = 0.085f *
                fabsf(sinf(walk * 18.0f * PI)) * sinf(walk * PI);
        } else if (action == CHRONO_ACTION_MEASURE_RIVER) {
            /* Walk to the western bank, measure, then step back. */
            float approach = fminf(t / 0.34f, 1.0f);
            approach = approach * approach *
                (3.0f - 2.0f * approach);

            float retreat = fminf(
                fmaxf((t - 0.76f) / 0.24f, 0.0f), 1.0f
            );
            retreat = retreat * retreat *
                (3.0f - 2.0f * retreat);

            const float proximity = approach * (1.0f - retreat);
            explorer_x = player_x + 1.65f * proximity;
            explorer_yaw = 90.0f * proximity;
            explorer_bob = 0.065f *
                fabsf(sinf(t * 16.0f * PI)) *
                (1.0f - proximity);
        } else if (action == CHRONO_ACTION_ENTER_TOWER) {
            /* Approach the door, then enter the tower. */
            const Vector3 start =
                previous_location == CHRONO_LOCATION_EAST_BANK
                    ? east_bank : tower_approach;
            float approach = fminf(
                fmaxf(t / 0.50f, 0.0f), 1.0f
            );
            float enter = fminf(
                fmaxf((t - 0.50f) / 0.50f, 0.0f), 1.0f
            );
            approach = approach * approach *
                (3.0f - 2.0f * approach);
            enter = enter * enter *
                (3.0f - 2.0f * enter);
            explorer_x = start.x +
                (tower_approach.x - start.x) * approach +
                (tower_interior.x - tower_approach.x) * enter;
            explorer_z = start.z +
                (tower_approach.z - start.z) * approach +
                (tower_interior.z - tower_approach.z) * enter;
            explorer_yaw = -35.0f * sinf(t * PI);
        }
    }

    if (inspect_progress >= 0.0f &&
        inspect_progress < 1.0f) {
        inspection_pose(inspect_progress,
            (Vector3){player_x, 0, 2.6f},
            (Vector3){player_x + 1.45f, 0, -0.55f},
            &explorer_x, &explorer_z, &explorer_pitch);
    }

    /* Locomotion turns the model; inspection retains its pitch. */
    label_offer((Vector3){explorer_x,explorer_height+explorer_bob+0.9f,explorer_z},
                (Vector3){1.25f,1.8f,1.25f},"Character 2025","Personaggio 2025");
    const bool turning = fabsf(explorer_yaw) > 0.01f;
    DrawModelEx(
        *explorer,
        (Vector3){
            explorer_x, explorer_height + explorer_bob, explorer_z
        },
        turning
            ? (Vector3){0.0f, 1.0f, 0.0f}
            : (Vector3){1.0f, 0.0f, 0.0f},
        turning ? explorer_yaw : explorer_pitch,
        (Vector3){0.75f, 0.75f, 0.75f},
        WHITE
    );
}



/* Accepted actions in the 2025 scene use visible, physical props. */
static void draw_2025_action_props(
    ChronoAction action, float elapsed, const Chrono3DScene *scene
)
{
    const float t = fminf(elapsed / 2.4f, 1.0f);
    const float pulse = sinf(t * PI);
    const Color steel = {91, 112, 124, 255};
    const Color gold = {241, 196, 72, 255};
    const float west = 4.5f;

    switch (action) {
    case CHRONO_ACTION_QUESTION_PIGEON: {
        /* The witness is a pigeon, not a reliable historian. */
        const float nod = 0.11f * sinf(t * 8.0f * PI);
        const Color feathers = {145, 158, 169, 255};
        const Vector3 perch = {west + 0.55f, 0.97f, 2.0f};
        label_offer(perch,(Vector3){0.8f,0.8f,0.6f},"Pigeon","Piccione");
        DrawCubeV(
            (Vector3){perch.x, 0.64f, perch.z},
            (Vector3){0.55f, 0.22f, 0.42f}, steel
        );
        DrawSphere(perch, 0.25f, feathers);
        DrawSphere(
            (Vector3){perch.x + 0.20f, 1.17f + nod, perch.z},
            0.16f, feathers
        );
        DrawCubeV(
            (Vector3){perch.x + 0.38f, 1.13f + nod, perch.z},
            (Vector3){0.17f, 0.075f, 0.13f}, gold
        );
        DrawSphere(
            (Vector3){perch.x + 0.26f, 1.23f + nod,
                      perch.z + 0.12f},
            0.038f, BLACK
        );
        DrawSphere(
            (Vector3){perch.x - 0.12f, 0.98f, perch.z + 0.17f},
            0.14f, (Color){112, 130, 149, 255}
        );
        /* A floating question mark follows the interrogation. */
        DrawSphere(
            (Vector3){perch.x + 0.44f,
                      1.77f + 0.09f * pulse, perch.z},
            0.09f, gold
        );
        DrawSphere(
            (Vector3){perch.x + 0.44f,
                      1.52f + 0.09f * pulse, perch.z},
            0.040f, gold
        );
        break;
    }
    case CHRONO_ACTION_THROW_STONE: {
        /* A small stone arcs from the west bank into the river. */
        const float flight = fminf(t / 0.62f, 1.0f);
        const float arc = 0.90f * sinf(flight * PI);
        const Vector3 stone = {
            5.00f + 2.85f * flight,
            0.16f + arc,
            1.65f
        };
        if (t < 0.62f) {
            label_offer(stone,(Vector3){0.3f,0.3f,0.3f},"Stone","Sasso");
            DrawSphere(
                stone, 0.105f,
                (Color){125, 132, 139, 255}
            );
        } else {
            for (int i = 0; i < 3; ++i) {
                const float ripple = (t - 0.62f) * 2.0f
                    - (float)i * 0.15f;
                if (ripple > 0.0f) {
                    DrawCircle3D(
                        (Vector3){7.85f, 0.12f, 1.65f},
                        0.15f + ripple,
                        (Vector3){1.0f, 0.0f, 0.0f},
                        90.0f,
                        (Color){190, 231, 239, 255}
                    );
                }
            }
        }
        break;
    }
    case CHRONO_ACTION_KNOCK_TOWER: {
        /* Three insistent knocks on the tower's old door. */
        const float knock = fmaxf(0.0f, sinf(t * 6.0f * PI));
        const Vector3 door = {11.70f, 1.05f, -0.48f};
        label_offer(door,(Vector3){1.0f,1.9f,0.3f},"Tower door","Porta torre");
        DrawSphere(
            (Vector3){door.x, door.y + 0.36f,
                      door.z + 0.16f + 0.20f * knock},
            0.13f, gold
        );
        DrawCylinder(
            (Vector3){door.x, door.y + 0.20f,
                      door.z + 0.09f},
            0.035f, 0.035f, 0.22f, 10, steel
        );
        for (int i = 0; i < 3; ++i) {
            const float wave = t * 3.0f - (float)i * 0.55f;
            if (wave > 0.0f && wave < 1.0f) {
                DrawSphereWires(
                    (Vector3){door.x, door.y + 0.36f, door.z},
                    0.15f + wave * 0.48f, 8, 12,
                    (Color){255, 208, 110, 255}
                );
            }
        }
        break;
    }
    case CHRONO_ACTION_IDENTIFY_DEFECT: {
        /* Defective stone: magnifier and highlighted crack. */
        const Vector3 center = {5.9f, 0.48f, -0.65f};
        const Vector3 observer = {4.5f, 1.65f, 2.6f};
        DrawSphereWires(
            observer, 0.43f + 0.16f * pulse,
            10, 16, gold
        );
        DrawLine3D(observer, center, gold);
        DrawLine3D(center,
            (Vector3){6.20f, 0.67f, -0.91f}, RED);
        DrawLine3D(
            (Vector3){6.20f, 0.67f, -0.91f},
            (Vector3){6.32f, 0.40f, -1.04f}, RED);
        DrawCircle3D(
            (Vector3){6.0f, 1.28f + 0.19f * pulse, -0.72f},
            0.38f, (Vector3){1, 0, 0}, 75.0f, gold);
        break;
    }
    case CHRONO_ACTION_MEASURE_RIVER: {
        /* Handheld laser meter aimed across the river. */
        /* Player B stands at X=4.5, Z=2.6 on the west bank. */
        const float measurement_z = 2.6f;
        const float river_center =
            8.0f + sinf(measurement_z * 0.72f) * 0.24f;
        const float river_half_width =
            1.43f + 0.11f * cosf(measurement_z * 0.85f);

        const Vector3 meter = {6.34f, 1.20f, measurement_z};
        const Vector3 target = {
            river_center + river_half_width + 0.20f,
            meter.y,
            measurement_z
        };
        const bool measuring = t >= 0.40f && t <= 0.67f;
        const bool holding_meter = t >= 0.34f && t <= 0.76f;

        /* The instrument appears only after reaching the bank. */
        if (!holding_meter) break;
        label_offer(meter,(Vector3){0.5f,0.4f,0.4f},"River meter","Misuratore del fiume");

        /* Dark handheld instrument and illuminated display. */
        DrawCubeV(
            meter,
            (Vector3){0.34f, 0.19f, 0.16f},
            (Color){39, 48, 56, 255}
        );
        DrawCubeV(
            (Vector3){meter.x, meter.y + 0.105f, meter.z},
            (Vector3){0.19f, 0.018f, 0.11f},
            measuring
                ? (Color){103, 238, 169, 255}
                : (Color){58, 104, 91, 255}
        );

        /* Brief, thin measurement beam: instrument to far bank. */
        if (measuring) {
            const Vector3 emitter = {
                meter.x + 0.18f, meter.y, meter.z
            };
            DrawLine3D(
                emitter, target,
                (Color){255, 79, 66, 220}
            );
            DrawSphere(
                target, 0.055f,
                (Color){255, 100, 75, 255}
            );
        }

        /* Display confirms the measurement without giving a hint. */
        if (t > 0.67f) {
            DrawCubeV(
                (Vector3){meter.x, meter.y + 0.105f, meter.z},
                (Vector3){0.19f, 0.018f, 0.11f},
                (Color){103, 238, 169, 255}
            );
        }
        break;
    }
    case CHRONO_ACTION_INSPECT_DUCK:
    case CHRONO_ACTION_PREPARE_DUCK: {
        if (!scene->world.duck_exists) break;

        /* Side-mounted service bay on the near pontoon support. */
        const float dx = 5.5f;
        const float dz = -0.65f;
        const float side_z = dz + 0.75f;
        label_offer((Vector3){dx-0.34f,0.43f,side_z},(Vector3){0.6f,0.5f,0.35f},
                    "Duck control hatch","Sportello di controllo Papera");
        const float progress = fminf(fmaxf(
            (t - 0.18f) / 0.62f, 0.0f), 1.0f);
        const float ease = progress * progress *
                           (3.0f - 2.0f * progress);
        const Color housing = {55, 70, 78, 255};
        const Color latch = {174, 183, 186, 255};
        const Color locked = {216, 102, 65, 255};
        const Color unlocked = {83, 217, 139, 255};

        /* Service housing physically attached to the pedestal. */
        DrawCubeV(
            (Vector3){dx - 0.34f, 0.38f, side_z},
            (Vector3){0.47f, 0.36f, 0.13f}, housing
        );

        if (action == CHRONO_ACTION_INSPECT_DUCK) {
            /* Open the hinged cover; reveal the safety-lock pin. */
            const float opening = sinf(progress * PI);
            DrawCubeV(
                (Vector3){
                    dx - 0.34f,
                    0.38f + 0.26f * opening,
                    side_z + 0.09f * opening
                },
                (Vector3){0.49f, 0.055f, 0.17f},
                latch
            );
            DrawSphere(
                (Vector3){
                    dx - 0.34f, 0.40f,
                    side_z + 0.085f
                },
                0.075f, locked
            );
            DrawLine3D(
                (Vector3){dx - 0.54f, 0.41f, side_z},
                (Vector3){
                    dx - 0.54f,
                    0.41f + 0.26f * opening,
                    side_z + 0.09f * opening
                },
                latch
            );
        } else {
            /* Release the lock using a captive side lever. */
            const float handle_x = dx - 0.34f + 0.15f * ease;
            DrawCubeV(
                (Vector3){dx - 0.34f, 0.43f, side_z + 0.10f},
                (Vector3){0.30f, 0.055f, 0.07f}, latch
            );
            DrawCubeV(
                (Vector3){handle_x, 0.47f, side_z + 0.15f},
                (Vector3){0.11f, 0.13f, 0.09f}, gold
            );
            DrawSphere(
                (Vector3){dx - 0.34f, 0.33f, side_z + 0.09f},
                0.068f, progress > 0.72f ? unlocked : locked
            );

            /* Both pontoon retaining braces extend in place. */
            for (int side = -1; side <= 1; side += 2) {
                const float pontoon_z = dz + (float)side * 0.36f;
                DrawCubeV(
                    (Vector3){
                        dx + 0.41f + 0.17f * ease,
                        0.30f, pontoon_z
                    },
                    (Vector3){
                        0.13f + 0.19f * ease,
                        0.09f, 0.12f
                    },
                    latch
                );
            }
        }
        break;
    }
    case CHRONO_ACTION_START_DUCK: {
        if (!scene->world.duck_exists) break;

        /* Starter is fixed to the duck's near-side service panel. */
        const float dx = 5.5f;
        const float dz = -0.65f;
        const float panel_z = dz + 0.75f;
        label_offer((Vector3){dx+0.30f,0.4f,panel_z},(Vector3){0.5f,0.4f,0.3f},
                    "Duck control panel","Pannello Papera");
        const float activation = fminf(fmaxf(
            (t - 0.18f) / 0.24f, 0.0f), 1.0f);
        const float spin = fminf(fmaxf(
            (t - 0.40f) / 0.28f, 0.0f), 1.0f);
        const float angle = t * (4.0f + spin * 42.0f);
        const Color casing = {53, 67, 77, 255};
        const Color indicator = spin > 0.20f
            ? (Color){97, 241, 139, 255}
            : (Color){178, 74, 57, 255};

        DrawCubeV(
            (Vector3){dx + 0.30f, 0.40f, panel_z},
            (Vector3){0.36f, 0.29f, 0.12f}, casing
        );

        /* The captive starter handle is pushed down. */
        DrawCubeV(
            (Vector3){
                dx + 0.23f,
                0.62f - 0.13f * activation,
                panel_z + 0.075f
            },
            (Vector3){0.09f, 0.21f, 0.08f}, steel
        );
        DrawSphere(
            (Vector3){
                dx + 0.23f,
                0.73f - 0.13f * activation,
                panel_z + 0.075f
            },
            0.10f, gold
        );
        DrawSphere(
            (Vector3){dx + 0.40f, 0.45f, panel_z + 0.075f},
            0.065f, indicator
        );

        /* Stern-mounted propeller accelerates after ignition. */
        const Vector3 hub = {dx - 0.96f, 0.42f, dz};
        DrawCylinderEx(
            (Vector3){dx - 0.72f, 0.42f, dz},
            hub, 0.075f, 0.075f, 10, casing
        );
        DrawSphere(hub, 0.095f, steel);
        for (int blade = 0; blade < 3; ++blade) {
            const float a = angle + (float)blade * 2.0f * PI / 3.0f;
            DrawLine3D(
                hub,
                (Vector3){
                    hub.x,
                    hub.y + 0.29f * cosf(a),
                    hub.z + 0.29f * sinf(a)
                },
                (Color){212, 225, 229, 255}
            );
            DrawSphere(
                (Vector3){
                    hub.x,
                    hub.y + 0.29f * cosf(a),
                    hub.z + 0.29f * sinf(a)
                },
                0.055f, steel
            );
        }
        break;
    }
    case CHRONO_ACTION_ENTER_TOWER: {
        /* The tower's entrance opens as the explorer approaches. */
        const float open = sinf(t * PI);
        label_offer((Vector3){11.70f+0.48f*open,0.93f,-0.62f},
                    (Vector3){0.9f,1.85f,0.25f},"Tower door","Porta torre");
        DrawCubeV(
            (Vector3){11.70f + 0.48f * open, 0.93f, -0.62f},
            (Vector3){0.90f, 1.85f, 0.14f},
            (Color){118, 82, 56, 255});
        DrawSphere(
            (Vector3){12.02f + 0.48f * open, 1.00f, -0.48f},
            0.075f, gold);
        break;
    }
    case CHRONO_ACTION_RECOVER_CAPSULE: {
        /* A metal capsule rises from a protective container. */
        const float lift = fminf(
            fmaxf((t - 0.20f) / 0.65f, 0.0f), 1.0f);
        DrawCubeV(
            (Vector3){11.55f, 0.32f, -0.78f},
            (Vector3){0.86f, 0.48f, 0.76f}, steel);
        label_offer((Vector3){11.55f,0.8f+lift*1.2f,-0.78f},
                    (Vector3){0.55f,0.75f,0.55f},"Time capsule","Capsula temporale");
        DrawCylinder(
            (Vector3){11.55f, 0.66f + lift * 1.20f, -0.78f},
            0.20f, 0.20f, 0.58f, 16, gold);
        DrawSphere(
            (Vector3){11.55f, 0.98f + lift * 1.20f, -0.78f},
            0.20f, gold);
        break;
    }
    case CHRONO_ACTION_CROSS_BRIDGE:
    case CHRONO_ACTION_CROSS_RIVER:
    case CHRONO_ACTION_REACH_TOWER:
        /* Locomotion is rendered by the explorer model. */
        (void)west;
        break;
    default:
        break;
    }
}

/* Per-vertex normals provide simple, consistent directional lighting. */
#ifdef __EMSCRIPTEN__
static const char *diorama_vertex_shader =
    "#version 100\n"
    "attribute vec3 vertexPosition;\n"
    "attribute vec2 vertexTexCoord;\n"
    "attribute vec3 vertexNormal;\n"
    "attribute vec4 vertexColor;\n"
    "uniform mat4 mvp;\n"
    "varying vec3 fragNormal;\n"
    "varying vec2 fragUV;\n"
    "varying vec4 fragColor;\n"
    "void main() {\n"
    "    fragNormal = vertexNormal;\n"
    "    fragUV = vertexTexCoord;\n"
    "    fragColor = vertexColor;\n"
    "    gl_Position = mvp * vec4(vertexPosition, 1.0);\n"
    "}\n";

static const char *diorama_fragment_shader =
    "#version 100\nprecision mediump float;\n"
    "varying vec3 fragNormal;\n"
    "varying vec4 fragColor;\n"
    "varying vec2 fragUV;\n"
    "uniform vec4 colDiffuse;\n"
    "uniform sampler2D texture0;\n"
    "void main() {\n"
    "    vec3 normal = normalize(fragNormal);\n"
    "    vec3 sun = normalize(vec3(-0.55, 0.88, 0.48));\n"
    "    float diffuse = max(dot(normal, sun), 0.0);\n"
    "    float illumination = 0.50 + 0.50 * diffuse;\n"
    "    vec3 sunlight = mix(vec3(0.92, 0.95, 1.0), vec3(1.0, 0.98, 0.92), diffuse);\n"
    "    vec4 albedo = fragColor * colDiffuse * texture2D(texture0, fragUV);\n"
    "    gl_FragColor = vec4(albedo.rgb * illumination * sunlight, albedo.a);\n"
    "}\n";

#else
static const char *diorama_vertex_shader =
    "#version 330\n"
    "in vec3 vertexPosition;\n"
    "in vec2 vertexTexCoord;\n"
    "in vec3 vertexNormal;\n"
    "in vec4 vertexColor;\n"
    "uniform mat4 mvp;\n"
    "out vec3 fragNormal;\n"
    "out vec2 fragUV;\n"
    "out vec4 fragColor;\n"
    "void main() {\n"
    "    fragNormal = vertexNormal;\n"
    "    fragUV = vertexTexCoord;\n"
    "    fragColor = vertexColor;\n"
    "    gl_Position = mvp * vec4(vertexPosition, 1.0);\n"
    "}\n";

static const char *diorama_fragment_shader =
    "#version 330\n"
    "in vec3 fragNormal;\n"
    "in vec4 fragColor;\n"
    "in vec2 fragUV;\n"
    "uniform vec4 colDiffuse;\n"
    "uniform sampler2D texture0;\n"
    "out vec4 finalColor;\n"
    "void main() {\n"
    "    vec3 normal = normalize(fragNormal);\n"
    "    vec3 sun = normalize(vec3(-0.55, 0.88, 0.48));\n"
    "    float diffuse = max(dot(normal, sun), 0.0);\n"
    "    float illumination = 0.50 + 0.50 * diffuse;\n"
    "    vec3 sunlight = mix(vec3(0.92, 0.95, 1.0), vec3(1.0, 0.98, 0.92), diffuse);\n"
    "    vec4 albedo = fragColor * colDiffuse * texture(texture0, fragUV);\n"
    "    finalColor = vec4(albedo.rgb * illumination * sunlight, albedo.a);\n"
    "}\n";

#endif

static void apply_diorama_lighting(Model *model, Shader shader)
{
    for (int i = 0; i < model->materialCount; ++i)
        model->materials[i].shader = shader;
}

/* Mission 002 borrows the approved miniature language and GPU resources.
 * Only C11 state is read here; visual props never advance the mission. */
typedef struct {
    Model *municipality, *archive, *clerk, *tower, *explorer, *oak, *bush;
    Shader lighting;
    bool lit;
} M002DioramaAssets;


static void m002_diorama(const ChronoM002Session *session, bool en, Font font, bool overlay, void *ctx)
{
    const ChronoM002State *s = &session->state;
    const bool playing = session->animation_elapsed < 2.4f;
    const float elapsed = session->animation_elapsed;
    const ChronoM002Action action = session->animation_action;
    M002DioramaAssets *a = ctx;
    Camera3D camera = chrono_diorama_camera();
    for (int panel=0; panel<2; ++panel) {
        float x = panel ? 8 : -8;
        if (overlay) continue;
        BeginMode3D(camera);
        const double half_height = camera.fovy / 2.0;
        rlSetMatrixProjection(MatrixOrtho(
            -half_height * 1280.0 / 720.0, half_height * 1280.0 / 720.0,
            -half_height, half_height, 0.01, 1000.0));
        if (a->lit) BeginShaderMode(a->lighting);
        if (!panel) {
            float cx = s->archive_consulted ? -5.5f : -10.5f;
            float bob = 0, yaw = 0;
            if (playing && session->animation_player == CHRONO_PLAYER_A) {
                if (action == CHRONO_M002_CONSULT_ARCHIVE)
                    archive_walk_pose(elapsed, -10.5f, -5.5f, &cx, &bob, &yaw);
                else if (action == CHRONO_M002_IDENTIFY_DESIGN)
                    draw_plan_pages(elapsed, cx);
                else if (action == CHRONO_M002_RECORD_ORIGIN ||
                         action == CHRONO_M002_APPROVE_PRODUCTION)
                    draw_1985_action_props(CHRONO_ACTION_APPROVE_BRIDGE, elapsed, cx);
                else if (action == CHRONO_M002_VERIFY_DOCUMENTATION)
                    draw_1985_action_props(CHRONO_ACTION_VERIFY_PLAN, elapsed, cx);
            }
            diorama_1985(a->municipality,a->archive,a->clerk,a->oak,a->bush,
                         cx,bob,yaw);
            /* Archive desk, design sheets and registered provenance seal. */
            label_offer((Vector3){-5.3f,0.6f,2},(Vector3){1.7f,1.2f,0.8f},"Archive desk","Scrivania archivio");
            if(s->design_identified&&!s->design_destroyed)
                label_offer((Vector3){-5.3f,1.23f,2},(Vector3){1.4f,0.15f,0.7f},"Design","Progetto");
            if(s->origin_recorded)
                label_offer((Vector3){-4.8f,1.28f,2},(Vector3){0.3f,0.2f,0.3f},"Provenance seal","Sigillo di origine");
            DrawCube((Vector3){-5.3f,0.6f,2},1.7f,1.2f,0.8f,(Color){126,82,48,255});
            if (s->design_identified && !s->design_destroyed)
                DrawCube((Vector3){-5.3f,1.23f,2},1.4f,0.04f,0.7f,
                         s->production_approved ? (Color){112,156,106,255} : (Color){202,221,224,255});
            if (s->origin_recorded)
                DrawCylinder((Vector3){-4.8f,1.28f,2},0.12f,0.12f,0.08f,8,GOLD);
        } else {
            DrawCube((Vector3){x,-0.52f,0},12.2f,0.36f,10.2f,(Color){82,89,91,255});
            DrawCube((Vector3){x,-0.28f,0},12,0.5f,10,(Color){112,153,105,255});
            DrawCube((Vector3){x,0.02f,1.25f},9.7f,0.06f,3.3f,(Color){187,177,159,255});
            DrawModel(*a->tower,(Vector3){x+3.75f,0,-1.5f},1,WHITE);
            village_tree(x-4.9f,-3.25f,0.85f);
            village_tree(x+5,3.65f,0.77f);
            village_lamp(x-4.35f,0.9f);
            float ex = x-2.6f, ez = 1.05f, pitch = 0;
            if (playing && session->animation_player == CHRONO_PLAYER_B &&
                action != CHRONO_M002_WAIT) {
                /* Stand beside the borrowed module, or in front of the socket.
                 * Retarget M001 inspection; retain every timing and bend key. */
                Vector3 target = action == CHRONO_M002_BORROW_MODULE
                    ? (Vector3){x-1.6f,0,2.4f}
                    : (Vector3){x,0,3.0f};
                inspection_pose(elapsed / 2.4f,
                    (Vector3){x-2.6f,0,1.05f}, target, &ex,&ez,&pitch);
            }
            label_offer((Vector3){ex,0.9f,ez},(Vector3){1.25f,1.8f,1.25f},
                        "Character 2025","Personaggio 2025");
            DrawModelEx(*a->explorer,(Vector3){ex,0,ez},
                        (Vector3){1,0,0},pitch,(Vector3){0.75f,0.75f,0.75f},WHITE);
            /* Cronophone: brass chassis, twin acoustic horns, glass core,
             * and an exposed module socket that closes only after install. */
            label_offer((Vector3){x,1.4f,1.7f},(Vector3){2.8f,2.8f,1.7f},"Cronophone","Cronofono");
            Color brass = {165,133,76,255}, iron = {48,55,59,255};
            Color core = s->cronophone_active ? (Color){102,235,213,255} : (Color){63,88,103,255};
            DrawCube((Vector3){x,0.18f,1.7f},2.4f,0.36f,1.6f,iron);
            DrawCube((Vector3){x,1.2f,1.7f},1.5f,1.8f,1.1f,brass);
            DrawCylinder((Vector3){x,2.25f,1.7f},0.5f,0.5f,0.6f,16,core);
            DrawCylinder((Vector3){x,2.6f,1.7f},0.6f,0.6f,0.12f,16,brass);
            for (int side=-1; side<=1; side+=2)
                DrawCylinderEx((Vector3){x+side*0.65f,2.1f,1.7f},
                    (Vector3){x+side*1.25f,2.8f,1.7f},0.12f,0.5f,12,brass);
            DrawCube((Vector3){x,1.15f,2.28f},0.85f,0.65f,0.08f,iron);
            if (s->module_borrowed) {
                Vector3 module = s->module_installed ? (Vector3){x,1.15f,2.37f} : (Vector3){x-1.6f,0.5f,2.4f};
                label_offer(module,(Vector3){0.8f,0.55f,0.4f},"Module","Modulo");
                DrawCube(module,0.7f,0.48f,0.3f,s->debt_open ? ORANGE : SKYBLUE);
                DrawCube((Vector3){module.x,module.y,module.z+0.17f},0.42f,0.12f,0.05f,core);
            }
            if (s->cronophone_active)
                for (int i=0;i<3;++i)
                    DrawSphereWires((Vector3){x,2.25f,1.7f},0.7f+i*0.23f,8,16,Fade(core,0.6f-i*0.15f));
        }
        if (a->lit) EndShaderMode();
        EndMode3D();
    }
    if (!overlay) return;
    if (playing && action == CHRONO_M002_WAIT) {
        const int panel = session->animation_player == CHRONO_PLAYER_B;
        const float cx = panel ? 5.4f : s->archive_consulted ? -5.5f : -10.5f;
        Vector3 above = {cx, 2.0f + 0.12f * sinf(elapsed / 2.4f * 3.0f * PI), 1.05f};
        Vector2 pos = GetWorldToScreenEx(above, camera, 1280, 720);
        draw_wait_bubble(font, pos);
    }
    draw_sensitive_label(camera);
    draw_building_label(camera,(Vector3){-10.5f,4.2f,-1.4f},en?"Town hall":"Municipio");
    draw_building_label(camera,(Vector3){-5.5f,3.6f,-1.4f},en?"Archive / Design":"Archivio / Progetto");
    draw_building_label(camera,(Vector3){11.75f,5.4f,-1.5f},en?"Research tower":"Torre di ricerca");
    draw_building_label(camera,(Vector3){8,3.1f,1.7f},en?"Cronophone":"Cronofono");
    DrawTextEx(font,en ? "1985 - Character A" : "1985 - Personaggio A",
               (Vector2){65,95},20,0.4f,(Color){246,218,159,255});
    DrawTextEx(font,en ? "2025 - Character B" : "2025 - Personaggio B",
               (Vector2){805,95},20,0.4f,(Color){158,220,246,255});
}

/* Mission 003 signs use the loaded font in the final HUD viewport. */

static void m003_diorama(const ChronoM003Session *session, bool en, Font font, bool overlay, void *ctx)
{
    const ChronoM003State *s = &session->state;
    const bool playing = session->animation_elapsed < 2.4f;
    const float elapsed = session->animation_elapsed;
    const ChronoM003Action action = session->animation_action;
    M002DioramaAssets *a = ctx;
    Camera3D camera = chrono_diorama_camera();
    for (int panel=0; panel<2; ++panel) {
        float x = panel ? 8 : -8;
        if (overlay) continue;
        BeginMode3D(camera);
        const double half_height = camera.fovy / 2.0;
        rlSetMatrixProjection(MatrixOrtho(
            -half_height * 1280.0 / 720.0, half_height * 1280.0 / 720.0,
            -half_height, half_height, 0.01, 1000.0));
        if (a->lit) BeginShaderMode(a->lighting);
        if (!panel) {
            float cx = s->equipment_inspected ? -5.5f : -10.5f;
            float bob=0, yaw=0;
            if (playing && session->animation_player==CHRONO_PLAYER_A) {
                if (action==CHRONO_M003_INSPECT_EQUIPMENT)
                    archive_walk_pose(elapsed,-10.5f,-5.5f,&cx,&bob,&yaw);
                else if (action==CHRONO_M003_ARCHIVE_TESTIMONY)
                    draw_plan_pages(elapsed,cx);
                else if (action!=CHRONO_M003_WAIT)
                    draw_1985_action_props(CHRONO_ACTION_VERIFY_PLAN,elapsed,cx);
            }
            diorama_1985(a->municipality,a->archive,a->clerk,a->oak,a->bush,cx,bob,yaw);
        } else {
            DrawCube((Vector3){x,-0.52f,0},12.2f,0.36f,10.2f,(Color){82,89,91,255});
            DrawCube((Vector3){x,-0.28f,0},12,0.5f,10,(Color){112,153,105,255});
            DrawModel(*a->tower,(Vector3){x+3.75f,0,-1.5f},1,WHITE);
            village_tree(x-4.9f,-3.25f,0.85f);
            float ex=x-2.6f, ez=1.05f, pitch=0;
            if (playing && session->animation_player==CHRONO_PLAYER_B && action!=CHRONO_M003_WAIT)
                inspection_pose(elapsed/2.4f,(Vector3){ex,0,ez},(Vector3){x,0,3},&ex,&ez,&pitch);
            label_offer((Vector3){ex,0.9f,ez},(Vector3){1.25f,1.8f,1.25f},
                        "Character 2025","Personaggio 2025");
            DrawModelEx(*a->explorer,(Vector3){ex,0,ez},(Vector3){1,0,0},pitch,(Vector3){0.75f,0.75f,0.75f},WHITE);
        }
        /* Public test rig / future record desk. Colors reflect confirmed engine flags. */
        DrawCube((Vector3){x,0.6f,1.7f},2.4f,1.2f,1.4f,(Color){126,82,48,255});
        if (!panel) {
            Color circuit=s->demonstration_cancelled?GRAY:s->people_safe?GREEN:s->safety_pending?GOLD:ORANGE;
            label_offer((Vector3){x,1.25f,1.7f},(Vector3){2.4f,2.5f,1.4f},
                        "Test equipment","Impianto di prova");
            DrawCylinder((Vector3){x,1.2f,1.7f},0.45f,0.45f,1.2f,16,circuit);
            DrawCylinderEx((Vector3){x-0.8f,2.1f,1.7f},(Vector3){x+0.8f,2.1f,1.7f},0.07f,0.07f,8,circuit);
            if (s->demonstration_secured) {
                DrawCube((Vector3){x,0.7f,3.0f},3.4f,0.15f,0.15f,GOLD);
                DrawCube((Vector3){x+1,1.3f,1.7f},0.3f,0.2f,0.4f,SKYBLUE);
            }
            /* Witness moves outside the barrier only after the accepted intervention. */
            label_offer((Vector3){x+2.3f,0.8f,s->demonstration_secured?3.5f:1.7f},
                        (Vector3){1.1f,1.6f,1.1f},"Witness","Testimone");
            DrawModelEx(*a->clerk,(Vector3){x+2.3f,0,s->demonstration_secured?3.5f:1.7f},(Vector3){0,1,0},0,(Vector3){0.65f,0.65f,0.65f},WHITE);
            if (s->demonstration_certified) DrawSphere((Vector3){x+1,1.5f,1.7f},0.15f,GREEN);
        } else if (s->testimony_available) {
            label_offer((Vector3){x,1.24f,1.7f},(Vector3){1.7f,0.3f,1.0f},"Testimony record","Registro testimonianza");
            DrawCube((Vector3){x,1.24f,1.7f},1.6f,0.12f,0.9f,s->record_checked?GREEN:RAYWHITE);
            if (s->provenance_validated) DrawCylinder((Vector3){x+0.5f,1.32f,1.7f},0.14f,0.14f,0.1f,8,GOLD);
        }
        if (s->warning_transmitted) {
            label_offer((Vector3){x-1.6f,1.6f,1.7f},(Vector3){0.75f,0.5f,0.3f},"Warning message","Avvertimento");
            Color message=(!panel && s->warning_received)?GREEN:SKYBLUE;
            DrawCube((Vector3){x-1.6f,1.6f,1.7f},0.65f,0.4f,0.15f,message);
            if (playing && (action==CHRONO_M003_TRANSMIT_WARNING || action==CHRONO_M003_RECEIVE_WARNING))
                DrawSphereWires((Vector3){x-1.6f,1.6f,1.7f},0.4f+elapsed*0.3f,8,16,message);
        }
        if (a->lit) EndShaderMode();
        EndMode3D();
    }
    if (!overlay) return;
    if (playing && action == CHRONO_M003_WAIT) {
        const int panel = session->animation_player == CHRONO_PLAYER_B;
        const float cx = panel ? 5.4f : s->equipment_inspected ? -5.5f : -10.5f;
        Vector3 above = {cx, 2.0f + 0.12f * sinf(elapsed / 2.4f * 3.0f * PI), 1.05f};
        Vector2 pos = GetWorldToScreenEx(above, camera, 1280, 720);
        draw_wait_bubble(font, pos);
    }
    draw_sensitive_label(camera);
    draw_building_label(camera,(Vector3){-10.5f,4.2f,-1.4f},en?"Town hall":"Municipio");
    draw_building_label(camera,(Vector3){-5.5f,3.6f,-1.4f},en?"Archive":"Archivio");
    draw_building_label(camera,(Vector3){11.75f,5.4f,-1.5f},en?"Research tower":"Torre di ricerca");
    draw_building_label(camera,(Vector3){8,3.1f,1.7f},en?"Record / warning source":"Registro / fonte avvertimento");
    DrawTextEx(font,en ? "1985 - Character A" : "1985 - Personaggio A",
               (Vector2){65,95},20,0.4f,(Color){246,218,159,255});
    DrawTextEx(font,en ? "2025 - Character B" : "2025 - Personaggio B",
               (Vector2){805,95},20,0.4f,(Color){158,220,246,255});
}

/* Wall-clock frame samples: includes swap, event polling and the 60 FPS wait.
 * Bounded batches, split on resize; deliberately not GPU timing. */
#define FRAME_SAMPLES 600
static void m005_diorama(const ChronoM005Session *session, bool en, Font font, bool overlay, void *ctx)
{
    const ChronoM005State *s = &session->state;
    const bool playing = session->animation_elapsed < 2.4f;
    const float elapsed = session->animation_elapsed;
    const ChronoM005Action action = session->animation_action;
    M002DioramaAssets *a = ctx;
    Camera3D camera = chrono_diorama_camera();
    for (int panel=0; panel<2; ++panel) {
        float x = panel ? 8 : -8;
        if (overlay) continue;
        BeginMode3D(camera);
        const double half_height = camera.fovy / 2.0;
        rlSetMatrixProjection(MatrixOrtho(
            -half_height * 1280.0 / 720.0, half_height * 1280.0 / 720.0,
            -half_height, half_height, 0.01, 1000.0));
        if (a->lit) BeginShaderMode(a->lighting);
        if (!panel) {
            float cx = s->clock_inspected ? -5.5f : -10.5f;
            float bob=0, yaw=0;
            if (playing && session->animation_player==CHRONO_PLAYER_A) {
                if (action==CHRONO_M005_INSPECT_CLOCK)
                    archive_walk_pose(elapsed,-10.5f,-5.5f,&cx,&bob,&yaw);
                else if (action==CHRONO_M005_PRESERVE_EVIDENCE)
                    draw_plan_pages(elapsed,cx);
                else if (action!=CHRONO_M005_WAIT)
                    draw_1985_action_props(CHRONO_ACTION_VERIFY_PLAN,elapsed,cx);
            }
            diorama_1985(a->municipality,a->archive,a->clerk,a->oak,a->bush,cx,bob,yaw);
        } else {
            DrawCube((Vector3){x,-0.52f,0},12.2f,0.36f,10.2f,(Color){82,89,91,255});
            DrawCube((Vector3){x,-0.28f,0},12,0.5f,10,(Color){112,153,105,255});
            DrawModel(*a->tower,(Vector3){x+3.75f,0,-1.5f},1,WHITE);
            village_tree(x-4.9f,-3.25f,0.85f);
            float ex=x-2.6f, ez=1.05f, pitch=0;
            if (playing && session->animation_player==CHRONO_PLAYER_B && action!=CHRONO_M005_WAIT)
                inspection_pose(elapsed/2.4f,(Vector3){ex,0,ez},(Vector3){x,0,3},&ex,&ez,&pitch);
            label_offer((Vector3){ex,0.9f,ez},(Vector3){1.25f,1.8f,1.25f},
                        "Character 2025","Personaggio 2025");
            DrawModelEx(*a->explorer,(Vector3){ex,0,ez},(Vector3){1,0,0},pitch,(Vector3){0.75f,0.75f,0.75f},WHITE);
        }
        DrawCube((Vector3){x,0.6f,1.7f},2.4f,1.2f,1.4f,BROWN);
        if (!panel) {
            label_offer((Vector3){x,2,1.65f},(Vector3){1.8f,1.8f,0.5f},"Clock","Orologio");
            if(s->independent_evidence_preserved)
                label_offer((Vector3){x+1.5f,1.4f,1.7f},(Vector3){0.9f,0.3f,0.8f},"Independent evidence","Prova indipendente");
            DrawCylinderEx((Vector3){x,2,1.5f},(Vector3){x,2,1.8f},0.85f,0.85f,32,RAYWHITE);
            DrawCylinderEx((Vector3){x,2,1.85f},(Vector3){x+0.5f,2.4f,1.85f},0.04f,0.04f,8,RED);
            if(s->independent_evidence_preserved) DrawCube((Vector3){x+1.5f,1.4f,1.7f},0.8f,0.12f,0.7f,GOLD);
        } else {
            label_offer((Vector3){x,1.3f,1.7f},(Vector3){1.7f,0.3f,1.0f},"Evidence archive","Archivio prove");
            label_offer((Vector3){x-1,2,1.7f},(Vector3){0.6f,0.6f,0.6f},"Signal","Segnale");
            label_offer((Vector3){x+1,2,1.7f},(Vector3){0.6f,0.6f,0.6f},"Response","Risposta");
            DrawCube((Vector3){x,1.3f,1.7f},1.6f,0.12f,0.9f,s->independent_evidence_available?GOLD:GRAY);
            DrawSphere((Vector3){x-1,2,1.7f},0.25f,s->real_order_reconstructed?GREEN:ORANGE);
            DrawSphere((Vector3){x+1,2,1.7f},0.25f,s->chronology_validated?GREEN:ORANGE);
        }
        if (panel && s->independent_evidence_available) {
            DrawCylinderEx((Vector3){x-1,2,1.7f},(Vector3){x+1,2,1.7f},0.04f,0.04f,8,SKYBLUE);
            DrawCylinderEx((Vector3){x+0.6f,2,1.7f},(Vector3){x+1,2,1.7f},0.18f,0,8,SKYBLUE);
            if(playing && session->causal_animation)
                DrawSphere((Vector3){x-1+2*elapsed/2.4f,2,1.7f},0.13f,GOLD);
        }
        if (a->lit) EndShaderMode();
        EndMode3D();
    }
    if (!overlay) return;
    if (playing && action == CHRONO_M005_WAIT) {
        const int panel = session->animation_player == CHRONO_PLAYER_B;
        const float cx = panel ? 5.4f : s->clock_inspected ? -5.5f : -10.5f;
        Vector3 above = {cx, 2.0f + 0.12f * sinf(elapsed / 2.4f * 3.0f * PI), 1.05f};
        Vector2 pos = GetWorldToScreenEx(above, camera, 1280, 720);
        draw_wait_bubble(font, pos);
    }
    draw_sensitive_label(camera);
    draw_building_label(camera,(Vector3){-8,3.8f,1.7f},en?"Clock: -60 seconds":"Orologio: -60 secondi");
    draw_building_label(camera,(Vector3){8,3.8f,1.7f},en?"Signal -> response / evidence":"Segnale -> risposta / prova");
    draw_building_label(camera,(Vector3){-10.5f,4.2f,-1.4f},en?"Town hall":"Municipio");
    draw_building_label(camera,(Vector3){-5.5f,3.6f,-1.4f},en?"Archive":"Archivio");
    draw_building_label(camera,(Vector3){11.75f,5.4f,-1.5f},en?"Research tower":"Torre di ricerca");
    DrawTextEx(font,en ? "1985 - Character A" : "1985 - Personaggio A",
               (Vector2){65,95},20,0.4f,(Color){246,218,159,255});
    DrawTextEx(font,en ? "2025 - Character B" : "2025 - Personaggio B",
               (Vector2){805,95},20,0.4f,(Color){158,220,246,255});
}

/* Wall-clock frame samples: includes swap, event polling and the 60 FPS wait.
 * Bounded batches, split on resize; deliberately not GPU timing. */
#define FRAME_SAMPLES 600
static void m004_diorama(const ChronoM004Session *session, bool en, Font font, bool overlay, void *ctx)
{
    const ChronoM004State *s = &session->state;
    const bool playing = session->animation_elapsed < 2.4f;
    const float elapsed = session->animation_elapsed;
    const ChronoM004Action action = session->animation_action;
    M002DioramaAssets *a = ctx;
    Camera3D camera = chrono_diorama_camera();
    for (int panel=0; panel<2; ++panel) {
        float x = panel ? 8 : -8;
        if (overlay) continue;
        BeginMode3D(camera);
        const double half_height = camera.fovy / 2.0;
        rlSetMatrixProjection(MatrixOrtho(
            -half_height * 1280.0 / 720.0, half_height * 1280.0 / 720.0,
            -half_height, half_height, 0.01, 1000.0));
        if (a->lit) BeginShaderMode(a->lighting);
        if (!panel) {
            float cx = s->distributor_inspected ? -5.5f : -10.5f;
            float bob=0, yaw=0;
            if (playing && session->animation_player==CHRONO_PLAYER_A) {
                if (action==CHRONO_M004_INSPECT_DISTRIBUTOR)
                    archive_walk_pose(elapsed,-10.5f,-5.5f,&cx,&bob,&yaw);
                else if (action==CHRONO_M004_RECORD_COMMON_ORIGIN)
                    draw_plan_pages(elapsed,cx);
                else if (action!=CHRONO_M004_WAIT)
                    draw_1985_action_props(CHRONO_ACTION_VERIFY_PLAN,elapsed,cx);
            }
            diorama_1985(a->municipality,a->archive,a->clerk,a->oak,a->bush,cx,bob,yaw);
        } else {
            DrawCube((Vector3){x,-0.52f,0},12.2f,0.36f,10.2f,(Color){82,89,91,255});
            DrawCube((Vector3){x,-0.28f,0},12,0.5f,10,(Color){112,153,105,255});
            DrawModel(*a->tower,(Vector3){x+3.75f,0,-1.5f},1,WHITE);
            village_tree(x-4.9f,-3.25f,0.85f);
            float ex=x-2.6f, ez=1.05f, pitch=0;
            if (playing && session->animation_player==CHRONO_PLAYER_B && action!=CHRONO_M004_WAIT)
                inspection_pose(elapsed/2.4f,(Vector3){ex,0,ez},(Vector3){x,0,3},&ex,&ez,&pitch);
            label_offer((Vector3){ex,0.9f,ez},(Vector3){1.25f,1.8f,1.25f},
                        "Character 2025","Personaggio 2025");
            DrawModelEx(*a->explorer,(Vector3){ex,0,ez},(Vector3){1,0,0},pitch,(Vector3){0.75f,0.75f,0.75f},WHITE);
        }
        /* Future outputs use propagated flags, never the pending selection. */
        DrawCube((Vector3){x,0.6f,1.7f},2.4f,1.2f,1.4f,BROWN);
        if (!panel) {
            label_offer((Vector3){x,1.8f,1.7f},(Vector3){1.05f,1.3f,1.05f},"Distributor","Distributore");
            label_offer((Vector3){x-0.8f,1.4f,1.7f},(Vector3){0.5f,0.35f,0.5f},"Beacon contact","Contatto faro");
            label_offer((Vector3){x+0.8f,1.4f,1.7f},(Vector3){0.5f,0.35f,0.5f},"Register contact","Contatto registro");
            DrawCylinder((Vector3){x,1.8f,1.7f},0.5f,0.5f,1.2f,16,GOLD);
            for(int i=0;i<2;++i) DrawCube((Vector3){x-0.8f+i*1.6f,1.4f,1.7f},0.4f,0.2f,0.4f,
                (s->configuration==CHRONO_M004_CONFIG_DUAL || s->configuration==(ChronoM004Config)(i+1))?GREEN:GRAY);
        } else {
            label_offer((Vector3){x-1,2,1.7f},(Vector3){0.9f,2.0f,0.9f},"Beacon","Faro");
            label_offer((Vector3){x+1,1.3f,1.7f},(Vector3){1.1f,0.3f,0.9f},"Register","Registro");
            DrawCylinder((Vector3){x-1,2,1.7f},0.4f,0.2f,2,16,s->beacon_active?GOLD:GRAY);
            if(s->beacon_active) DrawSphereWires((Vector3){x-1,3,1.7f},0.6f,8,16,GOLD);
            DrawCube((Vector3){x+1,1.3f,1.7f},1,0.15f,0.8f,s->register_active?RAYWHITE:GRAY);
            if(s->coherence_validated) DrawSphere((Vector3){x,2,1.7f},0.2f,GREEN);
        }
        /* A single confirmed pulse branches into the two future effects. */
        if (panel) {
            for(int output=0;output<2;++output) {
                bool enabled=output?s->register_active:s->beacon_active;
                Vector3 target={x+(output?1:-1),2,1.7f};
                DrawCylinderEx((Vector3){x,1.3f,1.7f},target,0.04f,0.04f,8,enabled?SKYBLUE:GRAY);
                if(enabled && playing && session->causal_animation)
                    DrawSphere((Vector3){x+(output?1:-1)*elapsed/2.4f,1.3f+0.7f*elapsed/2.4f,1.7f},0.12f,GOLD);
            }
        }
        if (a->lit) EndShaderMode();
        EndMode3D();
    }
    if (!overlay) return;
    if (playing && action == CHRONO_M004_WAIT) {
        const int panel = session->animation_player == CHRONO_PLAYER_B;
        const float cx = panel ? 5.4f : s->distributor_inspected ? -5.5f : -10.5f;
        Vector3 above = {cx, 2.0f + 0.12f * sinf(elapsed / 2.4f * 3.0f * PI), 1.05f};
        Vector2 pos = GetWorldToScreenEx(above, camera, 1280, 720);
        draw_wait_bubble(font, pos);
    }
    draw_sensitive_label(camera);
    draw_building_label(camera,(Vector3){-8,3.8f,1.7f},en?"Distributor / dual pulse":"Distributore / impulso doppio");
    draw_building_label(camera,(Vector3){8,3.8f,1.7f},en?"Beacon + register":"Faro + registro");
    draw_building_label(camera,(Vector3){-10.5f,4.2f,-1.4f},en?"Town hall":"Municipio");
    draw_building_label(camera,(Vector3){-5.5f,3.6f,-1.4f},en?"Archive":"Archivio");
    draw_building_label(camera,(Vector3){11.75f,5.4f,-1.5f},en?"Research tower":"Torre di ricerca");
    DrawTextEx(font,en ? "1985 - Character A" : "1985 - Personaggio A",
               (Vector2){65,95},20,0.4f,(Color){246,218,159,255});
    DrawTextEx(font,en ? "2025 - Character B" : "2025 - Personaggio B",
               (Vector2){805,95},20,0.4f,(Color){158,220,246,255});
}

/* Wall-clock frame samples: includes swap, event polling and the 60 FPS wait.
 * Bounded batches, split on resize; deliberately not GPU timing. */
#define FRAME_SAMPLES 600
static int compare_frame_ms(const void *a, const void *b)
{
    double x = *(const double *)a, y = *(const double *)b;
    return (x > y) - (x < y);
}

static void report_frames(double *samples, unsigned count, int w, int h, int rw, int rh)
{
    if (!count) return;
    qsort(samples, count, sizeof(*samples), compare_frame_ms);
    double median = count % 2 ? samples[count / 2]
        : (samples[count / 2 - 1] + samples[count / 2]) / 2.0;
    fprintf(stdout, "CHRONO_FRAME_TIME samples=%u median_ms=%.3f p95_ms=%.3f "
        "window=%dx%d framebuffer=%dx%d limit_fps=60 limiter_wait=included "
        "metric=wall_clock_not_gpu\n", count, median,
        samples[(95u * count + 99u) / 100u - 1u], w, h,
        rw, rh);
    fflush(stdout);
}

int main(int argc, char **argv)
{
    const bool screenshot_mode = argc == 3 &&
        strcmp(argv[1], "--screenshot") == 0;
    const bool frame_time_mode = argc == 2 &&
        strcmp(argv[1], "--frame-times") == 0;
    if (argc != 1 && !screenshot_mode && !frame_time_mode) return 2;
#ifdef __EMSCRIPTEN__
    /* IDBFS completes the initial asynchronous read before opening a save. */
    chrono_web_storage_init();
#endif
    ChronoState state;
    Chrono3DScene scene;

    chrono_init(&state);

    if (!chrono_3d_scene_from_state(&state, &scene)) {
        return 1;
    }

    SetConfigFlags(FLAG_MSAA_4X_HINT | FLAG_WINDOW_RESIZABLE);
    InitWindow(1280, 720, "ChronoOops! - Temporal Diorama");

    if (!IsWindowReady()) {
        return 1;
    }

#ifdef __EMSCRIPTEN__
    /* The raylib Web resize callback clamps to these public API limits.
     * Keep the backing and C viewport in agreement at the logical game
     * resolution; touch CSS alone responds to browser orientation. */
    if (chrono_web_touch_mode()) {
        SetWindowMinSize(1280, 720);
        SetWindowMaxSize(1280, 720);
    }
#endif

    Shader lighting = LoadShaderFromMemory(
        diorama_vertex_shader, diorama_fragment_shader
    );
    const bool lighting_ready = lighting.id != 0;
    const char *model_path = TextFormat(
        "%sassets/3d/municipality_1985.gltf",
        GetApplicationDirectory()
    );
    Model municipality = LoadModel(model_path);
    if (municipality.meshCount == 0) {
        TraceLog(LOG_ERROR, "Municipality glTF could not be loaded");
        if (lighting_ready) UnloadShader(lighting);
        CloseWindow();
        return 1;
    }

    Model archive = LoadModel(TextFormat(
        "%sassets/3d/archive_1985.gltf",
        GetApplicationDirectory()
    ));
    if (archive.meshCount == 0) {
        TraceLog(LOG_ERROR, "Archive glTF could not be loaded");
        UnloadModel(municipality);
        if (lighting_ready) UnloadShader(lighting);
        CloseWindow();
        return 1;
    }

    Model tower = LoadModel(TextFormat(
        "%sassets/3d/tower_hydraulic_2025.gltf",
        GetApplicationDirectory()
    ));
    if (tower.meshCount == 0) {
        TraceLog(LOG_ERROR, "Tower glTF could not be loaded");
        UnloadModel(archive);
        UnloadModel(municipality);
        if (lighting_ready) UnloadShader(lighting);
        CloseWindow();
        return 1;
    }

    Model clerk = LoadModel(TextFormat(
        "%sassets/3d/clerk_1985.gltf",
        GetApplicationDirectory()
    ));
    if (clerk.meshCount == 0) {
        TraceLog(LOG_ERROR, "Clerk glTF could not be loaded");
        UnloadModel(tower);
        UnloadModel(archive);
        UnloadModel(municipality);
        if (lighting_ready) UnloadShader(lighting);
        CloseWindow();
        return 1;
    }

    Model explorer = LoadModel(TextFormat(
        "%sassets/3d/explorer_2025.gltf",
        GetApplicationDirectory()
    ));
    if (explorer.meshCount == 0) {
        TraceLog(LOG_ERROR, "Explorer glTF could not be loaded");
        UnloadModel(clerk);
        UnloadModel(tower);
        UnloadModel(archive);
        UnloadModel(municipality);
        if (lighting_ready) UnloadShader(lighting);
        CloseWindow();
        return 1;
    }

    /* Optional third-party CC0 scenery. Missing assets are nonfatal. */
    Model kenney_oak = LoadModel(TextFormat(
        "%sassets/3d/kenney-nature-kit/tree_oak.gltf",
        GetApplicationDirectory()
    ));
    if (kenney_oak.meshCount == 0) {
        TraceLog(LOG_WARNING, "Optional Kenney oak unavailable");
    }

    Model kenney_bush = LoadModel(TextFormat(
        "%sassets/3d/kenney-nature-kit/plant_bushDetailed.gltf",
        GetApplicationDirectory()
    ));
    if (kenney_bush.meshCount == 0) {
        TraceLog(LOG_WARNING, "Optional Kenney bush unavailable");
    }

    if (lighting_ready) {
        apply_diorama_lighting(&municipality, lighting);
        apply_diorama_lighting(&archive, lighting);
        apply_diorama_lighting(&tower, lighting);
        apply_diorama_lighting(&clerk, lighting);
        apply_diorama_lighting(&explorer, lighting);
        if (kenney_oak.meshCount > 0)
            apply_diorama_lighting(&kenney_oak, lighting);
        if (kenney_bush.meshCount > 0)
            apply_diorama_lighting(&kenney_bush, lighting);
    }

    const char *font_dir = GetApplicationDirectory();
    const char *regular_asset = TextFormat(
        "%sassets/3d/fonts/DejaVuSans.ttf", font_dir
    );
    const char *regular_path = FileExists(regular_asset)
        ? regular_asset
        : "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf";

    Font regular = FileExists(regular_path)
        ? LoadFontEx(regular_path, 40, NULL, 0)
        : GetFontDefault();
    bool regular_owned = regular.texture.id != GetFontDefault().texture.id
        && regular.texture.id != 0;
    if (!regular_owned) regular = GetFontDefault();

    const char *bold_asset = TextFormat(
        "%sassets/3d/fonts/DejaVuSans-Bold.ttf", font_dir
    );
    const char *bold_path = FileExists(bold_asset)
        ? bold_asset
        : "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf";

    Font heading = FileExists(bold_path)
        ? LoadFontEx(bold_path, 48, NULL, 0)
        : GetFontDefault();
    bool heading_owned = heading.texture.id != GetFontDefault().texture.id
        && heading.texture.id != 0;
    if (!heading_owned) heading = GetFontDefault();

    SetTargetFPS(60);

    Camera3D camera = chrono_diorama_camera();

    const char *feedback = "Pronto";
    RenderTexture2D mission_canvas = LoadRenderTexture(1280, 720);
    RenderTexture2D mission_scene = LoadRenderTexture(1280, CHRONO_DIORAMA_HEIGHT);
    M002DioramaAssets m002_assets = {&municipality,&archive,&clerk,&tower,
        &explorer,&kenney_oak,&kenney_bush,lighting,lighting_ready};
    chrono_m002_3d_renderer(m002_diorama, &m002_assets);
    SetExitKey(KEY_NULL);
    bool choosing_mission = !screenshot_mode;
    bool mission004_active = false;
    ChronoM004Session mission004;
    chrono_m004_3d_renderer(m004_diorama, &m002_assets);
    bool mission005_active = false;
    ChronoM005Session mission005;
    chrono_m005_3d_renderer(m005_diorama, &m002_assets);
    bool mission003_active = false;
    ChronoM003Session mission003;
    chrono_m003_3d_renderer(m003_diorama, &m002_assets);
    bool mission002_active = false;
    ChronoM002Session mission002;
    bool menu_open = false;
    bool choosing_language = !screenshot_mode;
    bool choosing_difficulty = false;
    int pending_mission = 1;
    bool english = false;
    bool hard_mode = false;
    unsigned decoys_used = 0;
    bool result_processed = false;
    bool initials_pending = false;
    bool hall_visible = false;
    char arcade_initials[4] = {0};
    unsigned initials_length = 0;
    ChronoHallSession hall_session;
    chrono_hall_session_open(&hall_session);
    int selected_action = 0;
    Chrono3DEffects active_effects = {0};
    float bridge_elapsed = 1.2f;
    float character_elapsed = 2.4f;
    ChronoAction character_action = CHRONO_ACTION_WAIT;
    ChronoPlayer character_player = CHRONO_PLAYER_A;
    ChronoLocation previous_location_b = CHRONO_LOCATION_WEST_BANK;

    double frame_samples[FRAME_SAMPLES];
    unsigned sample_count = 0;
    int sample_width = GetScreenWidth(), sample_height = GetScreenHeight();
    int sample_render_width = GetRenderWidth(), sample_render_height = GetRenderHeight();
    while (!WindowShouldClose()) {
#ifdef __EMSCRIPTEN__
        chrono_web_input_begin_frame();
#endif
        const int window_width = GetScreenWidth();
        const int window_height = GetScreenHeight();
        bool labels_enabled=!(choosing_mission||choosing_language||choosing_difficulty||
                              menu_open||hall_visible||initials_pending||state.finished);
        if(mission002_active) labels_enabled=!mission002.menu&&!mission002.state.finished;
        if(mission003_active) labels_enabled=!mission003.menu&&!mission003.state.finished;
        if(mission004_active) labels_enabled=!mission004.menu&&!mission004.state.finished;
        if(mission005_active) labels_enabled=!mission005.menu&&!mission005.state.finished;
        label_begin_frame(chrono_viewport3d(window_width,window_height),labels_enabled,english);
        if (frame_time_mode && (sample_width != window_width ||
                               sample_height != window_height ||
                               sample_render_width != GetRenderWidth() ||
                               sample_render_height != GetRenderHeight())) {
            report_frames(frame_samples, sample_count, sample_width, sample_height,
                          sample_render_width, sample_render_height);
            sample_count = 0;
            sample_width = window_width;
            sample_height = window_height;
            sample_render_width = GetRenderWidth();
            sample_render_height = GetRenderHeight();
        }
        const double frame_start = frame_time_mode ? GetTime() : 0.0;
        if (mission004_active) {
            if (chrono_m004_3d_frame(&mission004, english, hard_mode, regular, heading, mission_canvas, mission_scene)) {
                mission004_active=false; choosing_mission=true;
            }
            continue;
        }
        if (mission005_active) {
            if (chrono_m005_3d_frame(&mission005, english, hard_mode, regular, heading, mission_canvas, mission_scene)) {
                mission005_active=false; choosing_mission=true;
            }
            continue;
        }
        if (mission003_active) {
            if (chrono_m003_3d_frame(&mission003, english, hard_mode, regular, heading, mission_canvas, mission_scene)) {
                mission003_active=false; choosing_mission=true;
            }
            continue;
        }
        if (mission002_active) {
            if (chrono_m002_3d_frame(&mission002, english, hard_mode, regular, heading, mission_canvas, mission_scene)) {
                mission002_active = false;
                choosing_mission = true;
            }
            continue;
        }
        const ChronoViewport3D viewport =
            chrono_viewport3d(window_width, window_height);
        Vector2 mouse = GetMousePosition();
        float mouse_x, mouse_y;
        const bool mouse_inside = chrono_viewport3d_pointer(
            viewport, mouse.x, mouse.y, &mouse_x, &mouse_y);

        /* Setup is a real screen, not layers of game HUD. Pointer and keys
         * enter exactly the same choices; a transition consumes that frame. */
        const bool pointer_click = mouse_inside && IsMouseButtonPressed(MOUSE_BUTTON_LEFT);
        if (choosing_language || choosing_difficulty) {
            const bool language = choosing_language;
            const int option = mouse_inside ? chrono_viewport3d_setup_option(mouse_x,mouse_y) : 0;
            const bool back_hover = mouse_inside && chrono_viewport3d_setup_back(mouse_x,mouse_y);
            const bool back_key = IsKeyPressed(KEY_ESCAPE);
            if (back_key || (pointer_click && back_hover)) {
                TraceLog(LOG_INFO,"P2_SETUP dialog=mission from=%s input=%s",
                    language?"language":"difficulty",back_key?"escape":"pointer");
                choosing_language=false;
                choosing_difficulty=false;
                choosing_mission=true;
                menu_open=false;
                hall_visible=false;
                selected_action=0;
                chrono_m002_3d_present(mission_canvas);
                continue;
            }
            int choice=pointer_click?option:0;
            if (language) {
                if (IsKeyPressed(KEY_I)) choice=1;
                if (IsKeyPressed(KEY_E)) choice=2;
                if (choice) {
                    english=choice==2;
                    choosing_language=false;
                    choosing_mission=true;
                    feedback=english?"Ready":"Pronto";
                    TraceLog(LOG_INFO,"P2_SELECTOR language=%s",english?"en":"it");
                    chrono_m002_3d_present(mission_canvas);
                    continue;
                }
            } else {
                if (IsKeyPressed(KEY_ONE)||IsKeyPressed(KEY_KP_1)) choice=1;
                if (IsKeyPressed(KEY_TWO)||IsKeyPressed(KEY_KP_2)) choice=2;
                if (choice) {
                    hard_mode=choice==2;
                    choosing_difficulty=false;
                    choosing_mission=false;
                    TraceLog(LOG_INFO,"P2_SELECTOR mission=%d difficulty=%s",
                             pending_mission,hard_mode?"hard":"easy");
                    switch (pending_mission) {
                    case 2: chrono_m002_3d_open(&mission002); mission002_active=true; break;
                    case 3: chrono_m003_3d_open(&mission003); mission003_active=true; break;
                    case 4: chrono_m004_3d_open(&mission004); mission004_active=true; break;
                    case 5: chrono_m005_3d_open(&mission005); mission005_active=true; break;
                    default: break;
                    }
                    chrono_m002_3d_present(mission_canvas);
                    continue;
                }
            }
            begin_selector_draw(viewport);
            DrawTextEx(heading,"ChronoOops!",(Vector2){200,145},42,0.5f,RAYWHITE);
            DrawTextEx(regular,language?"Lingua / Language":english?"Choose difficulty":"Scegli la difficolta'",
                       (Vector2){200,218},30,0.3f,RAYWHITE);
            DrawTextEx(regular,language?"Scegli la lingua / Select your language":
                       english?"Same mission rules. Choose your level of assistance.":
                               "Stesse regole. Scegli il livello di assistenza.",
                       (Vector2){200,270},20,0.3f,LIGHTGRAY);
            for (int i=0;i<2;++i) {
                Rectangle rect={CHRONO_SETUP_OPTION_X,
                    CHRONO_SETUP_OPTION_Y+i*CHRONO_SETUP_OPTION_STEP,
                    CHRONO_SETUP_OPTION_WIDTH,CHRONO_SETUP_OPTION_HEIGHT};
                const char *key=language?(i?"E":"I"):(i?"2":"1");
                const char *label=language?(i?"English":"Italiano"):
                    i?(english?"HARD - no action hints":"DIFFICILE - nessun suggerimento"):
                      (english?"EASY - action hints":"FACILE - suggerimenti sulle azioni");
                draw_selector_card(regular,heading,rect,key,label,option==i+1);
            }
            draw_menu_back(regular,(Rectangle){CHRONO_SETUP_BACK_X,CHRONO_SETUP_BACK_Y,
                CHRONO_SETUP_BACK_WIDTH,CHRONO_SETUP_BACK_HEIGHT},
                language?"ESC - Indietro / Back":english?"ESC - Back":"ESC - Indietro",back_hover);
            end_selector_draw();
            continue;
        }
        if (choosing_mission) {
            const int hover=mouse_inside?chrono_viewport3d_mission_card(mouse_x,mouse_y):0;
            const bool back_hover=mouse_inside&&chrono_viewport3d_mission_back(mouse_x,mouse_y);
            const bool back_key=IsKeyPressed(KEY_ESCAPE);
            if (back_key || (pointer_click&&back_hover)) {
#ifdef __EMSCRIPTEN__
                choosing_language=true;
                menu_open=false;
                TraceLog(LOG_INFO,"P2_SETUP dialog=language from=mission input=%s",
                         back_key?"escape":"pointer");
                chrono_m002_3d_present(mission_canvas);
                continue;
#else
                break;
#endif
            }
            int choice=pointer_click?hover:0;
            if(IsKeyPressed(KEY_ONE)||IsKeyPressed(KEY_KP_1)) choice=1;
            if(IsKeyPressed(KEY_TWO)||IsKeyPressed(KEY_KP_2)) choice=2;
            if(IsKeyPressed(KEY_THREE)||IsKeyPressed(KEY_KP_3)) choice=3;
            if(IsKeyPressed(KEY_FOUR)||IsKeyPressed(KEY_KP_4)) choice=4;
            if(IsKeyPressed(KEY_FIVE)||IsKeyPressed(KEY_KP_5)) choice=5;
            if(choice) {
                pending_mission=choice;
                choosing_mission=false;
                choosing_difficulty=true;
                menu_open=false;
                selected_action=0;
                TraceLog(LOG_INFO,"P2_SETUP dialog=difficulty from=mission input=select");
                TraceLog(LOG_INFO,"P2_SELECTOR mission=%d input=%s",choice,
                         pointer_click&&hover==choice?"pointer":"keyboard");
                if(choice==1) {
                    chrono_init(&state);
                    if(!chrono_3d_scene_from_state(&state,&scene)) break;
                    result_processed=false; initials_pending=false;
                    hall_visible=false; hall_session.saved=false;
                    decoys_used=0; active_effects=(Chrono3DEffects){0};
                    bridge_elapsed=1.2f; character_elapsed=2.4f;
                    character_action=CHRONO_ACTION_WAIT;
                    character_player=CHRONO_PLAYER_A;
                    previous_location_b=CHRONO_LOCATION_WEST_BANK;
                    feedback=english?"Ready":"Pronto";
                }
                chrono_m002_3d_present(mission_canvas);
                continue;
            }
            const char *titles[2][5]={
                {"La capsula temporale","Il prestito di domani","Il messaggio che non doveva arrivare",
                 "Due eventi, una causa","Il minuto mai esistito"},
                {"The Time Capsule","Borrowing from Tomorrow","The Message That Should Never Have Arrived",
                 "Two Events, One Cause","The Minute That Never Existed"}
            };
            begin_selector_draw(viewport);
            DrawTextEx(regular,"BOARDLANDS  /  CHRONOOOPS",(Vector2){180,38},16,0.5f,GOLD);
            DrawTextEx(heading,english?"Choose your mission":"Scegli la missione",
                       (Vector2){180,65},40,0.3f,RAYWHITE);
            DrawTextEx(regular,english?"1985  /  2025  -  Two eras. Five objectives.":
                                     "1985  /  2025  -  Due epoche. Cinque obiettivi.",
                       (Vector2){180,117},20,0.3f,LIGHTGRAY);
            for(int i=0;i<5;++i){
                Rectangle rect={CHRONO_MISSION_CARD_X,
                    CHRONO_MISSION_CARD_Y+i*CHRONO_MISSION_CARD_STEP,
                    CHRONO_MISSION_CARD_WIDTH,CHRONO_MISSION_CARD_HEIGHT};
                draw_selector_card(regular,heading,rect,TextFormat("%d",i+1),titles[english][i],hover==i+1);
            }
            DrawTextEx(regular,english?"Click / tap a mission or press 1-5":"Clicca / tocca una missione o premi 1-5",
                       (Vector2){180,634},18,0.3f,LIGHTGRAY);
            draw_menu_back(regular,(Rectangle){CHRONO_MISSION_BACK_X,CHRONO_MISSION_BACK_Y,
                CHRONO_MISSION_BACK_WIDTH,CHRONO_MISSION_BACK_HEIGHT},
#ifdef __EMSCRIPTEN__
                english?"ESC - Change language":"ESC - Cambia lingua",
#else
                english?"ESC - Exit":"ESC - Esci",
#endif
                back_hover);
            end_selector_draw();
            continue;
        }
        const bool exit_hover=mouse_inside&&chrono_viewport3d_exit_button(mouse_x,mouse_y);
        const bool exit_clicked=pointer_click&&exit_hover&&!initials_pending;
        if (IsKeyPressed(KEY_ESCAPE) || exit_clicked) {
            if (
#ifdef __EMSCRIPTEN__
                /* Browser cannot meaningfully close its tab from this key.
                 * ESC returns to the selector and discards only this run. */
                !choosing_language && !initials_pending
#else
                state.finished && !initials_pending
#endif
            ) {
                choosing_mission = true;
                choosing_difficulty = false;
                menu_open = false;
                hall_visible = false;
                chrono_m002_3d_present(mission_canvas);
                continue;
            }
#ifndef __EMSCRIPTEN__
            break;
#endif
        }
        const int mouse_action = mouse_inside
            ? chrono_viewport3d_action(mouse_x, mouse_y) : -1;
        if (state.finished && !result_processed) {
            result_processed = true;
            unsigned final_score = chrono_score3d(
                        state.victory, hard_mode,
                        state.selected_plan, state.turn,
                        decoys_used,
                        state.world.tide_register_acquired
                    );
            initials_pending = !screenshot_mode &&
                chrono_hall_session_qualifies(
                    &hall_session, hard_mode,
                    state.selected_plan, final_score
                );
            initials_length = 0;
            memset(arcade_initials, 0, sizeof(arcade_initials));
        }

        if (initials_pending) {
            int codepoint;
            while ((codepoint = GetCharPressed()) != 0) {
                if (initials_length < 3 &&
                    ((codepoint >= 'A' && codepoint <= 'Z') ||
                     (codepoint >= 'a' && codepoint <= 'z'))) {
                    if (codepoint >= 'a')
                        codepoint -= 'a' - 'A';
                    arcade_initials[initials_length++] =
                        (char)codepoint;
                    arcade_initials[initials_length] = '\0';
                }
            }
            if (IsKeyPressed(KEY_BACKSPACE) && initials_length > 0) {
                arcade_initials[--initials_length] = '\0';
            }
            if (IsKeyPressed(KEY_ENTER) && initials_length == 3) {
                unsigned score = chrono_score3d(
                        state.victory, hard_mode,
                        state.selected_plan, state.turn,
                        decoys_used,
                        state.world.tide_register_acquired
                    );
                chrono_hall_session_record(
                    &hall_session, hard_mode, state.selected_plan,
                    arcade_initials, score
                );
                initials_pending = false;
            }
        }

        if (state.finished && !initials_pending &&
            !choosing_language && !choosing_difficulty &&
            IsKeyPressed(KEY_H)) {
            hall_visible = !hall_visible;
        }

        if (state.finished && !initials_pending &&
            !choosing_language &&
            !choosing_difficulty && IsKeyPressed(KEY_R)) {
            chrono_init(&state);
            if (!chrono_3d_scene_from_state(&state, &scene)) {
                TraceLog(LOG_ERROR, "P2 restart projection failed");
                break;
            }
            choosing_mission = true;
            choosing_language = true;
            choosing_difficulty = false;
            english = false;
            hard_mode = false;
            decoys_used = 0;
            result_processed = false;
            initials_pending = false;
            hall_visible = false;
            hall_session.saved = false;
            hall_session.last_ranks = (ChronoHallRanks){0};
            initials_length = 0;
            memset(arcade_initials, 0, sizeof(arcade_initials));
            menu_open = false;
            selected_action = 0;
            active_effects = (Chrono3DEffects){0};
            bridge_elapsed = 1.2f;
            character_elapsed = 2.4f;
            character_action = CHRONO_ACTION_WAIT;
            character_player = CHRONO_PLAYER_A;
            previous_location_b = CHRONO_LOCATION_WEST_BANK;
            feedback = "Pronto";
        }

        if (!choosing_language && !choosing_difficulty &&
            !state.finished && IsKeyPressed(KEY_SPACE)) {
            TraceLog(LOG_INFO,
                "P2_KEY key=SPACE code=%d menu=%d turn=%u ap=%u",
                KEY_SPACE, menu_open ? 1 : 0,
                state.turn, state.action_points);
        }
        if (IsKeyPressed(KEY_ENTER)) {
            TraceLog(LOG_INFO,
                "P2_KEY key=ENTER code=%d menu=%d turn=%u ap=%u",
                KEY_ENTER, menu_open ? 1 : 0,
                state.turn, state.action_points);
        }

        if (bridge_elapsed < 1.2f) {
            bridge_elapsed += GetFrameTime();
            if (bridge_elapsed > 1.2f) bridge_elapsed = 1.2f;
        }

        if (character_elapsed < 2.4f) {
            character_elapsed += GetFrameTime();
            if (character_elapsed > 2.4f) character_elapsed = 2.4f;
        }

        const bool character_animating = character_elapsed < 2.4f;
        const bool animating =
            bridge_elapsed < 1.2f || character_animating;
        ChronoResult input_result = CHRONO_OK;
        bool submitted = false;
        const bool automatic_turn_end =
            !animating && state.action_points == 0;

        const bool actions_hover=mouse_inside&&chrono_viewport3d_actions_button(mouse_x,mouse_y);
        const bool actions_clicked=actions_hover&&pointer_click;
        const bool space_hover=mouse_inside&&chrono_viewport3d_space_button(mouse_x,mouse_y);
        const bool space_clicked=space_hover&&pointer_click;
        if (!choosing_language && !choosing_difficulty &&
            !state.finished && !animating &&
            (IsKeyPressed(KEY_TAB)||actions_clicked)) {
            menu_open = !menu_open;
            TraceLog(LOG_INFO,"P2_MENU open=%d input=%s",(int)menu_open,
                     actions_clicked?"pointer":"keyboard");
        }

        if (!choosing_language && !choosing_difficulty &&
            !state.finished && !animating && menu_open) {
            if (IsKeyPressed(KEY_UP) && selected_action > 0) {
                selected_action--;
            }
            if (IsKeyPressed(KEY_DOWN) &&
                selected_action < CHRONO_3D_ACTION_COUNT - 1) {
                selected_action++;
            }
            if (IsKeyPressed(KEY_LEFT) && selected_action >= 13) {
                selected_action -= 13;
            }
            if (IsKeyPressed(KEY_RIGHT) && selected_action < 13) {
                selected_action += 13;
            }
            const bool clicked_action = !actions_clicked && !space_clicked && mouse_action >= 0 &&
                IsMouseButtonPressed(MOUSE_BUTTON_LEFT);
            if (clicked_action) selected_action = mouse_action;
            if (IsKeyPressed(KEY_ENTER) || clicked_action) {
                const Chrono3DActionEntry *actions = chrono_3d_actions();
                ChronoAction action = actions[selected_action].id;
                const bool is_decoy =
                    action == CHRONO_ACTION_WAIT ||
                    action == CHRONO_ACTION_QUESTION_PIGEON ||
                    action == CHRONO_ACTION_CHECK_HOROSCOPE ||
                    action == CHRONO_ACTION_THROW_STONE ||
                    action == CHRONO_ACTION_KNOCK_TOWER;
                Chrono3DActionStatus status =
                    chrono_3d_action_status(&state, action);
                TraceLog(
                    LOG_INFO,
                    "P2_ACTION_SELECT turn=%u ap=%u action=%d status=%d",
                    state.turn, state.action_points,
                    (int)action, (int)status
                );

                /* An executed decoy uses the same engine AP path in both
                 * modes. Invalid/blocked actions still spend nothing. */
                if (status == CHRONO_3D_ACTION_AVAILABLE) {
                    previous_location_b = state.location_b;
                    input_result = chrono_3d_apply(&state, action);
                    TraceLog(
                        LOG_INFO,
                        "P2_ACTION_APPLY turn=%u action=%d result=%d "
                        "ap_after=%u location_b=%d duck_running=%d "
                        "river_crossed=%d",
                        state.turn, (int)action, (int)input_result,
                        state.action_points, (int)state.location_b,
                        state.world.duck_running ? 1 : 0,
                        state.river_crossed ? 1 : 0
                    );
                    if (input_result == CHRONO_OK) {
                        if (is_decoy)
                            decoys_used++;
                        character_action = action;
                        character_player = state.active_player;
                        character_elapsed = 0.0f;
                    }
                    submitted = true;
                } else if (hard_mode &&
                           status == CHRONO_3D_ACTION_DONE) {
                    /*
                     * A repeated, still-executable action costs one AP.
                     * Preserve all world and causal state unchanged.
                     */
                    ChronoState probe = state;
                    if (chrono_apply(&probe, action) == CHRONO_OK) {
                        state.action_points = probe.action_points;
                        feedback = english
                            ? "No new effect: one Action point spent"
                            : "Nessun nuovo effetto: un Punto Azione speso";
                        menu_open = false;
                    } else {
                        feedback = english
                            ? "Action not possible here"
                            : "Azione impossibile da questa posizione";
                    }
                } else {
                    feedback = hard_mode
                        ? (english ? "Nothing happens" : "Non succede nulla")
                        : status == CHRONO_3D_ACTION_DONE
                            ? (english ? "Already completed" : "Azione gia' completata")
                            : status == CHRONO_3D_ACTION_OTHER_PLAYER
                                ? (english ? "Other character's action" : "Azione dell'altro personaggio")
                                : (english ? "Action blocked" : "Azione bloccata");
                }
            }
        }

        if (!choosing_language && !choosing_difficulty &&
            !state.finished && !animating &&
            (automatic_turn_end || IsKeyPressed(KEY_SPACE) || space_clicked)) {
            ChronoTrace trace = {0};
            input_result = chrono_3d_end_turn(&state, &trace);
            submitted = true;

            if (input_result == CHRONO_OK) {
                selected_action = 0;
                Chrono3DEffects next_effects = {0};

                if (!chrono_3d_effects_from_trace(
                        input_result, &trace, &next_effects)) {
                    TraceLog(LOG_ERROR, "P2 causal projection failed");
                    break;
                }

                active_effects = next_effects;
                TraceLog(
                    LOG_INFO,
                    "P2_CAUSAL turn=%u approved=%d changed=%d "
                    "bridge_before=%d bridge_after=%d flags=0x%X",
                    trace.turn,
                    state.plan_approved ? 1 : 0,
                    trace.changed ? 1 : 0,
                    trace.before.bridge_exists ? 1 : 0,
                    trace.after.bridge_exists ? 1 : 0,
                    (unsigned)next_effects.flags
                );
                if ((next_effects.flags & CHRONO_3D_EFFECT_BRIDGE) &&
                    !next_effects.before.bridge_exists &&
                    next_effects.after.bridge_exists) {
                    bridge_elapsed = 0.0f;
                    menu_open = false;
                    feedback = english
    ? "Temporal effect: bridge construction"
    : "Effetto temporale: costruzione del ponte";
                }
            }
        }

        if (submitted) {
            switch (input_result) {
            case CHRONO_OK:
                feedback = automatic_turn_end
                    ? (english
                        ? "Turn completed automatically"
                        : "Turno concluso automaticamente")
                    : (english ? "Action accepted" : "Azione eseguita");
                break;
            case CHRONO_WRONG_PLAYER:
                feedback = english ? "Wrong character" : "Personaggio errato";
                break;
            case CHRONO_NO_ACTION_POINTS:
                feedback = english
    ? "No Action points left - press SPACE"
    : "Punti azione esauriti - premi SPAZIO";
                break;
            case CHRONO_PREREQUISITE_MISSING:
                feedback = english
    ? "Prerequisite missing"
    : "Prerequisito mancante";
                break;
            case CHRONO_MISSION_FINISHED:
                feedback = english ? "Mission finished" : "Missione conclusa";
                break;
            default:
                feedback = english ? "Invalid action" : "Azione non valida";
                break;
            }

            if (input_result == CHRONO_OK) {
                menu_open = false;
            }

            if (input_result == CHRONO_OK &&
                !chrono_3d_scene_from_state(&state, &scene)) {
                TraceLog(LOG_ERROR, "P2 scene projection failed");
                break;
            }
        }

        BeginDrawing();
        ClearBackground((Color){34, 48, 67, 255});

        /* Draw directly into the MSAA window framebuffer, preserving P3.
         * Round physical viewport edges once; HUD uses the same logical fit. */
        const float dpi_x = (float)GetRenderWidth() / (float)(window_width > 0 ? window_width : 1);
        const float dpi_y = (float)GetRenderHeight() / (float)(window_height > 0 ? window_height : 1);
        rlViewport((int)roundf(viewport.x * dpi_x),
                   (int)roundf(viewport.y * dpi_y),
                   (int)roundf(viewport.width * dpi_x),
                   (int)roundf(viewport.height * dpi_y));
        BeginMode3D(camera);
        const double half_height = camera.fovy / 2.0;
        rlSetMatrixProjection(MatrixOrtho(
            -half_height * 1280.0 / 720.0, half_height * 1280.0 / 720.0,
            -half_height, half_height, 0.01, 1000.0));
        if (lighting_ready) BeginShaderMode(lighting);
        float clerk_x = scene.location_a == CHRONO_LOCATION_ARCHIVE
            ? -5.5f : -10.5f;
        float clerk_bob = 0.0f;
        float clerk_yaw = 0.0f;

        if (character_animating &&
            character_action == CHRONO_ACTION_MOVE_ARCHIVE &&
            character_player == CHRONO_PLAYER_A) {
            archive_walk_pose(character_elapsed, -10.5f, -5.5f,
                              &clerk_x, &clerk_bob, &clerk_yaw);
        }

        diorama_1985(
            &municipality, &archive, &clerk,
            &kenney_oak, &kenney_bush,
            clerk_x, clerk_bob, clerk_yaw
        );
        const float bridge_progress =
            (active_effects.flags & CHRONO_3D_EFFECT_BRIDGE) &&
            bridge_elapsed < 1.2f
                ? bridge_elapsed / 1.2f : 1.0f;
        const float inspect_progress =
            character_animating &&
            character_action == CHRONO_ACTION_INSPECT_RUINS &&
            character_player == CHRONO_PLAYER_B
                ? character_elapsed / 2.4f : -1.0f;
        const float motion_progress =
            character_animating &&
            character_player == CHRONO_PLAYER_B
                ? character_elapsed / 2.4f : -1.0f;

        diorama_2025(
            &scene, &tower, &explorer,
            bridge_progress, inspect_progress,
            character_action, motion_progress, previous_location_b
        );
        if (lighting_ready) EndShaderMode();

        if (character_animating &&
            character_player == CHRONO_PLAYER_B) {
            draw_2025_action_props(
                character_action, character_elapsed, &scene
            );
        }

        if (character_animating &&
            character_action == CHRONO_ACTION_READ_PLANS) {
            draw_plan_pages(character_elapsed, -5.5f);
        }

        if (character_animating &&
            character_player == CHRONO_PLAYER_A) {
            draw_1985_action_props(
                character_action, character_elapsed, clerk_x
            );
        }

        EndMode3D();
        rlViewport(0, 0, GetRenderWidth(), GetRenderHeight());
        BeginScissorMode((int)ceilf(viewport.x), (int)ceilf(viewport.y),
                         (int)floorf(viewport.width), (int)floorf(viewport.height));
        BeginMode2D((Camera2D){
            .offset = {viewport.x, viewport.y}, .zoom = viewport.scale
        });

        /* Screen-space labels anchored above the actual buildings. */
        draw_sensitive_label(camera);
        draw_building_label(
            camera, (Vector3){-10.5f, 4.25f, -1.4f},
            english ? "TOWN HALL" : "MUNICIPIO"
        );
        draw_building_label(
            camera, (Vector3){-5.5f, 3.10f, -1.4f},
            english ? "ARCHIVE" : "ARCHIVIO"
        );
        draw_building_label(
            camera, (Vector3){11.0f, 6.15f, -0.4f},
            english ? "TOWER" : "TORRE"
        );

        if (character_animating &&
            character_action == CHRONO_ACTION_WAIT) {
            float t = character_elapsed / 2.4f;
            float x = character_player == CHRONO_PLAYER_A
                ? clerk_x : (scene.location_b >= CHRONO_LOCATION_EAST_BANK
                    ? 11.0f : 4.5f);
            float z = character_player == CHRONO_PLAYER_A
                ? 1.05f : 2.6f;
            Vector3 above = {
                x, 2.0f + 0.12f * sinf(t * 3.0f * PI), z
            };
            Vector2 pos = GetWorldToScreenEx(above, camera, 1280, 720);

            draw_wait_bubble(heading, pos);
        }

        DrawTextEx(
            heading, english ? "ChronoOops! / Temporal Diorama" : "ChronoOops! / Diorama temporale",
            (Vector2){28.0f, 24.0f}, 29.0f, 0.5f, RAYWHITE
        );
        if (!choosing_language && !choosing_difficulty && !choosing_mission)
            DrawTextEx(regular, chrono_mission_objective3d(1, english),
                       (Vector2){28.0f, 60.0f}, 18.0f, 0.3f, GOLD);
        DrawTextEx(
            regular, english ? "1985 - Municipality / Archive" : "1985 - Municipio / Archivio",
            (Vector2){65.0f, 95.0f}, 20.0f, 0.4f,
            (Color){246, 218, 159, 255}
        );
        DrawTextEx(
            regular, english ? "2025 - River / Tower" : "2025 - Fiume / Torre",
            (Vector2){805.0f, 95.0f}, 20.0f, 0.4f,
            (Color){158, 220, 246, 255}
        );
        chrono_draw_footer(regular,english,menu_open,!state.finished&&!animating,
                           !initials_pending,actions_hover,space_hover,exit_hover);

        DrawTextEx(regular, TextFormat(
            english
                ? "Character %s | Turn: %u | Action: %u/2%s"
                : "Personaggio %s | Turno: %u | Azione: %u/2%s",
            scene.active_player == CHRONO_PLAYER_A ? "1985" : "2025",
            scene.turn,
            chrono_turn_action_number(scene.action_points),
            scene.action_points == 0 ? (english ? " (spent)" : " (esaurite)") : ""
        ), (Vector2){28.0f, 610.0f}, 20.0f, 0.4f, RAYWHITE);

        DrawTextEx(
            regular, feedback,
            (Vector2){830.0f, 610.0f}, 18.0f, 0.3f, YELLOW
        );

        if (menu_open && !animating && !choosing_language && !choosing_difficulty && !choosing_mission) {
            const Chrono3DActionEntry *actions = chrono_3d_actions();
            DrawRectangle(150, 125, 980, 460,
                          (Color){20, 30, 44, 246});
            DrawRectangleLines(150, 125, 980, 460,
                               (Color){114, 154, 187, 255});

            DrawTextEx(
                heading, english ? "Mission 001 - Actions" : "Missione 001 - Azioni",
                (Vector2){172.0f, 137.0f},
                23.0f, 0.3f, RAYWHITE
            );

            chrono_draw_menu_keys(regular,english);
            for (int i = 0; i < CHRONO_3D_ACTION_COUNT; ++i) {
                float x = chrono_menu_left(i, 13) + 5.0f;
                float y = chrono_menu_top(i, 13) + 4.0f;

                Chrono3DActionStatus action_status =
                    chrono_3d_action_status(&state, actions[i].id);

                if (i == selected_action) {
                    DrawRectangle(
                        (int)x - 5, (int)y - 4, 464, 30,
                        (Color){56, 83, 108, 255}
                    );
                }

                Color action_color = hard_mode
                    ? (Color){228, 229, 224, 255}
                    : action_status == CHRONO_3D_ACTION_AVAILABLE
                        ? (Color){174, 237, 175, 255}
                        : action_status == CHRONO_3D_ACTION_DONE
                            ? (Color){150, 206, 230, 255}
                            : (Color){151, 160, 172, 255};

                const char *marker = hard_mode ? ""
                    : action_status == CHRONO_3D_ACTION_AVAILABLE
                        ? (english ? "READY" : "PRONTA")
                        : action_status == CHRONO_3D_ACTION_DONE
                            ? (english ? "DONE" : "FATTA")
                            : action_status == CHRONO_3D_ACTION_OTHER_PLAYER
                                ? (english ? "OTHER" : "ALTRO")
                        : (english ? "LOCKED" : "BLOCCATA");

                DrawTextEx(
                    regular,
                    chrono_3d_action_label(&actions[i], english),
                    (Vector2){x, y}, 17.0f, 0.2f, action_color
                );
                DrawTextEx(
                    regular, marker,
                    (Vector2){x + 375.0f, y + 2.0f},
                    13.0f, 0.1f, action_color
                );
            }
        }

        if (state.finished && !choosing_language &&
            !choosing_difficulty && !animating) {
            const bool won = state.victory;
            const Color accent = won
                ? (Color){174, 237, 175, 255}
                : (Color){255, 198, 133, 255};

            DrawRectangle(
                180, 170, 920, 360, (Color){19, 29, 43, 250}
            );
            DrawRectangleLines(180, 170, 920, 360, accent);

            DrawTextEx(
                heading,
                won
                    ? (english ? "MISSION COMPLETED"
                               : "MISSIONE COMPLETATA")
                    : (english ? "MISSION FAILED"
                               : "MISSIONE FALLITA"),
                (Vector2){225.0f, 208.0f},
                32.0f, 0.4f, accent
            );

            DrawTextEx(
                regular,
                won
                    ? (english ? "The time capsule has been recovered."
                               : "La capsula temporale e' stata recuperata.")
                    : (english ? "The temporal paradox remains unresolved."
                               : "Il paradosso temporale resta irrisolto."),
                (Vector2){225.0f, 295.0f},
                22.0f, 0.3f, RAYWHITE
            );

            DrawTextEx(
                regular,
                won
                    ? (english ? "The timeline can finally breathe again."
                               : "La linea temporale puo' finalmente respirare.")
                    : (english ? "Time moves on. The pigeon is doing fine."
                               : "Il tempo passa. Il piccione sta benissimo."),
                (Vector2){225.0f, 342.0f},
                20.0f, 0.3f, LIGHTGRAY
            );

            DrawTextEx(
                regular,
                TextFormat(
                    english
                        ? "FINAL SCORE: %u"
                        : "PUNTEGGIO FINALE: %u",
                    chrono_score3d(
                        state.victory, hard_mode,
                        state.selected_plan, state.turn,
                        decoys_used,
                        state.world.tide_register_acquired
                    )
                ),
                (Vector2){225.0f, 394.0f},
                25.0f, 0.3f, accent
            );

            DrawTextEx(
                regular,
                initials_pending
                     ? (english
                         ? "Enter 3 initials - BACKSPACE / ENTER"
                         : "Inserisci 3 iniziali - BACKSPACE / INVIO")
                     : (english
                         ? "Press R to start a new game"
                         : "Premi R per iniziare una nuova partita"),
                (Vector2){225.0f, 446.0f},
                21.0f, 0.3f, accent
            );
        }

        if (initials_pending) {
            DrawRectangle(
                455, 530, 370, 125, (Color){19, 29, 43, 250}
            );
            DrawRectangleLines(
                455, 530, 370, 125, (Color){255, 214, 107, 255}
            );
            DrawTextEx(
                heading, "INSERT YOUR INITIALS",
                (Vector2){476.0f, 545.0f},
                20.0f, 0.3f, (Color){255, 214, 107, 255}
            );
            DrawTextEx(
                heading,
                TextFormat(
                    "%c %c %c",
                    initials_length > 0 ? arcade_initials[0] : '_',
                    initials_length > 1 ? arcade_initials[1] : '_',
                    initials_length > 2 ? arcade_initials[2] : '_'
                ),
                (Vector2){555.0f, 586.0f},
                32.0f, 1.0f, RAYWHITE
            );
        }

        if (state.finished && !choosing_language &&
            !choosing_difficulty && !animating) {
            if (!initials_pending) {
                const char *record_message =
                    !hall_session.ready
                        ? (english ? "Records unavailable"
                                   : "Archivio record non disponibile")
                    : hall_session.save_error
                        ? (english ? "Record save failed"
                                   : "Salvataggio record fallito")
                    : hall_session.saved
                        ? TextFormat(
                            english ? "Daily #%u  |  All-time #%u"
                                    : "Giornaliera #%u  |  Assoluta #%u",
                            hall_session.last_ranks.daily_rank,
                            hall_session.last_ranks.all_time_rank
                          )
                        : (english ? "No new record" : "Nessun nuovo record");

                DrawTextEx(
                    regular, record_message,
                    (Vector2){225.0f, 483.0f},
                    17.0f, 0.2f, LIGHTGRAY
                );
                DrawTextEx(
                    regular,
                    english ? "H: Hall of Fame"
                            : "H: Classifiche Hall of Fame",
                    (Vector2){715.0f, 483.0f},
                    17.0f, 0.2f, YELLOW
                );
            }

            if (hall_visible && !initials_pending) {
                unsigned category =
                    (hard_mode ? 2u : 0u) +
                    (state.selected_plan == CHRONO_PLAN_DUCK ? 1u : 0u);

                DrawRectangle(
                    90, 65, 1100, 590,
                    (Color){14, 23, 37, 253}
                );
                DrawRectangleLines(
                    90, 65, 1100, 590,
                    (Color){255, 214, 107, 255}
                );
                DrawTextEx(
                    heading, "CHRONOOOPS! HALL OF FAME",
                    (Vector2){190.0f, 85.0f},
                    31.0f, 0.3f,
                    (Color){255, 214, 107, 255}
                );

                DrawTextEx(
                    regular,
                    TextFormat(
                        "%s  |  %s",
                        hard_mode
                            ? (english ? "HARD" : "DIFFICILE")
                            : (english ? "EASY" : "FACILE"),
                        state.selected_plan == CHRONO_PLAN_DUCK
                            ? (english ? "DUCK" : "PAPERA")
                            : "PONTE / BRIDGE"
                    ),
                    (Vector2){350.0f, 137.0f},
                    20.0f, 0.3f, RAYWHITE
                );

                for (unsigned board_type = 0;
                     board_type < 2; ++board_type) {
                    const ChronoHallBoard *board =
                        board_type == 0
                            ? &hall_session.hall.daily[category]
                            : &hall_session.hall.all_time[category];

                    float x = board_type == 0 ? 150.0f : 680.0f;
                    DrawTextEx(
                        heading,
                        board_type == 0
                            ? (english ? "DAILY TOP 10"
                                       : "TOP 10 GIORNALIERA")
                            : (english ? "ALL-TIME TOP 10"
                                       : "TOP 10 ASSOLUTA"),
                        (Vector2){x, 185.0f},
                        22.0f, 0.2f,
                        (Color){255, 214, 107, 255}
                    );

                    for (unsigned i = 0;
                         i < board->count; ++i) {
                        const ChronoHallEntry *entry =
                            &board->entries[i];

                        DrawTextEx(
                            regular,
                            TextFormat(
                                "%02u   %s       %u",
                                i + 1u,
                                entry->initials,
                                entry->score
                            ),
                            (Vector2){
                                x, 237.0f + (float)i * 31.0f
                            },
                            20.0f, 0.3f, RAYWHITE
                        );
                    }

                    if (board->count == 0) {
                        DrawTextEx(
                            regular,
                            english ? "No records yet"
                                    : "Nessun record",
                            (Vector2){x, 245.0f},
                            20.0f, 0.3f, LIGHTGRAY
                        );
                    }
                }

                DrawTextEx(
                    regular,
                    english
                        ? "H: Close Hall of Fame   |   R: New game"
                        : "H: Chiudi classifiche   |   R: Nuova partita",
                    (Vector2){280.0f, 602.0f},
                    19.0f, 0.3f,
                    (Color){255, 214, 107, 255}
                );
            }
        }

        EndMode2D();
        EndScissorMode();
        EndDrawing();
        if (frame_time_mode) {
            frame_samples[sample_count++] = (GetTime() - frame_start) * 1000.0;
            if (sample_count == FRAME_SAMPLES) {
                report_frames(frame_samples, sample_count, sample_width, sample_height,
                          sample_render_width, sample_render_height);
                sample_count = 0;
            }
        }

        if (screenshot_mode) {
            TakeScreenshot(argv[2]);
            break;
        }
    }

    if (frame_time_mode) report_frames(frame_samples, sample_count, sample_width, sample_height,
                          sample_render_width, sample_render_height);
    UnloadRenderTexture(mission_scene);
    UnloadRenderTexture(mission_canvas);
    if (heading_owned) UnloadFont(heading);
    if (regular_owned) UnloadFont(regular);
    if (kenney_bush.meshCount > 0) UnloadModel(kenney_bush);
    if (kenney_oak.meshCount > 0) UnloadModel(kenney_oak);
    UnloadModel(explorer);
    UnloadModel(clerk);
    UnloadModel(tower);
    UnloadModel(archive);
    UnloadModel(municipality);
    if (lighting_ready) UnloadShader(lighting);
    CloseWindow();
    return 0;
}
