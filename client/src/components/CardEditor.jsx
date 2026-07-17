import { useState } from 'react'
import { Pen, Check, X } from 'lucide-react'

export default function CardEditor({ cardType, title, text, onSave, accentColor = 'blue', isStudentView = false, isMain = false }) {
  const [editing, setEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(title)
  const [editText, setEditText] = useState(text)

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
    if (!content) return <span className="dd-text-muted italic">No content yet...</span>
    const lines = content.split('\n').filter(Boolean)
    if (cardType === 'objectives') {
      return (
        <ul className="space-y-2">
          {lines.map((line, i) => (
            <li key={i} className="flex gap-3 items-start">
              <span className="w-7 h-7 rounded-lg bg-[var(--dd-accent)]/10 text-[var(--dd-accent)] flex items-center justify-center font-mono text-xs font-bold shrink-0 mt-0.5">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="dd-text-heading leading-relaxed font-semibold">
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
              <div key={i} className="flex items-center gap-3 p-2.5 rounded-lg dd-bg-secondary border border-[var(--dd-card-border)]">
                <span className="font-mono text-xs font-bold tracking-wider dd-text-muted min-w-[36px]">{time}</span>
                <span className="font-semibold text-sm dd-text-heading">{label}</span>
              </div>
            )
          })}
        </div>
      )
    }
    return (
      <p className="text-lg md:text-xl font-light leading-relaxed dd-text-heading">
        {lines.map((line, i) => (
          <span key={i} className="block mb-1">{line}</span>
        ))}
      </p>
    )
  }

  return (
    <div className={`dd-card flex flex-col overflow-hidden ${isMain ? 'md:col-span-2' : ''}`}>
      {/* Header */}
      <div className="dd-card-header flex items-center justify-between px-4 py-3">
        {editing ? (
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            className="flex-1 text-sm font-bold bg-transparent border-b border-[var(--dd-accent)] focus:outline-none dd-text-heading"
            autoFocus
          />
        ) : (
          <h3 className="text-sm font-bold dd-text-heading uppercase tracking-wider">
            {title}
          </h3>
        )}

        {!isStudentView && (
          <div className="flex items-center gap-1">
            {editing ? (
              <>
                <button onClick={handleSave} className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 text-green-500">
                  <Check size={16} />
                </button>
                <button onClick={handleCancel} className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 text-red-500">
                  <X size={16} />
                </button>
              </>
            ) : (
              <button onClick={() => { setEditTitle(title); setEditText(text); setEditing(true) }} className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 dd-text-muted">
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
            className="w-full h-full min-h-[150px] bg-transparent border border-[var(--dd-card-border)] rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--dd-accent)] resize-y dd-text-heading"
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
