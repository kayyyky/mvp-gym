import { useLiveQuery } from 'dexie-react-hooks';
import {
  Archive,
  ArchiveRestore,
  Check,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Edit3,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatedProgressBar } from '../../components/ui/AnimatedProgress.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import ExpandableCard from '../../components/ui/ExpandableCard.jsx';
import Input from '../../components/ui/Input.jsx';
import { CardSkeleton } from '../../components/ui/Skeleton.jsx';
import SwipeActionRow from '../../components/ui/SwipeActionRow.jsx';
import { useToast } from '../../components/ui/toastContext.js';
import { db } from '../../db/database.js';
import { useInitialSkeleton } from '../../utils/useInitialSkeleton.js';
import { getCatalogExercise } from './exerciseCatalog.js';
import WorkoutTabs from './WorkoutTabs.jsx';
import { summarizeSet } from './tracking.js';
import {
  createExercise,
  deleteExercise,
  deleteWorkoutSession,
  formatLocalDatePtBr,
  formatTimePtBr,
  formatWeekdays,
  routineForWeekday,
  setExerciseArchived,
  setRoutineArchived,
  startWorkoutSession,
  updateExercise,
  WEEK_DAYS,
} from './workoutService.js';

export default function WorkoutsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const activeSession = useLiveQuery(
    () => db.workoutSessions.where('status').equals('active').first(),
    [],
  );
  const routines = useLiveQuery(() => db.routines.toArray(), []);
  const [selectedWeekday, setSelectedWeekday] = useState(() => {
    const day = Number(searchParams.get('dia'));
    return Number.isInteger(day) && day >= 1 && day <= 7 ? day : new Date().getDay() || 7;
  });
  const weeklyRoutine = routineForWeekday(routines || [], selectedWeekday);
  const weeklyRoute = weeklyRoutine ? `/treinos/fichas/${weeklyRoutine.id}` : `/treinos/fichas/novo?dia=${selectedWeekday}`;
  const exercises = useLiveQuery(() => db.exercises.toArray(), []);
  const historySessions = useLiveQuery(
    async () => {
      const list = await db.workoutSessions
        .where('status')
        .anyOf(['completed', 'cancelled'])
        .toArray();
      list.sort((a, b) => String(b.startedAt).localeCompare(String(a.startedAt)));
      return list;
    },
    [],
  );
  const allSets = useLiveQuery(() => db.workoutSets.toArray(), []);

  const [errorMessage, setErrorMessage] = useState('');
  const [startingRoutineId, setStartingRoutineId] = useState(null);
  const [showArchivedRoutines, setShowArchivedRoutines] = useState(false);
  const [expandedRoutineId, setExpandedRoutineId] = useState(null);
  const { showToast } = useToast();
  const showRoutinesSkeleton = useInitialSkeleton(routines !== undefined);
  const showHistorySkeleton = useInitialSkeleton(historySessions !== undefined);

  // Exercises catalog state (F2-01)
  const [showExercisesCatalog, setShowExercisesCatalog] = useState(false);
  const [showArchivedExercises, setShowArchivedExercises] = useState(false);
  const [newExName, setNewExName] = useState('');
  const [newExMuscle, setNewExMuscle] = useState('');
  const [newExEquipment, setNewExEquipment] = useState('');
  const [editingExerciseId, setEditingExerciseId] = useState(null);
  const [editExName, setEditExName] = useState('');
  const [editExMuscle, setEditExMuscle] = useState('');
  const [editExEquipment, setEditExEquipment] = useState('');
  const [confirmDeleteExerciseId, setConfirmDeleteExerciseId] = useState(null);

  // History details & delete confirmation state (F2-07 & F2-08)
  const [expandedSessionId, setExpandedSessionId] = useState(null);
  const [confirmDeleteSessionId, setConfirmDeleteSessionId] = useState(null);

  const visibleRoutines = (routines || []).filter((r) =>
    showArchivedRoutines ? true : !r.archived,
  );
  const archivedRoutinesCount = (routines || []).filter((r) => r.archived).length;

  const visibleExercises = (exercises || [])
    .filter((ex) => (showArchivedExercises ? true : !ex.archived))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  const archivedExercisesCount = (exercises || []).filter((ex) => ex.archived).length;

  const setsBySession = new Map();
  for (const s of allSets || []) {
    const list = setsBySession.get(s.sessionId) || [];
    list.push(s);
    setsBySession.set(s.sessionId, list);
  }

  async function handleStartRoutine(routineId) {
    setErrorMessage('');
    setStartingRoutineId(routineId);
    try {
      const session = await startWorkoutSession(routineId);
      navigate(`/treinos/sessao/${session.id}`);
    } catch (err) {
      setErrorMessage(err?.message || 'Não foi possível iniciar a sessão.');
    } finally {
      setStartingRoutineId(null);
    }
  }

  async function handleToggleArchiveRoutine(routine) {
    setErrorMessage('');
    const nextArchived = !routine.archived;
    try {
      await setRoutineArchived(routine.id, nextArchived);
      showToast({
        message: nextArchived ? `Ficha "${routine.name}" arquivada.` : `Ficha "${routine.name}" restaurada.`,
        onUndo: () => setRoutineArchived(routine.id, !nextArchived),
      });
    } catch (err) {
      setErrorMessage(err?.message || 'Não foi possível atualizar a ficha.');
    }
  }

  async function handleCreateExercise(event) {
    event.preventDefault();
    setErrorMessage('');
    try {
      await createExercise({
        name: newExName,
        muscleGroup: newExMuscle,
        equipment: newExEquipment,
      });
      setNewExName('');
      setNewExMuscle('');
      setNewExEquipment('');
    } catch (err) {
      setErrorMessage(err?.message || 'Não foi possível cadastrar o exercício.');
    }
  }

  function startEditExercise(ex) {
    setEditingExerciseId(ex.id);
    setEditExName(ex.name);
    setEditExMuscle(ex.muscleGroup || '');
    setEditExEquipment(ex.equipment || '');
    setConfirmDeleteExerciseId(null);
  }

  async function handleSaveExercise(event) {
    event.preventDefault();
    setErrorMessage('');
    try {
      await updateExercise(editingExerciseId, {
        name: editExName,
        muscleGroup: editExMuscle,
        equipment: editExEquipment,
      });
      setEditingExerciseId(null);
    } catch (err) {
      setErrorMessage(err?.message || 'Não foi possível salvar o exercício.');
    }
  }

  async function handleToggleArchiveExercise(ex) {
    setErrorMessage('');
    const nextArchived = !ex.archived;
    try {
      await setExerciseArchived(ex.id, nextArchived);
      showToast({
        message: nextArchived ? `"${ex.name}" arquivado.` : `"${ex.name}" restaurado.`,
        onUndo: () => setExerciseArchived(ex.id, !nextArchived),
      });
    } catch (err) {
      setErrorMessage(err?.message || 'Não foi possível arquivar o exercício.');
    }
  }

  async function handleDeleteExercise(id) {
    setErrorMessage('');
    try {
      await deleteExercise(id);
      setConfirmDeleteExerciseId(null);
    } catch (err) {
      setErrorMessage(err?.message || 'Não foi possível excluir o exercício.');
      setConfirmDeleteExerciseId(null);
    }
  }

  async function handleDeleteSession(sessionId) {
    setErrorMessage('');
    try {
      await deleteWorkoutSession(sessionId);
      setConfirmDeleteSessionId(null);
      if (expandedSessionId === sessionId) {
        setExpandedSessionId(null);
      }
    } catch (err) {
      setErrorMessage(err?.message || 'Não foi possível excluir a sessão.');
    }
  }

  return (
    <div className="grid gap-4">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Treinos</h1>
        <Link
          to={weeklyRoute}
          className="royal-gold inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {weeklyRoutine ? 'Editar ficha' : 'Montar treino'}
        </Link>
      </header>
      <WorkoutTabs />

      <section
        aria-labelledby="weekly-schedule-heading"
        className="royal-glass grid gap-3.5 rounded-[26px] p-4"
        style={{
          backgroundImage:
            'radial-gradient(ellipse at 90% 0%, color-mix(in srgb, var(--color-ambient-purple, #5F308B) 28%, transparent) 0%, transparent 58%)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id="weekly-schedule-heading" className="text-base font-semibold tracking-tight text-text">
            Ficha semanal
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-surface/80 px-2.5 py-1 text-xs font-medium text-muted">
            <Dumbbell className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            {weeklyRoutine ? 'Com ficha' : 'Dia livre'}
          </span>
        </div>

        <div role="group" aria-label="Dia da semana" className="grid grid-cols-7 gap-1.5">
          {WEEK_DAYS.map((day, index) => {
            const weekdayNumber = index + 1;
            const isSelected = selectedWeekday === weekdayNumber;
            const dayRoutine = routineForWeekday(routines || [], weekdayNumber);
            const hasRoutine = Boolean(dayRoutine);

            return (
              <button
                key={day}
                type="button"
                aria-label={`${day}: ${hasRoutine ? `ficha ${dayRoutine.name}` : 'dia livre'}`}
                aria-pressed={isSelected}
                onClick={() => setSelectedWeekday(weekdayNumber)}
                className={`royal-choice flex min-h-[56px] flex-col items-center justify-center gap-1.5 rounded-full border px-1 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  isSelected
                    ? 'border-primary bg-primary/20 text-text'
                    : hasRoutine
                      ? 'border-border bg-surface/85 text-text hover:border-primary/50'
                      : 'border-border/70 bg-surface-elevated/70 text-muted hover:text-text'
                }`}
                style={
                  isSelected
                    ? {
                        boxShadow:
                          'inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 0 0 1px color-mix(in srgb, var(--color-primary, #E7C77D) 55%, transparent)',
                        backgroundImage:
                          'linear-gradient(180deg, color-mix(in srgb, var(--color-ambient-purple, #5F308B) 55%, transparent), color-mix(in srgb, var(--color-primary, #E7C77D) 22%, transparent))',
                      }
                    : undefined
                }
              >
                <span>{day.slice(0, 3)}</span>
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${
                    hasRoutine
                      ? 'bg-primary'
                      : isSelected
                        ? 'border border-text/70'
                        : 'border border-muted/50'
                  }`}
                />
                <span className="sr-only">{hasRoutine ? 'Com ficha' : 'Dia livre'}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-surface/90 p-3.5">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wider text-muted">
              {WEEK_DAYS[selectedWeekday - 1]}
            </p>
            <p className="truncate text-base font-semibold text-text">
              {weeklyRoutine?.name ?? 'Dia livre'}
            </p>
            {weeklyRoutine && (
              <p className="text-xs text-muted tabular-nums">
                {(weeklyRoutine.exercises || []).length}{' '}
                {(weeklyRoutine.exercises || []).length === 1 ? 'exercício' : 'exercícios'}
              </p>
            )}
          </div>
          {weeklyRoutine?.exercises.length > 0 && (
            <Button
              className="royal-gold rounded-full"
              disabled={Boolean(activeSession || startingRoutineId)}
              onClick={() => handleStartRoutine(weeklyRoutine.id)}
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              Iniciar treino
            </Button>
          )}
        </div>
      </section>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-2xl border border-danger/60 bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {errorMessage}
        </div>
      )}

      {activeSession && (() => {
        const activeExercises = activeSession.exercises || [];
        const activePlannedSets = activeExercises.reduce((sum, ex) => sum + (ex.targetSets || 1), 0);
        const activeCompletedSets = (setsBySession.get(activeSession.id) || []).filter((s) => s.completed).length;
        const activePercent = activePlannedSets > 0
          ? Math.min(100, Math.round((activeCompletedSets / activePlannedSets) * 100))
          : 0;
        return (
          <Card className="grid gap-3 border-primary/50">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-wider text-primary">
                <span aria-hidden="true">●</span> Treino em andamento
              </span>
              <span className="text-xs text-muted tabular-nums">
                {formatLocalDatePtBr(activeSession.date)}
              </span>
            </div>
            <div>
              <p className="text-base font-semibold text-text">{activeSession.routineName}</p>
              <p className="text-sm text-muted tabular-nums">
                Iniciado às {formatTimePtBr(activeSession.startedAt)} ·{' '}
                {activeExercises.length} exercícios
              </p>
            </div>
            {activePlannedSets > 0 && (
              <div className="grid gap-1.5">
                <div className="flex items-center justify-between text-xs text-muted tabular-nums">
                  <span>{activeCompletedSets}/{activePlannedSets} séries concluídas</span>
                  <span className={activePercent >= 100 ? 'font-semibold text-success' : 'font-semibold text-primary'}>
                    {activePercent}%
                  </span>
                </div>
                <AnimatedProgressBar
                  value={activeCompletedSets}
                  max={activePlannedSets}
                  tone={activePercent >= 100 ? 'success' : 'primary'}
                  heightClass="h-1.5"
                  label="Progresso da sessão em andamento"
                />
              </div>
            )}
            <Link
              to={`/treinos/sessao/${activeSession.id}`}
              className="royal-gold inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-4 py-2 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              Retomar sessão
            </Link>
          </Card>
        );
      })()}

      <section className="grid gap-3" aria-labelledby="routines-heading">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="routines-heading"
            className="text-[13px] font-semibold uppercase tracking-wider text-muted"
          >
            Minhas fichas
          </h2>
          {archivedRoutinesCount > 0 && (
            <button
              type="button"
              onClick={() => setShowArchivedRoutines((prev) => !prev)}
              className="rounded-full px-2.5 text-xs font-medium text-primary hover:text-primary-hover"
            >
              {showArchivedRoutines
                ? 'Ocultar arquivadas'
                : `Ver arquivadas (${archivedRoutinesCount})`}
            </button>
          )}
        </div>

        {showRoutinesSkeleton ? (
          <CardSkeleton rows={3} label="Carregando fichas..." />
        ) : visibleRoutines.length === 0 ? (
          <Card className="grid gap-3">
            <p className="text-sm text-muted">
              Nenhuma ficha cadastrada ainda. Crie sua primeira ficha para iniciar um treino.
            </p>
            <Link
              to={weeklyRoute}
              className="royal-gold inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-4 py-2 font-semibold"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Criar primeira ficha
            </Link>
          </Card>
        ) : (
          <div className="grid gap-3">
            {visibleRoutines.map((routine) => {
              const isRoutineExpanded = expandedRoutineId === routine.id;
              const routineExercises = routine.exercises || [];
              return (
                <SwipeActionRow
                  key={routine.id}
                  actions={[
                    {
                      label: 'Editar',
                      icon: <Edit3 className="h-4 w-4" aria-hidden="true" />,
                      onClick: () => navigate(`/treinos/fichas/${routine.id}`),
                    },
                    {
                      label: routine.archived ? 'Restaurar' : 'Arquivar',
                      tone: routine.archived ? 'default' : 'danger',
                      icon: routine.archived
                        ? <ArchiveRestore className="h-4 w-4" aria-hidden="true" />
                        : <Archive className="h-4 w-4" aria-hidden="true" />,
                      onClick: () => void handleToggleArchiveRoutine(routine),
                    },
                  ]}
                >
                  <Card className="grid gap-3">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.985 }}
                      aria-expanded={isRoutineExpanded}
                      onClick={() => setExpandedRoutineId(isRoutineExpanded ? null : routine.id)}
                      className="flex w-full items-center justify-between gap-2 text-left"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-semibold text-text">{routine.name}</h3>
                          {routine.archived && (
                            <span className="rounded-full bg-surface-elevated px-2 py-0.5 text-xs text-muted">
                              Arquivada
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-muted tabular-nums">
                          {formatWeekdays(routine.weekdays)} · {routineExercises.length}{' '}
                          {routineExercises.length === 1 ? 'exercício' : 'exercícios'}
                        </p>
                      </div>
                      <motion.span
                        animate={{ rotate: isRoutineExpanded ? 180 : 0 }}
                        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                        className={`shrink-0 ${isRoutineExpanded ? 'text-primary' : 'text-muted'}`}
                        aria-hidden="true"
                      >
                        <ChevronDown className="h-5 w-5" />
                      </motion.span>
                    </motion.button>

                    <AnimatePresence initial={false}>
                      {isRoutineExpanded && (
                        <motion.div
                          key="routine-exercises"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          {routineExercises.length === 0 ? (
                            <p className="border-t border-border pt-2.5 text-xs text-muted">
                              Nenhum exercício nesta ficha. Deslize para a esquerda para editar.
                            </p>
                          ) : (
                            <ul className="grid gap-1.5 border-t border-border pt-2.5 text-xs text-muted">
                              {routineExercises.map((ex, idx) => {
                                const resolved = getCatalogExercise(ex.exerciseId) ?? (exercises || []).find((e) => e.id === ex.exerciseId);
                                return (
                                  <li key={ex.id ?? idx} className="flex items-center justify-between gap-2 tabular-nums">
                                    <span className="truncate text-text">{idx + 1}. {resolved?.name ?? 'Exercício'}</span>
                                    <span className="shrink-0">{ex.targetSets}×{ex.targetReps ?? '—'} · {ex.restSeconds ?? 90}s</span>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <Button
                      tone="primary"
                      className="royal-gold w-full rounded-full"
                      disabled={
                        Boolean(activeSession) ||
                        routine.archived ||
                        routineExercises.length === 0 ||
                        startingRoutineId === routine.id
                      }
                      onClick={() => handleStartRoutine(routine.id)}
                    >
                      <Play className="h-4 w-4" aria-hidden="true" />
                      Iniciar treino
                    </Button>
                    <p className="text-center text-[11px] text-muted">
                      ← Deslize para editar ou {routine.archived ? 'restaurar' : 'arquivar'}
                    </p>
                  </Card>
                </SwipeActionRow>
              );
            })}
          </div>
        )}
      </section>

      <section className="grid gap-3" aria-labelledby="exercises-heading">
        <Card className="grid gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Dumbbell className="h-4 w-4 text-primary" aria-hidden="true" />
              <h2
                id="exercises-heading"
                className="text-[13px] font-semibold uppercase tracking-wider text-muted"
              >
                Catálogo de exercícios ({(exercises || []).filter((e) => !e.archived).length})
              </h2>
            </div>
            <Button
              tone="secondary"
              className="rounded-full px-3 text-xs"
              onClick={() => setShowExercisesCatalog((prev) => !prev)}
            >
              {showExercisesCatalog ? 'Fechar' : 'Gerenciar'}
              {showExercisesCatalog ? (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>
          </div>

          {showExercisesCatalog && (
            <div className="grid gap-4 border-t border-border pt-3">
              <form onSubmit={handleCreateExercise} className="grid gap-2">
                <Input
                  label="Novo exercício"
                  placeholder="Ex.: Supino reto (carga por lado)"
                  value={newExName}
                  onChange={(e) => setNewExName(e.target.value)}
                  required
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    label="Grupo muscular"
                    placeholder="Ex.: Peito"
                    value={newExMuscle}
                    onChange={(e) => setNewExMuscle(e.target.value)}
                  />
                  <Input
                    label="Equipamento"
                    placeholder="Ex.: Barra"
                    value={newExEquipment}
                    onChange={(e) => setNewExEquipment(e.target.value)}
                  />
                </div>
                <Button type="submit" tone="primary" className="royal-gold rounded-full">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Adicionar exercício
                </Button>
              </form>

              {archivedExercisesCount > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowArchivedExercises((prev) => !prev)}
                    className="text-xs font-medium text-primary hover:text-primary-hover px-2"
                  >
                    {showArchivedExercises
                      ? 'Ocultar arquivados'
                      : `Ver arquivados (${archivedExercisesCount})`}
                  </button>
                </div>
              )}

              {visibleExercises.length === 0 ? (
                <p className="text-sm text-muted">Nenhum exercício cadastrado.</p>
              ) : (
                <>
                <ul className="grid gap-2">
                  {visibleExercises.map((ex) => (
                    <li key={ex.id}>
                      {editingExerciseId === ex.id ? (
                        <form onSubmit={handleSaveExercise} className="grid gap-2 rounded-control border border-border bg-surface-elevated p-3">
                          <Input
                            label="Nome"
                            value={editExName}
                            onChange={(e) => setEditExName(e.target.value)}
                            required
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <Input
                              label="Grupo"
                              value={editExMuscle}
                              onChange={(e) => setEditExMuscle(e.target.value)}
                            />
                            <Input
                              label="Equipamento"
                              value={editExEquipment}
                              onChange={(e) => setEditExEquipment(e.target.value)}
                            />
                          </div>
                          <div className="flex gap-2">
                            <Button type="submit" tone="primary" className="flex-1 text-sm">
                              Salvar
                            </Button>
                            <Button
                              tone="secondary"
                              className="text-sm"
                              onClick={() => setEditingExerciseId(null)}
                            >
                              Cancelar
                            </Button>
                          </div>
                        </form>
                      ) : (
                        <div className="grid gap-2">
                          <SwipeActionRow
                            rounded="rounded-2xl"
                            actions={[
                              {
                                label: 'Editar',
                                icon: <Edit3 className="h-4 w-4" aria-hidden="true" />,
                                onClick: () => startEditExercise(ex),
                              },
                              {
                                label: ex.archived ? 'Restaurar' : 'Arquivar',
                                tone: 'secondary',
                                icon: ex.archived
                                  ? <ArchiveRestore className="h-4 w-4" aria-hidden="true" />
                                  : <Archive className="h-4 w-4" aria-hidden="true" />,
                                onClick: () => void handleToggleArchiveExercise(ex),
                              },
                              {
                                label: 'Excluir',
                                tone: 'danger',
                                icon: <Trash2 className="h-4 w-4" aria-hidden="true" />,
                                onClick: () => setConfirmDeleteExerciseId(ex.id),
                              },
                            ]}
                          >
                            <div className="rounded-2xl border border-border bg-surface-elevated px-3.5 py-2.5 pr-5">
                              <p className="font-medium text-text">
                                {ex.name}{' '}
                                {ex.archived && (
                                  <span className="text-xs text-muted">(Arquivado)</span>
                                )}
                              </p>
                              {(ex.muscleGroup || ex.equipment) && (
                                <p className="text-xs text-muted">
                                  {[ex.muscleGroup, ex.equipment].filter(Boolean).join(' · ')}
                                </p>
                              )}
                            </div>
                          </SwipeActionRow>

                          {confirmDeleteExerciseId === ex.id && (
                            <div className="flex items-center justify-between gap-2 rounded-control border border-danger/50 bg-danger/10 p-2 text-xs">
                              <span className="text-danger">Excluir definitivamente?</span>
                              <div className="flex gap-2">
                                <Button
                                  tone="danger"
                                  className="px-3 text-xs"
                                  onClick={() => handleDeleteExercise(ex.id)}
                                >
                                  Confirmar
                                </Button>
                                <Button
                                  tone="secondary"
                                  className="px-3 text-xs"
                                  onClick={() => setConfirmDeleteExerciseId(null)}
                                >
                                  Cancelar
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
                <p className="text-[11px] text-muted">← Deslize um exercício para editar, arquivar ou excluir</p>
                </>
              )}
            </div>
          )}
        </Card>
      </section>

      <section aria-label="Histórico recente">
        <ExpandableCard
          title="Histórico recente"
          subtitle={
            showHistorySkeleton
              ? 'Carregando histórico...'
              : historySessions.length === 0
                ? 'Nenhuma sessão finalizada ainda'
                : `${historySessions.length} ${historySessions.length === 1 ? 'treino registrado' : 'treinos registrados'} · toque para abrir`
          }
          badge={
            !showHistorySkeleton && historySessions.length > 0 ? (
              <span className="rounded-full border border-border/80 bg-surface-elevated px-2.5 py-0.5 text-xs font-medium text-primary tabular-nums">
                {historySessions.length}
              </span>
            ) : null
          }
        >
          {showHistorySkeleton ? (
            <CardSkeleton rows={3} label="Carregando histórico..." />
          ) : historySessions.length === 0 ? (
            <p className="text-sm text-muted">Nenhuma sessão finalizada ainda.</p>
          ) : (
            <div className="grid gap-3">
              {historySessions.map((session) => {
                const sessionSets = (setsBySession.get(session.id) || []).sort(
                  (a, b) => a.setNumber - b.setNumber,
                );
                const completedSetsCount = sessionSets.filter((s) => s.completed).length;
                const isExpanded = expandedSessionId === session.id;

                return (
                  <SwipeActionRow
                    key={session.id}
                    rounded="rounded-2xl"
                    actions={[
                      {
                        label: 'Abrir',
                        icon: <Edit3 className="h-4 w-4" aria-hidden="true" />,
                        onClick: () => navigate(`/treinos/sessao/${session.id}`),
                      },
                      {
                        label: 'Excluir',
                        tone: 'danger',
                        icon: <Trash2 className="h-4 w-4" aria-hidden="true" />,
                        onClick: () => {
                          setExpandedSessionId(session.id);
                          setConfirmDeleteSessionId(session.id);
                        },
                      },
                    ]}
                  >
                    <div className="grid gap-3 rounded-2xl border border-border bg-surface-elevated p-3.5">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.985 }}
                        aria-expanded={isExpanded}
                        onClick={() => setExpandedSessionId(isExpanded ? null : session.id)}
                        className="flex w-full items-center justify-between gap-2 text-left"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-text">
                            {formatLocalDatePtBr(session.date)} · {session.routineName}
                          </p>
                          <p className="text-xs text-muted tabular-nums">
                            {completedSetsCount}{' '}
                            {completedSetsCount === 1 ? 'série' : 'séries'} ·{' '}
                            {session.status === 'completed' ? (
                              <span className="text-success font-medium">
                                Concluído <Check className="inline h-3.5 w-3.5" aria-hidden="true" />
                              </span>
                            ) : (
                              <span className="text-danger font-medium">Cancelado</span>
                            )}
                          </p>
                        </div>
                        <motion.span
                          animate={{ rotate: isExpanded ? 180 : 0 }}
                          transition={{ duration: 0.22 }}
                          className={`shrink-0 ${isExpanded ? 'text-primary' : 'text-muted'}`}
                          aria-hidden="true"
                        >
                          <ChevronDown className="h-5 w-5" />
                        </motion.span>
                      </motion.button>

                      <AnimatePresence initial={false}>
                        {isExpanded && (
                          <motion.div
                            key="session-details"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                            className="overflow-hidden"
                          >
                            <div className="grid gap-3 border-t border-border pt-3">
                              {(session.exercises || []).length === 0 ? (
                                <p className="text-xs text-muted">Sem exercícios nesta sessão.</p>
                              ) : (
                                (session.exercises || []).map((ex) => {
                                  const exSets = sessionSets.filter(
                                    (s) => s.sessionExerciseId === ex.sessionExerciseId,
                                  );
                                  return (
                                    <div
                                      key={ex.sessionExerciseId}
                                      className="grid gap-1.5 rounded-2xl border border-border bg-surface p-3"
                                    >
                                      <p className="text-sm font-semibold text-text">{ex.name}</p>
                                      {exSets.length === 0 ? (
                                        <p className="text-xs text-muted">Nenhuma série registrada.</p>
                                      ) : (
                                        <ul className="grid gap-1 text-xs text-muted tabular-nums">
                                          {exSets.map((s) => (
                                            <li key={s.id} className="flex justify-between">
                                              <span>Série {s.setNumber}</span>
                                              <span className="text-text">
                                                {summarizeSet(s)} {s.completed ? '✓' : ''}
                                              </span>
                                            </li>
                                          ))}
                                        </ul>
                                      )}
                                    </div>
                                  );
                                })
                              )}

                              <Link
                                to={`/treinos/sessao/${session.id}`}
                                className="royal-pressable inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-border bg-surface px-3 py-2 text-xs font-semibold text-text"
                              >
                                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                                {session.status === 'completed' ? 'Ver resumo e séries' : 'Ver séries'}
                              </Link>

                              {confirmDeleteSessionId === session.id && (
                                <div className="flex items-center justify-between gap-2 rounded-control border border-danger/50 bg-danger/10 p-2 text-xs">
                                  <span className="text-danger">
                                    Excluir sessão e todas as suas séries?
                                  </span>
                                  <div className="flex gap-2">
                                    <Button
                                      tone="danger"
                                      className="px-3 text-xs"
                                      onClick={() => handleDeleteSession(session.id)}
                                    >
                                      Confirmar
                                    </Button>
                                    <Button
                                      tone="secondary"
                                      className="px-3 text-xs"
                                      onClick={() => setConfirmDeleteSessionId(null)}
                                    >
                                      Voltar
                                    </Button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                      <p className="text-[11px] text-muted">Toque para detalhes · ← Deslize para abrir ou excluir</p>
                    </div>
                  </SwipeActionRow>
                );
              })}
            </div>
          )}
        </ExpandableCard>
      </section>
    </div>
  );
}
