/* Exercise the actual raylib frontend's event path without a display server.
 * Rendering calls are inert here; visual inspection still requires a display.
 */
#include "graphics3d_m003.h"
#include <assert.h>
#include "viewport3d.h"
#include <stdio.h>
#include <string.h>

static int pressed;
static float frame_time = 2.4f;
float GetFrameTime(void) { return frame_time; }
static bool clicked;
static Vector2 pointer;
static int width=1280, height=720;
static bool saw_paradox, saw_settled, saw_victory, saw_english, saw_italian;
static bool saw_objective_en, saw_objective_it;
static unsigned objective_count;
static bool test_hard;
static unsigned ready_hints, status_heading, menu_keys;
static unsigned space_button, exit_button;
static bool saw_first_action_en, saw_first_action_it, saw_second_action_it, saw_spent_it;
static bool ending, in_texture, in_hud;

bool IsKeyPressed(int key) { return pressed==key; }
bool IsMouseButtonPressed(int button) { (void)button; return clicked; }
Vector2 GetMousePosition(void) { return pointer; }
int GetScreenWidth(void) { return width; }
int GetScreenHeight(void) { return height; }
double GetTime(void) { return 1; }
bool CheckCollisionPointRec(Vector2 p, Rectangle r)
{ return p.x>=r.x && p.x<r.x+r.width && p.y>=r.y && p.y<r.y+r.height; }
Vector2 MeasureTextEx(Font f, const char *s, float size, float spacing)
{ (void)f; (void)spacing; return (Vector2){strlen(s)*size*0.5f,size}; }
void DrawTextEx(Font f,const char *s,Vector2 p,float size,float spacing,Color c)
{
    (void)f; (void)p; (void)size; (void)spacing; (void)c;
    assert(!in_texture && in_hud);
    if(!strcmp(s,"Mission status")||!strcmp(s,"Stato missione")) { ++status_heading; assert(p.y==441); }
    if(!strcmp(s,"READY")||!strcmp(s,"PRONTA")||!strcmp(s,"LOCKED")||
       !strcmp(s,"BLOCCATA")||!strcmp(s,"OTHER")||!strcmp(s,"ALTRO")||
       !strcmp(s,"PARADOX")||!strcmp(s,"PARADOSSO")) ++ready_hints;
    if(!strcmp(s,"Marty 1985 | Turn: 1 | Action: 1/2")) saw_first_action_en=true;
    if(!strcmp(s,"Marty 1985 | Turno: 1 | Azione: 1/2")) saw_first_action_it=true;
    if(!strcmp(s,"Marty 1985 | Turno: 1 | Azione: 2/2")) saw_second_action_it=true;
    if(!strcmp(s,"Marty 1985 | Turno: 1 | Azione: 2/2 (esaurite)")) saw_spent_it=true;
    if(strstr(s,"Objective:")) { saw_objective_en=true; ++objective_count; assert(p.y==60); }
    if(strstr(s,"Scopo:")) { saw_objective_it=true; ++objective_count; assert(p.y==60); }
    if(strstr(s,"Cancellazione rifiutata")) saw_paradox=true;
    if(strstr(s,"registro 2025 valido")) saw_settled=true;
    if(strstr(s,"MISSIONE COMPLETATA")) saw_victory=true;
    if(strstr(s,"Arrows select")) {saw_english=true; ++menu_keys; assert(p.y==562);}
    if(strstr(s,"Frecce scegli")) {saw_italian=true; ++menu_keys; assert(p.y==562);}
    if(strstr(s,"SPACE | End turn")||strstr(s,"SPAZIO | Fine turno")) ++space_button;
    if(strstr(s,"ESC | Exit")||strstr(s,"ESC | Esci")) ++exit_button;
}
const char *TextFormat(const char *format, ...);
/* Keep the real formatter semantics with a small ring of buffers. */
#include <stdarg.h>
const char *TextFormat(const char *format, ...)
{
    static char buffers[4][1024]; static unsigned next;
    char *buffer=buffers[next++%4];
    va_list args; va_start(args,format);
    vsnprintf(buffer,1024,format,args); va_end(args); return buffer;
}
void BeginTextureMode(RenderTexture2D t) {(void)t; in_texture=true;}
void EndTextureMode(void) {in_texture=false;}
void BeginMode2D(Camera2D c) {
    assert(c.zoom==(float)width/1280.0f);
    assert(c.offset.x==0 && c.offset.y==50);
    in_hud=true;
}
void EndMode2D(void) {in_hud=false;}
void BeginScissorMode(int x,int y,int w,int h)
{(void)x;(void)y;(void)w;(void)h;}
void EndScissorMode(void) {}
void BeginDrawing(void) {}
void EndDrawing(void) {ending=true;}
void ClearBackground(Color c) {(void)c;}
void BeginMode3D(Camera3D c) {(void)c;}
void EndMode3D(void) {}
void DrawTexturePro(Texture2D t,Rectangle a,Rectangle b,Vector2 v,float f,Color c)
{(void)t;(void)a;(void)b;(void)v;(void)f;(void)c;}
void DrawTextureRec(Texture2D t,Rectangle r,Vector2 v,Color c)
{(void)t;(void)c; assert(r.width==1280 && r.height==-720 && v.x==0 && v.y==0);}
void DrawCube(Vector3 v,float x,float y,float z,Color c)
{(void)v;(void)x;(void)y;(void)z;(void)c;}
void DrawSphere(Vector3 v,float r,Color c) {(void)v;(void)r;(void)c;}
void DrawLine3D(Vector3 a,Vector3 b,Color c) {(void)a;(void)b;(void)c;}
void DrawRectangle(int x,int y,int w,int h,Color c)
{(void)x;(void)y;(void)w;(void)h;(void)c;}

