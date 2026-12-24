# Architecture Decision Records

Log of significant decisions. Append-only.

## Template
### ADR-N: [Title]
- **Date:** YYYY-MM-DD
- **Status:** Accepted / Superseded / Deprecated
- **Context:** Why this decision was needed
- **Decision:** What was decided
- **Consequences:** What follows from this decision

### ADR: Rebuild around a headless simulation
- **Date:** 2026-12-24
- **Status:** Accepted
- **Context:** The first version did not start: two imported modules had never been committed, and a changed function signature crashed the first frame. Combat and kill handling existed in about eight copies, and nothing could be tested without a browser.
- **Decision:** Rewrite as a deterministic, DOM-free simulation that emits events, with rendering, audio and interface as separate consumers.
- **Consequences:** The game can be tested and balanced in Node. Presentation code cannot change the outcome of a run. The first version's `js/` tree is gone; its gold and biome unlocks are migrated on first load.
