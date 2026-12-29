#include "graphics3d_m003.h"
#include "viewport3d.h"
#include <math.h>
#ifdef __EMSCRIPTEN__
#include "web_input.h"
#endif

static ChronoM003Diorama draw_diorama;
static void *diorama_context;
void chrono_m003_3d_renderer(ChronoM003Diorama draw, void *context)
{
    draw_diorama = draw;
    diorama_context = context;
}

static const char *labels[2][14] = {
 {"Attendi", "Ispeziona impianto", "Individua rischio", "Consulta registro",
  "Trasmetti avvertimento", "Ricevi avvertimento", "Cancella prova",
  "Metti in sicurezza", "Verifica testimonianza", "Controlla registro",
  "Certifica prova", "Archivia testimonianza", "Convalida provenienza", "Completa missione"},
 {"Wait", "Inspect equipment", "Identify risk", "Consult record", "Transmit warning",
  "Receive warning", "Cancel demonstration", "Secure demonstration", "Verify testimony",
  "Check record", "Certify demonstration", "Archive testimony", "Validate provenance", "Complete mission"}
};
static void text(Font f, const char *value, int x, int y, int size, Color c)
{
    float fitted = (float)size;
    while (fitted > 12 && MeasureTextEx(f, value, fitted, 0.3f).x > 1252 - x)
        fitted -= 1;
    DrawTextEx(f, value, (Vector2){(float)x, (float)y}, fitted, 0.3f, c);
}
void chrono_m003_3d_present(RenderTexture2D canvas)
{
    ChronoViewport3D v = chrono_viewport3d(GetScreenWidth(), GetScreenHeight());
    BeginDrawing();
    ClearBackground(BLACK);
    DrawTexturePro(canvas.texture, (Rectangle){0,0,1280,-720},
        (Rectangle){v.x,v.y,v.width,v.height}, (Vector2){0,0}, 0, WHITE);
    EndDrawing();
}
bool chrono_m003_3d_frame(ChronoM003Session *s, bool en,
                         Font font, Font heading, RenderTexture2D canvas, RenderTexture2D scene)
{
    if (IsKeyPressed(KEY_ESCAPE)) {
        /* EndDrawing polls input: consume ESC before the selector sees it. */
        chrono_m003_3d_present(canvas);
        return true;
    }
    if (IsKeyPressed(KEY_R)) {
        chrono_m003_3d_restart(s);
    }
    s->animation_elapsed = fminf(2.4f, s->animation_elapsed + GetFrameTime());
    const bool animating = s->animation_elapsed < 2.4f;
    if (IsKeyPressed(KEY_TAB)) s->menu = !s->menu;
    if (IsKeyPressed(KEY_DOWN)) s->selected = (s->selected + 1) % 14;
    if (IsKeyPressed(KEY_UP)) s->selected = (s->selected + 13) % 14;
    if (IsKeyPressed(KEY_LEFT) && s->selected >= 7) s->selected -= 7;
    if (IsKeyPressed(KEY_RIGHT) && s->selected < 7)
        s->selected = s->selected + 7;
    float mx, my;
    Vector2 mouse = GetMousePosition();
    bool inside = chrono_viewport3d_pointer(
        chrono_viewport3d(GetScreenWidth(), GetScreenHeight()), mouse.x, mouse.y, &mx, &my);
    bool click = false;
    if (s->menu && inside && IsMouseButtonPressed(MOUSE_BUTTON_LEFT)) {
        for (int i=0; i<14; ++i) {
            Rectangle r = {38+(i/7)*610.0f, 426+(i%7)*29.0f, 590,28};
            if (CheckCollisionPointRec((Vector2){mx,my},r)) {s->selected=i; click=true;}
        }
    }
    if (!s->state.finished && !animating) {
        if (s->menu && (IsKeyPressed(KEY_ENTER) || click))
            chrono_m003_3d_action(s, (ChronoM003Action)s->selected);
        if (IsKeyPressed(KEY_SPACE) && s->animation_elapsed >= 2.4f) chrono_m003_3d_end(s);
    }
    const ChronoM003State *a = &s->state;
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
    DrawTextEx(heading,en ? "003 - The Message That Should Never Have Arrived" : "003 - Il messaggio che non doveva arrivare",
               (Vector2){28,20},28,0.5f,RAYWHITE);
    text(font,TextFormat(en ? "Turn %u/8 | %c | AP %u/2" : "Turno %u/8 | %c | PA %u/2",
         a->turn,a->active_player==CHRONO_PLAYER_A?'A':'B',a->action_points),28,50,18,GOLD);
    DrawRectangle(28,330,1224,58,(Color){27,40,54,255});
    text(font,TextFormat(en ? "Warning: %s | Safety: %s | Testimony / source: %s" : "Avvertimento: %s | Sicurezza: %s | Testimonianza / fonte: %s",
        a->warning_received ? (en?"RECEIVED":"RICEVUTO") : a->warning_transmitted ? (en?"SENT":"INVIATO") : "--",
        a->people_safe ? "OK" : a->safety_pending ? (en?"PENDING":"IN ATTESA") : "--",
        a->testimony_available ? "OK" : (en?"LOST":"PERSA")),38,335,19,RAYWHITE);
    text(font,TextFormat(en ? "Record: %s | Certification: %s | Provenance: %s" : "Registro: %s | Certificazione: %s | Provenienza: %s",
        a->record_checked?"OK":a->record_consulted?(en?"READ":"LETTO"):"--",
        a->demonstration_certified?"OK":"--", a->provenance_validated?"OK":"--"),38,361,18,SKYBLUE);
    if (s->menu && !a->finished) {
        DrawRectangle(28,392,1224,243,(Color){20,30,44,245});
        text(font,en?"Actions (green: ready; red: paradox prevented)":"Azioni (verde: pronte; rosso: paradosso impedito)",38,396,19,RAYWHITE);
        for (int i=0;i<14;++i) {
            ChronoM003State probe=*a;
            ChronoM003Result r=chrono_m003_apply(&probe,(ChronoM003Action)i);
            int x=38+(i/7)*610, y=426+(i%7)*29;
            if(i==s->selected) DrawRectangle(x-3,y-2,590,28,(Color){56,83,108,255});
            text(font,labels[en][i],x,y,19,r==CHRONO_M003_OK?GREEN:r==CHRONO_M003_CAUSAL_PARADOX?RED:GRAY);
        }
    }
    const char *feedback = en?"Save people and preserve the warning's documentary source.":"Salva le persone e conserva la fonte documentale dell'avvertimento.";
    if (s->result==CHRONO_M003_CAUSAL_PARADOX)
        feedback=en?"Cancellation refused: erases the witness testimony behind the 2025 record. State / AP unchanged.":"Cancellazione rifiutata: elimina la testimonianza fonte del registro 2025. Stato e PA invariati.";
    else if (s->result==CHRONO_M003_WRONG_PLAYER) feedback=en?"Action belongs to the other character.":"Azione dell'altro personaggio.";
    else if (s->result==CHRONO_M003_NO_ACTION_POINTS) feedback=en?"No AP: SPACE ends turn.":"PA esauriti: SPAZIO termina il turno.";
    else if (s->result!=CHRONO_M003_OK) feedback=en?"Prerequisite missing, action already done or mission finished.":"Prerequisito mancante, azione gia' eseguita o missione conclusa.";
    else if (a->safety_pending) feedback=en?"Circuit isolated, people moved: safety propagates at end of turn.":"Circuito isolato, persone allontanate: sicurezza propagata a fine turno.";
    else if (s->trace.changed) feedback=s->trace.safety_after
        ? (en?"1985 safe discharge -> authentic testimony preserved -> 2025 record remains valid.":"Scarica sicura 1985 -> testimonianza autentica conservata -> registro 2025 valido.")
        : (en?"Demonstration cancelled -> testimony lost -> warning source erased.":"Prova cancellata -> testimonianza persa -> fonte dell'avvertimento eliminata.");
    else if (a->warning_transmitted) feedback=en?"2025 record -> warning to 1985: preserve the witness's observable demonstration.":"Registro 2025 -> avvertimento al 1985: conserva la prova osservabile dal testimone.";
    text(font,feedback,28,640,19,YELLOW);
    if (a->finished) {
        DrawRectangle(180,340,920,235,(Color){20,30,44,250});
        text(heading,a->victory?(en?"MISSION COMPLETED":"MISSIONE COMPLETATA"):(en?"MISSION FAILED":"MISSIONE FALLITA"),210,355,29,a->victory?GREEN:ORANGE);
        text(font,TextFormat(en?"Testimony: %s | Provenance: %s | Turns: %u/8":"Testimonianza: %s | Provenienza: %s | Turni: %u/8",
            a->testimony_available?"OK":"--",a->provenance_validated?"OK":"--",a->turn),210,402,20,RAYWHITE);
        const ChronoReplayMission *record=chrono_replay_get(&s->replay.progress,3);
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
