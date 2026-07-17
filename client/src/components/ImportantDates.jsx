import { useState, useMemo } from 'react'
import { useData } from '../context/DeskDashContext.jsx'
import { Plus, Trash2 } from 'lucide-react'

export default function ImportantDates({ title, onSave, selectedDate, viewMode, accentColor }) {
  const { deadlines, saveDeadline, deleteDeadline } = useData()
  const [editing, setEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(title)
  const [showAdd, setShowAdd] = useState(false)
  const [newDate, setNewDate] = useState('')
  const [newDesc, setNewDesc] = useState('')

  const filtered = useMemo(() => {
    return [...deadlines]
      .filter((d) => d.date >= selectedDate)
      .sort((a, b) => a.date.localeCompare(b.date))
  }, [deadlines, selectedDate])

  const formatDate = (d) => {
    return new Date(d + 'T12:00:00').toLocaleDateString('en-US', {
      weekday: 'short', month: 'short', day: 'numeric',
    })
  }

  const handleTitleSave = () => {
    onSave(editTitle)
    setEditing(false)
  }

  const handleAdd = (e) => {
    e.preventDefault()
    if (!newDate || !newDesc.trim()) return
    saveDeadline({
      id: Date.now().toString(),
      date: newDate,
      description: newDesc.trim(),
    })
    setNewDate('')
    setNewDesc('')
    setShowAdd(false)
  }

  return (
    <div className="dd-card flex flex-col overflow-hidden">
      {/* Header */}
      <div className="dd-card-header flex items-center justify-between px-4 py-3">
        {editing ? (
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onBlur={handleTitleSave}
            onKeyDown={(e) => e.key === 'Enter' && handleTitleSave()}
            className="flex-1 text-sm font-bold bg-transparent border-b border-[var(--dd-accent)] focus:outline-none dd-text-heading"
            autoFocus
          />
        ) : (
          <div className="flex items-center gap-2">
            <h3
              className="text-sm font-bold dd-text-heading uppercase tracking-wider"
              onDoubleClick={() => { setEditTitle(title); setEditing(true) }}
            >
              {title}
            </h3>
          </div>
        )}
        {viewMode === 'teacher' && (
          <button
            onClick={() => setShowAdd(!showAdd)}
            className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 dd-text-muted"
            title="Add deadline"
          >
            <Plus size={16} />
          </button>
        )}
      </div>

      {/* Add Form */}
      {showAdd && (
        <form onSubmit={handleAdd} className="p-3 dd-bg-secondary border-b border-[var(--dd-card-border)] space-y-2">
          <input
            type="date"
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--dd-card-border)] bg-transparent focus:outline-none dd-text-heading"
            required
          />
          <input
            type="text"
            placeholder="Description..."
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--dd-card-border)] bg-transparent focus:outline-none dd-text-heading"
            required
          />
          <div className="flex gap-2">
            <button type="submit" className="flex-1 py-1.5 bg-[var(--dd-accent)] hover:opacity-90 text-white rounded-lg text-xs font-semibold">
              Add
            </button>
            <button type="button" onClick={() => setShowAdd(false)} className="px-3 py-1.5 dd-bg-secondary border border-[var(--dd-card-border)] rounded-lg text-xs dd-text-muted">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* List */}
      <div className="p-4 space-y-2 max-h-60 overflow-y-auto flex-1">
        {filtered.length === 0 ? (
          <p className="text-xs dd-text-muted text-center py-4">No upcoming dates</p>
        ) : (
          filtered.map((d) => (
            <div key={d.id} className="flex items-center justify-between p-2.5 rounded-lg dd-bg-secondary border border-[var(--dd-card-border)]">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-xs font-mono font-bold dd-text-muted shrink-0">{formatDate(d.date)}</span>
                <span className="text-xs font-semibold dd-text-heading truncate">{d.description}</span>
              </div>
              {viewMode === 'teacher' && (
                <button onClick={() => deleteDeadline(d.id)} className="dd-text-muted hover:text-red-500 p-0.5 shrink-0">
                  <Trash2 size={12} />
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
