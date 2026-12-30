# Calendar acceptance checks

The calendar is deterministic and must satisfy these checks before integration:

1. A phase index from 0 through 4 advances by exactly one without changing month, season, or player action allowances.
2. Advancing phase 5 in months 1–8 moves to phase 0 of the next month.
3. Player action allowances reset to 3 only at a month boundary.
4. Month-to-season mapping is 1–3 → season 1, 4–6 → season 2, 7–9 → season 3.
5. The transition from month 3 to 4 and 6 to 7 reports a season end.
6. Advancing the final phase of month 9 marks the campaign complete without creating month 10.
7. Advancing a completed campaign is idempotent.
8. Invalid month and phase values throw a RangeError.
