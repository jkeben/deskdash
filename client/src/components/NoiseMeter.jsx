import { useState, useRef, useEffect, useCallback } from 'react'
import { Mic, MicOff, Volume2, Gauge } from 'lucide-react'

const SEGMENTS = 20
const SENSITIVITY_MIN = 0.5
const SENSITIVITY_MAX = 3
const SENSITIVITY_STEP = 0.25

function getSegmentColor(index, total) {
  const ratio = (index + 1) / total
  if (ratio <= 0.4) return 'bg-green-500'
  if (ratio <= 0.7) return 'bg-yellow-500'
  if (ratio <= 0.85) return 'bg-orange-500'
  return 'bg-red-500'
}

function getLevelLabel(level) {
  if (level <= 0) return ''
  if (level < 15) return 'Quiet'
  if (level < 35) return 'Moderate'
  if (level < 60) return 'Loud'
  if (level < 80) return 'Very Loud'
  return 'Extreme'
}

function getLevelColor(level) {
  if (level <= 0) return 'text-zinc-400'
  if (level < 15) return 'text-green-500'
  if (level < 35) return 'text-yellow-500'
  if (level < 60) return 'text-orange-500'
  if (level < 80) return 'text-red-500'
  return 'text-red-600'
}

export default function NoiseMeter({ noiseMeterUrl, isStudentView }) {
  const [volume, setVolume] = useState(-2)
  const [active, setActive] = useState(false)
  const [error, setError] = useState(null)
  const [sensitivity, setSensitivity] = useState(1)
  const [peak, setPeak] = useState(0)
  const popupRef = useRef(null)
  const peakTimerRef = useRef(null)
  const sensitivityRef = useRef(1)
  const peakRef = useRef(0)

  useEffect(() => {
    sensitivityRef.current = sensitivity
  }, [sensitivity])

  useEffect(() => {
    const handler = (e) => {
      if (e.data?.type !== 'noise-volume') return
      if (e.data.volume === -1) {
        setError('Microphone access denied')
        setActive(false)
      } else if (e.data.volume === -2) {
        // idle state
      } else {
        const adjusted = Math.min(100, Math.round(e.data.volume * sensitivityRef.current))
        setVolume(adjusted)
        setError(null)
        setPeak(prev => adjusted > prev ? adjusted : prev)
        if (adjusted > peakRef.current) {
          peakRef.current = adjusted
          clearTimeout(peakTimerRef.current)
          peakTimerRef.current = setTimeout(() => {
            peakRef.current = 0
            setPeak(0)
          }, 1500)
        }
      }
    }
    window.addEventListener('message', handler)
    return () => {
      window.removeEventListener('message', handler)
      clearTimeout(peakTimerRef.current)
    }
  }, [])

  useEffect(() => {
    return () => {
      if (popupRef.current && !popupRef.current.closed) {
        popupRef.current.close()
      }
    }
  }, [])

  /* Close popup on page refresh/navigate-away */
  useEffect(() => {
    const handle = () => {
      if (popupRef.current && !popupRef.current.closed) {
        popupRef.current.postMessage({ type: 'noise-command', command: 'stop' }, '*')
        popupRef.current.close()
      }
    }
    window.addEventListener('beforeunload', handle)
    return () => window.removeEventListener('beforeunload', handle)
  }, [])

  const popupIsOpen = () => popupRef.current && !popupRef.current.closed

  const toggleMic = useCallback(() => {
    if (active) {
      if (popupIsOpen()) {
        popupRef.current.postMessage({ type: 'noise-command', command: 'stop' }, '*')
        popupRef.current.close()
      }
      setActive(false)
      setVolume(-2)
      setPeak(0)
    } else {
      if (!noiseMeterUrl) {
        setError('Noise meter URL not configured')
        return
      }
      setError(null)
      /* Reuse existing popup if still open */
      if (popupIsOpen()) {
        popupRef.current.focus()
        setActive(true)
        setTimeout(() => {
          try { popupRef.current.postMessage({ type: 'noise-command', command: 'start' }, '*') } catch (e) {}
        }, 300)
        return
      }
      const popup = window.open(noiseMeterUrl, 'deskdash-noisemeter', 'width=400,height=400')
      if (!popup) {
        setError('Popup blocked. Allow popups for this site.')
        return
      }
      popupRef.current = popup
      setActive(true)
      setTimeout(() => {
        try { popup.postMessage({ type: 'noise-command', command: 'start' }, '*') } catch (e) {}
      }, 800)
    }
  }, [active, noiseMeterUrl])

  const activeSegments = volume > 0 ? Math.round((volume / 100) * SEGMENTS) : 0

  return (
    <div className="p-4">
      {/* Header with mic toggle */}
      <div className="flex items-center gap-3 mb-4">
        <button
          onClick={toggleMic}
          className={`w-9 h-9 rounded-full flex items-center justify-center transition-all shrink-0 ${
            active
              ? 'bg-green-100 dark:bg-green-900/30 shadow-sm shadow-green-500/20'
              : 'bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700'
          }`}
          title={active ? 'Stop microphone' : 'Start microphone'}
        >
          {active ? <Volume2 size={18} className="text-green-600" /> : <MicOff size={18} className="text-zinc-400" />}
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline justify-between gap-2">
            <span className={`text-lg font-bold tabular-nums ${getLevelColor(volume)}`}>
              {volume < 0 ? '--' : volume}
            </span>
            <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">{getLevelLabel(volume)}</span>
          </div>
        </div>
      </div>

      {/* Segmented VU Meter */}
      <div className="relative mb-3">
        <div className="flex gap-0.5 h-8 items-end">
          {Array.from({ length: SEGMENTS }, (_, i) => (
            <div
              key={i}
              className={`flex-1 h-full rounded-sm transition-all duration-75 ${
                i < activeSegments
                  ? getSegmentColor(i, SEGMENTS)
                  : 'bg-zinc-200 dark:bg-zinc-700/50'
              }`}
              style={{ height: `${((i + 1) / SEGMENTS) * 100}%` }}
            />
          ))}
        </div>
        {/* Peak indicator */}
        {peak > 0 && (
          <div
            className="absolute bottom-0 w-1 h-full bg-zinc-900/30 dark:bg-white/30 rounded-full transition-all duration-100 pointer-events-none"
            style={{ left: `${(peak / 100) * 100}%`, transform: 'translateX(-50%)' }}
          />
        )}
      </div>

      {/* Zone labels */}
      <div className="flex justify-between text-[10px] text-zinc-400 mb-4 px-0.5">
        <span>Quiet</span>
        <span>Moderate</span>
        <span>Loud</span>
        <span>Extreme</span>
      </div>

      {/* Sensitivity slider */}
      {active && (
        <div className="flex items-center gap-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
          <Gauge size={14} className="text-zinc-400 shrink-0" />
          <div className="flex-1">
            <div className="flex justify-between text-[10px] text-zinc-400 mb-1">
              <span>Less sensitive</span>
              <span className="font-semibold text-zinc-500">{sensitivity}×</span>
              <span>More sensitive</span>
            </div>
            <input
              type="range"
              min={SENSITIVITY_MIN}
              max={SENSITIVITY_MAX}
              step={SENSITIVITY_STEP}
              value={sensitivity}
              onChange={(e) => setSensitivity(parseFloat(e.target.value))}
              className="w-full accent-blue-500"
            />
          </div>
        </div>
      )}

      {error && (
        <div className="text-xs text-red-500 mt-2">{error}</div>
      )}

      {!active && !error && (
        <div className="text-xs text-zinc-400 space-y-1 mt-2">
          <p className="text-center">Click the microphone button to start</p>
          <p className="text-center text-zinc-500">A popup window will open for microphone access</p>
        </div>
      )}
    </div>
  )
}
