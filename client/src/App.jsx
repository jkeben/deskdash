import { useState, useEffect, useRef, memo } from 'react'
import { useUI, useData, DeskDashProvider } from './context/DeskDashContext.jsx'
import Dashboard from './components/Dashboard.jsx'
import SettingsPanel from './components/SettingsPanel.jsx'
import FloatingTools from './components/FloatingTools.jsx'
import Timer from './components/Timer.jsx'
import { getThemePack, getAccentValue } from './themes.js'
import { Settings, Sun, Moon, Monitor, Shield, ShieldCheck, X, ChevronDown } from 'lucide-react'

const MemoizedDashboard = memo(Dashboard)
const MemoizedSettingsPanel = memo(SettingsPanel)

function AppContent() {
  const { settings, saveSettings, viewMode, setViewMode, selectedDate, setSelectedDate, selectedSection, setSelectedSection } = useUI()
  const { dailyPlans, saveDailyPlan } = useData()
  const isDark = settings.theme === 'dark'

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
  }, [isDark])

  useEffect(() => {
    const pack = getThemePack(settings.themePack)
    const vars = isDark ? pack.dark : pack.light
    const root = document.documentElement

    // Apply theme pack variables
    Object.entries(vars).forEach(([key, value]) => {
      root.style.setProperty(key, value)
    })

    // Apply selected accent color
    const accentValue = getAccentValue(settings.accentColor)
    root.style.setProperty('--dd-accent', accentValue)

    // Apply theme pack class to body for any CSS selectors
    document.body.className = document.body.className
      .split(' ')
      .filter(c => !c.startsWith('theme-pack-'))
      .concat(`theme-pack-${pack.id}`)
      .join(' ')
  }, [settings.themePack, settings.accentColor, isDark])

  const isStudent = viewMode === 'student'
  const calmMode = isStudent && settings.calmMode
  const projectorMode = !isStudent && settings.projectorMode

  const [headerVisible, setHeaderVisible] = useState(true)
  const idleTimer = useRef(null)
  useEffect(() => {
    if (!projectorMode) { setHeaderVisible(true); return }
    const show = () => { setHeaderVisible(true); clearTimeout(idleTimer.current); idleTimer.current = setTimeout(() => setHeaderVisible(false), 3000) }
    window.addEventListener('mousemove', show)
    window.addEventListener('scroll', show)
    show()
    return () => { window.removeEventListener('mousemove', show); window.removeEventListener('scroll', show); clearTimeout(idleTimer.current) }
  }, [projectorMode])

  const toggleTheme = () => {
    saveSettings({ ...settings, theme: isDark ? 'light' : 'dark' })
  }

  const toggleView = () => {
    const next = viewMode === 'teacher' ? 'student' : 'teacher'
    setViewMode(next)
    if (next === 'student' && settings.autoFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {})
    }
    if (next === 'teacher' && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {})
    }
  }

  const handleApplyHeadersToCards = (headerDraft) => {
    const fieldMap = {
      defaultObjectiveTitle: 'objectiveTitle',
      defaultAgendaTitle: 'agendaTitle',
      defaultBellworkTitle: 'bellworkTitle',
      defaultImportantDatesTitle: 'importantDatesTitle',
    }
    const updates = {}
    Object.entries(fieldMap).forEach(([defaultKey, planField]) => {
      if (headerDraft[defaultKey] !== undefined) {
        updates[planField] = headerDraft[defaultKey]
      }
    })
    const datePlans = dailyPlans[selectedDate] || {}
    const currentPlan = datePlans[selectedSection] || {}
    saveDailyPlan(selectedDate, {
      ...currentPlan,
      ...updates,
      cardOrder: currentPlan.cardOrder || ['objectives', 'agenda', 'bellwork', 'importantDates'],
      layoutTemplate: currentPlan.layoutTemplate || '3-column',
    })
  }

  const handleUpdateDefaultHeader = (key, value) => {
    const updated = { ...settings, [key]: value }
    saveSettings(updated)
    const fieldMap = {
      defaultObjectiveTitle: 'objectiveTitle',
      defaultAgendaTitle: 'agendaTitle',
      defaultBellworkTitle: 'bellworkTitle',
      defaultImportantDatesTitle: 'importantDatesTitle',
    }
    const planField = fieldMap[key]
    if (planField) {
      saveDailyPlan(selectedDate, { [planField]: value })
    }
  }

  const [showSettings, setShowSettings] = useState(false)
  const [showStudentSections, setShowStudentSections] = useState(false)

  const [assessmentMode, setAssessmentMode] = useState(false)
  const [showExitConfirm, setShowExitConfirm] = useState(false)

  const enterAssessment = () => {
    setAssessmentMode(true)
    setShowExitConfirm(false)
  }

  return (
    <div className={`min-h-screen ${calmMode ? 'calm-mode' : ''}`}>
      {/* Assessment overlay */}
      {assessmentMode && (
        <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center">
          <div className="flex-1 flex items-center justify-center">
            <div style={{ transform: 'scale(3.5)', transformOrigin: 'center center' }}>
              <Timer />
            </div>
          </div>
          <div className="pb-16">
            <button
              onClick={() => setShowExitConfirm(true)}
              className="px-6 py-2.5 bg-white/10 hover:bg-white/15 text-white/70 hover:text-white rounded-xl text-sm font-semibold transition-colors"
            >
              Exit Assessment Mode
            </button>
          </div>
          {showExitConfirm && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <div className="bg-white dark:bg-zinc-900 rounded-xl p-6 shadow-2xl max-w-sm mx-4">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-base font-bold text-zinc-800 dark:text-zinc-100">End Assessment?</p>
                  <button onClick={() => setShowExitConfirm(false)} className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400">
                    <X size={16} />
                  </button>
                </div>
                <p className="text-sm text-zinc-500 mb-4">Return to teacher dashboard.</p>
                <div className="flex gap-3">
                  <button
                    onClick={() => { setAssessmentMode(false); setShowExitConfirm(false) }}
                    className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-bold transition-colors"
                  >
                    Yes, End
                  </button>
                  <button
                    onClick={() => setShowExitConfirm(false)}
                    className="flex-1 px-4 py-2 bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-400 rounded-lg text-sm font-bold transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {projectorMode && (
        <style>{`
          .projector-mode .prose { font-size: calc(1rem * ${settings.projectorScale}) !important; line-height: 1.6 !important; }
          .projector-mode .prose li, .projector-mode .prose p { margin-bottom: 0.5rem !important; }
          .projector-mode h3 { font-size: calc(0.75rem * ${settings.projectorScale}) !important; }
          .projector-mode [class*="text-xs"] { font-size: calc(0.75rem * ${settings.projectorScale}) !important; }
          .projector-mode [class*="text-sm"] { font-size: calc(0.875rem * ${settings.projectorScale}) !important; }
          .projector-mode [class*="text-lg"] { font-size: calc(1.125rem * ${settings.projectorScale}) !important; }
          .projector-mode [class*="text-xl"] { font-size: calc(1.25rem * ${settings.projectorScale}) !important; }
          .projector-mode [class*="text-2xl"] { font-size: calc(1.5rem * ${settings.projectorScale}) !important; }
          .projector-mode [class*="text-3xl"] { font-size: calc(1.875rem * ${settings.projectorScale}) !important; }
          .projector-mode .card-content { font-size: calc(1rem * ${settings.projectorScale}) !important; }
        `}</style>
      )}
      {/* Header — hidden in student view, auto-hides in projector mode */}
      {!isStudent && (
        <header
          className={`sticky top-0 z-30 border-b border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-sm transition-transform duration-300 ${projectorMode && !headerVisible ? '-translate-y-full' : 'translate-y-0'}`}
        >
          <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h1 className="text-lg font-bold tracking-tight text-zinc-800 dark:text-zinc-100">DeskDash</h1>
              {projectorMode && (
                <span className="text-[10px] font-bold uppercase tracking-widest text-blue-500 bg-blue-50 dark:bg-blue-950/30 px-2 py-0.5 rounded-full">Projector</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => saveSettings({ ...settings, projectorMode: !projectorMode })}
                className={`p-2 rounded-lg transition-colors ${projectorMode ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600' : 'hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500'}`}
                title={projectorMode ? 'Exit projector mode' : 'Projector mode'}
              >
                <Monitor size={18} />
              </button>
              <button
                onClick={enterAssessment}
                className="p-2 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-950/20 text-zinc-500 hover:text-amber-500 transition-colors"
                title="Assessment mode"
              >
                <ShieldCheck size={18} />
              </button>
              <button
                onClick={toggleView}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
              >
                Student View
              </button>
              <button
                onClick={toggleTheme}
                className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500"
                title="Toggle theme"
              >
                {isDark ? <Sun size={18} /> : <Moon size={18} />}
              </button>
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500"
                title="Settings"
              >
                <Settings size={18} />
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Student view — section switcher + exit button (right side) */}
      {isStudent && (
        <div className="fixed top-4 right-4 z-30 flex items-center gap-2">
          <div className="relative">
            <button
              onClick={() => setShowStudentSections(!showStudentSections)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white/80 dark:bg-zinc-950/80 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs font-semibold text-zinc-500 backdrop-blur-sm transition-colors hover:text-zinc-800 dark:hover:text-zinc-200"
            >
              {selectedSection}
              <ChevronDown size={12} className="text-zinc-400" />
            </button>
            {showStudentSections && (
              <div className="absolute top-full mt-1 right-0 z-30 min-w-[140px] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl p-1">
                {settings.sections && settings.sections.map((s) => (
                  <button
                    key={s}
                    onClick={() => { setSelectedSection(s); setShowStudentSections(false) }}
                    className={`w-full px-3 py-1.5 text-left text-xs rounded-lg transition-colors ${
                      s === selectedSection
                        ? 'bg-blue-50 dark:bg-blue-950/20 text-blue-600 font-semibold'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={toggleView}
            className="px-3 py-1.5 bg-white/80 dark:bg-zinc-950/80 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs font-semibold text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 backdrop-blur-sm transition-colors"
          >
            Exit
          </button>
        </div>
      )}

      <main className={`max-w-7xl mx-auto ${isStudent ? 'px-4 py-4' : 'px-4 py-6'}`}>
        {showSettings ? (
          <MemoizedSettingsPanel
            onClose={() => setShowSettings(false)}
            onUpdateDefaultHeader={handleUpdateDefaultHeader}
            onApplyHeadersToCards={handleApplyHeadersToCards}
          />
        ) : (
          <MemoizedDashboard
            selectedDate={selectedDate}
            setSelectedDate={setSelectedDate}
            viewMode={viewMode}
            accentColor={settings.accentColor}
            defaultObjectiveTitle={settings.defaultObjectiveTitle}
            defaultAgendaTitle={settings.defaultAgendaTitle}
            defaultBellworkTitle={settings.defaultBellworkTitle}
            defaultImportantDatesTitle={settings.defaultImportantDatesTitle}
            calmMode={calmMode}
            projectorMode={projectorMode}
            projectorScale={settings.projectorScale}
          />
        )}
      </main>

      {!isStudent && !projectorMode && <FloatingTools />}
    </div>
  )
}

export default function App() {
  return (
    <DeskDashProvider>
      <AppContent />
    </DeskDashProvider>
  )
}
