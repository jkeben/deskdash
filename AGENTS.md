System Overview & Technical Stack
You are building DeskDash, a highly customizable, projection-friendly classroom dashboard application.

Backend architecture: Powered entirely by a single Google Sheet via Google Apps Script (HTML Service / Web App URL deployment).

Data Privacy: All data must remain strictly local to the teacher's Google Drive/Sheet ecosystem. No external database servers or third-party cloud accounts should be used.

Authentication: Handled natively by Google's OAuth protocol when accessing the Web App.

1. What it is

Type of App: Localized single-page web app built with HTML, CSS (Tailwind CSS preferred), and JavaScript, served via Google Apps Script.

Purpose: To give teachers an effortlessly configurable dashboard to project lesson daily structures (agendas, objectives, tasks), minimizing administrative overhead while accommodating shifting school formatting standards.

Name of the App: DeskDash.

The Big Picture: A teacher opens the app, which automatically reads from their Google Sheet. Based on the date, it populates classroom components on a high-contrast screen intended for a front-of-room projector.

2. What it needs (Features & Functionality)
Navigation & Core Layout

Smart Date Picker: The dashboard must default to "Today's Date" upon launch. Include an intuitive visual calendar button to switch dates, which dynamically pulls data assigned to that specific date from the Google Sheet.

Hybrid Component Layout: Provide several pre-set structural layout templates (e.g., a 3-column split, a 2x2 grid, or an asymmetrical spotlight layout). Within those templates, individual component modules (cards) can be reordered, dragged into slots, and resized to fit the teacher's preference.

Component Cards: Four core cards pull content mapped by date from the sheet: Objectives, Agenda, Bellwork/Do Now, and Important Dates (dynamic deadlines filtered on/after selected date).

On-Screen Editing: Teachers must be able to change card headers (e.g., changing "Bellwork" to "Success Criteria") directly on the dashboard screen. These edits, along with body content adjustments made live, must instantly sync back to the Google Sheet.

Built-in Widgets & Tools

Pop-Up Timer: A countdown timer widget accessible via a floating corner/side action button. Clicking it opens a sleek overlay/pop-up window that does not obscure the primary layout.

Agenda-Style Calendar: A dedicated section displaying an ongoing list of "Upcoming Events/Deadlines" pulled directly from a secondary tab in the Google Sheet, also editable live from the UI.

Random Student Name Picker: A utility module that can pull a roster list from a sheet tab and pick students at random.

Classroom Noise Level Meter: A visual meter widget leveraging the browser's microphone API to display a real-time volume indicator to students.

3. How it looks (UI/UX & Themes)

High Contrast Display: Designed primarily for large classroom projectors where pale colors get washed out easily. All text must be sharp and highly readable from the back of a room.

Theme Customization: A quick-toggle switch for Light Mode and Dark Mode. Custom accent color themes (e.g., blue, sage, green, warm, purple, slate).

Dual-View Configuration (Presentation Mode): Implement a Teacher Control Panel window that can be popped out into a separate browser window. This allows the teacher to place the clean "Student View" dashboard onto the secondary classroom projector screen, while maintaining control over the timer, changing names, or editing text fields from their primary laptop monitor without interrupting the class display.

4. Backend Features & Google Sheet Architecture
Google Sheet Structure: Generate an apps script backend that creates or maps to a workbook containing three fundamental sheets:
- DailyPlans: Indexed by date columns containing layout states, Objective text, Agenda text, and Bellwork text.
- Deadlines: Storing an active timeline list of dates and description events.
- Settings: Holding global defaults such as default headers, color theme selections, and saved layout configuration states.
- Roster: Student names and periods.

Google Apps Script Interactivity: Use google.script.run commands to asynchronously fetch and save data instantly whenever a card is edited, rearranged, or a date is changed, preventing screen lag.

5. Critical Build Pipeline & Deployment

