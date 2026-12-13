# Project memory

## Product intent & audience

- Flashcard study app (Vite + React + TypeScript) with decks, study sessions, stats, tier roadmap, custom packs, card browser/editor.
- Users choose between two profiles: "CB" (personal) and "Guest". Profile picker appears on entry.
- Supabase cloud sync plus IndexedDB offline persistence — both must remain intact; never remove functionality when refactoring.

## Brand personality & voice

- Friendly, study-companion tone; concise UI copy, no fluff.
- Supportive framing around progress (mastery, familiar vs. learning states).

## Visual design & UX direction

- Theme engine: `applyTheme()` in `src/lib/theme.ts` sets `--surface-*` CSS variables (page, surface, surface-alt, surface-inset, text/strong/muted/faint, border-soft, header-from/to/text). Custom shades derive from `buildCustomSwatches(hex)` lightness tiers.
- Display modes in Settings: 4 buttons (Light, Medium, Dark, Custom) + 4-swatch gradient popup (Feather, Cloud, Dusk, Deep, lightest → darkest) using the user's chosen hex hue. Must remain intact.
- Behavior: Light = bright surfaces + dark text; Medium = mid-tone canvas/cards; Dark = deep night surfaces + light text; Custom swatches apply exact tiers app-wide. Auto high-contrast text flips per surface lightness; 300ms transitions on theme change.
- Key screens/components: `App.tsx`, `DeckCard`, `StudySession`, `SessionStart`, `TierRoadmap`, `CustomPacksScreen`, `StatsScreen`, `SettingsScreen`, `CardBrowser`, `CardEditor`, `ProfilePicker`.
- Surfaces to theme: page bg, cards, inputs, modals, bottom nav, header gradient, borders, text.
- Semantic status colors are protected and never re-themed: gold (mastered star / 100%), green (high accuracy), orange/amber (mid), red/rose (low) on rings, badges, water-fill nodes, breakdowns.
- Mobile-first; bottom navigation bar pattern.

## Decisions, constraints & rationale

- Hardcoded Tailwind classes (`bg-white`, `text-slate-*`, `border-slate-200`, etc.) historically broke theming; direction is to remap all surfaces to `--surface-*` variables via `src/index.css` / `tailwind.config.js`.
- Main screen (header, search, tag chips, deck list, mastery summary, bottom nav) is fully wired; build/type-check passing.
- Verify changes with `npm run build` (zero TS/CSS errors expected).
- No secrets (keys, tokens, passwords, demo credentials) stored in memory or code; Supabase auth config referenced via secure env/config only.

## Open questions & assumptions

- Remaining screens (StudySession, SessionStart, Stats, TierRoadmap, CustomPacks, CardBrowser/Editor, ProfilePicker) still contain hardcoded whites; need the same class→variable swaps in a follow-up turn.
- Exact hex hue source for Custom swatches assumed persisted per-profile (confirm storage key location if issues arise).
- Assumed Dark is intended as true night mode, not just dimmed Light.