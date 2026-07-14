import { useState } from 'react'
import { useData } from '../context/DeskDashContext.jsx'
import { Calendar, Plus, Trash2 } from 'lucide-react'

export default function DeadlinesWidget({ viewMode }) {
  const { deadlines, saveDeadline, deleteDeadline } = useData()
  const [showAdd, setShowAdd] = useState(false)
  const [newDate, setNewDate] = useState('')
  const [newDesc, setNewDesc] = useState('')

  const sorted = [...deadlines].sort((a, b) => a.date.localeCompare(b.date))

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

  const formatDate = (d) => {
    return new Date(d + 'T12:00:00').toLocaleDateString('en-US', {
      weekday: 'short', month: 'short', day: 'numeric',
    })
  }

  return (
    <div className="p-5 bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-lg">
      <div className="flex items-center justify-between mb-4 pb-2 border-b border-zinc-100 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <Calendar size={18} className="text-zinc-500" />
          <h3 className="font-bold text-xs uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
            Upcoming Deadlines
          </h3>
        </div>
        {viewMode === 'teacher' && (
          <button
            onClick={() => setShowAdd(!showAdd)}
            className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400"
          >
            <Plus size={16} />
          </button>
        )}
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="mb-4 p-3 bg-zinc-50 dark:bg-zinc-950/40 rounded-xl border border-zinc-100 dark:border-zinc-800 space-y-2">
          <input
            type="date"
            value={newDate}
            onChange={e => setNewDate(e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent focus:outline-none"
            required
          />
          <input
            type="text"
            placeholder="Description..."
            value={newDesc}
            onChange={e => setNewDesc(e.target.value)}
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

      <div className="space-y-2 max-h-48 overflow-y-auto">
        {sorted.length === 0 ? (
          <p className="text-xs text-zinc-400 text-center py-4">No upcoming deadlines</p>
        ) : (
          sorted.map(d => (
            <div key={d.id} className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-950/30 border border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono font-bold text-zinc-500 min-w-[80px]">{formatDate(d.date)}</span>
                <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{d.description}</span>
              </div>
              {viewMode === 'teacher' && (
                <button onClick={() => deleteDeadline(d.id)} className="text-zinc-400 hover:text-red-500 p-0.5">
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
