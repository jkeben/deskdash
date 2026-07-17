import { useState, useEffect, useRef } from 'react'
import { Timer as TimerIcon, Play, Pause, RotateCcw, Plus, Minus, Bell, BellOff } from 'lucide-react'

export default function Timer({ isStudentView = false, onAlarmChange }) {
  const [minutes, setMinutes] = useState(5)
  const [seconds, setSeconds] = useState(0)
  const [totalSeconds, setTotalSeconds] = useState(300)
  const [timeLeft, setTimeLeft] = useState(300)
  const [isRunning, setIsRunning] = useState(false)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [alarmActive, setAlarmActive] = useState(false)
  const [editingTime, setEditingTime] = useState(false)
  const [editValue, setEditValue] = useState('')
  const editInputRef = useRef(null)
  const intervalRef = useRef(null)
  const alarmIntervalRef = useRef(null)
  const startTimeRef = useRef(null)
  const initialTimeLeftRef = useRef(300)
  const timeLeftRef = useRef(300)
  const totalSecondsRef = useRef(300)
  const channelRef = useRef(null)

  useEffect(() => {
    channelRef.current = new BroadcastChannel('deskdash_channel')
    channelRef.current.onmessage = (e) => {
      const { type, payload } = e.data
      if (type === 'SYNC_TIMER') {
        setTimeLeft(payload.timeLeft)
        setTotalSeconds(payload.totalSeconds)
        setIsRunning(payload.isRunning)
        initialTimeLeftRef.current = payload.initialTimeLeft || payload.timeLeft
        if (payload.isRunning) {
          startTimeRef.current = Date.now() - (initialTimeLeftRef.current - payload.timeLeft) * 1000
        } else {
          startTimeRef.current = null
        }
      }
    }
    return () => channelRef.current?.close()
  }, [])

  useEffect(() => {
    totalSecondsRef.current = totalSeconds
  }, [totalSeconds])

  useEffect(() => {
    timeLeftRef.current = timeLeft
  }, [timeLeft])

  useEffect(() => {
    return () => {
      clearInterval(alarmIntervalRef.current)
    }
  }, [])

  const syncTimer = (tl, ts, running, initialTl) => {
    try {
      channelRef.current?.postMessage({
        type: 'SYNC_TIMER',
        payload: { timeLeft: tl, totalSeconds: ts, isRunning: running, initialTimeLeft: initialTl || tl }
      })
    } catch {}
  }

  useEffect(() => {
    if (isRunning) {
      startTimeRef.current = Date.now()
      initialTimeLeftRef.current = timeLeftRef.current

      const tick = () => {
        const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000)
        const remaining = Math.max(0, initialTimeLeftRef.current - elapsed)
        if (remaining !== timeLeftRef.current) {
          timeLeftRef.current = remaining
          setTimeLeft(remaining)
          if (remaining <= 0) {
            clearInterval(intervalRef.current)
            intervalRef.current = null
            setIsRunning(false)
            setAlarmActive(true)
            playAlarm()
            startAlarmLoop()
            syncTimer(0, totalSecondsRef.current, false, 0)
          } else {
            syncTimer(remaining, totalSecondsRef.current, true, initialTimeLeftRef.current)
          }
        }
      }

      tick()
      intervalRef.current = setInterval(tick, 100)
    } else {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    return () => {
      clearInterval(intervalRef.current)
    }
  }, [isRunning])

  const startAlarmLoop = () => {
    if (!soundEnabled) return
    alarmIntervalRef.current = setInterval(() => {
      playAlarmBurst()
    }, 3000)
  }

  const stopAlarmLoop = () => {
    clearInterval(alarmIntervalRef.current)
    alarmIntervalRef.current = null
  }

  const dismissAlarm = () => {
    setAlarmActive(false)
    stopAlarmLoop()
  }

  const playAlarmBurst = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)()
      const play = (delay) => {
        const osc = ctx.createOscillator()
        const osc2 = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sawtooth'
        osc.frequency.setValueAtTime(440, ctx.currentTime + delay)
        osc2.type = 'square'
        osc2.frequency.setValueAtTime(660, ctx.currentTime + delay)
        gain.gain.setValueAtTime(0, ctx.currentTime + delay)
        gain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + delay + 0.05)
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 1.5)
        osc.connect(gain)
        osc2.connect(gain)
        gain.connect(ctx.destination)
        osc.start(ctx.currentTime + delay)
        osc2.start(ctx.currentTime + delay)
        osc.stop(ctx.currentTime + delay + 1.5)
        osc2.stop(ctx.currentTime + delay + 1.5)
      }
      play(0)
      play(0.35)
      play(0.7)
    } catch {}
  }

  const playAlarm = () => {
    playAlarmBurst()
  }

  useEffect(() => {
    if (!soundEnabled) stopAlarmLoop()
  }, [soundEnabled])

  useEffect(() => {
    onAlarmChange?.(alarmActive)
  }, [alarmActive, onAlarmChange])

  const toggle = () => {
    if (isStudentView) return
    setIsRunning(prev => !prev)
  }

  const reset = () => {
    if (isStudentView) return
    setIsRunning(false)
    setTimeLeft(totalSeconds)
    initialTimeLeftRef.current = totalSeconds
    setAlarmActive(false)
    stopAlarmLoop()
    syncTimer(totalSeconds, totalSeconds, false, totalSeconds)
  }

  const setPreset = (mins) => {
    if (isStudentView) return
    setIsRunning(false)
    setAlarmActive(false)
    stopAlarmLoop()
    const ts = mins * 60
    setTotalSeconds(ts)
    setTimeLeft(ts)
    initialTimeLeftRef.current = ts
    setMinutes(mins)
    setSeconds(0)
    syncTimer(ts, ts, false, ts)
  }

  const adjustMinutes = (delta) => {
    if (isRunning || isStudentView) return
    const newMin = Math.max(0, minutes + delta)
    setMinutes(newMin)
    const ts = newMin * 60 + seconds
    setTotalSeconds(ts)
    setTimeLeft(ts)
    initialTimeLeftRef.current = ts
    syncTimer(ts, ts, false, ts)
  }

  const startEditingTime = () => {
    if (isRunning || isStudentView) return
    setEditValue('')
    setEditingTime(true)
  }

  const editInputRefCallback = (el) => {
    if (el) el.focus()
  }

  const formatEditDisplay = (raw) => {
    const d = raw.replace(/\D/g, '').slice(0, 4).padStart(4, '0')
    return `${d.slice(0, 2)}:${d.slice(2)}`
  }

  const handleEditKeyDown = (e) => {
    e.preventDefault()
    if (e.key === 'Enter') {
      commitEditTime()
      return
    }
    if (e.key === 'Escape') {
      setEditingTime(false)
      return
    }
    if (e.key === 'Backspace') {
      setEditValue(prev => prev.slice(0, -1))
      return
    }
    if (/^\d$/.test(e.key) && editValue.length < 4) {
      setEditValue(prev => prev + e.key)
    }
  }

  const commitEditTime = () => {
    setEditingTime(false)
    const digits = editValue.replace(/\D/g, '').padStart(4, '0').slice(-4)
    const m = parseInt(digits.slice(0, 2)) || 0
    const s = parseInt(digits.slice(2)) || 0
    if (m === 0 && s === 0) return
    setMinutes(m)
    setSeconds(s)
    const ts = m * 60 + s
    setTotalSeconds(ts)
    setTimeLeft(ts)
    initialTimeLeftRef.current = ts
    syncTimer(ts, ts, false, ts)
  }

  const formatTime = (t) => {
    const m = Math.floor(t / 60)
    const s = t % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  const progress = totalSeconds > 0 ? (timeLeft / totalSeconds) * 100 : 100
  const circumference = 2 * Math.PI * 40
  const offset = circumference - (progress / 100) * circumference

  return (
    <div className="p-5 bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-lg">
      {alarmActive && (
        <div className="mb-3 -mx-5 -mt-5 px-5 py-3 bg-red-600 dark:bg-red-700 flex items-center justify-between animate-pulse">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <Bell size={18} className="animate-bounce" />
            <span>TIME'S UP!</span>
          </div>
          <button
            onClick={dismissAlarm}
            className="px-3 py-1 bg-white/20 hover:bg-white/30 text-white rounded-lg text-xs font-bold transition-colors"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="flex items-center justify-between mb-4 pb-2 border-b border-zinc-100 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          {alarmActive ? (
            <Bell size={18} className="text-red-500 animate-bounce" />
          ) : (
            <TimerIcon size={18} className="text-zinc-500" />
          )}
          <h3 className={`font-bold text-xs uppercase tracking-wider ${alarmActive ? 'text-red-500' : 'text-zinc-700 dark:text-zinc-300'}`}>
            Timer {alarmActive ? "- TIME'S UP" : ''}
          </h3>
        </div>
        {!isStudentView && (
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="text-xs text-zinc-400 hover:text-zinc-600 flex items-center gap-1"
          >
            {soundEnabled ? 'Sound On' : 'Sound Off'}
          </button>
        )}
      </div>

      {!isStudentView && (
        <div className="flex gap-1.5 mb-3">
          {[1, 2, 3, 5, 10, 15].map(m => (
            <button
              key={m}
              onClick={() => setPreset(m)}
              className="flex-1 py-1.5 text-xs font-semibold rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-400 transition-colors"
            >
              {m}m
            </button>
          ))}
        </div>
      )}

      <div className={`flex flex-col items-center py-3 ${alarmActive ? 'animate-pulse' : ''}`}>
        <div className="flex items-center justify-center gap-3 mb-3">
          <button
            onClick={() => adjustMinutes(-1)}
            className={`p-1.5 rounded-lg text-xs font-bold bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-500 dark:text-zinc-400 transition-colors ${!isStudentView && !isRunning ? '' : 'invisible'}`}
          >
            -1m
          </button>
          <div className={`relative w-28 h-28 ${alarmActive ? 'drop-shadow-[0_0_20px_rgba(239,68,68,0.6)]' : ''}`}>
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="6" className="text-zinc-100 dark:text-zinc-800" />
              <circle
                cx="50" cy="50" r="40"
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                className={`transition-all duration-1000 ${
                  alarmActive ? 'text-red-500' : progress > 50 ? 'text-blue-500' : progress > 25 ? 'text-amber-500' : 'text-red-500'
                }`}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              {editingTime ? (
              <input
                ref={editInputRefCallback}
                type="text"
                inputMode="numeric"
                value={formatEditDisplay(editValue)}
                onChange={() => {}}
                onKeyDown={handleEditKeyDown}
                onBlur={() => setEditingTime(false)}
                className="w-24 text-center text-3xl font-bold tracking-tight bg-transparent border-b-2 border-blue-500 outline-none text-zinc-800 dark:text-zinc-100 font-mono"
              />
              ) : (
                <span
                  onClick={startEditingTime}
                  className={`text-3xl font-bold tracking-tight cursor-pointer hover:text-blue-500 transition-colors ${alarmActive ? 'text-red-500' : 'text-zinc-800 dark:text-zinc-100'}`}
                >
                  {formatTime(timeLeft)}
                </span>
              )}
            </div>
          </div>
          <button
            onClick={() => adjustMinutes(1)}
            className={`p-1.5 rounded-lg text-xs font-bold bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-500 dark:text-zinc-400 transition-colors ${!isStudentView && !isRunning ? '' : 'invisible'}`}
          >
            +1m
          </button>
        </div>

        {!isStudentView && (
          <div className="flex gap-2">
            <button
              onClick={toggle}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold transition-colors flex items-center gap-1.5"
            >
              {isRunning ? <Pause size={16} /> : <Play size={16} />}
              {isRunning ? 'Pause' : 'Start'}
            </button>
            <button
              onClick={reset}
              className="px-3 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg text-zinc-500"
            >
              <RotateCcw size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
