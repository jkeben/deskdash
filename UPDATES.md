# DeskDash Updates

## @15 — Projector Mode

**Files changed:**
- `DeskDashContext.jsx` — Added `projectorMode: false`, `projectorScale: 2` to `DEFAULT_SETTINGS`
- `App.jsx` — `<Monitor>` toggle icon in header, auto-hide chrome (header slides up after 3s idle, reappears on mousemove), injected CSS scales Tailwind text classes (`.text-xs`–`.text-3xl`) and `.prose` content by user's chosen factor (1–4×), "Projector" badge, `FloatingTools` hidden
- `Dashboard.jsx` — Accepts `projectorMode`/`projectorScale` props, adds `.projector-mode` class to root
- `SettingsPanel.jsx` — "Projector mode" toggle + scale range slider (1–4×, 0.5 steps) in Display section

## @16 — Lockdown Mode

**Files changed:**
- `App.jsx` — Added `lockdownMode` local state, shift+click 3× tracking (1.5s window triggers exit confirmation), `<Shield>` button in header, full-screen black overlay with 3× scaled `Timer` component, "Shift + Click 3× to exit" hint, confirmation dialog ("Return to teacher dashboard" / Yes / Cancel)

## @17 — Bug Fix Round

**Files changed:**
- `App.jsx` — Bug 1: Student view now has always-visible "← Exit" button (top-left) plus date badge (top-right), replaced hover-only exit zone. Bug 5: Renamed Lockdown → Assessment mode (`ShieldCheck` icon, amber hover, "Exit Assessment Mode" button w/ confirmation dialog, 3.5× scale, more vertical padding, borderless look)
- `SettingsPanel.jsx` — Bug 2: Default Card Headers now use local edit state (`headerDraft`), explicit "Save Headers" button, "Saved" checkmark indicator (2s), confirmation dialog asking to apply headers to current day's cards. Bug 5: "Assessment mode" toggle added to Display section
- `CardEditor.jsx` — Bug 3: Left border color now uses `accentBorderMap[accentColor]` instead of per-card-type static colors (accent color actually works now)
- `ImportantDates.jsx` — Bug 3: Same accent border fix, `accentBorderMap` lookup replaces broken dynamic class
- `DeskDashContext.jsx` — Bug 4: Added `getLocalDateString()` helper, initial `selectedDate` now uses local timezone instead of UTC
- `Dashboard.jsx` — Bug 4: Imports and uses `getLocalDateString()` for "Today" button
- `Timer.jsx` — Bug 6: Added `timeLeftRef` for interval-independent time tracking, avoids stale closure / interval re-creation issues that caused skipping

## @18 — GAS Save Fixes (root cause of @17 regressions)

**Root cause:** GAS `saveDeskDashSettings` only wrote 6 fields, silently dropping `defaultImportantDatesTitle`, `autoFullscreen`, `calmMode`, `projectorMode`, `projectorScale`. GAS `saveDailyPlan` defaulted `cardOrder` to `["objectives","agenda","bellwork"]` (missing `"importantDates"`), so any header-only save overwrote the row and removed the card.

**Files changed:**
- `code.gs` — `saveDeskDashSettings`: now writes all 11 settings fields; `getSettings`: includes defaults + boolean/float parsing for `autoFullscreen`, `calmMode`, `projectorMode`, `projectorScale`; `saveDailyPlan`: default `cardOrder` now includes `"importantDates"`; `initSheetsIfNeeded`: adds all default rows
- `App.jsx` — `handleApplyHeadersToCards`: now preserves `cardOrder` and `layoutTemplate` when applying headers to the current plan

## @19 — Text field preservation + header draft defaults

**Root cause:** `handleApplyHeadersToCards` sent only title fields to `saveDailyPlan`. GAS `saveDailyPlan` writes the entire row, so `planData.objectiveText || ""` etc. cleared existing text content. `headerDraft` initializer used `''` fallback for missing settings fields, so empty titles could overwrite existing card headers.

**Files changed:**
- `App.jsx` — `handleApplyHeadersToCards`: now spreads `...currentPlan` before `...updates`, so all existing plan fields (objectiveText, agendaText, bellworkText, etc.) are included in the GAS save, preventing data loss
- `SettingsPanel.jsx` — `headerDraft` initializer now uses proper defaults (`'Objectives'`, `'Agenda'`, `'Bellwork / Do Now'`, `'Important Dates'`) instead of empty string when settings fields are missing

## @23 — ImportantDatesTitle Persistence

**Root cause:** `saveDailyPlan` and `getDailyPlans` in code.gs never read or wrote `importantDatesTitle`. It was only maintained in the frontend's optimistic state, so on page refresh the value was lost.

**Files changed:**
- `code.gs` — `saveDailyPlan`: now writes `importantDatesTitle` as column J (10th value); `getDailyPlans`: reads column J as `importantDatesTitle` with `""` fallback for old rows; `initSheetsIfNeeded`: adds "ImportantDatesTitle" column header for new sheets and migrates existing sheets
