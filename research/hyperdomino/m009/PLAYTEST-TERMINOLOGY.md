# M009 — Post-playtest terminology

[English](PLAYTEST-TERMINOLOGY.md) | [Italiano](PLAYTEST-TERMINOLOGY.it.md)

2026-12-30. Human playtest of candidate 2ce82dd23d2f79561d858e920765120ede434f72 was reported PASS/GO, with a final request to replace player-facing “bit” wording in Italian and English.

The binary model, board geometry, game rules, fixture data and scoring are unchanged.
There are 32 visual domino tiles, each with two independently selectable halves.
The requested counter caption is “Tessere differenti” / “Different tiles”; its existing numerical meaning (different tile halves) is explained explicitly in the rules. Accessible labels describe dots and blanks rather than numeric bit values.

Local validation: 114 JavaScript tests passed (including the new bilingual terminology regression) and JavaScript syntax checked. New browser assertions are included; the existing browser report and qualification JSON describe the original candidate, not a rerun of this follow-up. The original manifest is available at the candidate commit above. The current manifest attests the updated source and preserved historical evidence.
