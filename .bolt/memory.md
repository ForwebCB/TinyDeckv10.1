# Project memory

## Product intent & audience

- Flashcard/spaced-repetition study app (Vite + React) with deck cards, mastery tracking (semantic colors: gold, green, orange/amber, red/rose), and per-card progress rings.
- Multi-user via two selectable profiles: "CB" and "Guest".
- Persistence: Supabase cloud sync plus local IndexedDB; both must be preserved.

## Brand personality & voice

- Study-focused, calm and clarity-first; UI copy is concise and functional.

## Visual design & UX direction

- Theme system: 4 display modes — **Light, Medium, Dark, Custom** (Settings cards in that order).
  - Light: bright canvas, white cards, dark slate text.
  - Medium: true mid-tone (richer than Light, softer than Dark) with crisp dark text.
  - Dark: deep night mode, elevated dark cards, light/white text.
  - Custom: 4 swatches lightest→darkest — `Feather`, `Cloud`, `Dusk`, `Deep` — via `buildCustomSwatches(hex)`; Custom picker is a popup UI in Settings.
- Architecture: `src/lib/theme.ts` `applyTheme()` explicitly sets all 12 `--surface-*` CSS variables (page, surface, surface-alt, surface-inset, text tiers ×4, border-soft, header gradient from/to, header-text) in every mode branch, including each custom swatch tier; contrast text is automatic (dark text on Light/Medium/Feather/Cloud; light text on Dark/Dusk/Deep). Verified complete as of the latest theme pass — no changes needed there.
- Tailwind remapping in `src/index.css` (raw utilities → `--surface-*` tokens so screens re-skin per mode):
  - `bg-white`, `bg-slate-50`, `bg-slate-100` (inset wells/tracks/chips), `text-slate-500/700/800`, `border-slate-200`, `bg-brand-50` (pale brand tint on badges/buttons/panels), `from-brand-600 to-brand-500` header gradient.
  - Brand-colored text (`text-brand-600/700`) remapped for contrast, but brand button fills keep white text; mastery colors are never remapped.
- Key components tokenized: `App.tsx`, `DeckCard.tsx` (incl. SVG mastery ring colors), `SettingsScreen.tsx`, `ProfilePicker.tsx`. Avoid literal `bg-white`/raw slate utilities in new components — use surface tokens.
- Pitfalls noted: avoid inventing invalid utilities like `surface-card/95`.

## Decisions, constraints & rationale

- Additive-only changes: never remove existing functionality (sync, IndexedDB, profiles, Display Mode buttons, Custom popup).
- Class-remapping at CSS level preferred over editing every component, enabling mode switching without per-component edits.
- Theme file edits are restricted to `src/lib/theme.ts` and `src/index.css` (per user instruction).
- `npm run build` must pass with zero errors after theme work (confirmed after latest mapping additions).

## Open questions & assumptions

- Assumed the custom hex picker takes a single base color expanded into the 4-tier ramp; exact hue relationships between swatches not yet confirmed.
- Whether components outside the four named ones still contain literal surface colors is unverified.