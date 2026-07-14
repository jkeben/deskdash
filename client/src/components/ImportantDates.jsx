import { useState, useMemo } from 'react'
import { useData } from '../context/DeskDashContext.jsx'
import { Plus, Trash2 } from 'lucide-react'

const accentBorderMap = {
  sage: 'border-l-[#5f7a61]',
  green: 'border-l-emerald-600',
  warm: 'border-l-amber-600',
  purple: 'border-l-purple-600',
  slate: 'border-l-slate-700',
  blue: 'border-l-blue-600',
}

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
    <div className="flex flex-col bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-sm transition-all overflow-hidden">
      {/* Header */}
      <div className={`flex items-center justify-between px-4 py-3 border-b border-zinc-100 dark:border-zinc-800 border-l-4 ${accentBorderMap[accentColor] || accentBorderMap.blue}`}>
        {editing ? (
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onBlur={handleTitleSave}
            onKeyDown={(e) => e.key === 'Enter' && handleTitleSave()}
            className="flex-1 text-sm font-bold bg-transparent border-b border-blue-500 focus:outline-none text-zinc-800 dark:text-zinc-100"
            autoFocus
          />
        ) : (
          <div className="flex items-center gap-2">
            <h3
              className="text-sm font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider"
              onDoubleClick={() => { setEditTitle(title); setEditing(true) }}
            >
              {title}
            </h3>
          </div>
        )}
        {viewMode === 'teacher' && (
          <button
            onClick={() => setShowAdd(!showAdd)}
            className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400"
            title="Add deadline"
          >
            <Plus size={16} />
          </button>
        )}
      </div>

      {/* Add Form */}
      {showAdd && (
        <form onSubmit={handleAdd} className="p-3 bg-zinc-50 dark:bg-zinc-950/30 border-b border-zinc-100 dark:border-zinc-800 space-y-2">
          <input
            type="date"
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent focus:outline-none"
            required
          />
          <input
            type="text"
            placeholder="Description..."
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent focus:outline-none"
            required
          />
          <div className="flex gap-2">
            <button type="submit" className="flex-1 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold">
              Add
            </button>
            <button type="button" onClick={() => setShowAdd(false)} className="px-3 py-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-lg text-xs text-zinc-500">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* List */}
      <div className="p-4 space-y-2 max-h-60 overflow-y-auto flex-1">
        {filtered.length === 0 ? (
          <p className="text-xs text-zinc-400 text-center py-4">No upcoming dates</p>
        ) : (
          filtered.map((d) => (
            <div key={d.id} className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-950/30 border border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-xs font-mono font-bold text-zinc-500 shrink-0">{formatDate(d.date)}</span>
                <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 truncate">{d.description}</span>
              </div>
              {viewMode === 'teacher' && (
                <button onClick={() => deleteDeadline(d.id)} className="text-zinc-400 hover:text-red-500 p-0.5 shrink-0">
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
