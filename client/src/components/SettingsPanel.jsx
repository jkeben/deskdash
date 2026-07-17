import { useState, useMemo } from 'react'
import { useUI, useData } from '../context/DeskDashContext.jsx'
import { X, ShieldCheck, Sparkles, Sun, Moon, Monitor, Wind, Check, Pencil, Trash2, Plus, Palette } from 'lucide-react'
import { THEME_PACKS, accentColors, getThemePack } from '../themes.js'

const headerFields = [
  { key: 'defaultObjectiveTitle', label: 'Objectives' },
  { key: 'defaultAgendaTitle', label: 'Agenda' },
  { key: 'defaultBellworkTitle', label: 'Bellwork / Do Now' },
  { key: 'defaultImportantDatesTitle', label: 'Important Dates' },
]

export default function SettingsPanel({ onClose, onUpdateDefaultHeader, onApplyHeadersToCards }) {
  const { settings, saveSettings, selectedSection, setSelectedSection } = useUI()
  const { deleteSection } = useData()

  const [headerDraft, setHeaderDraft] = useState(() => ({
    defaultObjectiveTitle: settings.defaultObjectiveTitle || 'Objectives',
    defaultAgendaTitle: settings.defaultAgendaTitle || 'Agenda',
    defaultBellworkTitle: settings.defaultBellworkTitle || 'Bellwork / Do Now',
    defaultImportantDatesTitle: settings.defaultImportantDatesTitle || 'Important Dates',
  }))
  const [saved, setSaved] = useState(false)
  const [applyDialog, setApplyDialog] = useState(null)
  const [newSectionName, setNewSectionName] = useState('')
  const [editingSection, setEditingSection] = useState(null)
  const [editValue, setEditValue] = useState('')
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const sections = settings.sections || ['Class 1']

  const currentPack = useMemo(() => getThemePack(settings.themePack), [settings.themePack])
  const accentOptions = useMemo(() => {
    return currentPack.accentOptions.map(id => accentColors[id]).filter(Boolean)
  }, [currentPack])

  const update = (key, value) => {
    saveSettings({ ...settings, [key]: value })
  }

  const saveHeaders = () => {
    const updated = { ...settings, ...headerDraft }
    saveSettings(updated)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
    setApplyDialog(headerDraft)
  }

  const applyAll = () => {
    if (onApplyHeadersToCards) {
      onApplyHeadersToCards(applyDialog)
    }
    setApplyDialog(null)
  }

  const addSection = () => {
    const name = newSectionName.trim()
    if (!name || sections.includes(name)) return
    const updated = { ...settings, sections: [...sections, name] }
    saveSettings(updated)
    setNewSectionName('')
  }

  const startRename = (oldName) => {
    setEditingSection(oldName)
    setEditValue(oldName)
  }

  const finishRename = () => {
    const newName = editValue.trim()
    if (!newName || newName === editingSection || !newName) {
      setEditingSection(null)
      return
    }
    const idx = sections.indexOf(editingSection)
    if (idx === -1) { setEditingSection(null); return }
    const updated = [...sections]
    updated[idx] = newName
    saveSettings({ ...settings, sections: updated })
    if (selectedSection === editingSection) setSelectedSection(newName)
    setEditingSection(null)
  }

  const confirmDelete = (name) => {
    setDeleteConfirm(name)
  }

  const handleDelete = async () => {
    if (!deleteConfirm) return
    setDeleting(true)
    try {
      await deleteSection(deleteConfirm)
    } catch (e) {
      console.error('Failed to delete section:', e)
    }
    setDeleting(false)
    setDeleteConfirm(null)
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold dd-text-heading">Settings</h2>
        <button onClick={onClose} className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 dd-text-muted">
          <X size={18} />
        </button>
      </div>

      {/* Apply dialog */}
      {applyDialog && (
        <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center">
          <div className="dd-card p-6 max-w-sm mx-4">
            <p className="text-base font-bold mb-1 dd-text-heading">Default headers updated</p>
            <p className="text-sm dd-text-muted mb-4">Apply these titles to the current day's cards?</p>
            <div className="flex gap-3">
              <button
                onClick={applyAll}
                className="flex-1 px-4 py-2 bg-[var(--dd-accent)] hover:opacity-90 text-white rounded-lg text-sm font-bold transition-colors"
              >
                Yes, Apply
              </button>
              <button
                onClick={() => setApplyDialog(null)}
                className="flex-1 px-4 py-2 dd-bg-secondary border border-[var(--dd-card-border)] hover:bg-black/5 dark:hover:bg-white/5 dd-text-heading rounded-lg text-sm font-bold transition-colors"
              >
                Just Save Defaults
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation dialog */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center">
          <div className="dd-card p-6 max-w-sm mx-4">
            <p className="text-base font-bold mb-1 dd-text-heading">Delete "{deleteConfirm}"?</p>
            <p className="text-sm dd-text-muted mb-2">
              This will permanently remove all content for this section from the spreadsheet.
            </p>
            <p className="text-xs text-amber-600 dark:text-amber-400 mb-4">
              Tip: Edit the section name instead if you just want to relabel it.
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white rounded-lg text-sm font-bold transition-colors"
              >
                {deleting ? 'Deleting…' : 'Yes, Delete'}
              </button>
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 px-4 py-2 dd-bg-secondary border border-[var(--dd-card-border)] hover:bg-black/5 dark:hover:bg-white/5 dd-text-heading rounded-lg text-sm font-bold transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Theme */}
      <div className="p-5 dd-card">
        <h3 className="text-sm font-bold dd-text-heading mb-4 flex items-center gap-2">
          <Sun size={16} /> Theme
        </h3>
        <div className="flex gap-3">
          <button
            onClick={() => update('theme', 'light')}
            className={`flex-1 py-3 rounded-xl border-2 text-sm font-semibold transition-all ${
              settings.theme === 'light'
                ? 'border-[var(--dd-accent)] bg-[var(--dd-accent)]/10 text-[var(--dd-accent)]'
                : 'border-[var(--dd-card-border)] dd-text-muted hover:border-[var(--dd-accent)]/50'
            }`}
          >
            <Sun size={20} className="mx-auto mb-1" />
            Light
          </button>
          <button
            onClick={() => update('theme', 'dark')}
            className={`flex-1 py-3 rounded-xl border-2 text-sm font-semibold transition-all ${
              settings.theme === 'dark'
                ? 'border-[var(--dd-accent)] bg-[var(--dd-accent)]/10 text-[var(--dd-accent)]'
                : 'border-[var(--dd-card-border)] dd-text-muted hover:border-[var(--dd-accent)]/50'
            }`}
          >
            <Moon size={20} className="mx-auto mb-1" />
            Dark
          </button>
        </div>
      </div>

      {/* Theme Pack */}
      <div className="p-5 dd-card">
        <h3 className="text-sm font-bold dd-text-heading mb-4 flex items-center gap-2">
          <Palette size={16} /> Theme Pack
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {Object.values(THEME_PACKS).map((pack) => (
            <button
              key={pack.id}
              onClick={() => {
                const newAccent = pack.accentOptions.includes(settings.accentColor)
                  ? settings.accentColor
                  : pack.defaultAccent
                saveSettings({ ...settings, themePack: pack.id, accentColor: newAccent })
              }}
              className={`text-left p-3 rounded-xl border-2 transition-all ${
                settings.themePack === pack.id
                  ? 'border-[var(--dd-accent)] bg-[var(--dd-accent)]/5'
                  : 'border-[var(--dd-card-border)] hover:border-[var(--dd-accent)]/50'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-bold dd-text-heading">{pack.label}</span>
                {settings.themePack === pack.id && (
                  <span className="text-[var(--dd-accent)]">
                    <Check size={14} />
                  </span>
                )}
              </div>
              <p className="text-xs dd-text-muted leading-snug">{pack.description}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Accent Color */}
      <div className="p-5 dd-card">
        <h3 className="text-sm font-bold dd-text-heading mb-4 flex items-center gap-2">
          <Sparkles size={16} /> Accent Color
        </h3>
        <div className="flex gap-3 flex-wrap">
          {accentOptions.map(c => (
            <button
              key={c.id}
              onClick={() => update('accentColor', c.id)}
              className={`w-10 h-10 rounded-full transition-all ${
                settings.accentColor === c.id ? 'ring-2 ring-offset-2 ring-[var(--dd-accent)] dark:ring-offset-[var(--dd-bg)] scale-110' : 'opacity-60 hover:opacity-100'
              }`}
              style={{ backgroundColor: c.value }}
              title={c.label}
            />
          ))}
        </div>
      </div>

      {/* Display Settings */}
      <div className="p-5 dd-card">
        <h3 className="text-sm font-bold dd-text-heading mb-4 flex items-center gap-2">
          <Monitor size={16} /> Display
        </h3>
        <div className="space-y-4">
          <label className="flex items-center justify-between">
            <span className="text-sm dd-text-heading">Auto fullscreen in student view</span>
            <button
              onClick={() => update('autoFullscreen', !settings.autoFullscreen)}
              className={`relative w-10 h-5 rounded-full transition-colors ${settings.autoFullscreen ? 'bg-[var(--dd-accent)]' : 'bg-zinc-300 dark:bg-zinc-700'}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${settings.autoFullscreen ? 'translate-x-5' : ''}`} />
            </button>
          </label>
          <label className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wind size={14} className="dd-text-muted" />
              <span className="text-sm dd-text-heading">Calm mode (no animations)</span>
            </div>
            <button
              onClick={() => update('calmMode', !settings.calmMode)}
              className={`relative w-10 h-5 rounded-full transition-colors ${settings.calmMode ? 'bg-[var(--dd-accent)]' : 'bg-zinc-300 dark:bg-zinc-700'}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${settings.calmMode ? 'translate-x-5' : ''}`} />
            </button>
          </label>
          <label className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Monitor size={14} className="dd-text-muted" />
              <span className="text-sm dd-text-heading">Projector mode (giant text)</span>
            </div>
            <button
              onClick={() => update('projectorMode', !settings.projectorMode)}
              className={`relative w-10 h-5 rounded-full transition-colors ${settings.projectorMode ? 'bg-[var(--dd-accent)]' : 'bg-zinc-300 dark:bg-zinc-700'}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${settings.projectorMode ? 'translate-x-5' : ''}`} />
            </button>
          </label>
          {settings.projectorMode && (
            <div className="pt-2">
              <label className="text-xs font-semibold dd-text-muted block mb-2">
                Text scale: {settings.projectorScale}×
              </label>
              <input
                type="range"
                min="1"
                max="4"
                step="0.5"
                value={settings.projectorScale}
                onChange={e => update('projectorScale', parseFloat(e.target.value))}
                className="w-full accent-[var(--dd-accent)]"
              />
              <div className="flex justify-between text-[10px] dd-text-muted mt-1">
                <span>1×</span>
                <span>2×</span>
                <span>3×</span>
                <span>4×</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sections Manager */}
      <div className="p-5 dd-card">
        <h3 className="text-sm font-bold dd-text-heading mb-4 flex items-center gap-2">
          <Pencil size={16} /> Sections
        </h3>
        <p className="text-xs dd-text-muted mb-3">
          Add sections for different class periods, subjects, or groups. Each section has its own content per date.
        </p>
        <div className="space-y-2">
          {sections.map((name) => (
            <div key={name} className="flex items-center gap-2 group">
              {editingSection === name ? (
                <input
                  type="text"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onBlur={finishRename}
                  onKeyDown={(e) => { if (e.key === 'Enter') finishRename(); if (e.key === 'Escape') setEditingSection(null) }}
                  className="flex-1 px-2 py-1 text-sm rounded-lg border border-[var(--dd-accent)] bg-transparent focus:outline-none dd-text-heading"
                  autoFocus
                />
              ) : (
                <span className="flex-1 px-2 py-1 text-sm dd-text-heading">{name}</span>
              )}
              <button
                onClick={() => startRename(name)}
                className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/5 dd-text-muted hover:text-[var(--dd-accent)] opacity-0 group-hover:opacity-100 transition-all"
                title="Rename"
              >
                <Pencil size={14} />
              </button>
              <button
                onClick={() => confirmDelete(name)}
                className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/5 dd-text-muted hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                title="Delete"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-[var(--dd-card-border)]">
          <input
            type="text"
            value={newSectionName}
            onChange={(e) => setNewSectionName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') addSection() }}
            placeholder="New section name…"
            className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-[var(--dd-card-border)] bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--dd-accent)] dd-text-heading"
          />
          <button
            onClick={addSection}
            disabled={!newSectionName.trim() || sections.includes(newSectionName.trim())}
            className="p-2 bg-[var(--dd-accent)] hover:opacity-90 disabled:opacity-40 text-white rounded-lg transition-colors"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {/* Default Headers */}
      <div className="p-5 dd-card">
        <h3 className="text-sm font-bold dd-text-heading mb-4 flex items-center gap-2">
          <ShieldCheck size={16} /> Default Card Headers
        </h3>
        <div className="space-y-3">
          {headerFields.map(field => (
            <div key={field.key} className="flex items-center gap-3">
              <label className="text-xs font-semibold dd-text-muted min-w-[100px]">{field.label}</label>
              <input
                type="text"
                value={headerDraft[field.key] || ''}
                onChange={e => setHeaderDraft(prev => ({ ...prev, [field.key]: e.target.value }))}
                className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-[var(--dd-card-border)] bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--dd-accent)] dd-text-heading"
              />
            </div>
          ))}
        </div>
        <div className="flex items-center gap-3 mt-4">
          <button
            onClick={saveHeaders}
            className="px-4 py-2 bg-[var(--dd-accent)] hover:opacity-90 text-white rounded-lg text-sm font-bold transition-colors"
          >
            Save Headers
          </button>
          {saved && (
            <span className="flex items-center gap-1 text-xs text-[var(--dd-accent)] font-semibold animate-pulse">
              <Check size={14} /> Saved
            </span>
          )}
        </div>
      </div>

      {/* Info */}
      <div className="p-4 bg-[var(--dd-accent)]/10 border border-[var(--dd-accent)]/20 rounded-xl">
        <p className="text-xs text-[var(--dd-accent)] font-medium">
          Changes are saved automatically to your Google Sheet.
        </p>
      </div>
    </div>
  )
}
