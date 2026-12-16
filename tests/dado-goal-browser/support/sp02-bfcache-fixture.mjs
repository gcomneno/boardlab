import { createCupDocument } from "../../../web/dado-goal/cup-store.mjs";
import { completeCupFixture } from "../../../web/dado-goal/cup.mjs";
import { createCupShootout, applyCupShootoutFace } from "../../../web/dado-goal/cup-shootout.mjs";
import { createManagementDocument } from "../../../web/dado-goal/team-management-store.mjs";
import { createMatchRecord } from "../../../web/dado-goal/team-history.mjs";
import { createCatalogueRoster } from "../../../web/dado-goal/catalogue-roster.mjs";
import { prepareGlobalSave } from "../../../web/dado-goal/global-save.mjs";

// Detached synthetic domain data, never a synthetic browser lifecycle. Keep the
// portable input validated by the actual V1 reader before any browser uses it.
export function bfcacheFixture(id = "sp02-bfcache-source") {
  const teams = Array.from({ length: 4 }, (_, i) => ({
    provider: "bfcache-test", providerTeamId: `team-${i}`, name: `Team ${i}`,
    players: Array.from({ length: 11 }, (_, p) => ({
      provider: "bfcache-test", providerPlayerId: `player-${i}-${p}`,
      name: `Player ${p}`, shirtNumber: p + 1,
      position: p === 0 ? "Goalkeeper" : p < 5 ? "Defender" : p < 9 ? "Midfielder" : "Attacker",
    })),
  }));
  let cup = createCupDocument({ cupId: id, name: id, participants: teams });
  const matches = [];
  for (const fixture of cup.fixtures) {
    const match = createMatchRecord({
      matchId: `${id}:${fixture.fixtureId}`, playedAt: "2026-12-16T00:00:00Z",
      home: teams.find(team => team.providerTeamId === fixture.homeProviderTeamId),
      away: teams.find(team => team.providerTeamId === fixture.awayProviderTeamId),
      homeGoals: 0, awayGoals: 0,
    });
    matches.push(match);
    cup = completeCupFixture(cup, fixture.fixtureId, match.matchId);
  }
  let session = createCupShootout(cup, matches, 1, 1);
  for (let i = 0; i < 11; i += 1) {
    session = applyCupShootoutFace(session, {
      attemptId: JSON.stringify([cup.cupId, "r1-p1", i + 1]),
      expectedRevision: i, face: "GOAL!",
    });
  }
  cup.shootoutSessions = { "r1-p1": session };
  const management = createManagementDocument({ matches });
  const portable = prepareGlobalSave({
    schemaVersion: 1, savedAt: "2026-12-16T00:00:00Z", locale: "it",
    configuration: {
      competition: "135:2024", hands: "1", randomHands: false, teams: ["", ""],
      colors: [0, 1].map(() => ({ primary: "#112233", secondaryEnabled: false, secondary: "#ffffff" })),
      commentaryEnabled: true,
      auto: { mode: "all", handLimit: "all", rollDelay: "0.7", handDelay: "0.4" },
    },
    persistent: { management, manager: null, tournament: null, cup, cupArchive: [] },
    runtime: {
      state: null, names: ["Home", "Away"], colors: ["#112233", "#445566"],
      teamPalettes: [null, ["#445566", "#ffffff"]], rollEvents: [], matchEvents: [],
      rosters: teams.slice(0, 2).map(createCatalogueRoster),
      refereeStates: [{ yellowed: [] }, { yellowed: [] }],
      extraordinaryState: { occurredFamilies: [], occurredTypes: [] },
      lastCommentary: null, lastRefereeEvent: null, lastExtraordinaryEvent: null,
      lastGoalScorer: null, messageKey: "setupPrompt", messageValues: {}, matchStarted: false,
      selectedMatchTeams: [null, null], activeTournamentFixtureId: null,
      tournamentViewedMatchday: null, matchRecorded: false, competitionRef: null,
    },
  }).document;
  return { cup, management, portable };
}
