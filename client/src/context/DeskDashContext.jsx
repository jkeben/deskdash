import { createContext, useContext, useState, useEffect, useCallback, useRef, memo } from 'react'

export function getLocalDateString(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function debounce(fn, ms) {
  let timer
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), ms)
  }
}

function runGAS(fnName, ...args) {
  return new Promise((resolve, reject) => {
    if (typeof google === 'undefined' || !google.script || !google.script.run) {
      reject(new Error('Google Apps Script not available'))
      return
    }
    google.script.run
      .withSuccessHandler(resolve)
      .withFailureHandler(reject)
      [fnName](...args)
  })
}

/* ---------- UIContext (frequent UI state — theme, viewMode, date) ---------- */
const UIContext = createContext(null)
export function useUI() {
  const ctx = useContext(UIContext)
  if (!ctx) throw new Error('useUI must be used within DeskDashProvider')
  return ctx
}

/* ---------- DataContext (sheet data — dailyPlans, deadlines, roster) ---------- */
const DataContext = createContext(null)
export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used within DeskDashProvider')
  return ctx
}

const DEFAULT_SETTINGS = {
  theme: 'light',
  themePack: 'minimalZinc',
  accentColor: 'sage',
  defaultObjectiveTitle: 'Objectives',
  defaultAgendaTitle: 'Agenda',
  defaultBellworkTitle: 'Bellwork / Do Now',
  defaultImportantDatesTitle: 'Important Dates',
  autoFullscreen: false,
  calmMode: false,
  projectorMode: false,
  projectorScale: 2,
  studentRoster: [],
  layoutPresets: {},
  noiseMeterUrl: 'https://jkeben.github.io/deskdash/noise-meter.html',
  sections: ['Class 1'],
}

export function DeskDashProvider({ children }) {
  /* ---- UI State (fast — never triggers sheet re-render) ---- */
  const [selectedDate, setSelectedDate] = useState(() => getLocalDateString())
  const [viewMode, setViewMode] = useState('teacher')
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [selectedSection, setSelectedSection] = useState(() => (DEFAULT_SETTINGS.sections || ['Class 1'])[0])

  /* ---- Data State (sheet-backed) ---- */
  const [dailyPlans, setDailyPlans] = useState({})
  const [deadlines, setDeadlines] = useState([])
  const [roster, setRoster] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const cacheRef = useRef(null)

  const loadData = useCallback(() => {
    if (cacheRef.current) {
      const d = cacheRef.current
      setDailyPlans(d.dailyPlans || {})
      setDeadlines(d.deadlines || [])
      setSettings(d.settings || DEFAULT_SETTINGS)
      setRoster(d.roster || [])
      setLoading(false)
      return
    }

    setLoading(true)
    runGAS('getDeskDashData')
      .then((data) => {
        cacheRef.current = data
        setDailyPlans(data.dailyPlans || {})
        setDeadlines(data.deadlines || [])
        setSettings(data.settings || DEFAULT_SETTINGS)
        setRoster(data.roster || [])
        setLoading(false)
      })
      .catch((err) => {
        console.error('Failed to load data:', err)
        setError(err.message)
        setLoading(false)
      })
  }, [])

  useEffect(() => { loadData() }, [loadData])

  /* ---- Debounced Saves ---- */
  const debouncedSaveDailyPlan = useRef(
    debounce((dateStr, planData) => {
      runGAS('saveDailyPlan', dateStr, planData).then(() => {
        if (cacheRef.current) {
          if (!cacheRef.current.dailyPlans[dateStr]) cacheRef.current.dailyPlans[dateStr] = {}
          cacheRef.current.dailyPlans[dateStr][planData.section] = planData
        }
      })
    }, 500)
  ).current

  const debouncedSaveSettings = useRef(
    debounce((newSettings) => {
      runGAS('saveDeskDashSettings', newSettings).then(() => {
        if (cacheRef.current) cacheRef.current = { ...cacheRef.current, settings: newSettings }
      })
    }, 500)
  ).current

  const debouncedSaveRoster = useRef(
    debounce((rosterArray) => {
      runGAS('saveDeskDashRoster', rosterArray).then(() => {
        if (cacheRef.current) cacheRef.current.roster = rosterArray
      })
    }, 500)
  ).current

  /* ---- Data Mutations ---- */
  const saveDailyPlan = useCallback((dateStr, planData) => {
    const enriched = { ...planData, section: selectedSection }
    setDailyPlans((prev) => ({
      ...prev,
      [dateStr]: { ...prev[dateStr], [selectedSection]: enriched },
    }))
    debouncedSaveDailyPlan(dateStr, enriched)
  }, [debouncedSaveDailyPlan, selectedSection])

  const saveSettingsAndSync = useCallback((newSettings) => {
    setSettings(newSettings)
    debouncedSaveSettings(newSettings)
  }, [debouncedSaveSettings])

  const saveRoster = useCallback((rosterArray) => {
    setRoster(rosterArray)
    debouncedSaveRoster(rosterArray)
  }, [debouncedSaveRoster])

  const saveDeadline = useCallback((deadline) => {
    setDeadlines((prev) => {
      const exists = prev.find((d) => d.id === deadline.id)
      if (exists) return prev.map((d) => (d.id === deadline.id ? deadline : d))
      return [...prev, deadline]
    })
    runGAS('saveDeadline', deadline).then(() => {
      if (cacheRef.current) {
        const i = cacheRef.current.deadlines.findIndex((d) => d.id === deadline.id)
        if (i >= 0) cacheRef.current.deadlines[i] = deadline
        else cacheRef.current.deadlines.push(deadline)
      }
    })
  }, [])

  const deleteDeadline = useCallback((id) => {
    setDeadlines((prev) => prev.filter((d) => d.id !== id))
    runGAS('deleteDeadline', id).then(() => {
      if (cacheRef.current) {
        cacheRef.current.deadlines = cacheRef.current.deadlines.filter((d) => d.id !== id)
      }
    })
  }, [])

  const deleteSectionFromSheet = useCallback((sectionName) => {
    return runGAS('deleteSection', sectionName).then((result) => {
      /* Reload data to refresh dailyPlans after row deletions */
      loadData()
      return result
    })
  }, [loadData])

  const uiValue = {
    selectedDate, setSelectedDate,
    viewMode, setViewMode,
    settings, saveSettings: saveSettingsAndSync,
    selectedSection, setSelectedSection,
  }

  const dataValue = {
    dailyPlans, deadlines, roster,
    loading, error,
    saveDailyPlan, saveRoster, saveDeadline, deleteDeadline, deleteSection: deleteSectionFromSheet,
    reload: loadData,
  }

  return (
    <UIContext.Provider value={uiValue}>
      <DataContext.Provider value={dataValue}>
        {children}
      </DataContext.Provider>
    </UIContext.Provider>
  )
}

/* Convenience hook when a component needs both */
export function useDeskDash() {
  const ui = useContext(UIContext)
  const data = useContext(DataContext)
  if (!ui || !data) throw new Error('useDeskDash must be used within DeskDashProvider')
  return { ...ui, ...data }
}
