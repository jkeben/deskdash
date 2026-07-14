Good news and bad news on the noise meter. Here's my full implementation plan.

## Research Finding: Noise Meter & GAS Limitation

**Confirmed**: `getUserMedia` is blocked in GAS web apps. The HTML service loads inside a sandboxed iframe (`googleusercontent.com` opaque origin). Browsers block microphone/camera access from opaque origins by design — this is not a GAS bug, it's a browser security policy. The `NotAllowedError: Permission denied` cannot be bypassed from within GAS.

**Workaround**: Host a minimal static HTML page on a free service (Netlify, Vercel, GitHub Pages — all free tiers) containing only the noise meter logic. The page has no backend, stores no data, and communicates back to the GAS parent via `window.parent.postMessage`. The GAS web app embeds it in an `<iframe>`. This satisfies the privacy constraint because the hosted page is stateless — it just processes audio in-browser and passes volume levels to the parent. All data stays in the GAS sheet.

---

## Implementation Plan: 5 Features

### Feature 1: Giant Spotlight / Projector-Optimized Mode

**What it does**: A toggle that globally scales up all card content to projector-readable sizes (~72pt+) and strips chrome.

**Layout & Placement**:
- Toggle button in the header bar (a projector icon next to theme/view toggles)
- When active: cards lose their borders/shadows, text scales up by a configurable factor (e.g., 2x, 3x), headers shrink relative to body, scrollbars thicken
- Spotlight overlay defaults to open with auto-advance through cards
- Settings panel gains a "Projector Scale" slider (1x–4x)
- FABs and header auto-hide after 3s of inactivity (reveal on hover/mousemove)

**New/Modified files**:
- `App.jsx` — projector mode state, toggle, auto-hide logic
- `Dashboard.jsx` — scale factor CSS class on grid
- `CardEditor.jsx` — large-text CSS variant
- `SettingsPanel.jsx` — scale factor slider
- `SpotlightOverlay.jsx` — auto-advance carousel mode

---

### Feature 2: Assessment Lockdown Mode

**What it does**: A single button that hides everything except a large centered timer. Restores previous state on exit.

**Layout & Placement**:
- Lock icon button in header (always visible, even in lockdown)
- On activation: cards fade out, grid disappears, header stays (minimal), FABs hide
- A huge centered timer appears with a "Testing in Progress" label
- A discreet "End Lockdown" button in the corner requires confirmation (type "END" to confirm)
- Settings allow configuring which widgets survive lockdown (e.g., keep Important Dates visible)
- BroadcastChannel syncs the lockdown state across windows (teacher control panel + projector)

**New/Modified files**:
- `Dashboard.jsx` — lockdown state, conditional render
- `App.jsx` — lockdown toggle, confirmation dialog
- `Timer.jsx` — giant display variant for lockdown mode
- `SettingsPanel.jsx` — lockdown survivor widget selection

---

### Feature 3: Class/Period Layout Presets

**What it does**: Save/load named dashboard configurations per period, restoring card order, visible cards, layout template, and accent color.

**Layout & Placement**:
- Dropdown selector in the header bar ("Period 2 Math" / "Period 5 Science" / "Custom")
- "Save Current as Preset" and "Manage Presets" in Settings panel
- Presets stored in the Settings sheet tab as a JSON array under `layoutProfiles`
- Loading a preset updates the current date's plan (cardOrder, layoutTemplate) and settings (accentColor)
- Presets are global (not per-date) — they affect all dates

**Data model** (stored in Settings sheet):
```json
{
  "layoutProfiles": [
    { "id": "p2-math", "name": "Period 2 Math", "cardOrder": [...], "layoutTemplate": "3-column", "visibleCards": [...], "accentColor": "blue" },
    { "id": "p5-science", "name": "Period 5 Science", ... }
  ]
}
```

**New/Modified files**:
- `App.jsx` — profile selector dropdown, load/save handlers
- `DeskDashContext.jsx` — `layoutProfiles` state, save/load mutations
- `SettingsPanel.jsx` — profile management UI

---

### Feature 4: Noise Level Meter (with Workaround)

