#include "graphics3d_m005.h"
#include "viewport3d.h"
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
void chrono_m005_3d_present(RenderTexture2D canvas)
{
    ChronoViewport3D v = chrono_viewport3d(GetScreenWidth(), GetScreenHeight());
    BeginDrawing();
    ClearBackground(BLACK);
    DrawTexturePro(canvas.texture, (Rectangle){0,0,1280,-720},
        (Rectangle){v.x,v.y,v.width,v.height}, (Vector2){0,0}, 0, WHITE);
    EndDrawing();
}
bool chrono_m005_3d_frame(ChronoM005Session *s, bool en,
                         Font font, Font heading, RenderTexture2D canvas, RenderTexture2D scene)
{
    if (IsKeyPressed(KEY_ESCAPE)) {
        /* EndDrawing polls input: consume ESC before the selector sees it. */
        chrono_m005_3d_present(canvas);
        return true;
    }
    if (IsKeyPressed(KEY_R)) {
        chrono_m005_3d_restart(s);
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
        for (int i=0; i<15; ++i) {
            Rectangle r = {38+(i/8)*610.0f, 426+(i%8)*26.0f, 590,25};
            if (CheckCollisionPointRec((Vector2){mx,my},r)) {s->selected=i; click=true;}
        }
    }
    if (!s->state.finished && !animating) {
        if (s->menu && (IsKeyPressed(KEY_ENTER) || click))
            chrono_m005_3d_action(s, (ChronoM005Action)s->selected);
        if (IsKeyPressed(KEY_SPACE) && s->animation_elapsed >= 2.4f) chrono_m005_3d_end(s);
    }
    const ChronoM005State *a = &s->state;
    BeginTextureMode(scene);
    ClearBackground((Color){18,28,43,255});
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
    DrawRectangle(0,0,1280,720,(Color){18,28,43,255});
    DrawTextureRec(scene.texture, (Rectangle){0,0,1280,-260}, (Vector2){0,70}, WHITE);
    if (draw_diorama) draw_diorama(s, en, font, true, diorama_context);
    DrawTextEx(heading,en ? "005 - The Minute That Never Existed" : "005 - Il minuto mai esistito",(Vector2){28,20},28,0.5f,RAYWHITE);
    text(font,TextFormat(en ? "Turn %u/8 | %c | AP %u/2" : "Turno %u/8 | %c | PA %u/2",
         a->turn,a->active_player==CHRONO_PLAYER_A?'A':'B',a->action_points),28,50,18,GOLD);
    const ChronoReplayMission *progress=chrono_replay_get(&s->replay.progress,5);
    text(font,TextFormat(en?"REPLAY | Wins: %u | Best turn: %u":"REPLAY | Vittorie: %u | Miglior turno: %u",
        progress->victories,progress->best_turn),760,50,17,GOLD);
    DrawRectangle(28,330,1224,58,(Color){27,40,54,255});
    text(font,TextFormat(en?"Clock: -%us | Timestamps: %s | Independent evidence: %s | Order reconstructed: %s":"Orologio: -%us | Orari: %s | Prova indipendente: %s | Ordine ricostruito: %s",
        a->clock_loss_seconds,a->timestamps_show_inversion?(en?"INVERTED":"INVERTITI"):(en?"CORRECTED":"CORRETTI"),a->independent_evidence_available?"OK":"--",a->real_order_reconstructed?"OK":"--"),38,335,19,RAYWHITE);
    text(font,TextFormat(en?"Evidence compared: %s | Source certified: %s | Provenance: %s | Chronology: %s":"Prove confrontate: %s | Fonte certificata: %s | Provenienza: %s | Cronologia: %s",
        a->evidence_compared?"OK":"--",a->original_source_certified?"OK":"--",a->historical_provenance_recorded?"OK":"--",a->chronology_validated?"OK":"--"),38,361,18,SKYBLUE);
    if (s->menu && !a->finished) {
        DrawRectangle(28,392,1224,243,(Color){20,30,44,245});
        text(font,en?"Actions (green: ready)":"Azioni (verde: pronte)",38,396,19,RAYWHITE);
        for (int i=0;i<15;++i) {
            ChronoM005State probe=*a;
            ChronoM005Result r=chrono_m005_apply(&probe,(ChronoM005Action)i);
            int x=38+(i/8)*610, y=426+(i%8)*26;
            if(i==s->selected) DrawRectangle(x-3,y-2,590,25,(Color){56,83,108,255});
            text(font,labels[en][i],x,y,19,r==CHRONO_M005_OK?GREEN:GRAY);
        }
    }
    const char *feedback = en?"1985 independent evidence -> 2025 authentic order. Clock loses 60s; timestamps are not proof.":"Prova indipendente 1985 -> ordine autentico 2025. Ritardo 60s: gli orari non sono una prova.";
    if (s->result != CHRONO_M005_OK) feedback=en?"Action refused: other character, missing prerequisite or no AP. State unchanged.":"Azione rifiutata: altro personaggio, prerequisito mancante o PA esauriti. Stato invariato.";
    else if (a->evidence_propagation_pending) feedback=en?"Historical change accepted; future updates only at end of turn.":"Modifica storica accettata: futuro aggiornato solo a fine turno.";
    else if (a->superficial_correction) feedback=en?"Corrected timestamps are not evidence: recognize insufficiency and restore the original archive.":"Gli orari corretti non sono prove: riconosci insufficienza e ripristina l'archivio originale.";
    else if (s->trace.changed) feedback=en?"Preserved evidence -> available in 2025. Actual signal precedes response; clock still loses 60s.":"Prova conservata -> disponibile nel 2025. Segnale prima della risposta; orologio ancora in ritardo di 60s.";
    text(font,feedback,28,640,19,YELLOW);
    if (a->finished) {
        DrawRectangle(180,340,920,235,(Color){20,30,44,250});
        text(heading,a->victory?(en?"MISSION COMPLETED":"MISSIONE COMPLETATA"):(en?"MISSION FAILED":"MISSIONE FALLITA"),210,355,29,a->victory?GREEN:ORANGE);
        const ChronoReplayMission *record=chrono_replay_get(&s->replay.progress,5);
        text(font,TextFormat(en?"REPLAY | Wins: %u | Best turn: %u":"REPLAY | Vittorie: %u | Miglior turno: %u",record->victories,record->best_turn),210,442,22,GOLD);
        text(font,en?"R: replay from turn 1 | ESC: missions":"R: rigioca dal turno 1 | ESC: missioni",210,490,22,RAYWHITE);
    }
    text(font,s->save_error ? (en?"Progress save failed":"Salvataggio progresso fallito") : !s->store_enabled ? (en?"Progress storage unavailable (existing file preserved)":"Archivio progresso non disponibile (file esistente preservato)") : (en?"REPLAY progress storage ready":"Archivio progresso REPLAY disponibile"),28,660,14,LIGHTGRAY);
    text(font,en?"TAB menu | Arrows select | ENTER act | SPACE end turn | R restart | ESC missions":"TAB menu | Frecce scegli | INVIO agisci | SPAZIO fine turno | R ricomincia | ESC missioni",28,691,16,RAYWHITE);
    EndMode2D();
    EndScissorMode();
    EndDrawing();
    return false;
}
