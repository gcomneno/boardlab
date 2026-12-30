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
    check(1280, 720);
    check(800, 600);
    check(1200, 500);
    check(480, 800);
    check(1, 1);
    check(0, 0);
    puts("3D viewport: aspect, inverse, bars and all 26 menu hitboxes OK");
    return 0;
}
