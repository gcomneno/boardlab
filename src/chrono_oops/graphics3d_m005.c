#include "graphics3d_m005.h"
#include "viewport3d.h"
#include "action_menu_button3d.h"
#include "mission_objective3d.h"
#include <math.h>
#ifdef __EMSCRIPTEN__
#include "web_input.h"
#endif

static ChronoM005Diorama draw_diorama;
static void *diorama_context;
void chrono_m005_3d_renderer(ChronoM005Diorama draw, void *context)
{
    draw_diorama = draw;
    diorama_context = context;
}

static const char *labels[2][15] = {
{"Attendi","Ispeziona orologio","Identifica ritardo","Consulta archivio","Rileva inversione","Correzione superficiale","Riconosci insufficienza","Osserva ordine reale","Conserva prova","Confronta prove","Ricostruisci ordine","Certifica fonte","Registra provenienza","Convalida cronologia","Completa campagna"},
{"Wait","Inspect clock","Identify clock loss","Consult archive","Detect inversion","Superficial correction","Recognize insufficiency","Observe real order","Preserve evidence","Compare evidence","Reconstruct order","Certify source","Record provenance","Validate chronology","Complete campaign"}
};
static void text(Font f, const char *value, int x, int y, int size, Color c)
{
    float fitted = (float)size;
    while (fitted > 12 && MeasureTextEx(f, value, fitted, 0.3f).x > 1252 - x)
        fitted -= 1;
    DrawTextEx(f, value, (Vector2){(float)x, (float)y}, fitted, 0.3f, c);
}
static void menu_status_text(Font f, const char *value, int x, int y, int size, Color c)
{
    float fitted=(float)size;
    while(fitted>12 && MeasureTextEx(f,value,fitted,0.3f).x>1108-x) fitted-=1;
    DrawTextEx(f,value,(Vector2){(float)x,(float)y},fitted,0.3f,c);
}
void chrono_m005_3d_present(RenderTexture2D canvas)
{
    ChronoViewport3D v = chrono_viewport3d(GetScreenWidth(), GetScreenHeight());
    BeginDrawing();
    ClearBackground(BLACK);
    DrawTexturePro(canvas.texture, (Rectangle){0,0,1280,-720},
        (Rectangle){v.x,v.y,v.width,v.height}, (Vector2){0,0}, 0, WHITE);
    EndDrawing();
}
bool chrono_m005_3d_frame(ChronoM005Session *s, bool en, bool hard,
                         Font font, Font heading, RenderTexture2D canvas, RenderTexture2D scene)
{
    float mx, my;
    Vector2 mouse = GetMousePosition();
    bool inside = chrono_viewport3d_pointer(
        chrono_viewport3d(GetScreenWidth(), GetScreenHeight()), mouse.x, mouse.y, &mx, &my);
    const bool pointer_click=inside&&IsMouseButtonPressed(MOUSE_BUTTON_LEFT);
    const bool space_hover=inside&&chrono_viewport3d_space_button(mx,my);
    const bool exit_hover=inside&&chrono_viewport3d_exit_button(mx,my);
    if (IsKeyPressed(KEY_ESCAPE) || (exit_hover && pointer_click)) {
        /* EndDrawing polls input: consume ESC before the selector sees it. */
        chrono_m005_3d_present(canvas);
        return true;
    }
    if (IsKeyPressed(KEY_R)) {
        chrono_m005_3d_restart(s);
    }
    s->animation_elapsed = fminf(2.4f, s->animation_elapsed + GetFrameTime());
    const bool animating = s->animation_elapsed < 2.4f;
    if (IsKeyPressed(KEY_DOWN)) s->selected = (s->selected + 1) % 15;
    if (IsKeyPressed(KEY_UP)) s->selected = (s->selected + 14) % 15;
    if (IsKeyPressed(KEY_LEFT) && s->selected >= 8) s->selected -= 8;
    if (IsKeyPressed(KEY_RIGHT) && s->selected < 8)
        s->selected = (s->selected + 8) % 15;
    const bool actions_hover=inside&&chrono_viewport3d_actions_button(mx,my);
    const bool actions_clicked=actions_hover&&pointer_click;
    if(!s->state.finished&&!animating&&(IsKeyPressed(KEY_TAB)||actions_clicked))
        s->menu=!s->menu;
    const bool space_clicked=space_hover&&pointer_click;
    bool click = false;
    if (s->menu && inside && !actions_clicked && !space_clicked && pointer_click) {
        const int chosen=chrono_viewport3d_menu_action(mx,my,15,8);
        if (chosen>=0) {s->selected=chosen; click=true;}
    }
    if (!s->state.finished && !animating) {
        if (s->menu && (IsKeyPressed(KEY_ENTER) || click))
            chrono_m005_3d_action(s, (ChronoM005Action)chrono_mission_menu_action_id(5,s->selected));
        if ((IsKeyPressed(KEY_SPACE)||space_clicked) && s->animation_elapsed >= 2.4f) chrono_m005_3d_end(s);
    }
    const ChronoM005State *a = &s->state;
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
    DrawTextEx(heading,en ? "005 - The Minute That Never Existed" : "005 - Il minuto mai esistito",(Vector2){28,24},29,0.5f,RAYWHITE);
    text(font,chrono_mission_objective3d(5,en),28,60,18,GOLD);
    text(font,TextFormat(en ? "Character %s | Turn: %u | Action: %u/2%s" : "Personaggio %s | Turno: %u | Azione: %u/2%s",
         a->active_player==CHRONO_PLAYER_A?"1985":"2025",a->turn,
         chrono_turn_action_number(a->action_points),
         a->action_points==0 ? (en?" (spent)":" (esaurite)") : ""),28,610,20,RAYWHITE);
    if (s->menu && !a->finished) {
        DrawRectangle(150,125,980,460,(Color){20,30,44,246});
        DrawRectangleLines(150,125,980,460,(Color){114,154,187,255});
        text(heading,en?"Mission 005 - Actions":"Missione 005 - Azioni",172,137,23,RAYWHITE);
        for (int i=0;i<15;++i) {
            const int action_id=chrono_mission_menu_action_id(5,i);
            ChronoM005State probe=*a;
            ChronoM005Result r=chrono_m005_apply(&probe,(ChronoM005Action)action_id);
            int x=(int)chrono_menu_left(i,8)+5, y=(int)chrono_menu_top(i,8)+4;
            if(i==s->selected) DrawRectangle(x-5,y-4,CHRONO_MENU_WIDTH,CHRONO_MENU_ROW,(Color){56,83,108,255});
            const Color color=hard ? (Color){228,229,224,255} : r==CHRONO_M005_OK ? (Color){174,237,175,255}
                : (Color){151,160,172,255};
            const char *marker=hard ? "" : r==CHRONO_M005_OK ? (en?"READY":"PRONTA")
                : r==CHRONO_M005_WRONG_PLAYER ? (en?"OTHER":"ALTRO")
                : (en?"LOCKED":"BLOCCATA");
            DrawTextEx(font,labels[en][action_id],(Vector2){x,y},17,0.2f,color);
            DrawTextEx(font,marker,(Vector2){x+375,y+2},13,0.1f,color);
        }
        chrono_draw_menu_keys(font,en);
        text(heading,en?"Mission status":"Stato missione",172,441,17,RAYWHITE);
        menu_status_text(font,TextFormat(en?"Clock: -%us | Timestamps: %s | Independent evidence: %s | Order reconstructed: %s":"Orologio: -%us | Orari: %s | Prova indipendente: %s | Ordine ricostruito: %s",
        a->clock_loss_seconds,a->timestamps_show_inversion?(en?"INVERTED":"INVERTITI"):(en?"CORRECTED":"CORRETTI"),a->independent_evidence_available?"OK":"--",a->real_order_reconstructed?"OK":"--"),172,467,16,RAYWHITE);
        menu_status_text(font,TextFormat(en?"Evidence compared: %s | Source certified: %s | Provenance: %s | Chronology: %s":"Prove confrontate: %s | Fonte certificata: %s | Provenienza: %s | Cronologia: %s",
        a->evidence_compared?"OK":"--",a->original_source_certified?"OK":"--",a->historical_provenance_recorded?"OK":"--",a->chronology_validated?"OK":"--"),172,495,16,SKYBLUE);
    }
    const char *ready = en?"Ready":"Pronto";
    const char *feedback = ready;
    if (s->result != CHRONO_M005_OK) feedback=en?"Action refused: other character, missing prerequisite or no AP. State unchanged.":"Azione rifiutata: altro personaggio, prerequisito mancante o PA esauriti. Stato invariato.";
    else if (a->evidence_propagation_pending) feedback=en?"Historical change accepted; future updates only at end of turn.":"Modifica storica accettata: futuro aggiornato solo a fine turno.";
    else if (a->superficial_correction) feedback=en?"Corrected timestamps are not evidence: recognize insufficiency and restore the original archive.":"Gli orari corretti non sono prove: riconosci insufficienza e ripristina l'archivio originale.";
    else if (s->trace.changed) feedback=en?"Preserved evidence -> available in 2025. Actual signal precedes response; clock still loses 60s.":"Prova conservata -> disponibile nel 2025. Segnale prima della risposta; orologio ancora in ritardo di 60s.";
    if (feedback==ready)
        text(font,feedback,830,610,18,YELLOW);
    else text(font,feedback,28,635,18,YELLOW);
    if (a->finished) {
        DrawRectangle(180,170,920,360,(Color){19,29,43,250});
        DrawRectangleLines(180,170,920,360,GOLD);
        text(heading,a->victory?(en?"MISSION COMPLETED":"MISSIONE COMPLETATA"):(en?"MISSION FAILED":"MISSIONE FALLITA"),225,208,29,a->victory?GREEN:ORANGE);
        const ChronoReplayMission *record=chrono_replay_get(&s->replay.progress,5);
        text(font,TextFormat(en?"REPLAY | Wins: %u | Best turn: %u":"REPLAY | Vittorie: %u | Miglior turno: %u",record->victories,record->best_turn),225,394,22,GOLD);
        text(font,en?"R: replay from turn 1 | ESC: missions":"R: rigioca dal turno 1 | ESC: missioni",225,446,22,RAYWHITE);
    }
#ifndef __EMSCRIPTEN__
    if(s->save_error || !s->store_enabled)
        text(font,s->save_error ? (en?"Progress save failed":"Salvataggio progresso fallito")
            : (en?"Progress storage unavailable (existing file preserved)":"Archivio progresso non disponibile (file esistente preservato)"),620,684,12,LIGHTGRAY);
#endif
    chrono_draw_footer(font,en,s->menu,!a->finished&&!animating,true,
                       actions_hover,space_hover,exit_hover);
    EndMode2D();
    EndScissorMode();
    EndDrawing();
    return false;
}
