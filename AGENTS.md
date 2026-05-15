# AGENTS.md

## Project
MortgageRentPlanner is a browser-based calculator for comparing the financial trade-offs between renting and owning a home. The first target market is San Francisco, CA, where monthly rent is often below the monthly carrying cost of ownership. The product must make the trade-off explicit between:

- lower monthly rent,
- home equity and home-price appreciation,
- stock-market growth on cash preserved by renting,
- ownership carrying costs such as mortgage interest, maintenance, insurance, and property tax.

Main stack:
- Static HTML for structure
- Plain CSS for layout and styling
- Plain browser JavaScript for UI and rendering
- Pure JavaScript calculation module reusable from Node tests

Constraints:
- No framework dependency unless there is a concrete need
- Calculations must remain deterministic and unit-testable
- The app should work by opening `index.html` directly in the browser
- Financial assumptions remain editable; defaults are only starting points

## Commands
- Inspect: `find . -maxdepth 3 -type f | sort`
- Validate setup: `make check`
- Install: none
- Open app: `xdg-open index.html`
- Test: `node --test tests/calculator.test.js`
- Build: none

## Working Rules
- Read this file before making changes.
- Check `docs/tasks.md` before starting work and update it when task state changes.
- Keep edits scoped to the current task.
- Do not run destructive git or filesystem commands unless the user explicitly asks for them.
- Do not overwrite user changes. If the working tree is dirty, inspect first and work with existing changes.
- Add or update validation for behavior changes.
- Before finishing, run the narrowest relevant check and report the result.

## Agent Coordination
- One task owner per file or module when multiple agents are active.
- Record active work in `docs/tasks.md`.
- Use `docs/decisions.md` for decisions that future agents should not relitigate.
- If context is compacted or resumed, reread this file and `docs/tasks.md` before continuing.

## Definition Of Done
- The requested behavior is implemented or the blocker is clearly documented.
- Relevant checks pass, or failures are reported with the exact command and reason.
- Files changed and remaining risks are summarized.
- Any new project convention is added here or in `docs/decisions.md`.
