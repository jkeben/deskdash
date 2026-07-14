import { useState } from 'react'
import { useUI } from '../context/DeskDashContext.jsx'
import { X, ShieldCheck, Sparkles, Sun, Moon, Monitor, Wind, Check, Mic } from 'lucide-react'

const accentColors = [
  { id: 'blue', label: 'Blue', class: 'bg-blue-500' },
  { id: 'sage', label: 'Sage', class: 'bg-[#5f7a61]' },
  { id: 'green', label: 'Green', class: 'bg-emerald-500' },
  { id: 'warm', label: 'Warm', class: 'bg-amber-500' },
  { id: 'purple', label: 'Purple', class: 'bg-purple-500' },
  { id: 'slate', label: 'Slate', class: 'bg-slate-500' },
]

const headerFields = [
  { key: 'defaultObjectiveTitle', label: 'Objectives' },
  { key: 'defaultAgendaTitle', label: 'Agenda' },
  { key: 'defaultBellworkTitle', label: 'Bellwork / Do Now' },
  { key: 'defaultImportantDatesTitle', label: 'Important Dates' },
]

export default function SettingsPanel({ onClose, onUpdateDefaultHeader, onApplyHeadersToCards }) {
  const { settings, saveSettings } = useUI()

  /* Local edit state for header defaults */
  const [headerDraft, setHeaderDraft] = useState(() => ({
    defaultObjectiveTitle: settings.defaultObjectiveTitle || 'Objectives',
    defaultAgendaTitle: settings.defaultAgendaTitle || 'Agenda',
    defaultBellworkTitle: settings.defaultBellworkTitle || 'Bellwork / Do Now',
    defaultImportantDatesTitle: settings.defaultImportantDatesTitle || 'Important Dates',
  }))
  const [saved, setSaved] = useState(false)
  const [applyDialog, setApplyDialog] = useState(null) // { key, value }

  const update = (key, value) => {
    saveSettings({ ...settings, [key]: value })
  }

  const saveHeaders = () => {
    const updated = { ...settings, ...headerDraft }
    saveSettings(updated)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
    /* show dialog asking to apply to current cards */
    setApplyDialog(headerDraft)
  }

  const applyAll = () => {
    if (onApplyHeadersToCards) {
      onApplyHeadersToCards(applyDialog)
    }
    setApplyDialog(null)
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-zinc-800 dark:text-zinc-100">Settings</h2>
        <button onClick={onClose} className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400">
          <X size={18} />
        </button>
      </div>

      {/* Apply dialog */}
      {applyDialog && (
        <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center">
          <div className="bg-white dark:bg-zinc-900 rounded-xl p-6 shadow-2xl max-w-sm mx-4">
            <p className="text-base font-bold mb-1 text-zinc-800 dark:text-zinc-100">Default headers updated</p>
            <p className="text-sm text-zinc-500 mb-4">Apply these titles to the current day's cards?</p>
            <div className="flex gap-3">
              <button
                onClick={applyAll}
                className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold transition-colors"
              >
                Yes, Apply
              </button>
              <button
                onClick={() => setApplyDialog(null)}
                className="flex-1 px-4 py-2 bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-400 rounded-lg text-sm font-bold transition-colors"
              >
                Just Save Defaults
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Theme */}
      <div className="p-5 bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800 rounded-xl">
        <h3 className="text-sm font-bold text-zinc-700 dark:text-zinc-300 mb-4 flex items-center gap-2">
          <Sun size={16} /> Theme
        </h3>
        <div className="flex gap-3">
          <button
            onClick={() => update('theme', 'light')}
            className={`flex-1 py-3 rounded-xl border-2 text-sm font-semibold transition-all ${
              settings.theme === 'light'
                ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/20 text-blue-600'
                : 'border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:border-zinc-300'
            }`}
          >
            <Sun size={20} className="mx-auto mb-1" />
            Light
          </button>
          <button
            onClick={() => update('theme', 'dark')}
            className={`flex-1 py-3 rounded-xl border-2 text-sm font-semibold transition-all ${
              settings.theme === 'dark'
                ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/20 text-blue-600'
                : 'border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:border-zinc-300'
            }`}
          >
            <Moon size={20} className="mx-auto mb-1" />
            Dark
          </button>
        </div>
      </div>

      {/* Accent Color */}
      <div className="p-5 bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800 rounded-xl">
        <h3 className="text-sm font-bold text-zinc-700 dark:text-zinc-300 mb-4 flex items-center gap-2">
          <Sparkles size={16} /> Accent Color
        </h3>
        <div className="flex gap-3 flex-wrap">
          {accentColors.map(c => (
            <button
              key={c.id}
              onClick={() => update('accentColor', c.id)}
              className={`w-10 h-10 rounded-full ${c.class} transition-all ${
                settings.accentColor === c.id ? 'ring-2 ring-offset-2 ring-blue-500 dark:ring-offset-zinc-900 scale-110' : 'opacity-60 hover:opacity-100'
              }`}
              title={c.label}
            />
          ))}
        </div>
      </div>

      {/* Display Settings */}
      <div className="p-5 bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800 rounded-xl">
        <h3 className="text-sm font-bold text-zinc-700 dark:text-zinc-300 mb-4 flex items-center gap-2">
          <Monitor size={16} /> Display
        </h3>
        <div className="space-y-4">
          <label className="flex items-center justify-between">
            <span className="text-sm text-zinc-600 dark:text-zinc-400">Auto fullscreen in student view</span>
            <button
              onClick={() => update('autoFullscreen', !settings.autoFullscreen)}
              className={`relative w-10 h-5 rounded-full transition-colors ${settings.autoFullscreen ? 'bg-blue-500' : 'bg-zinc-300 dark:bg-zinc-700'}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${settings.autoFullscreen ? 'translate-x-5' : ''}`} />
            </button>
          </label>
          <label className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wind size={14} className="text-zinc-400" />
              <span className="text-sm text-zinc-600 dark:text-zinc-400">Calm mode (no animations)</span>
            </div>
            <button
              onClick={() => update('calmMode', !settings.calmMode)}
              className={`relative w-10 h-5 rounded-full transition-colors ${settings.calmMode ? 'bg-blue-500' : 'bg-zinc-300 dark:bg-zinc-700'}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${settings.calmMode ? 'translate-x-5' : ''}`} />
            </button>
          </label>
          <label className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Monitor size={14} className="text-zinc-400" />
              <span className="text-sm text-zinc-600 dark:text-zinc-400">Projector mode (giant text)</span>
            </div>
            <button
              onClick={() => update('projectorMode', !settings.projectorMode)}
              className={`relative w-10 h-5 rounded-full transition-colors ${settings.projectorMode ? 'bg-blue-500' : 'bg-zinc-300 dark:bg-zinc-700'}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${settings.projectorMode ? 'translate-x-5' : ''}`} />
            </button>
          </label>
          {settings.projectorMode && (
            <div className="pt-2">
              <label className="text-xs font-semibold text-zinc-500 block mb-2">
                Text scale: {settings.projectorScale}×
              </label>
              <input
                type="range"
                min="1"
                max="4"
                step="0.5"
                value={settings.projectorScale}
                onChange={e => update('projectorScale', parseFloat(e.target.value))}
                className="w-full accent-blue-500"
              />
              <div className="flex justify-between text-[10px] text-zinc-400 mt-1">
                <span>1×</span>
                <span>2×</span>
                <span>3×</span>
                <span>4×</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Default Headers */}

      {/* Noise Meter URL */}
      <div className="p-5 bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800 rounded-xl">
        <h3 className="text-sm font-bold text-zinc-700 dark:text-zinc-300 mb-4 flex items-center gap-2">
          <Mic size={16} /> Noise Meter
        </h3>
        <p className="text-xs text-zinc-500 mb-3">
          Host <code className="bg-zinc-100 dark:bg-zinc-800 px-1 rounded">noise-meter.html</code> on any static host (GitHub Pages, Netlify, etc.) and paste the URL below. The file is in the project root.
        </p>
        <input
          type="url"
          value={settings.noiseMeterUrl || ''}
          onChange={e => update('noiseMeterUrl', e.target.value)}
          placeholder="https://your-username.github.io/deskdash/noise-meter.html"
          className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>
      <div className="p-5 bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800 rounded-xl">
        <h3 className="text-sm font-bold text-zinc-700 dark:text-zinc-300 mb-4 flex items-center gap-2">
          <ShieldCheck size={16} /> Default Card Headers
        </h3>
        <div className="space-y-3">
          {headerFields.map(field => (
            <div key={field.key} className="flex items-center gap-3">
              <label className="text-xs font-semibold text-zinc-500 min-w-[100px]">{field.label}</label>
              <input
                type="text"
                value={headerDraft[field.key] || ''}
                onChange={e => setHeaderDraft(prev => ({ ...prev, [field.key]: e.target.value }))}
                className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          ))}
        </div>
        <div className="flex items-center gap-3 mt-4">
          <button
            onClick={saveHeaders}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold transition-colors"
          >
            Save Headers
          </button>
          {saved && (
            <span className="flex items-center gap-1 text-xs text-green-600 font-semibold animate-pulse">
              <Check size={14} /> Saved
            </span>
          )}
        </div>
      </div>

      {/* Info */}
      <div className="p-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/40 rounded-xl">
        <p className="text-xs text-blue-700 dark:text-blue-300 font-medium">
          Changes are saved automatically to your Google Sheet.
        </p>
      </div>
    </div>
  )
}