5a. Development Environment
- node_modules lives in C:\Users\jkebe\AppData\Local\Temp\deskdash-client\ (temp) to avoid Google Drive I/O failures.
- Source files are mirrored to client/ for version control.
- Build commands are run from the temp directory.

5b. Build-gas.mjs — CRITICAL REGEX RULES
When extracting inline <script> and <style> from Vite's dist/index.html, the regex patterns MUST allow for HTML attributes:
- Script: /<script[^>]*>([\s\S]*?)<\/script>/
- Style:  /<style[^>]*>([\s\S]*?)<\/style>/

Vite outputs tags as <script type="module" crossorigin> and <style rel="stylesheet" crossorigin>. Using <script> (no attributes) will NOT match these tags. Worse, it will silently match a <script> literal string inside React's own DOM manipulation code (u.innerHTML="<script><\/script>"), extracting only a fragment of the real bundle. This was the root cause of the blank white screen.

The [^>]* allows any attributes between the tag name and >.

5c. Template Engine Bypass
Do NOT use HtmlService.createTemplateFromFile() with <?!= include('filename'); ?> for the bundled App.html. The template engine fails on large inline scripts (>170 KB). Instead:
- code.gs serves App.html directly: HtmlService.createHtmlOutputFromFile('App')
- App.html is a complete standalone HTML document (DOCTYPE + <style> + <script> in one file)
- No Index.html template is needed — it's excluded from clasp push

5d. Clasp Deployment
- Files tracked by clasp: code.gs, App.html, appsscript.json
- .claspignore excludes: client/, node_modules/, *.md, package*.json, build-gas*, Index.html
- There is ONE stable deployment ID (`AKfycbxrRwlSWyt7j9yoYCM-QCKHgJNZP_oE7ESFB8FoBCNc8hYTg2dR71vIUvE5McasVkSGhA` for @16). All future updates use this same ID so the web app URL never changes.
- Deploy: npm run deploy (build:gas + clasp push + clasp deploy -i <stable-id>)
  - This creates a new version (the @ number increments) but pushes it to the existing deployment, preserving the URL.
- NEVER run `clasp deploy` without the `-i` flag — that creates an orphan deployment with a new URL.
- After editing build-gas.mjs, sync the change from temp/ to client/ for version control

5e. Performance Notes
- Bundle size: ~343 KB (App.html), ~98 KB gzipped
- GAS HtmlService supports up to 1 MB output
- google.script.run calls have 1-3s GAS server round-trip latency. For smooth UI:
  - Debounce rapid edits (e.g., 500ms debounce on settings saves)
  - Batch multiple field changes into one saveSettings() call
  - Cache data locally after initial load to avoid refetching on state changes
  - Avoid saving client-only state (e.g., view mode toggle) to the sheet
  - Use optimistic UI updates: update local state immediately, save async in background

5f. Context Split Pattern (Critical for Performance)
The React Context is split into TWO providers to prevent cascading re-renders:
- UIContext: selectedDate, viewMode, settings (frequently changed — theme toggles, date picks)
- DataContext: dailyPlans, deadlines, roster (sheet data — only changes on GAS responses)

The Dashboard component (which contains DndContext + all sortable cards) is wrapped in React.memo and receives only primitive values (accentColor, viewMode, selectedDate) as props. This ensures theme toggles (which change settings.theme) do NOT trigger a re-render of the DndContext tree.

Component context usage:
- App.jsx → useUI() (theme toggle, view toggle)
- Dashboard.jsx → useData() + props (receives accentColor, viewMode, selectedDate from parent)
- SettingsPanel.jsx → useUI()
- StudentPicker.jsx → useData()
- ImportantDates.jsx → useData() + receives title/selectedDate/viewMode/accentColor via props
- Timer.jsx → no context (self-contained)
- FloatingTools.jsx → no context (self-contained, wraps StudentPicker & Timer in popups)
- SpotlightOverlay.jsx → receives card data via props, renders via createPortal

