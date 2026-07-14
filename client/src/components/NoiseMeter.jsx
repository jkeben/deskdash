import { useState, useRef, useEffect, useCallback } from 'react'
import { Mic, MicOff, Volume1, Volume2, VolumeX } from 'lucide-react'

export default function NoiseMeter({ noiseMeterUrl, isStudentView }) {
  const [volume, setVolume] = useState(-2)
  const [active, setActive] = useState(false)
  const [error, setError] = useState(null)
  const popupRef = useRef(null)

  useEffect(() => {
    const handler = (e) => {
      if (e.data?.type !== 'noise-volume') return
      if (e.data.volume === -1) {
        setError('Microphone access denied')
        setActive(false)
      } else if (e.data.volume === -2) {
        // idle state
      } else {
        setVolume(e.data.volume)
        setError(null)
      }
    }
    window.addEventListener('message', handler)
    return () => window.removeEventListener('message', handler)
  }, [])

  useEffect(() => {
    return () => {
      if (popupRef.current && !popupRef.current.closed) {
        popupRef.current.close()
      }
    }
  }, [])

  const toggleMic = useCallback(() => {
    if (active) {
      if (popupRef.current && !popupRef.current.closed) {
        popupRef.current.postMessage({ type: 'noise-command', command: 'stop' }, '*')
        popupRef.current.close()
      }
      setActive(false)
      setVolume(-2)
    } else {
      if (!noiseMeterUrl) {
        setError('Noise meter URL not configured')
        return
      }
      setError(null)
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

  const getLevel = () => {
    if (volume < 0) return 0
    return Math.min(100, volume)
  }

  const getBarColor = () => {
    if (volume < 0) return 'bg-zinc-300 dark:bg-zinc-700'
    if (volume < 30) return 'bg-green-500'
    if (volume < 60) return 'bg-yellow-500'
    return 'bg-red-500'
  }

  const getIcon = () => {
    if (!active) return <MicOff size={20} className="text-zinc-400" />
    if (volume < 30) return <Volume2 size={20} className="text-green-500" />
    if (volume < 60) return <Volume1 size={20} className="text-yellow-500" />
    return <VolumeX size={20} className="text-red-500" />
  }

  return (
    <div className={`p-4 ${isStudentView ? '' : ''}`}>
      <div className="flex items-center gap-4 mb-3">
        <button
          onClick={toggleMic}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
            active
              ? 'bg-green-100 dark:bg-green-900/30 shadow-lg shadow-green-500/20'
              : 'bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700'
          }`}
          title={active ? 'Stop microphone' : 'Start microphone'}
        >
          {getIcon()}
        </button>
        <div className="flex-1">
          <div className="text-xs font-semibold text-zinc-500 mb-1">
            {active ? `${volume}%` : error ? 'Error' : 'Off'}
          </div>
          <div className="h-2 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-150 ${getBarColor()}`}
              style={{ width: `${getLevel()}%` }}
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="text-xs text-red-500 mb-2">{error}</div>
      )}

      {!active && !error && (
        <div className="text-xs text-zinc-400 space-y-1">
          <p className="text-center">Click the microphone icon to start</p>
          <p className="text-center text-zinc-500">A popup window will open for microphone access</p>
        </div>
      )}
    </div>
  )
}