void DrawRectangleLines(int x,int y,int w,int h,Color c)
{(void)x;(void)y;(void)w;(void)h;(void)c;}

static void frame(ChronoM003Session *s,int key,bool en)
{
    pressed=key; ending=false; objective_count=0; ready_hints=0; status_heading=0; menu_keys=0; space_button=0; exit_button=0;
    assert(!chrono_m003_3d_frame(s,en,test_hard,(Font){0},(Font){0},(RenderTexture2D){0},(RenderTexture2D){0}));
    assert(ending && objective_count==1);
    assert(status_heading==(unsigned)(s->menu&&!s->state.finished));
    assert(menu_keys==status_heading && space_button==1 && exit_button==1); pressed=0;
}
static void action(ChronoM003Session *s,int index)
{
    if(!s->menu) frame(s,KEY_TAB,false);
    while(chrono_mission_menu_action_id(3,s->selected)!=index) frame(s,KEY_DOWN,false);
    frame(s,KEY_ENTER,false);
    assert(s->result==CHRONO_M003_OK);
    assert(!s->menu);
}
int main(void)
{
    ChronoM003Session s={0};
    chrono_3d_replay_init(&s.replay);
    chrono_m003_3d_restart(&s);
    /* A click outside the logical viewport must not execute an action. */
    width=1600; height=1000; clicked=true; pointer=(Vector2){0,0};
    frame(&s,0,true); assert(s.state.action_points==2 && !s.menu);
    /* Footer button opens and closes exactly the same TAB menu without AP. */
    ChronoM003State before_button=s.state;
    clicked=true; pointer=(Vector2){(CHRONO_ACTIONS_BUTTON_X+10)*1.25f,
        50+(CHRONO_ACTIONS_BUTTON_Y+10)*1.25f};
    frame(&s,0,true); assert(s.menu&&!memcmp(&s.state,&before_button,sizeof(before_button)));
    frame(&s,0,false); assert(!s.menu&&!memcmp(&s.state,&before_button,sizeof(before_button)));
    clicked=false;
    frame(&s,KEY_TAB,false); assert(s.menu);
    assert(ready_hints>0);
    test_hard=true; frame(&s,0,false); assert(ready_hints==0);
    test_hard=false; frame(&s,0,false); assert(ready_hints>0);
    /* Scaled click on Consult archive (letterbox offset 50, scale 1.25). */
    clicked=true;
    pointer=(Vector2){(chrono_menu_left(9,7)+10)*1.25f,50+(chrono_menu_top(9,7)+10)*1.25f};
    frame(&s,0,false); clicked=false;
    assert(s.state.equipment_inspected && s.state.action_points==1);
    assert(!s.menu); /* Reveal the animation after an accepted action. */
    /* Execution and turn changes wait for the accepted presentation. */
    frame_time=0.1f;
    ChronoM003State during=s.state;
    frame(&s,KEY_ENTER,false);
    frame(&s,KEY_SPACE,false);
    assert(!memcmp(&during,&s.state,sizeof(during)));
    assert(s.animation_action==CHRONO_M003_INSPECT_EQUIPMENT);
    frame_time=2.4f;
    action(&s,2); frame(&s,KEY_SPACE,false);
    action(&s,3); action(&s,4); frame(&s,KEY_SPACE,false);
    ChronoM003State before=s.state;
    if(!s.menu) frame(&s,KEY_TAB,false);
    while(chrono_mission_menu_action_id(3,s.selected)!=6) frame(&s,KEY_DOWN,false);
    frame(&s,KEY_ENTER,false);
    assert(saw_paradox && !memcmp(&before,&s.state,sizeof(before)));
    assert(s.menu); /* Rejected actions keep the menu available. */
    action(&s,5); action(&s,7);
    assert(s.state.safety_pending && !s.state.people_safe);
    frame(&s,KEY_SPACE,false); assert(saw_settled);
    action(&s,8); action(&s,9); frame(&s,KEY_SPACE,false);
    action(&s,10); action(&s,11); frame(&s,KEY_SPACE,false);
    action(&s,12); action(&s,13); frame(&s,KEY_SPACE,false);
    assert(saw_victory && s.state.victory && s.state.turn==6);
    frame(&s,0,false);
    assert(s.replay.progress.missions[2].victories==1);
    frame(&s,KEY_R,false);
    assert(s.state.turn==1 && s.state.action_points==2 && !s.state.warning_transmitted);
    assert(s.selected==0 && !s.menu);
    assert(s.replay.progress.missions[2].victories==1);
    frame(&s,KEY_TAB,false); assert(s.menu);
    frame(&s,KEY_TAB,false); assert(!s.menu);
    frame(&s,KEY_ENTER,false); assert(s.state.action_points==2);
    clicked=true; pointer=(Vector2){(CHRONO_SPACE_BUTTON_X+10)*1.25f,
        50+(CHRONO_ACTIONS_BUTTON_Y+10)*1.25f};
    const int old_player=(int)s.state.active_player;
    frame(&s,0,false); assert((int)s.state.active_player!=old_player && s.state.action_points==2);
    pointer=(Vector2){(CHRONO_EXIT_BUTTON_X+10)*1.25f,
        50+(CHRONO_ACTIONS_BUTTON_Y+10)*1.25f};
    ending=false;
    assert(chrono_m003_3d_frame(&s,false,false,(Font){0},(Font){0},(RenderTexture2D){0},(RenderTexture2D){0}));
    assert(ending); clicked=false;
    pressed=KEY_ESCAPE; ending=false;
    assert(chrono_m003_3d_frame(&s,false,false,(Font){0},(Font){0},(RenderTexture2D){0},(RenderTexture2D){0}));
    assert(ending); /* ESC must poll input before returning to the selector. */
    assert(saw_english && saw_italian && saw_objective_en && saw_objective_it);
    assert(saw_first_action_en && saw_first_action_it && saw_second_action_it && saw_spent_it);
    puts("3D M003 frontend: mouse/letterbox, keyboard, full win, feedback IT/EN, REPLAY, ESC OK");
    return 0;
}
