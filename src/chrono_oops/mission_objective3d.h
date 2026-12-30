#ifndef CHRONO_MISSION_OBJECTIVE3D_H
#define CHRONO_MISSION_OBJECTIVE3D_H

#include <stdbool.h>

/* Goals describe victory conditions, never the precise action solution. */
static inline const char *chrono_mission_objective3d(unsigned mission, bool en)
{
    switch (mission) {
    case 1: return en ? "Objective: Recover the time capsule in 2025 and verify your chosen route within 8 turns."
                      : "Scopo: recupera la capsula temporale nel 2025 e verifica il percorso scelto entro 8 turni.";
    case 2: return en ? "Objective: Reactivate the Cronophone, preserve its origin and settle the debt within 8 turns."
                      : "Scopo: riattiva il Cronofono, preserva la sua origine e salda il debito entro 8 turni.";
    case 3: return en ? "Objective: Save the people and preserve the warning's documentary source within 8 turns."
                      : "Scopo: salva le persone e preserva la fonte documentale dell'avvertimento entro 8 turni.";
    case 4: return en ? "Objective: Restore and verify both devices, certify their common origin within 8 turns."
                      : "Scopo: ripristina e verifica entrambi i dispositivi, certifica l'origine comune entro 8 turni.";
    case 5: return en ? "Objective: Reconstruct and certify the true order of events using independent evidence within 8 turns."
                      : "Scopo: ricostruisci e certifica il vero ordine degli eventi con prove indipendenti entro 8 turni.";
    default: return "";
    }
}
#endif
