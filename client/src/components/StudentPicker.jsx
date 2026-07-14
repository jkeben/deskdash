import { useState, useEffect, useCallback } from 'react'
import { useData } from '../context/DeskDashContext.jsx'
import { Users, Shuffle, RotateCcw, Plus, Trash2, Volume2, VolumeX } from 'lucide-react'

export default function StudentPicker({ isStudentView = false }) {
  const { roster, saveRoster } = useData()
  const [currentPick, setCurrentPick] = useState(null)
  const [isRolling, setIsRolling] = useState(false)
  const [calledStudents, setCalledStudents] = useState([])
  const [excludeCalled, setExcludeCalled] = useState(true)
  const [selectedPeriod, setSelectedPeriod] = useState('All')
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [confetti, setConfetti] = useState([])
  const [newName, setNewName] = useState('')
  const [newPeriod, setNewPeriod] = useState('')

  const playSound = useCallback((freq, duration) => {
    if (!soundEnabled) return
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, ctx.currentTime)
      gain.gain.setValueAtTime(0.08, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + duration)
    } catch {}
  }, [soundEnabled])

  const triggerConfetti = useCallback(() => {
    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#ef4444']
    const pieces = Array.from({ length: 50 }).map((_, i) => ({
      id: `${Date.now()}-${i}`,
      left: Math.random() * 100,
      color: colors[Math.floor(Math.random() * colors.length)],
      delay: Math.random() * 0.4,
      duration: 0.6 + Math.random() * 0.6,
      w: 4 + Math.random() * 4,
      h: 4 + Math.random() * 8,
      round: Math.random() > 0.5,
    }))
    setConfetti(pieces)
    setTimeout(() => setConfetti([]), 3500)
  }, [])

  const getFilteredRoster = () => {
    return selectedPeriod === 'All' ? roster : roster.filter(s => s.period === selectedPeriod)
  }

  const getAvailableStudents = () => {
    const filtered = getFilteredRoster()
    if (excludeCalled) {
      const available = filtered.filter(s => !calledStudents.includes(s.name))
      return available.length > 0 ? available : filtered
    }
    return filtered
  }

  const pick = () => {
    const available = getAvailableStudents()
    if (available.length === 0) return
    setIsRolling(true)
    setCurrentPick(null)

    let count = 0
    const maxSteps = 15
    const step = () => {
      const idx = Math.floor(Math.random() * available.length)
      const student = available[idx]
      setCurrentPick(student.name)
      playSound(250 + count * 30, 0.08)
      count++
      if (count < maxSteps) {
        setTimeout(step, 100 + count * 15)
      } else {
        const finalIdx = Math.floor(Math.random() * available.length)
        const final = available[finalIdx]
        setCurrentPick(final.name)
        setIsRolling(false)
        playSound(520, 0.4)
        playSound(650, 0.4)
        triggerConfetti()
        if (excludeCalled) {
          setCalledStudents(prev => {
            const next = [...prev, final.name]
            return next.length >= getFilteredRoster().length ? [] : next
          })
        }
      }
    }
    step()
  }

  const reset = () => {
    setCalledStudents([])
    setCurrentPick(null)
  }

  const addStudent = (e) => {
    e.preventDefault()
    const name = newName.trim()
    const period = newPeriod.trim() || 'Period 1'
    if (name && !roster.some(s => s.name === name)) {
      saveRoster([...roster, { name, period }])
      setNewName('')
      setNewPeriod('')
    }
  }

  const removeStudent = (name) => {
    saveRoster(roster.filter(s => s.name !== name))
    setCalledStudents(prev => prev.filter(n => n !== name))
  }

  const periods = ['All', ...Array.from(new Set(roster.map(s => s.period))).filter(Boolean)]

  const initials = currentPick
    ? currentPick.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
    : ''

  return (
    <div className="relative p-5 bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-lg overflow-hidden">
      <style>{`
        @keyframes confetti-fall {
          0% { transform: translateY(-10px) rotate(0deg); opacity: 1; }
          100% { transform: translateY(280px) rotate(720deg); opacity: 0; }
        }
      `}</style>
      {confetti.map(p => (
        <div
          key={p.id}
          className="absolute top-0 z-20 pointer-events-none"
          style={{
            left: `${p.left}%`,
            width: `${p.w}px`,
            height: `${p.h}px`,
            borderRadius: p.round ? '50%' : '2px',
            backgroundColor: p.color,
            animation: `confetti-fall ${p.duration}s ease-out ${p.delay}s forwards`,
          }}
        />
      ))}

      <div className="flex items-center justify-between mb-4 pb-2 border-b border-zinc-100 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <Users size={18} className="text-zinc-500" />
          <h3 className="font-bold text-xs uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
            Student Picker
          </h3>
        </div>
        <button
          onClick={() => setSoundEnabled(!soundEnabled)}
          className="p-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400"
          title={soundEnabled ? 'Mute' : 'Unmute'}
        >
          {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>
      </div>

      {/* Period Filter */}
      {!isStudentView && (
        <div className="mb-3">
          <select
            value={selectedPeriod}
            onChange={(e) => { setSelectedPeriod(e.target.value); setCalledStudents([]); setCurrentPick(null) }}
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent text-zinc-600 dark:text-zinc-400 focus:outline-none"
          >
            {periods.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      )}

      {/* Display */}
      <div className="relative mb-4 p-5 bg-zinc-50/50 dark:bg-zinc-950/40 rounded-xl border border-zinc-100 dark:border-zinc-800 flex flex-col items-center justify-center min-h-[140px] text-center">
        {isRolling ? (
          <div className="flex flex-col items-center gap-2">
            <div className="w-14 h-14 rounded-full border-2 border-dashed border-blue-500 flex items-center justify-center animate-spin">
              <Shuffle size={20} className="text-blue-500" />
            </div>
            <span className="text-xs font-bold tracking-widest text-blue-500 uppercase animate-pulse">Selecting...</span>
            <span className="text-xl font-bold text-zinc-700 dark:text-zinc-300">{currentPick || 'Rolling'}</span>
          </div>
        ) : currentPick ? (
          <div className="flex flex-col items-center gap-2">
            <div className="w-16 h-16 rounded-full border-2 border-blue-500 flex items-center justify-center bg-zinc-100 dark:bg-zinc-900 text-xl font-black text-blue-500 shadow-lg shadow-blue-500/15">
              {initials}
            </div>
            <span className="text-xs font-bold tracking-widest text-blue-500 uppercase">Selected Student</span>
            <span className="text-2xl font-black text-zinc-900 dark:text-zinc-100">{currentPick}</span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 py-4">
            <div className="w-14 h-14 rounded-full bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center">
              <Shuffle size={20} className="text-zinc-400" />
            </div>
            <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Ready to draw</p>
          </div>
        )}
      </div>

      {/* Controls */}
      {!isStudentView && (
        <div className="flex gap-2 mb-4">
          <button
            onClick={pick}
            disabled={isRolling || getFilteredRoster().length === 0}
            className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-lg text-xs font-bold transition-colors"
          >
            {isRolling ? 'Rolling...' : 'Pick Student'}
          </button>
          <button
            onClick={reset}
            className="px-3 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg text-zinc-600 dark:text-zinc-400"
            title="Reset"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      )}

      {/* Roster Management */}
      {!isStudentView && (
        <details className="group border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden">
          <summary className="flex items-center justify-between p-2.5 bg-zinc-50 dark:bg-zinc-900 cursor-pointer list-none text-xs font-semibold text-zinc-500">
            <span>Manage Roster ({roster.length} total)</span>
            <span className="transition-transform group-open:rotate-180 text-xs">▼</span>
          </summary>
          <div className="p-3 space-y-3 bg-white dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800">
            <form onSubmit={addStudent} className="flex flex-col gap-2">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="Student name..."
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  className="flex-1 px-2.5 py-1 text-xs rounded border border-zinc-300 dark:border-zinc-700 bg-transparent focus:outline-none focus:border-zinc-500"
                />
                <input
                  type="text"
                  placeholder="Period..."
                  value={newPeriod}
                  onChange={e => setNewPeriod(e.target.value)}
                  className="w-20 px-2 py-1 text-xs rounded border border-zinc-300 dark:border-zinc-700 bg-transparent focus:outline-none focus:border-zinc-500"
                />
              </div>
              <button
                type="submit"
                className="w-full py-1.5 bg-zinc-800 dark:bg-zinc-200 text-white dark:text-zinc-800 rounded text-xs font-semibold hover:opacity-90 flex items-center justify-center gap-1"
              >
                <Plus size={12} /> Add Student
              </button>
            </form>
            <div className="max-h-36 overflow-y-auto border border-zinc-100 dark:border-zinc-800 rounded text-xs divide-y divide-zinc-100 dark:divide-zinc-800">
              {roster.length === 0 ? (
                <div className="p-3 text-center text-zinc-400">Roster is empty</div>
              ) : (
                roster.map(s => {
                  const isCalled = calledStudents.includes(s.name)
                  return (
                    <div key={s.name} className="flex items-center justify-between p-2 hover:bg-zinc-50 dark:hover:bg-zinc-800">
                      <span className={`font-medium ${isCalled ? 'text-zinc-400 line-through' : 'text-zinc-700 dark:text-zinc-300'}`}>
                        {s.name} <span className="text-zinc-400 italic">({s.period})</span>
                      </span>
                      <button onClick={() => removeStudent(s.name)} className="text-zinc-400 hover:text-red-500 p-0.5">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </details>
      )}
    </div>
  )
}
