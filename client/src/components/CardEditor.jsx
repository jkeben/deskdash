import { useState } from 'react'
import { Pen, Check, X } from 'lucide-react'

const accentBorderMap = {
  sage: 'border-l-[#5f7a61]',
  green: 'border-l-emerald-600',
  warm: 'border-l-amber-600',
  purple: 'border-l-purple-600',
  slate: 'border-l-slate-700',
  blue: 'border-l-blue-600',
}

export default function CardEditor({ cardType, title, text, onSave, accentColor = 'blue', isStudentView = false, isMain = false }) {
  const [editing, setEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(title)
  const [editText, setEditText] = useState(text)

  const borderColor = accentBorderMap[accentColor] || accentBorderMap.blue

  const handleSave = () => {
    onSave(editTitle, editText)
    setEditing(false)
  }

  const handleCancel = () => {
    setEditTitle(title)
    setEditText(text)
    setEditing(false)
  }

  const renderContent = (content) => {
    if (!content) return <span className="text-zinc-300 dark:text-zinc-700 italic">No content yet...</span>
    const lines = content.split('\n').filter(Boolean)
    if (cardType === 'objectives') {
      return (
        <ul className="space-y-2">
          {lines.map((line, i) => (
            <li key={i} className="flex gap-3 items-start">
              <span className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-mono text-xs font-bold shrink-0 mt-0.5">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="text-zinc-800 dark:text-zinc-200 leading-relaxed font-semibold">
                {line.replace(/^[•*\-\s\d\.\)]+/, '')}
              </span>
            </li>
          ))}
        </ul>
      )
    }
    if (cardType === 'agenda') {
      return (
        <div className="space-y-2">
          {lines.map((line, i) => {
            const match = line.match(/^(\d{1,2}:\d{2}|\d+[\.\)\-\s]+)(.*)$/)
            let time = String(i + 1).padStart(2, '0')
            let label = line
            if (match) {
              time = match[1].replace(/[\.\)\-\s]+$/, '').trim()
              label = match[2].trim()
            }
            return (
              <div key={i} className="flex items-center gap-3 p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-800">
                <span className="font-mono text-xs font-bold tracking-wider text-zinc-500 min-w-[36px]">{time}</span>
                <span className="font-semibold text-sm text-zinc-800 dark:text-zinc-200">{label}</span>
              </div>
            )
          })}
        </div>
      )
    }
    return (
      <p className="text-lg md:text-xl font-light leading-relaxed text-zinc-800 dark:text-zinc-200">
        {lines.map((line, i) => (
          <span key={i} className="block mb-1">{line}</span>
        ))}
      </p>
    )
  }

  return (
    <div className={`flex flex-col bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-sm transition-all overflow-hidden ${isMain ? 'md:col-span-2' : ''}`}>
      {/* Header */}
      <div className={`flex items-center justify-between px-4 py-3 border-b border-zinc-100 dark:border-zinc-800 border-l-4 ${borderColor}`}>
        {editing ? (
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            className="flex-1 text-sm font-bold bg-transparent border-b border-blue-500 focus:outline-none text-zinc-800 dark:text-zinc-100"
            autoFocus
          />
        ) : (
          <h3 className="text-sm font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
            {title}
          </h3>
        )}

        {!isStudentView && (
          <div className="flex items-center gap-1">
            {editing ? (
              <>
                <button onClick={handleSave} className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-green-500">
                  <Check size={16} />
                </button>
                <button onClick={handleCancel} className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-red-500">
                  <X size={16} />
                </button>
              </>
            ) : (
              <button onClick={() => { setEditTitle(title); setEditText(text); setEditing(true) }} className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400">
                <Pen size={14} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Body */}
      <div className={`flex-1 p-4 ${isMain ? 'min-h-[300px]' : 'min-h-[200px]'}`}>
        {editing ? (
          <textarea
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            className="w-full h-full min-h-[150px] bg-transparent border border-zinc-200 dark:border-zinc-700 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y text-zinc-800 dark:text-zinc-200"
            placeholder="Enter content..."
          />
        ) : (
          <div className="prose prose-sm dark:prose-invert max-w-none">
            {renderContent(text)}
          </div>
        )}
      </div>
    </div>
  )
}
