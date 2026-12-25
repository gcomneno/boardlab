import json
import sys
import time
from collections import Counter

from boardlab.games.tre_sigilli import (
    TreSigilli, State, Player, Place, Slide
)
from boardlab.engine.game import Outcome

game = TreSigilli()
states = Counter()
transitions = Counter()
terminals = Counter()
started = time.monotonic()


def masks(state):
    north = sum(
        1 << i for i, cell in enumerate(state.cells)
        if cell is Player.NORTH
    )
    south = sum(
        1 << i for i, cell in enumerate(state.cells)
        if cell is Player.SOUTH
    )
    return north, south


def require(condition, field):
    if not condition:
        raise AssertionError(field)


for line in sys.stdin:
    record = json.loads(line)

    try:
        n = record["north"]
        s = record["south"]
        turn = record["turn"]

        state = State(
            tuple(
                Player.NORTH if n & (1 << i)
                else Player.SOUTH if s & (1 << i)
                else None
                for i in range(16)
            ),
            turn
        )

        require(
            list(game.territory_scores(state)) == record["territory"],
            "territory"
        )

        terminal = game.is_terminal(state)
        require(terminal == record["terminal"], "terminal")

        expected_outcome = None

        if terminal:
            expected_outcome = {
                Outcome.WIN: 1,
                Outcome.DRAW: 0,
                Outcome.LOSS: -1
            }[game.outcome(state, Player.NORTH)]

            terminals[turn] += 1

        require(
            expected_outcome == record["outcome"],
            "outcome"
        )

        expected = []

        for move in game.legal_moves(state):
            successor = game.apply_move(state, move)
            nn, ss = masks(successor)

            if isinstance(move, Place):
                action = {
                    "type": "place",
                    "cell": move.cell
                }
            elif isinstance(move, Slide):
                action = {
                    "type": "slide",
                    "origin": move.origin,
                    "destination": move.destination
                }
            else:
                raise AssertionError("unknown move")

            expected.append({
                "move": action,
                "north": nn,
                "south": ss,
                "turn": successor.turn
            })

        require(
            expected == record["successors"],
            "legal_moves_or_successors"
        )

        states[turn] += 1
        transitions[turn] += len(expected)

    except Exception as error:
        print(
            "COUNTEREXAMPLE=" + json.dumps({
                "error": repr(error),
                "record": record
            }),
            file=sys.stderr,
            flush=True
        )
        raise

    if sum(states.values()) % 20000 == 0:
        print(
            f"PROGRESS_STATES={sum(states.values())}",
            flush=True
        )

for turn in range(19):
    print(
        f"TURN={turn} "
        f"STATES={states[turn]} "
        f"TRANSITIONS={transitions[turn]} "
        f"TERMINALS={terminals[turn]}"
    )

print(f"COMPARED_STATES={sum(states.values())}")
print(f"COMPARED_TRANSITIONS={sum(transitions.values())}")
print(f"COMPARED_TERMINALS={sum(terminals.values())}")
print(f"ELAPSED_SECONDS={time.monotonic() - started:.2f}")
print("DISCREPANCIES=0")
