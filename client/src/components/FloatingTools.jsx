import { useState, useRef, useEffect, useCallback } from 'react'
import { Users, Timer, Mic, X, Minus, Bell } from 'lucide-react'
import { useUI } from '../context/DeskDashContext.jsx'
import StudentPicker from './StudentPicker.jsx'
import TimerWidget from './Timer.jsx'
import NoiseMeter from './NoiseMeter.jsx'

function FloatingWindow({ id, icon, title, isOpen, onClose, children, defaultPos, alarmActive = false, alarmLabel = '' }) {
  const [position, setPosition] = useState(() => {
    const saved = localStorage.getItem(`deskdash_${id}_pos`)
    return saved ? JSON.parse(saved) : defaultPos
  })
  const [minimized, setMinimized] = useState(false)
  const [dragging, setDragging] = useState(null)
  const winRef = useRef(null)

  useEffect(() => {
    if (!dragging) return
    const onMove = (e) => {
      setPosition({
        x: e.clientX - dragging.offsetX,
        y: e.clientY - dragging.offsetY,
      })
    }
    const onUp = () => {
      setDragging(null)
    }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
    return () => {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
    }
  }, [dragging])

  useEffect(() => {
    localStorage.setItem(`deskdash_${id}_pos`, JSON.stringify(position))
  }, [position, id])

  const onHeaderDown = useCallback((e) => {
    if (e.target.closest('button')) return
    const rect = winRef.current?.getBoundingClientRect()
    if (rect) {
      setDragging({ offsetX: e.clientX - rect.left, offsetY: e.clientY - rect.top })
    }
  }, [])

  return (
    <>
      {/* Window — always mounted, visibility toggled */}
      <div
        ref={winRef}
        className={`fixed z-50 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-2xl overflow-hidden ${isOpen ? '' : 'hidden'}`}
        style={{ left: position.x, top: position.y, width: minimized ? 'auto' : '380px' }}
      >
        {/* Header (drag handle) */}
        <div
          onMouseDown={onHeaderDown}
          className="flex items-center justify-between px-3 py-2.5 bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 cursor-grab active:cursor-grabbing select-none"
        >
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-500">
            {icon}
            <span>{title}</span>
            {alarmActive && (
              <span className="flex items-center gap-1 text-red-500 animate-pulse">
                <Bell size={12} />
                <span className="text-[10px]">{alarmLabel || 'ALARM'}</span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-1" onMouseDown={(e) => e.stopPropagation()}>
            <button
              onClick={() => setMinimized(!minimized)}
              className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-400"
              title={minimized ? 'Expand' : 'Minimize'}
            >
              <Minus size={14} />
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-400 hover:text-red-500"
              title="Close"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className={minimized ? 'hidden' : ''}>
          {children}
        </div>
      </div>
    </>
  )
}

export default function FloatingTools() {
  const { settings } = useUI()
  const [pickerOpen, setPickerOpen] = useState(false)
  const [timerOpen, setTimerOpen] = useState(false)
  const [timerAlarmActive, setTimerAlarmActive] = useState(false)
  const [noiseOpen, setNoiseOpen] = useState(false)

  return (
    <>
      {/* FABs */}
      <div className="fixed bottom-6 right-6 z-40 flex flex-col gap-2.5">
        <button
          onClick={() => setNoiseOpen(!noiseOpen)}
          className="w-11 h-11 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-500/25 flex items-center justify-center transition-all active:scale-95"
          title="Noise Meter"
        >
          <Mic size={20} />
        </button>
        <button
          onClick={() => setPickerOpen(!pickerOpen)}
          className="w-11 h-11 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-500/25 flex items-center justify-center transition-all active:scale-95"
          title="Student Picker"
        >
          <Users size={20} />
        </button>
        <button
          onClick={() => setTimerOpen(!timerOpen)}
          className="relative w-11 h-11 rounded-full bg-purple-600 hover:bg-purple-700 text-white shadow-lg shadow-purple-500/25 flex items-center justify-center transition-all active:scale-95"
          title="Timer"
        >
          <Timer size={20} />
          {timerAlarmActive && (
            <span className="absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-red-500"></span>
            </span>
          )}
        </button>
      </div>

      {/* Windows — always mounted, only visibility hidden when closed (preserves state) */}

      {/* Noise Meter */}
      <FloatingWindow
        id="noise-meter"
        icon={<Mic size={14} className="text-emerald-500" />}
        title="Noise Meter"
        isOpen={noiseOpen}
        onClose={() => setNoiseOpen(false)}
        defaultPos={{ x: window.innerWidth - 420, y: 200 }}
      >
        <div className="max-h-[70vh] overflow-y-auto">
          <NoiseMeter noiseMeterUrl={settings.noiseMeterUrl} isStudentView={false} />
        </div>
      </FloatingWindow>

      <FloatingWindow
        id="student-picker"
        icon={<Users size={14} className="text-blue-500" />}
        title="Student Picker"
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        defaultPos={{ x: window.innerWidth - 420, y: 80 }}
      >
        <div className="max-h-[70vh] overflow-y-auto">
          <StudentPicker isStudentView={false} />
        </div>
      </FloatingWindow>

      <FloatingWindow
        id="timer"
        icon={<Timer size={14} className="text-purple-500" />}
        title="Timer"
        isOpen={timerOpen}
        onClose={() => setTimerOpen(false)}
        defaultPos={{ x: window.innerWidth - 420, y: 520 }}
        alarmActive={timerAlarmActive}
        alarmLabel="TIME'S UP"
      >
        <div className="max-h-[70vh] overflow-y-auto">
          <TimerWidget isStudentView={false} onAlarmChange={setTimerAlarmActive} />
        </div>
      </FloatingWindow>
    </>
  )
}