**Architecture**:
```
┌─────────────────────────────┐
│     GAS Web App (App.html)  │  ← receives messages via 'message' event
│  ┌─────────────────────────┐│
│  │ <iframe>                ││  ← embedded noise-meter page
│  │   getUserMedia()        ││      from free static host
│  │   AnalyserNode → RMS    ││
│  │   postMessage(level) ────│────→ updates meter display
│  └─────────────────────────┘│
└─────────────────────────────┘
```

**Layout & Placement**:
- Card in the dashboard grid (like ImportantDates), draggable, sortable
- Shows a horizontal segmented LED bar (32 segments, green→yellow→red)
- Current reading in dB (estimated) — "45 dB — Quiet"
- A configurable threshold slider: when exceeded, the card pulses red
- "Start Meter" button triggers the iframe to request mic access
- Microphone icon in the card header that's green when active

**The standalone page** (hosted on Netlify/Vercel free tier):
- ~20 lines HTML + 40 lines JS
- Gets mic stream via getUserMedia, creates AnalyserNode, runs requestAnimationFrame loop
- Posts `{ type: 'noise-level', value: normalizedVolume }` to parent
- No dependencies, no backend, no data storage

**Modified files**:
- `NoiseMeter.jsx` — new card component (wraps iframe, renders meter display)
- `Dashboard.jsx` — add 'noiseMeter' to cardOrder, render NoiseMeter card
- `DeskDashContext.jsx` — add defaultNoiseMeterTitle to settings
- `SettingsPanel.jsx` — noise threshold config

**IFRAME approach details**:
```js
// GAS page listens for messages
window.addEventListener('message', (e) => {
  if (e.data.type === 'noise-level') {
    setNoiseLevel(e.data.value)
  }
})

// Embed the standalone page
<iframe src="https://your-noise-meter.netlify.app" 
        allow="microphone" 
        sandbox="allow-scripts allow-same-origin" />
```

The `allow="microphone"` attribute on the iframe is key — it lets the embedded page request mic access even though the parent can't.

---

### Feature 5: Student View Polish (Calm Mode & Full-Screen)

**What it does**: A clean, distraction-free projector view with optional calm mode.

**Layout & Placement**:
- **Full-screen on toggle**: When switching to student view, optionally call `document.documentElement.requestFullscreen()`. Exit on Escape or a bottom-corner tap zone.
- **Chrome cleanup**: In student view, hide the header bar entirely. The date/layout controls move to a small floating badge in the corner. FABs hide (already done). Scrollbar hidden.
- **Calm mode** (in Settings): disables all animations (confetti, timer pulse, transitions), removes bouncing elements, uses static timer display instead of animated. High contrast mode (WCAG AAA 7:1).
- **Exit zone**: A subtle 60px strip at the bottom of the screen says "Tap to exit" and returns to teacher view on click.

**Modified files**:
- `App.jsx` — fullscreen on student view toggle, calm mode class on root div
- `SettingsPanel.jsx` — calm mode toggle, animation toggle
- `Dashboard.jsx` — conditional chrome rendering based on viewMode+calmMode
- `StudentPicker.jsx` — conditional confetti based on calmMode
- `Timer.jsx` — static display variant in calm mode
- `SpotlightOverlay.jsx` — no animations in calm mode

---

## File Change Summary

| Feature | New Files | Modified Files |
|---|---|---|
| Projector mode | — | `App.jsx`, `Dashboard.jsx`, `CardEditor.jsx`, `SettingsPanel.jsx`, `SpotlightOverlay.jsx` |
| Lockdown mode | — | `Dashboard.jsx`, `App.jsx`, `Timer.jsx`, `SettingsPanel.jsx` |
| Layout presets | — | `App.jsx`, `DeskDashContext.jsx`, `SettingsPanel.jsx` |
| Noise meter | `NoiseMeter.jsx`, standalone page | `Dashboard.jsx`, `DeskDashContext.jsx`, `SettingsPanel.jsx` |
| Student view polish | — | `App.jsx`, `SettingsPanel.jsx`, `Dashboard.jsx`, `StudentPicker.jsx`, `Timer.jsx` |

Want me to proceed with implementing any of these? I'd recommend starting with the **student view polish** (lowest complexity, highest immediate impact) or the **projector mode** (core differentiator).