Splitting context or adding new UI state? Always add to the correct provider. If adding a new data type fetched from the sheet, add to DataContext. If adding UI-only state (panels, modals, toggles that don't persist), add to UIContext or keep it local with useState.

## Work State

### Completed
- Confetti animation fixed (inline `@keyframes confetti-fall`, per-piece props stored in state)
- DeadlinesWidget renamed → `ImportantDates.jsx`, added to `cardOrder` as 4th draggable card, filters deadlines on/after selected date, title editable inline
- `SpotlightOverlay.jsx` — full-screen card content via `createPortal`, close on Escape/backdrop click
- Copy-card-to-day — date-picker dialog, saves card content to target date's plan
- Floating tools v1 (single FAB → menu) replaced by v2: two independent FABs, draggable `FloatingWindow` component, position saved to localStorage, minimize button, state preserved when hidden
- Timer alert: pulsing red "TIME'S UP!" banner, looping sawtooth+square sound, `drop-shadow` red glow on clock ring, dismiss button, sound toggle stops loop
- Student View Polish: header hidden, floating date badge (top-right), exit zone strip (bottom), auto-fullscreen on view toggle, calm mode CSS (`animation-duration: 0s !important`)
- Default header propagation: changing a setting's default card title also updates the current date's plan via `saveDailyPlan`
- Spacebar drag interference fixed (`keyboardCodes: { start: [] }`)
- Student Picker + Timer removed from dashboard bottom widgets (only accessible via floating tools)
- Copy button removed from ImportantDates card type
- Deployments: legacy cleaned up to a single stable deployment `@16` (lockdown mode). All previous orphan deployments undeployed. `@17` through `@42` deployed to same stable deployment.
- Research deep dive on classroom dashboards/projector layouts → 5 recommendations documented
- Noise meter feasibility confirmed blocked in GAS; workaround designed (standalone static page + iframe `postMessage` bridge)
- **Projector Mode** — giant text scaling via injected CSS (1–4× scale factor), chrome auto-hide (header slides up after 3s idle, reappears on mouse move/mousemove), projector toggle icon (`<Monitor>`) in header, "Projector" badge indicator, FloatingTools hidden, settings panel toggle + scale slider
- **Lockdown Mode** — full-screen black overlay with 3× scaled centered Timer, `<Shield>` button in header, shift+click 3× in 1.5s triggers exit confirmation dialog, "Yes, Exit" / "Cancel" buttons
- **Bug Fix Round @17** - Student view has visible "<- Exit" button; accent colors actually apply to card borders; timezone mismatch fixed via getLocalDateString(); default headers now use explicit save button + apply-to-cards dialog; Lockdown -> Assessment mode (simpler exit button, borderless centered look); Timer skipping fixed via ref-based time tracking
- **GAS Save Fixes @18** - `saveDeskDashSettings` now writes all 11 fields (was missing `defaultImportantDatesTitle`, `autoFullscreen`, `calmMode`, `projectorMode`, `projectorScale`); `saveDailyPlan` default cardOrder now includes `"importantDates"` (was silently dropping the card); `getSettings` parses booleans and floats; frontend `handleApplyHeadersToCards` preserves `cardOrder`/`layoutTemplate`
- **Text Field Fix @19** - `handleApplyHeadersToCards` now spreads `...currentPlan` before overrides so GAS save preserves all text fields; `headerDraft` initializer uses proper defaults instead of empty string for missing settings fields
- **ImportantDatesTitle Persistence @23** - `saveDailyPlan` now writes `importantDatesTitle` as column J (was silently dropping it); `getDailyPlans` reads column J as `importantDatesTitle` (was returning undefined); `initSheetsIfNeeded` adds the column header and migrates existing sheets
- **Timer Delay/Skip Fix @37** - `toggle()` no longer resets `timeLeft` to the initial value on resume; timer uses a dedicated `timeLeftRef`, fires an immediate `tick()` on start, and ticks every 100 ms for responsive, drift-free countdown; alarm loop is no longer cleared when `isRunning` toggles off
- **Timer Alarm Indicator @38** - `Timer.jsx` reports `alarmActive` via `onAlarmChange` callback; `FloatingTools.jsx` shows a pulsing red badge on the timer FAB and a "TIME'S UP" alert in the minimized timer window header when the alarm fires
- **Layouts & Theme Packs @40–41** - Added CSS variable-based theme system, 4 new layout presets (Focus, Bento, Split, Wide Agenda), and 5 sleek theme packs (Minimal Zinc, Slate Professional, Midnight Focus, Soft Sage, Terracotta Warm) with curated accent palettes; fixed layout grid spans to apply to sortable items and fixed theme pack selector to save both pack and accent in one call
- **Patterned Theme Packs @42** - Added 5 crafty/artistic theme packs with subtle CSS background patterns: Graph Paper (grid), Boho Dots (scattered dots), Chalkboard (chalk-line texture), Cork Board (crosshatch), and Starry Sky (scattered stars); updated CSS variable system to support `--dd-bg-pattern` and `--dd-bg-pattern-size`

### Active
- Feature #4: Layout Presets — named profiles stored in Settings sheet, dropdown in header

### Recently Completed
- **Student View Tools Fix** — FloatingTools now visible in student view (was hidden); removed `isStudent` guard from FloatingTools render
- **Date Card Size** — Date display enlarged to `text-3xl font-black` with `Calendar` icon size 28, 2× card header size
- **Global Font Scale & Family** — Added `baseFontScale` (0.75–1.5× slider) and `baseFontFamily` (System UI, Serif, Monospace, Arial, Segoe UI) to settings, injected as `html { font-size; font-family }` CSS in App.jsx

### Blocked
- Noise Meter blocked by GAS sandbox restrictions on `getUserMedia`

## Next Move
1. Layout Presets (named profiles stored in Settings sheet, dropdown in header)
2. Noise Meter (standalone static page, iframe embed, `postMessage` bridge for volume data)

## Relevant Files
- `C:\Users\jkebe\AppData\Local\Temp\deskdash-client\src\App.jsx` — mode toggles (view, theme, projector, lockdown), calm/projector CSS injection, exit zone, auto-hide logic, shift+click detection
- `C:\Users\jkebe\AppData\Local\Temp\deskdash-client\src\components\Dashboard.jsx` — card grid, layout controls, spotlight/copy dialogs, uses `projectorMode` prop
- `C:\Users\jkebe\AppData\Local\Temp\deskdash-client\src\components\FloatingTools.jsx` — two independent FABs, `FloatingWindow` with drag/minimize, state preserved via CSS `hidden`
- `C:\Users\jkebe\AppData\Local\Temp\deskdash-client\src\components\Timer.jsx` — looping alarm with visual indicators, calm mode support
- `C:\Users\jkebe\AppData\Local\Temp\deskdash-client\src\components\ImportantDates.jsx` — deadline list card, filters on/after selected date
- `C:\Users\jkebe\AppData\Local\Temp\deskdash-client\src\components\SpotlightOverlay.jsx` — full-screen card overlay with per-type rendering
- `C:\Users\jkebe\AppData\Local\Temp\deskdash-client\src\components\SettingsPanel.jsx` — theme, theme pack, accent, display settings (auto-fullscreen, calm mode, projector), default headers
- `C:\Users\jkebe\AppData\Local\Temp\deskdash-client\src\context\DeskDashContext.jsx` — UIContext + DataContext, DEFAULT_SETTINGS with new fields
- `C:\Users\jkebe\AppData\Local\Temp\deskdash-client\src\themes.js` — theme pack definitions, accent color palette, theme helpers
- `C:\Users\jkebe\AppData\Local\Temp\deskdash-client\build-gas.mjs` — regex extraction of inline script+style
- `H:\My Drive\Antigravity\DeskDash\App.html` — build output (~357 KB standalone HTML)
- `H:\My Drive\Antigravity\DeskDash\AGENTS.md` — project spec + build pipeline rules


