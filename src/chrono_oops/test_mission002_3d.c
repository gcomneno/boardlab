#include "mission002_3d.h"
#include <assert.h>
#include <stdio.h>
#include <string.h>

static void act(ChronoM002Session *s, ChronoM002Action a)
{
    chrono_m002_3d_action(s,a);
    assert(s->result==CHRONO_M002_OK);
    assert(s->animation_action==a && s->animation_elapsed==0);
    assert(s->animation_player==s->state.active_player);
}
static void win(ChronoM002Session *s)
{
    act(s,CHRONO_M002_CONSULT_ARCHIVE); act(s,CHRONO_M002_IDENTIFY_DESIGN);
    chrono_m002_3d_end(s);
    act(s,CHRONO_M002_INSPECT_CRONOPHONE); act(s,CHRONO_M002_BORROW_MODULE);
    assert(s->state.debt_open);
    chrono_m002_3d_end(s);
    ChronoM002State before=s->state;
    ChronoM002Action previous_animation=s->animation_action;
    s->animation_elapsed=2.4f;
    chrono_m002_3d_action(s,CHRONO_M002_DESTROY_DESIGN);
    assert(s->animation_action==previous_animation && s->animation_elapsed==2.4f);
    assert(s->result==CHRONO_M002_CAUSAL_PARADOX);
    assert(memcmp(&before,&s->state,sizeof(before))==0);
    act(s,CHRONO_M002_RECORD_ORIGIN); act(s,CHRONO_M002_APPROVE_PRODUCTION);
    assert(s->state.debt_open && !s->state.historical_origin_exists);
    chrono_m002_3d_end(s);
    assert(s->trace.changed && s->trace.debt_before && !s->trace.debt_after);
    assert(s->trace.cause==CHRONO_M002_APPROVE_PRODUCTION);
    act(s,CHRONO_M002_INSTALL_MODULE); act(s,CHRONO_M002_REACTIVATE_CRONOPHONE);
    chrono_m002_3d_end(s);
    act(s,CHRONO_M002_VERIFY_DOCUMENTATION); act(s,CHRONO_M002_WAIT);
    chrono_m002_3d_end(s);
    act(s,CHRONO_M002_CONFIRM_STABILITY); act(s,CHRONO_M002_COMPLETE_MISSION);
    assert(!s->state.finished);
    chrono_m002_3d_end(s);
    assert(s->state.finished && s->state.victory && s->state.turn==6);
}
int main(void)
{
    /* Explicit temporary path: never touch the user's progress. */
    ChronoM002Session s={0};
    chrono_3d_replay_init(&s.replay);
    snprintf(s.path,sizeof(s.path),"chrono-test-m002-progress.v1");
    remove(s.path);
    s.store_enabled=true;
    assert(chrono_3d_replay_record(&s.replay,1,1,true,7,CHRONO_REPLAY_TIDE_REGISTER)==CHRONO_REPLAY_RECORDED);
    assert(chrono_3d_replay_record(&s.replay,5,2,true,8,CHRONO_REPLAY_CORRECTION_RECOVERED)==CHRONO_REPLAY_RECORDED);
    chrono_m002_3d_restart(&s);
    assert(s.animation_elapsed==2.4f);
    chrono_m002_3d_action(&s,CHRONO_M002_INSTALL_MODULE);
    assert(s.result==CHRONO_M002_WRONG_PLAYER && s.animation_elapsed==2.4f);
    chrono_m002_3d_action(&s,CHRONO_M002_IDENTIFY_DESIGN);
    assert(s.result==CHRONO_M002_PREREQUISITE_MISSING && s.animation_elapsed==2.4f);
    win(&s);
    assert(!s.save_error && s.replay.progress.missions[1].victories==1);
    chrono_m002_3d_end(&s);
    assert(s.replay.progress.missions[1].victories==1);
    Chrono3DReplay loaded;
    chrono_3d_replay_init(&loaded);
    assert(chrono_3d_replay_load(&loaded,s.path)==CHRONO_STORE_OK);
    assert(loaded.progress.missions[0].achievements==CHRONO_REPLAY_TIDE_REGISTER);
    assert(loaded.progress.missions[4].victories==1);
    s.replay=loaded;
    uint64_t previous=s.run_id;
    chrono_m002_3d_restart(&s);
    assert(s.run_id>previous && s.state.turn==1 && !s.state.module_borrowed);
    win(&s);
    assert(s.replay.progress.missions[1].victories==2);
    assert(s.replay.progress.missions[1].best_turn==6);
    chrono_m002_3d_restart(&s);
    for(int i=0;i<8;i++) chrono_m002_3d_end(&s);
    assert(s.state.finished && !s.state.victory);
    assert(s.replay.progress.missions[1].victories==2);
    chrono_m002_3d_restart(&s);
    act(&s,CHRONO_M002_CONSULT_ARCHIVE); act(&s,CHRONO_M002_IDENTIFY_DESIGN);
    chrono_m002_3d_end(&s); chrono_m002_3d_end(&s);
    act(&s,CHRONO_M002_DESTROY_DESIGN); chrono_m002_3d_end(&s);
    assert(s.state.finished && !s.state.victory);
    assert(remove(s.path)==0);
    puts("3D M002: nominal, paradox atomicity, replay/reload, timeout, deadlock OK");
    return 0;
}
