#include "graphics3d_m004.h"
#include "viewport3d.h"
#include "mission_objective3d.h"
#include <math.h>
#ifdef __EMSCRIPTEN__
#include "web_input.h"
#endif

static ChronoM004Diorama draw_diorama;
static void *diorama_context;
void chrono_m004_3d_renderer(ChronoM004Diorama draw, void *context)
{
    draw_diorama = draw;
    diorama_context = context;
}

static const char *labels[2][15] = {
{"Attendi","Ispeziona distributore","Identifica impulso","Esamina faro","Esamina registro","Seleziona faro","Seleziona registro","Scopri contatto doppio","Abilita doppio contatto","Verifica faro","Verifica registro","Certifica configurazione","Registra origine comune","Convalida coerenza","Completa missione"},
{"Wait","Inspect distributor","Identify pulse","Examine beacon","Examine register","Select beacon","Select register","Discover dual contact","Enable dual contact","Verify beacon","Verify register","Certify configuration","Record common origin","Validate coherence","Complete mission"}
};
static void text(Font f, const char *value, int x, int y, int size, Color c)
{
    float fitted = (float)size;
    while (fitted > 12 && MeasureTextEx(f, value, fitted, 0.3f).x > 1252 - x)
        fitted -= 1;
    DrawTextEx(f, value, (Vector2){(float)x, (float)y}, fitted, 0.3f, c);
}
void chrono_m004_3d_present(RenderTexture2D canvas)
{
    ChronoViewport3D v = chrono_viewport3d(GetScreenWidth(), GetScreenHeight());
    BeginDrawing();
    ClearBackground(BLACK);
    DrawTexturePro(canvas.texture, (Rectangle){0,0,1280,-720},
        (Rectangle){v.x,v.y,v.width,v.height}, (Vector2){0,0}, 0, WHITE);
    EndDrawing();
}
bool chrono_m004_3d_frame(ChronoM004Session *s, bool en,
                         Font font, Font heading, RenderTexture2D canvas, RenderTexture2D scene)
{
    if (IsKeyPressed(KEY_ESCAPE)) {
        /* EndDrawing polls input: consume ESC before the selector sees it. */
        chrono_m004_3d_present(canvas);
        return true;
    }
    if (IsKeyPressed(KEY_R)) {
        chrono_m004_3d_restart(s);
    }
    s->animation_elapsed = fminf(2.4f, s->animation_elapsed + GetFrameTime());
    const bool animating = s->animation_elapsed < 2.4f;
    if (IsKeyPressed(KEY_TAB)) s->menu = !s->menu;
    if (IsKeyPressed(KEY_DOWN)) s->selected = (s->selected + 1) % 15;
    if (IsKeyPressed(KEY_UP)) s->selected = (s->selected + 14) % 15;
    if (IsKeyPressed(KEY_LEFT) && s->selected >= 8) s->selected -= 8;
    if (IsKeyPressed(KEY_RIGHT) && s->selected < 8)
        s->selected = (s->selected + 8) % 15;
    float mx, my;
    Vector2 mouse = GetMousePosition();
    bool inside = chrono_viewport3d_pointer(
        chrono_viewport3d(GetScreenWidth(), GetScreenHeight()), mouse.x, mouse.y, &mx, &my);
    bool click = false;
    if (s->menu && inside && IsMouseButtonPressed(MOUSE_BUTTON_LEFT)) {
        const int chosen=chrono_viewport3d_menu_action(mx,my,15,8);
        if (chosen>=0) {s->selected=chosen; click=true;}
    }
    if (!s->state.finished && !animating) {
        if (s->menu && (IsKeyPressed(KEY_ENTER) || click))
            chrono_m004_3d_action(s, (ChronoM004Action)chrono_mission_menu_action_id(4,s->selected));
        if (IsKeyPressed(KEY_SPACE) && s->animation_elapsed >= 2.4f) chrono_m004_3d_end(s);
    }
    const ChronoM004State *a = &s->state;
    BeginTextureMode(scene);
    ClearBackground((Color){34,48,67,255});
    if (draw_diorama) draw_diorama(s, en, font, false, diorama_context);
    EndTextureMode();
    /* Match M001: draw typography at the final framebuffer resolution.
     * Only the 3D scene is rasterized offscreen; pointer coordinates retain
     * the same logical 1280x720 fit as the HUD. */
    ChronoViewport3D v = chrono_viewport3d(GetScreenWidth(), GetScreenHeight());
    BeginDrawing();
    ClearBackground(BLACK);
    BeginScissorMode((int)ceilf(v.x), (int)ceilf(v.y),
                     (int)floorf(v.width), (int)floorf(v.height));
    BeginMode2D((Camera2D){.offset={v.x,v.y}, .zoom=v.scale});
    DrawRectangle(0,0,1280,720,(Color){34,48,67,255});
    DrawTextureRec(scene.texture, (Rectangle){0,0,1280,-CHRONO_DIORAMA_HEIGHT}, (Vector2){0,CHRONO_DIORAMA_TOP}, WHITE);
    if (draw_diorama) draw_diorama(s, en, font, true, diorama_context);
    DrawTextEx(heading,en ? "004 - Two Events, One Cause" : "004 - Due eventi, una causa",(Vector2){28,24},29,0.5f,RAYWHITE);
    text(font,chrono_mission_objective3d(4,en),28,60,18,GOLD);
    text(font,TextFormat(en ? "Character %s | Turn: %u | Action: %u/2%s" : "Personaggio %s | Turno: %u | Azione: %u/2%s",
         a->active_player==CHRONO_PLAYER_A?"1985":"2025",a->turn,
         chrono_turn_action_number(a->action_points),
         a->action_points==0 ? (en?" (spent)":" (esaurite)") : ""),28,610,20,RAYWHITE);
    const ChronoReplayMission *progress=chrono_replay_get(&s->replay.progress,4);
    text(font,TextFormat(en?"REPLAY | Wins: %u | Best turn: %u":"REPLAY | Vittorie: %u | Miglior turno: %u",
        progress->victories,progress->best_turn),760,610,17,GOLD);
    DrawRectangle(28,542,1224,62,(Color){27,40,54,255});
    text(font,TextFormat(en?"Beacon: %s | Register: %s | Historical contact: %u -> confirmed: %u":"Faro: %s | Registro: %s | Contatto storico: %u -> confermato: %u",
        a->beacon_active?"ON":"OFF",a->register_active?"ON":"OFF",(unsigned)a->configuration,(unsigned)a->propagated_configuration),38,547,19,RAYWHITE);
    text(font,TextFormat(en?"Checks B/R: %s/%s | Certification: %s | Common origin: %s | Coherence: %s":"Verifiche F/R: %s/%s | Certificazione: %s | Origine comune: %s | Coerenza: %s",
        a->beacon_verified?"OK":"--",a->register_verified?"OK":"--",a->configuration_certified?"OK":"--",a->common_origin_recorded?"OK":"--",a->coherence_validated?"OK":"--"),38,573,18,SKYBLUE);
    if (s->menu && !a->finished) {
        DrawRectangle(150,125,980,460,(Color){20,30,44,246});
        DrawRectangleLines(150,125,980,460,(Color){114,154,187,255});
        text(heading,en?"Mission 004 - Actions":"Missione 004 - Azioni",172,137,23,RAYWHITE);
        for (int i=0;i<15;++i) {
            const int action_id=chrono_mission_menu_action_id(4,i);
            ChronoM004State probe=*a;
            ChronoM004Result r=chrono_m004_apply(&probe,(ChronoM004Action)action_id);
            int x=(int)chrono_menu_left(i,8)+5, y=(int)chrono_menu_top(i,8)+4;
            if(i==s->selected) DrawRectangle(x-5,y-4,CHRONO_MENU_WIDTH,CHRONO_MENU_ROW,(Color){56,83,108,255});
            const Color color=r==CHRONO_M004_OK ? (Color){174,237,175,255}
                : (Color){151,160,172,255};
            const char *marker=r==CHRONO_M004_OK ? (en?"READY":"PRONTA")
                : r==CHRONO_M004_WRONG_PLAYER ? (en?"OTHER":"ALTRO")
                : (en?"LOCKED":"BLOCCATA");
            DrawTextEx(font,labels[en][action_id],(Vector2){x,y},17,0.2f,color);
            DrawTextEx(font,marker,(Vector2){x+375,y+2},13,0.1f,color);
        }
    }
    const char *feedback = en?"Ready":"Pronto";
    if (s->result != CHRONO_M004_OK) feedback=en?"Action refused: other character, missing prerequisite or no AP. State unchanged.":"Azione rifiutata: altro personaggio, prerequisito mancante o PA esauriti. Stato invariato.";
    else if (a->propagation_pending) feedback=en?"Historical change accepted; future updates only at end of turn.":"Modifica storica accettata: futuro aggiornato solo a fine turno.";
    else if (s->trace.changed) feedback=en
        ? TextFormat("Distributor -> beacon %s + register %s; old checks invalidated.",a->beacon_active?"ON":"OFF",a->register_active?"ON":"OFF")
        : TextFormat("Distributore -> faro %s + registro %s; verifiche precedenti invalidate.",a->beacon_active?"ON":"OFF",a->register_active?"ON":"OFF");
    text(font,feedback,28,640,19,YELLOW);
    if (a->finished) {
        DrawRectangle(180,170,920,360,(Color){19,29,43,250});
        DrawRectangleLines(180,170,920,360,GOLD);
        text(heading,a->victory?(en?"MISSION COMPLETED":"MISSIONE COMPLETATA"):(en?"MISSION FAILED":"MISSIONE FALLITA"),225,208,29,a->victory?GREEN:ORANGE);
        const ChronoReplayMission *record=chrono_replay_get(&s->replay.progress,4);
        text(font,TextFormat(en?"REPLAY | Wins: %u | Best turn: %u":"REPLAY | Vittorie: %u | Miglior turno: %u",record->victories,record->best_turn),225,394,22,GOLD);
        text(font,en?"R: replay from turn 1 | ESC: missions":"R: rigioca dal turno 1 | ESC: missioni",225,446,22,RAYWHITE);
    }
    text(font,s->save_error ? (en?"Progress save failed":"Salvataggio progresso fallito") : !s->store_enabled ? (en?"Progress storage unavailable (existing file preserved)":"Archivio progresso non disponibile (file esistente preservato)") : (en?"REPLAY progress storage ready":"Archivio progresso REPLAY disponibile"),28,696,14,LIGHTGRAY);
    text(font,en?"TAB menu | Arrows select | ENTER act | SPACE end turn | R restart | ESC missions":"TAB menu | Frecce scegli | INVIO agisci | SPAZIO fine turno | R ricomincia | ESC missioni",28,672,17,LIGHTGRAY);
    EndMode2D();
    EndScissorMode();
    EndDrawing();
    return false;
}
