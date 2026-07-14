# DeskDash

A customizable, projection-friendly classroom dashboard powered by Google Sheets + Google Apps Script.

## Architecture

```
client/           → Vite + React source (Tailwind, drag-and-drop, timer, widgets)
code.gs           → Google Apps Script backend (Sheet CRUD, HTML serving)
App.html          → Bundled React app (built from client/)
Index.html        → GAS template shell (includes App.html)
.clasp.json       → Clasp deployment config
```

All data lives in a single Google Sheet — no external servers required.

## Prerequisites

- Node.js 18+
- Google account (for Apps Script + Sheet)
- `clasp` (`npm install -g @google/clasp`)

## Setup

### 1. Google Sheet

Create (or open) a Google Sheet, then go to **Extensions → Apps Script**. Paste `code.gs` into the editor and save. Note the **Script ID** from Project Settings.

### 2. Clasp auth + config

```bash
clasp login
```

Create `.clasp.json` with your script ID:

```json
{"scriptId":"YOUR_SCRIPT_ID","rootDir":"."}
```

### 3. Install client deps

```bash
cd client
npm install
```

### 4. Build

```bash
cd client
npm run build:gas
```

This produces `App.html` (bundled JS/CSS) and `Index.html` (GAS shell) in the project root.

### 5. Deploy

```bash
clasp push
clasp deploy -d "Production"
```

The URL from `clasp deploy` is your live dashboard.

## Development

```bash
cd client
npm run dev        # Vite dev server at localhost:5173
```

Build without deploying:

```bash
npm run build      # outputs to client/dist/
```

## Google Sheet Structure

| Sheet | Purpose |
|---|---|
| `DailyPlans` | Objectives, Agenda, Bellwork indexed by date |
| `Deadlines` | Upcoming events with dates |
| `Settings` | Theme, accent color, default headers, roster |
| `Roster` | Student names and periods |

## Features

- **Smart Date Picker** — defaults to today, skips weekends
- **Drag-and-Drop Layout** — 3-column, 2x2 grid, spotlight
- **On-Screen Editing** — inline title/body edits sync to Sheet
- **Pop-Up Timer** — circular countdown, window sync via BroadcastChannel
- **Random Student Picker** — period filter, confetti animation, sound
- **Deadlines Widget** — sortable list, CRUD from UI
- **Noise Meter** — browser microphone API with visual indicator
- **Dual-View Mode** — teacher control panel in separate window
- **Themes** — light/dark toggle, accent colors (blue/sage/green/warm/purple/slate)
