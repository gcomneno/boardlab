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
    CHRONO_DIORAMA_TOP=0, CHRONO_DIORAMA_HEIGHT=720,
    CHRONO_SETUP_BACK_X=820, CHRONO_SETUP_BACK_Y=465,
    CHRONO_SETUP_BACK_WIDTH=230, CHRONO_SETUP_BACK_HEIGHT=44,
    CHRONO_SETUP_OPTION_X=250, CHRONO_SETUP_OPTION_Y=326,
    CHRONO_SETUP_OPTION_WIDTH=780, CHRONO_SETUP_OPTION_HEIGHT=52,
    CHRONO_SETUP_OPTION_STEP=60,
    CHRONO_MISSION_CARD_X=180, CHRONO_MISSION_CARD_Y=165,
    CHRONO_MISSION_CARD_WIDTH=920, CHRONO_MISSION_CARD_HEIGHT=66,
    CHRONO_MISSION_CARD_STEP=78, CHRONO_MISSION_BACK_X=820,
    CHRONO_MISSION_BACK_Y=620, CHRONO_MISSION_BACK_WIDTH=280,
    CHRONO_MISSION_BACK_HEIGHT=52,
    CHRONO_ACTIONS_BUTTON_X=28, CHRONO_ACTIONS_BUTTON_Y=657,
    CHRONO_ACTIONS_BUTTON_WIDTH=158, CHRONO_ACTIONS_BUTTON_HEIGHT=44,
    CHRONO_SPACE_BUTTON_X=202, CHRONO_SPACE_BUTTON_WIDTH=224,
    CHRONO_EXIT_BUTTON_X=442, CHRONO_EXIT_BUTTON_WIDTH=158
};

static inline int chrono_viewport3d_actions_button(float x, float y)
{
    return x>=CHRONO_ACTIONS_BUTTON_X && x<CHRONO_ACTIONS_BUTTON_X+CHRONO_ACTIONS_BUTTON_WIDTH &&
        y>=CHRONO_ACTIONS_BUTTON_Y && y<CHRONO_ACTIONS_BUTTON_Y+CHRONO_ACTIONS_BUTTON_HEIGHT;
}

static inline int chrono_viewport3d_space_button(float x, float y)
{
    return x>=CHRONO_SPACE_BUTTON_X && x<CHRONO_SPACE_BUTTON_X+CHRONO_SPACE_BUTTON_WIDTH &&
        y>=CHRONO_ACTIONS_BUTTON_Y && y<CHRONO_ACTIONS_BUTTON_Y+CHRONO_ACTIONS_BUTTON_HEIGHT;
}

static inline int chrono_viewport3d_exit_button(float x, float y)
{
    return x>=CHRONO_EXIT_BUTTON_X && x<CHRONO_EXIT_BUTTON_X+CHRONO_EXIT_BUTTON_WIDTH &&
        y>=CHRONO_ACTIONS_BUTTON_Y && y<CHRONO_ACTIONS_BUTTON_Y+CHRONO_ACTIONS_BUTTON_HEIGHT;
}

/* Display the next/current action ordinal, not the number of AP left.
 * Both actions already spent are indicated separately by the HUD. */
static inline unsigned chrono_turn_action_number(unsigned remaining)
{
    return remaining >= 2 ? 1u : 2u;
}

static inline int chrono_viewport3d_setup_back(float x, float y)
{
    return x >= CHRONO_SETUP_BACK_X &&
           x < CHRONO_SETUP_BACK_X + CHRONO_SETUP_BACK_WIDTH &&
           y >= CHRONO_SETUP_BACK_Y &&
           y < CHRONO_SETUP_BACK_Y + CHRONO_SETUP_BACK_HEIGHT;
}

static inline int chrono_viewport3d_setup_option(float x, float y)
{
    if (x < CHRONO_SETUP_OPTION_X || x >= CHRONO_SETUP_OPTION_X + CHRONO_SETUP_OPTION_WIDTH)
        return 0;
    for (int i=0; i<2; ++i) {
        float top=CHRONO_SETUP_OPTION_Y+i*CHRONO_SETUP_OPTION_STEP;
        if (y>=top && y<top+CHRONO_SETUP_OPTION_HEIGHT) return i+1;
    }
    return 0;
}

static inline int chrono_viewport3d_mission_card(float x, float y)
{
    if (x < CHRONO_MISSION_CARD_X || x >= CHRONO_MISSION_CARD_X + CHRONO_MISSION_CARD_WIDTH)
        return 0;
    for (int i=0; i<5; ++i) {
        float top=CHRONO_MISSION_CARD_Y+i*CHRONO_MISSION_CARD_STEP;
        if (y>=top && y<top+CHRONO_MISSION_CARD_HEIGHT) return i+1;
    }
    return 0;
}

static inline int chrono_viewport3d_mission_back(float x, float y)
{
    return x>=CHRONO_MISSION_BACK_X && x<CHRONO_MISSION_BACK_X+CHRONO_MISSION_BACK_WIDTH &&
        y>=CHRONO_MISSION_BACK_Y && y<CHRONO_MISSION_BACK_Y+CHRONO_MISSION_BACK_HEIGHT;
}

/* Logical screen-space hit target for a labelled 3D prop. The vertical
 * projection spans its top and base, with modest padding for its sides. */
static inline int chrono_viewport3d_label_hover(float x,float y,
                                                float top_x,float top_y,
                                                float base_x,float base_y)
{
    float h=base_y>top_y?base_y-top_y:top_y-base_y;
    float half_width=28.0f+h*0.4f;
    if(half_width<42) half_width=42;
    if(half_width>88) half_width=88;
    float left=(top_x<base_x?top_x:base_x)-half_width;
    float right=(top_x>base_x?top_x:base_x)+half_width;
    float top=(top_y<base_y?top_y:base_y)-15;
    float bottom=(top_y>base_y?top_y:base_y)+15;
    return x>=left&&x<=right&&y>=top&&y<=bottom;
}

/* Presentation-only order. Stable across a mission, language, and restart;
 * each action ID occurs once. M001 already has a curated mixed catalogue. */
static inline int chrono_mission_menu_action_id(int mission, int slot)
{
    static const int m2[] = {7,1,11,4,0,9,5,12,3,8,2,10,6};
    static const int m3[] = {6,10,2,13,5,0,8,4,11,1,7,12,3,9};
    static const int m4[] = {10,5,14,2,8,0,12,4,7,13,1,9,6,11,3};
    static const int m5[] = {6,12,3,0,10,5,14,8,1,11,4,13,7,2,9};
    switch (mission) {
    case 2: return slot >= 0 && slot < 13 ? m2[slot] : -1;
    case 3: return slot >= 0 && slot < 14 ? m3[slot] : -1;
    case 4: return slot >= 0 && slot < 15 ? m4[slot] : -1;
    case 5: return slot >= 0 && slot < 15 ? m5[slot] : -1;
    default: return -1;
    }
}

static inline int chrono_mission_menu_slot(int mission, int action_id)
{
    for (int slot = 0; slot < 15; ++slot)
        if (chrono_mission_menu_action_id(mission, slot) == action_id && action_id >= 0)
            return slot;
    return -1;
}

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
