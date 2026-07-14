import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X, Maximize2 } from 'lucide-react'

function SpotlightContent({ cardType, title, text, selectedDate, deadlines }) {
  const formatDate = (d) => {
    return new Date(d + 'T12:00:00').toLocaleDateString('en-US', {
      weekday: 'short', month: 'short', day: 'numeric',
    })
  }

  const filtered = [...deadlines]
    .filter((d) => d.date >= selectedDate)
    .sort((a, b) => a.date.localeCompare(b.date))

  const renderContent = (content) => {
    if (!content) return <span className="text-zinc-400 italic">No content yet...</span>
    const lines = content.split('\n').filter(Boolean)
    if (cardType === 'objectives') {
      return (
        <ul className="space-y-4 max-w-3xl mx-auto">
          {lines.map((line, i) => (
            <li key={i} className="flex gap-4 items-start">
              <span className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center font-mono text-lg font-bold shrink-0">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="text-2xl md:text-3xl font-bold leading-relaxed text-white">
                {line.replace(/^[•*\-\s\d\.\)]+/, '')}
              </span>
            </li>
          ))}
        </ul>
      )
    }
    if (cardType === 'agenda') {
      return (
        <div className="space-y-3 max-w-3xl mx-auto">
          {lines.map((line, i) => {
            const match = line.match(/^(\d{1,2}:\d{2}|\d+[\.\)\-\s]+)(.*)$/)
            let time = String(i + 1).padStart(2, '0')
            let label = line
            if (match) {
              time = match[1].replace(/[\.\)\-\s]+$/, '').trim()
              label = match[2].trim()
            }
            return (
              <div key={i} className="flex items-center gap-4 p-4 rounded-xl bg-white/10 border border-white/10">
                <span className="font-mono text-xl font-bold tracking-wider text-blue-400 min-w-[60px]">{time}</span>
                <span className="text-2xl font-semibold text-white">{label}</span>
              </div>
            )
          })}
        </div>
      )
    }
    if (cardType === 'importantDates') {
      if (filtered.length === 0) {
        return <p className="text-2xl text-zinc-400 text-center">No upcoming dates</p>
      }
      return (
        <div className="space-y-3 max-w-3xl mx-auto">
          {filtered.map((d) => (
            <div key={d.id} className="flex items-center gap-4 p-4 rounded-xl bg-white/10 border border-white/10">
              <span className="text-xl font-mono font-bold text-blue-400 min-w-[120px]">{formatDate(d.date)}</span>
              <span className="text-2xl font-semibold text-white">{d.description}</span>
            </div>
          ))}
        </div>
      )
    }
    return (
      <p className="text-2xl md:text-3xl font-light leading-relaxed text-white max-w-3xl mx-auto">
        {lines.map((line, i) => (
          <span key={i} className="block mb-2">{line}</span>
        ))}
      </p>
    )
  }

  return (
    <div className="min-h-full flex flex-col">
      <h2 className="text-lg font-bold uppercase tracking-wider text-blue-400 mb-6">{title}</h2>
      <div className="flex-1">
        {renderContent(text)}
      </div>
    </div>
  )
}

export default function SpotlightOverlay({ cardType, title, text, selectedDate, deadlines, onClose }) {
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', handler)
      document.body.style.overflow = ''
    }
  }, [onClose])

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-8"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="relative w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-zinc-950 border border-zinc-800 rounded-2xl p-8 md:p-12 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white/60 hover:text-white transition-colors"
        >
          <X size={24} />
        </button>
        <SpotlightContent
          cardType={cardType}
          title={title}
          text={text}
          selectedDate={selectedDate}
          deadlines={deadlines}
        />
      </div>
    </div>,
    document.body
  )
}
