#include "viewport3d.h"
#include <assert.h>
#include <math.h>
#include <stdio.h>

static void check(int w, int h)
{
    ChronoViewport3D v = chrono_viewport3d(w, h);
    float x, y;
    assert(fabsf(v.width / v.height - 1280.0f / 720.0f) < 0.0001f);
    assert(chrono_viewport3d_pointer(v, v.x + v.width / 2,
        v.y + v.height / 2, &x, &y));
    assert(fabsf(x - 640) < 0.001f && fabsf(y - 360) < 0.001f);
    assert(!chrono_viewport3d_pointer(v, v.x - 1, v.y, &x, &y));
    assert(!chrono_viewport3d_pointer(v, v.x, v.y - 1, &x, &y));
    assert(!chrono_viewport3d_pointer(v, v.x + v.width, v.y, &x, &y));
    assert(!chrono_viewport3d_pointer(v, v.x, v.y + v.height, &x, &y));
    for (int i = 0; i < 26; ++i) {
        float ax = 172.0f + (float)(i / 13) * 485.0f;
        float ay = 184.0f + (float)(i % 13) * 29.0f;
        assert(chrono_viewport3d_pointer(v, v.x + ax * v.scale,
            v.y + ay * v.scale, &x, &y));
        assert(chrono_viewport3d_action(x, y) == i);
    }
    assert(chrono_viewport3d_action(640, 100) == -1);
    assert(chrono_viewport3d_pointer(v,v.x+(CHRONO_ACTIONS_BUTTON_X+10)*v.scale,
        v.y+(CHRONO_ACTIONS_BUTTON_Y+10)*v.scale,&x,&y));
    assert(chrono_viewport3d_actions_button(x,y));
    assert(chrono_viewport3d_action(x,y)==-1);
    assert(!chrono_viewport3d_actions_button(CHRONO_ACTIONS_BUTTON_X-1,CHRONO_ACTIONS_BUTTON_Y));
    for (int i=0;i<2;++i) {
        float bx=i?CHRONO_EXIT_BUTTON_X+10:CHRONO_SPACE_BUTTON_X+10;
        assert(chrono_viewport3d_pointer(v,v.x+bx*v.scale,
            v.y+(CHRONO_ACTIONS_BUTTON_Y+10)*v.scale,&x,&y));
        assert(chrono_viewport3d_space_button(x,y)==!i);
        assert(chrono_viewport3d_exit_button(x,y)==i);
        assert(!chrono_viewport3d_actions_button(x,y));
        assert(chrono_viewport3d_action(x,y)==-1);
    }
    assert(!chrono_viewport3d_space_button(CHRONO_SPACE_BUTTON_X-1,CHRONO_ACTIONS_BUTTON_Y));
    assert(!chrono_viewport3d_exit_button(CHRONO_EXIT_BUTTON_X+CHRONO_EXIT_BUTTON_WIDTH,CHRONO_ACTIONS_BUTTON_Y));

    for(int i=0;i<5;++i){
        float mx=CHRONO_MISSION_CARD_X+10;
        float my=CHRONO_MISSION_CARD_Y+i*CHRONO_MISSION_CARD_STEP+10;
        assert(chrono_viewport3d_pointer(v,v.x+mx*v.scale,v.y+my*v.scale,&x,&y));
        assert(chrono_viewport3d_mission_card(x,y)==i+1);
    }
    assert(!chrono_viewport3d_mission_card(CHRONO_MISSION_CARD_X+10,
        CHRONO_MISSION_CARD_Y+CHRONO_MISSION_CARD_HEIGHT+2));
    assert(chrono_viewport3d_mission_back(CHRONO_MISSION_BACK_X+1,CHRONO_MISSION_BACK_Y+1));
    assert(!chrono_viewport3d_mission_card(CHRONO_MISSION_BACK_X+1,CHRONO_MISSION_BACK_Y+1));
    for(int i=0;i<2;++i){
        float ox=CHRONO_SETUP_OPTION_X+10;
        float oy=CHRONO_SETUP_OPTION_Y+i*CHRONO_SETUP_OPTION_STEP+10;
        assert(chrono_viewport3d_pointer(v,v.x+ox*v.scale,v.y+oy*v.scale,&x,&y));
        assert(chrono_viewport3d_setup_option(x,y)==i+1);
    }
    assert(!chrono_viewport3d_setup_option(CHRONO_SETUP_BACK_X+1,CHRONO_SETUP_BACK_Y+1));

    assert(chrono_viewport3d_pointer(v,v.x+(CHRONO_SETUP_BACK_X+1)*v.scale,
        v.y+(CHRONO_SETUP_BACK_Y+1)*v.scale,&x,&y));
    assert(chrono_viewport3d_setup_back(x,y));
    assert(!chrono_viewport3d_setup_back(CHRONO_SETUP_BACK_X-1,CHRONO_SETUP_BACK_Y));
    assert(!chrono_viewport3d_setup_back(CHRONO_SETUP_BACK_X+CHRONO_SETUP_BACK_WIDTH,
        CHRONO_SETUP_BACK_Y));

    for (int count=13; count<=15; ++count) {
        int rows=(count+1)/2;
        for(int i=0;i<count;++i) {
            float ax=chrono_menu_left(i,rows)+10;
            float ay=chrono_menu_top(i,rows)+10;
            assert(chrono_viewport3d_pointer(v,v.x+ax*v.scale,v.y+ay*v.scale,&x,&y));
            assert(chrono_viewport3d_menu_action(x,y,count,rows)==i);
        }
        assert(chrono_viewport3d_menu_action(640,100,count,rows)==-1);
        assert(chrono_viewport3d_menu_action(chrono_menu_left(count,rows)+10,
            chrono_menu_top(count,rows)+10,count,rows)==-1);
    }

}

int main(void)
{
    for(int m=2;m<=5;++m) {
        const int count=m==2?13:m==3?14:15;
        unsigned seen=0;
        int ordered_neighbours=0;
        for(int slot=0;slot<count;++slot) {
            int id=chrono_mission_menu_action_id(m,slot);
            assert(id>=0 && id<count && !(seen & (1u<<id)));
            seen |= 1u<<id;
            assert(chrono_mission_menu_slot(m,id)==slot);
            if(slot>0 && id==chrono_mission_menu_action_id(m,slot-1)+1)
                ++ordered_neighbours;
        }
        assert(seen==(1u<<count)-1);
        assert(ordered_neighbours<2);
        assert(chrono_mission_menu_action_id(m,count)==-1);
        assert(chrono_mission_menu_action_id(m,-1)==-1);
        assert(chrono_mission_menu_slot(m,-1)==-1);
    }
    assert(chrono_viewport3d_label_hover(380,210,390,140,390,290));
    assert(!chrono_viewport3d_label_hover(40,110,390,140,390,290));
    assert(!chrono_viewport3d_label_hover(390,330,390,140,390,290));
    assert(chrono_viewport3d_label_hover(800,315,800,308,800,320));
    assert(chrono_turn_action_number(2)==1);
    assert(chrono_turn_action_number(1)==2);
    assert(chrono_turn_action_number(0)==2);
    check(1280, 720);
    check(800, 600);
    check(1200, 500);
    check(480, 800);
    check(1, 1);
    check(0, 0);
    puts("3D viewport: aspect, inverse, bars and all 26 menu hitboxes OK");
    return 0;
}
