import { useState, useEffect } from 'react'
import { useData, useUI, getLocalDateString } from '../context/DeskDashContext.jsx'
import CardEditor from './CardEditor.jsx'
import ImportantDates from './ImportantDates.jsx'
import SpotlightOverlay from './SpotlightOverlay.jsx'
import { Calendar, LayoutGrid, ChevronDown, GripHorizontal, Maximize2, Copy } from 'lucide-react'
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

function SortableCard({ id, children, className = '' }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }
  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners} className={`relative group ${className}`}>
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
  const { selectedSection, setSelectedSection, settings } = useUI()
  const [spotlightCard, setSpotlightCard] = useState(null)
  const [copyDialog, setCopyDialog] = useState(null) // { cardType, date: '' }
  const [showSections, setShowSections] = useState(false)

  const sections = settings.sections || ['Class 1']

  const handleCopyCard = () => {
    if (!copyDialog || !copyDialog.date) return
    const { cardType, date } = copyDialog
    const datePlans = dailyPlans[date] || {}
    const dateSectionPlans = datePlans[selectedSection] || {}
    const targetPlan = { date, cardOrder: dateSectionPlans.cardOrder || ['objectives', 'agenda', 'bellwork', 'importantDates'] }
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

  const datePlans = dailyPlans[selectedDate] || {}
  const rawPlan = datePlans[selectedSection] || {}
  const plan = {
    date: selectedDate,
    section: selectedSection,
    objectiveTitle: rawPlan.objectiveTitle || defaultObjectiveTitle || 'Objectives',
    objectiveText: rawPlan.objectiveText || '',
    agendaTitle: rawPlan.agendaTitle || defaultAgendaTitle || 'Agenda',
    agendaText: rawPlan.agendaText || '',
    bellworkTitle: rawPlan.bellworkTitle || defaultBellworkTitle || 'Bellwork / Do Now',
    bellworkText: rawPlan.bellworkText || '',
    importantDatesTitle: rawPlan.importantDatesTitle || defaultImportantDatesTitle || 'Important Dates',
    layoutTemplate: rawPlan.layoutTemplate || '3-column',
    cardOrder: rawPlan.cardOrder || ['objectives', 'agenda', 'bellwork', 'importantDates'],
  }

  const [cardOrder, setCardOrder] = useState(plan.cardOrder)

  useEffect(() => {
    setCardOrder(plan.cardOrder)
  }, [selectedDate, selectedSection])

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

  const layoutTemplates = ['3-column', '2x2', 'spotlight', 'focus', 'bento', 'split', 'wide-agenda']
  const [showDatePicker, setShowDatePicker] = useState(false)

  const layoutLabels = {
    '3-column': '3 Col',
    '2x2': '2×2',
    'spotlight': 'Spotlight',
    'focus': 'Focus',
    'bento': 'Bento',
    'split': 'Split',
    'wide-agenda': 'Wide Agenda',
  }

  const getGridClasses = (template) => {
    switch (template) {
      case '2x2':
        return 'grid grid-cols-1 md:grid-cols-2 gap-5'
      case 'focus':
        return 'grid grid-cols-1 md:grid-cols-2 md:grid-rows-3 gap-5'
      case 'bento':
        return 'grid grid-cols-1 md:grid-cols-3 gap-5'
      case 'split':
        return 'grid grid-cols-1 md:grid-cols-2 gap-5'
      case 'wide-agenda':
        return 'grid grid-cols-1 md:grid-cols-3 gap-5'
      case 'spotlight':
      case '3-column':
      default:
        return 'grid grid-cols-1 md:grid-cols-3 gap-5'
    }
  }

  const getCardClasses = (template, index, cardType) => {
    switch (template) {
      case 'spotlight':
        return index === 0 ? 'md:col-span-2 md:row-span-2' : ''
      case 'focus':
        return index === 0 ? 'md:row-span-3' : ''
      case 'bento':
        if (index === 0) return 'md:col-span-2'
        if (index === 3) return 'md:col-span-2'
        return ''
      case 'split':
        if (index === 0 || index === 3) return 'md:col-span-2'
        return ''
      case 'wide-agenda':
        return cardType === 'agenda' ? 'md:col-span-3' : ''
      default:
        return ''
    }
  }

  const today = getLocalDateString()

  const handleDateChange = (e) => {
    setSelectedDate(e.target.value)
    setShowDatePicker(false)
  }

  return (
    <div className={`space-y-6 ${projectorMode ? 'projector-mode' : ''}`}>
      {/* Date + Layout + Section Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative">
            <button
              onClick={() => setShowDatePicker(!showDatePicker)}
              className="flex items-center gap-2 px-4 py-2 dd-card text-sm font-semibold hover:brightness-95 transition-colors"
            >
              <Calendar size={16} className="text-[var(--dd-accent)]" />
              <span>{new Date(selectedDate + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
            </button>
            {showDatePicker && (
              <div className="absolute top-full mt-2 left-0 z-20 dd-card p-3">
                <input
                  type="date"
                  value={selectedDate}
                  onChange={handleDateChange}
                  className="px-3 py-2 border border-[var(--dd-card-border)] rounded-lg bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-[var(--dd-accent)] dd-text-heading"
                  autoFocus
                />
                <button
                  onClick={() => { setSelectedDate(today); setShowDatePicker(false) }}
                  className="mt-2 w-full text-center text-xs font-semibold text-[var(--dd-accent)] hover:opacity-90"
                >
                  Today
                </button>
              </div>
            )}
          </div>

          {/* Section dropdown — teacher view */}
          {viewMode === 'teacher' && (
            <div className="relative">
              <button
                onClick={() => setShowSections(!showSections)}
                className="flex items-center gap-1.5 px-3 py-2 dd-card text-sm font-semibold dd-text-heading hover:brightness-95 transition-colors"
              >
                {selectedSection}
                <ChevronDown size={14} className="dd-text-muted" />
              </button>
              {showSections && (
                <div className="absolute top-full mt-1 left-0 z-20 min-w-[160px] dd-card p-1">
                  {sections.map((s) => (
                    <button
                      key={s}
                      onClick={() => { setSelectedSection(s); setShowSections(false) }}
                      className={`w-full px-3 py-1.5 text-left text-xs rounded-lg transition-colors ${
                        s === selectedSection
                          ? 'bg-[var(--dd-accent)]/10 text-[var(--dd-accent)] font-semibold'
                          : 'dd-text-heading hover:bg-black/5 dark:hover:bg-white/5'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          {viewMode === 'teacher' && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 dd-card">
              <LayoutGrid size={14} className="dd-text-muted" />
              {layoutTemplates.map((t) => (
                <button
                  key={t}
                  onClick={() => saveDailyPlan(selectedDate, { ...plan, layoutTemplate: t })}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors ${
                    plan.layoutTemplate === t
                      ? 'bg-[var(--dd-accent)] text-white'
                      : 'dd-text-muted hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  {layoutLabels[t] || t}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Card Grid */}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={cardOrder}>
          <div className={getGridClasses(plan.layoutTemplate)}>
            {cardOrder.map((cardType, index) => {
              const isMain = plan.layoutTemplate === 'spotlight' && index === 0
              const cardSpanClass = getCardClasses(plan.layoutTemplate, index, cardType)
              return (
                <SortableCard key={cardType} id={cardType} className={cardSpanClass}>
                  <div className="flex items-center justify-between mb-1.5 px-1">
                      {viewMode === 'teacher' ? (
                        <GripHorizontal size={14} className="dd-text-muted cursor-grab" />
                      ) : (
                        <span />
                      )}
                      <div className="flex items-center gap-0.5">
                        {viewMode === 'teacher' && cardType !== 'importantDates' && (
                          <button
                            onClick={() => setCopyDialog({ cardType, date: '' })}
                            className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 dd-text-muted hover:text-[var(--dd-accent)] transition-colors"
                            title="Copy to another day"
                          >
                            <Copy size={14} />
                          </button>
                        )}
                        <button
                          onClick={() => setSpotlightCard(cardType)}
                          className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 dd-text-muted hover:text-[var(--dd-accent)] transition-colors"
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
                </SortableCard>
              )
            })}
          </div>
        </SortableContext>
      </DndContext>

      {/* Copy Card Dialog */}
      {copyDialog && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={() => setCopyDialog(null)}>
          <div className="dd-card p-5 w-72" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold dd-text-heading mb-3">Copy card to date</h3>
            <input
              type="date"
              value={copyDialog.date}
              onChange={(e) => setCopyDialog({ ...copyDialog, date: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--dd-card-border)] bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--dd-accent)] mb-3 dd-text-heading"
              autoFocus
            />
            <div className="flex gap-2">
              <button
                onClick={handleCopyCard}
                disabled={!copyDialog.date}
                className="flex-1 py-2 bg-[var(--dd-accent)] hover:opacity-90 disabled:opacity-40 text-white rounded-lg text-xs font-semibold transition-colors"
              >
                Copy
              </button>
              <button onClick={() => setCopyDialog(null)} className="px-4 py-2 dd-bg-secondary border border-[var(--dd-card-border)] rounded-lg text-xs dd-text-muted">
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
