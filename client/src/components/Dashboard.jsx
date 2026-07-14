import { useState, useEffect } from 'react'
import { useData, useUI, getLocalDateString } from '../context/DeskDashContext.jsx'
import CardEditor from './CardEditor.jsx'
import ImportantDates from './ImportantDates.jsx'
import SpotlightOverlay from './SpotlightOverlay.jsx'
import { Calendar, LayoutGrid, Layers, GripHorizontal, Maximize2, Copy } from 'lucide-react'
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

function SortableCard({ id, children }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }
  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners} className="relative group">
      {children}
    </div>
  )
}

export default function Dashboard({
  selectedDate,
  setSelectedDate,
  viewMode,
  accentColor,
  defaultObjectiveTitle,
  defaultAgendaTitle,
  defaultBellworkTitle,
  defaultImportantDatesTitle,
  calmMode,
  projectorMode,
  projectorScale,
}) {
  const { dailyPlans, deadlines, saveDailyPlan } = useData()
  const { settings, saveSettings } = useUI()
  const [spotlightCard, setSpotlightCard] = useState(null)
  const [copyDialog, setCopyDialog] = useState(null) // { cardType, date: '' }
  const [showPresets, setShowPresets] = useState(false)
  const [showPresetSave, setShowPresetSave] = useState(false)
  const [presetName, setPresetName] = useState('')

  const handleCopyCard = () => {
    if (!copyDialog || !copyDialog.date) return
    const { cardType, date } = copyDialog
    const targetPlan = dailyPlans[date] || { date, cardOrder: ['objectives', 'agenda', 'bellwork', 'importantDates'] }
    const updates = {}
    if (cardType === 'objectives') {
      updates.objectiveTitle = plan.objectiveTitle
      updates.objectiveText = plan.objectiveText
    } else if (cardType === 'agenda') {
      updates.agendaTitle = plan.agendaTitle
      updates.agendaText = plan.agendaText
    } else if (cardType === 'bellwork') {
      updates.bellworkTitle = plan.bellworkTitle
      updates.bellworkText = plan.bellworkText
    } else if (cardType === 'importantDates') {
      updates.importantDatesTitle = plan.importantDatesTitle
    }
    saveDailyPlan(date, { ...targetPlan, ...updates })
    setCopyDialog(null)
  }

  const plan = dailyPlans[selectedDate] || {
    date: selectedDate,
    objectiveTitle: defaultObjectiveTitle || 'Objectives',
    objectiveText: '',
    agendaTitle: defaultAgendaTitle || 'Agenda',
    agendaText: '',
    bellworkTitle: defaultBellworkTitle || 'Bellwork / Do Now',
    bellworkText: '',
    importantDatesTitle: defaultImportantDatesTitle || 'Important Dates',
    layoutTemplate: '3-column',
    cardOrder: ['objectives', 'agenda', 'bellwork', 'importantDates'],
  }

  const [cardOrder, setCardOrder] = useState(plan.cardOrder)

  useEffect(() => {
    setCardOrder(plan.cardOrder)
  }, [selectedDate])

  const updateCardContent = (cardType, title, text) => {
    const updates = {}
    if (cardType === 'objectives') {
      updates.objectiveTitle = title
      updates.objectiveText = text
    } else if (cardType === 'agenda') {
      updates.agendaTitle = title
      updates.agendaText = text
    } else if (cardType === 'bellwork') {
      updates.bellworkTitle = title
      updates.bellworkText = text
    } else if (cardType === 'importantDates') {
      updates.importantDatesTitle = title
    }
    saveDailyPlan(selectedDate, { ...plan, ...updates, cardOrder })
  }

  const handleDragEnd = (event) => {
    const { active, over } = event
    if (active.id !== over.id) {
      const oldIndex = cardOrder.indexOf(active.id)
      const newIndex = cardOrder.indexOf(over.id)
      const newOrder = arrayMove(cardOrder, oldIndex, newIndex)
      setCardOrder(newOrder)
      saveDailyPlan(selectedDate, { ...plan, cardOrder: newOrder })
    }
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates, keyboardCodes: { start: [] } })
  )

  const layoutTemplates = ['3-column', '2x2', 'spotlight']
  const [showDatePicker, setShowDatePicker] = useState(false)

  const today = getLocalDateString()

  const handleDateChange = (e) => {
    setSelectedDate(e.target.value)
    setShowDatePicker(false)
  }

  const presets = settings.layoutPresets || {}

  const handleSavePreset = () => {
    if (!presetName.trim()) return
    const updated = { ...presets, [presetName.trim()]: { cardOrder, layoutTemplate: plan.layoutTemplate } }
    saveSettings({ ...settings, layoutPresets: updated })
    setPresetName('')
    setShowPresetSave(false)
    setShowPresets(false)
  }

  const handleLoadPreset = (name) => {
    const preset = presets[name]
    if (!preset) return
    setCardOrder(preset.cardOrder)
    saveDailyPlan(selectedDate, { ...plan, cardOrder: preset.cardOrder, layoutTemplate: preset.layoutTemplate })
    setShowPresets(false)
  }

  const handleDeletePreset = (name) => {
    const updated = { ...presets }
    delete updated[name]
    saveSettings({ ...settings, layoutPresets: updated })
  }

  return (
    <div className={`space-y-6 ${projectorMode ? 'projector-mode' : ''}`}>
      {/* Date + Layout Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative">
            <button
              onClick={() => setShowDatePicker(!showDatePicker)}
              className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
            >
              <Calendar size={16} className="text-blue-500" />
              <span>{new Date(selectedDate + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
            </button>
            {showDatePicker && (
              <div className="absolute top-full mt-2 left-0 z-20 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl p-3">
                <input
                  type="date"
                  value={selectedDate}
                  onChange={handleDateChange}
                  className="px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  autoFocus
                />
                <button
                  onClick={() => { setSelectedDate(today); setShowDatePicker(false) }}
                  className="mt-2 w-full text-center text-xs font-semibold text-blue-500 hover:text-blue-600"
                >
                  Today
                </button>
              </div>
            )}
          </div>

          {viewMode === 'teacher' && (
            <>
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl">
                <LayoutGrid size={14} className="text-zinc-400" />
                {layoutTemplates.map((t) => (
                  <button
                    key={t}
                    onClick={() => saveDailyPlan(selectedDate, { ...plan, layoutTemplate: t })}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors ${
                      plan.layoutTemplate === t
                        ? 'bg-blue-500 text-white'
                        : 'text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {t === '3-column' ? '3 Col' : t === '2x2' ? '2x2' : 'Spotlight'}
                  </button>
                ))}
              </div>

              <div className="relative">
                <button
                  onClick={() => setShowPresets(!showPresets)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-semibold text-zinc-500 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                >
                  <Layers size={14} className="text-zinc-400" />
                  Presets
                </button>
                {showPresets && (
                  <div className="absolute top-full mt-1 right-0 z-20 min-w-[180px] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl p-1">
                    {Object.keys(presets).length === 0 && (
                      <div className="px-3 py-2 text-xs text-zinc-400">No saved presets</div>
                    )}
                    {Object.keys(presets).map((name) => (
                      <div key={name} className="flex items-center group">
                        <button
                          onClick={() => handleLoadPreset(name)}
                          className="flex-1 px-3 py-1.5 text-left text-xs text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                        >
                          {name}
                        </button>
                        <button
                          onClick={() => handleDeletePreset(name)}
                          className="p-1 mr-1 opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-red-500 transition-all text-xs"
                          title="Delete preset"
                        >
                          &times;
                        </button>
                      </div>
                    ))}
                    <div className="border-t border-zinc-200 dark:border-zinc-800 my-1" />
                    <button
                      onClick={() => { setPresetName(''); setShowPresetSave(true) }}
                      className="w-full px-3 py-1.5 text-left text-xs font-semibold text-blue-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                    >
                      Save current layout…
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Card Grid */}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={cardOrder}>
          <div className={
            plan.layoutTemplate === '2x2'
              ? 'grid grid-cols-1 md:grid-cols-2 gap-5'
              : 'grid grid-cols-1 md:grid-cols-3 gap-5'
          }>
            {cardOrder.map((cardType, index) => {
              const isMain = plan.layoutTemplate === 'spotlight' && index === 0
              return (
                <SortableCard key={cardType} id={cardType}>
                  <div className={`${isMain && plan.layoutTemplate === 'spotlight' ? 'md:col-span-2 md:row-span-2' : ''}`}>
                    <div className="flex items-center justify-between mb-1.5 px-1">
                      {viewMode === 'teacher' ? (
                        <GripHorizontal size={14} className="text-zinc-300 dark:text-zinc-600 cursor-grab" />
                      ) : (
                        <span />
                      )}
                      <div className="flex items-center gap-0.5">
                        {viewMode === 'teacher' && cardType !== 'importantDates' && (
                          <button
                            onClick={() => setCopyDialog({ cardType, date: '' })}
                            className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors"
                            title="Copy to another day"
                          >
                            <Copy size={14} />
                          </button>
                        )}
                        <button
                          onClick={() => setSpotlightCard(cardType)}
                          className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors"
                          title="Spotlight view"
                        >
                          <Maximize2 size={14} />
                        </button>
                      </div>
                    </div>
                    {cardType === 'importantDates' ? (
                      <ImportantDates
                        title={plan.importantDatesTitle || defaultImportantDatesTitle || 'Important Dates'}
                        onSave={(title) => updateCardContent(cardType, title)}
                        selectedDate={selectedDate}
                        viewMode={viewMode}
                        accentColor={accentColor}
                      />
                    ) : (
                      <CardEditor
                        cardType={cardType}
                        title={
                          cardType === 'objectives' ? plan.objectiveTitle :
                          cardType === 'agenda' ? plan.agendaTitle :
                          plan.bellworkTitle
                        }
                        text={
                          cardType === 'objectives' ? plan.objectiveText :
                          cardType === 'agenda' ? plan.agendaText :
                          plan.bellworkText
                        }
                        onSave={(title, text) => updateCardContent(cardType, title, text)}
                        accentColor={accentColor}
                        isStudentView={viewMode === 'student'}
                        isMain={isMain && plan.layoutTemplate === 'spotlight'}
                      />
                    )}
                  </div>
                </SortableCard>
              )
            })}
          </div>
        </SortableContext>
      </DndContext>

      {/* Copy Card Dialog */}
      {copyDialog && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={() => setCopyDialog(null)}>
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-2xl p-5 w-72" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-zinc-700 dark:text-zinc-300 mb-3">Copy card to date</h3>
            <input
              type="date"
              value={copyDialog.date}
              onChange={(e) => setCopyDialog({ ...copyDialog, date: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent focus:outline-none focus:ring-2 focus:ring-blue-500 mb-3"
              autoFocus
            />
            <div className="flex gap-2">
              <button
                onClick={handleCopyCard}
                disabled={!copyDialog.date}
                className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-zinc-300 dark:disabled:bg-zinc-700 text-white rounded-lg text-xs font-semibold transition-colors"
              >
                Copy
              </button>
              <button onClick={() => setCopyDialog(null)} className="px-4 py-2 bg-zinc-200 dark:bg-zinc-800 rounded-lg text-xs text-zinc-500">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Save Preset Dialog */}
      {showPresetSave && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={() => setShowPresetSave(false)}>
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-2xl p-5 w-72" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-zinc-700 dark:text-zinc-300 mb-3">Save layout preset</h3>
            <input
              type="text"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSavePreset() }}
              placeholder="Preset name…"
              className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent focus:outline-none focus:ring-2 focus:ring-blue-500 mb-3"
              autoFocus
            />
            <div className="flex gap-2">
              <button
                onClick={handleSavePreset}
                disabled={!presetName.trim()}
                className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-zinc-300 dark:disabled:bg-zinc-700 text-white rounded-lg text-xs font-semibold transition-colors"
              >
                Save
              </button>
              <button onClick={() => setShowPresetSave(false)} className="px-4 py-2 bg-zinc-200 dark:bg-zinc-800 rounded-lg text-xs text-zinc-500">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Spotlight Overlay */}
      {spotlightCard && (
        <SpotlightOverlay
          cardType={spotlightCard}
          title={
            spotlightCard === 'objectives' ? plan.objectiveTitle :
            spotlightCard === 'agenda' ? plan.agendaTitle :
            spotlightCard === 'bellwork' ? plan.bellworkTitle :
            plan.importantDatesTitle || defaultImportantDatesTitle || 'Important Dates'
          }
          text={
            spotlightCard === 'objectives' ? plan.objectiveText :
            spotlightCard === 'agenda' ? plan.agendaText :
            spotlightCard === 'bellwork' ? plan.bellworkText :
            ''
          }
          selectedDate={selectedDate}
          deadlines={deadlines}
          onClose={() => setSpotlightCard(null)}
        />
      )}
    </div>
  )
}
