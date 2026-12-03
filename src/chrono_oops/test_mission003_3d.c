#include "mission003_3d.h"
#include <assert.h>
#include <stdio.h>
#include <string.h>

static void act(ChronoM003Session *s, ChronoM003Action a)
{
    chrono_m003_3d_action(s,a);
    assert(s->result==CHRONO_M003_OK);
    assert(s->animation_action==a && s->animation_elapsed==0);
    assert(s->animation_player==s->state.active_player);
}
static void win(ChronoM003Session *s)
{
    act(s,CHRONO_M003_INSPECT_EQUIPMENT); act(s,CHRONO_M003_IDENTIFY_RISK);
    chrono_m003_3d_end(s);
    act(s,CHRONO_M003_CONSULT_RECORD); act(s,CHRONO_M003_TRANSMIT_WARNING);
    chrono_m003_3d_end(s);
    ChronoM003State before=s->state;
    s->animation_elapsed=2.4f;
    chrono_m003_3d_action(s,CHRONO_M003_CANCEL_DEMONSTRATION);
    assert(s->result==CHRONO_M003_CAUSAL_PARADOX);
    assert(!memcmp(&before,&s->state,sizeof(before)) && s->animation_elapsed==2.4f);
    act(s,CHRONO_M003_RECEIVE_WARNING); act(s,CHRONO_M003_SECURE_DEMONSTRATION);
    assert(s->state.safety_pending && !s->state.people_safe);
    chrono_m003_3d_end(s);
    assert(s->trace.changed && !s->trace.safety_before && s->trace.safety_after);
    assert(s->trace.testimony_before && s->trace.testimony_after);
    act(s,CHRONO_M003_VERIFY_TESTIMONY); act(s,CHRONO_M003_CHECK_RECORD);
    chrono_m003_3d_end(s);
    act(s,CHRONO_M003_CERTIFY_DEMONSTRATION); act(s,CHRONO_M003_ARCHIVE_TESTIMONY);
    chrono_m003_3d_end(s);
    act(s,CHRONO_M003_VALIDATE_PROVENANCE); act(s,CHRONO_M003_COMPLETE_MISSION);
    chrono_m003_3d_end(s);
    assert(s->state.finished && s->state.victory && s->state.turn==6);
}
int main(void)
{
    /* Explicit temporary path: never touch the user's progress. */
    ChronoM003Session s={0};
    chrono_3d_replay_init(&s.replay);
    snprintf(s.path,sizeof(s.path),"chrono-test-m003-progress.v1");
    remove(s.path);
    s.store_enabled=true;
    assert(chrono_3d_replay_record(&s.replay,1,1,true,7,CHRONO_REPLAY_TIDE_REGISTER)==CHRONO_REPLAY_RECORDED);
    assert(chrono_3d_replay_record(&s.replay,5,2,true,8,CHRONO_REPLAY_CORRECTION_RECOVERED)==CHRONO_REPLAY_RECORDED);
    chrono_m003_3d_restart(&s);
    assert(s.animation_elapsed==2.4f);
    chrono_m003_3d_action(&s,CHRONO_M003_CONSULT_RECORD);
    assert(s.result==CHRONO_M003_WRONG_PLAYER && s.animation_elapsed==2.4f);
    chrono_m003_3d_action(&s,CHRONO_M003_IDENTIFY_RISK);
    assert(s.result==CHRONO_M003_PREREQUISITE_MISSING && s.animation_elapsed==2.4f);
    win(&s);
    assert(!s.save_error && s.replay.progress.missions[2].victories==1);
    chrono_m003_3d_end(&s);
    assert(s.replay.progress.missions[2].victories==1);
    Chrono3DReplay loaded;
    chrono_3d_replay_init(&loaded);
    assert(chrono_3d_replay_load(&loaded,s.path)==CHRONO_STORE_OK);
    assert(loaded.progress.missions[0].achievements==CHRONO_REPLAY_TIDE_REGISTER);
    assert(loaded.progress.missions[4].victories==1);
    s.replay=loaded;
    uint64_t previous=s.run_id;
    chrono_m003_3d_restart(&s);
    assert(s.run_id>previous && s.state.turn==1 && !s.state.warning_transmitted);
    win(&s);
    assert(s.replay.progress.missions[2].victories==2);
    assert(s.replay.progress.missions[2].best_turn==6);
    chrono_m003_3d_restart(&s);
    for(int i=0;i<8;i++) chrono_m003_3d_end(&s);
    assert(s.state.finished && !s.state.victory);
    assert(s.replay.progress.missions[2].victories==2);
    chrono_m003_3d_restart(&s);
    act(&s,CHRONO_M003_INSPECT_EQUIPMENT); act(&s,CHRONO_M003_IDENTIFY_RISK);
    chrono_m003_3d_end(&s); chrono_m003_3d_end(&s);
    act(&s,CHRONO_M003_CANCEL_DEMONSTRATION); chrono_m003_3d_end(&s);
    assert(s.state.finished && !s.state.victory);
    assert(remove(s.path)==0);
    puts("3D M003: nominal, paradox atomicity, replay/reload, timeout, deadlock OK");
    return 0;
}
