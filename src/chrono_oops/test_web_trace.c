/* A synthetic native oracle for the browser's real menu-driven trace.
 * Command line: mission followed by action IDs, -1=end, -2=restart.
 * Caller must set XDG_DATA_HOME to an isolated temporary directory. */
#include "action_menu3d.h"
#include "input3d.h"
#include "effects3d.h"
#include "mission002_3d.h"
#include "mission003_3d.h"
#include "mission004_3d.h"
#include "mission005_3d.h"
#include <assert.h>
#include <stdio.h>
#include <stdlib.h>

#define MISSION(n, Session, Action, open, restart, action, end) \
    case n: { Session s; open(&s); \
        for(int i=2;i<argc;++i) {int id=atoi(argv[i]); \
           if(id==-2) restart(&s); else if(id==-1) end(&s); \
           else action(&s,(Action)id); } \
        assert(s.state.finished && s.state.victory); break; }

int main(int argc, char **argv)
{
    assert(argc>=3 && getenv("XDG_DATA_HOME"));
    switch(atoi(argv[1])){
    case 1: {
        ChronoState s; chrono_init(&s);
        for(int i=2;i<argc;++i){
            int id=atoi(argv[i]);
            if(id==-1){
                ChronoTrace t; Chrono3DEffects e;
                assert(chrono_3d_end_turn(&s,&t)==CHRONO_OK);
                assert(chrono_3d_effects_from_trace(CHRONO_OK,&t,&e));
                printf("P2_CAUSAL turn=%u approved=%d changed=%d bridge_before=%d bridge_after=%d flags=0x%X\n",
                       t.turn,s.plan_approved,t.changed,t.before.bridge_exists,t.after.bridge_exists,e.flags);
            } else {
                Chrono3DActionStatus status=chrono_3d_action_status(&s,(ChronoAction)id);
                printf("P2_ACTION_SELECT turn=%u ap=%u action=%d status=%d\n",s.turn,s.action_points,id,status);
                if(status!=CHRONO_3D_ACTION_AVAILABLE) continue;
                ChronoResult r=chrono_3d_apply(&s,(ChronoAction)id);
                assert(r==CHRONO_OK);
                printf("P2_ACTION_APPLY turn=%u action=%d result=%d ap_after=%u location_b=%d duck_running=%d river_crossed=%d\n",
                       s.turn,id,r,s.action_points,s.location_b,s.world.duck_running,s.river_crossed);
            }
        }
        assert(s.finished && s.victory); break;
    }
    MISSION(2,ChronoM002Session,ChronoM002Action,chrono_m002_3d_open,chrono_m002_3d_restart,chrono_m002_3d_action,chrono_m002_3d_end)
    MISSION(3,ChronoM003Session,ChronoM003Action,chrono_m003_3d_open,chrono_m003_3d_restart,chrono_m003_3d_action,chrono_m003_3d_end)
    MISSION(4,ChronoM004Session,ChronoM004Action,chrono_m004_3d_open,chrono_m004_3d_restart,chrono_m004_3d_action,chrono_m004_3d_end)
    MISSION(5,ChronoM005Session,ChronoM005Action,chrono_m005_3d_open,chrono_m005_3d_restart,chrono_m005_3d_action,chrono_m005_3d_end)
    default: return 2;
    }
    return 0;
}
