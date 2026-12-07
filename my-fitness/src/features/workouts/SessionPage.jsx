import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Plus,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatedProgressBar } from '../../components/ui/AnimatedProgress.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import ExpandableCard from '../../components/ui/ExpandableCard.jsx';
import Input from '../../components/ui/Input.jsx';
import { CardSkeleton } from '../../components/ui/Skeleton.jsx';
import { useToast } from '../../components/ui/toastContext.js';
import { summarizeSet, trackingFields } from './tracking.js';
import { db } from '../../db/database.js';
import { useInitialSkeleton } from '../../utils/useInitialSkeleton.js';
import RestTimerDialog from './RestTimerDialog.jsx';
import WorkoutSummaryCard from './WorkoutSummaryCard.jsx';
import { findNextIncompleteExerciseIndex, getSetProgress, parseTargetReps, readWorkoutDay, summarizeWorkout } from './workoutSummary.js';
import {
  cancelWorkoutSession,
  deleteWorkoutSet,
  finishWorkoutSession,
  formatLocalDatePtBr,
  parseDecimalInput,
  saveWorkoutSet,
} from './workoutService.js';

function SetRow({
  sessionId,
  exercise,
  setNumber,
  savedSet,
  previousLoad,
  previousReps,
  previousDurationSeconds,
  previousDistanceMeters,
  disabled,
  onError,
  onSaved,
  onRemoveExtra,
  canRemoveUnsaved,
}) {
  const fields = trackingFields(exercise.trackingMode);
  const [values, setValues] = useState(() => ({
    weightKg: String(savedSet?.weightKg ?? (savedSet ? '' : previousLoad ?? exercise.referenceWeightKg ?? '')),
    reps: String(savedSet?.reps ?? (savedSet ? '' : previousReps ?? parseTargetReps(exercise.targetReps) ?? '')),
    durationSeconds: String(savedSet?.durationSeconds ?? (savedSet ? '' : previousDurationSeconds ?? exercise.targetDurationSeconds ?? '')),
    distanceMeters: String(savedSet?.distanceMeters ?? (savedSet ? '' : previousDistanceMeters ?? exercise.targetDistanceMeters ?? '')),
  }));
  const [saving, setSaving] = useState(false);
  const isDirty = !savedSet || Object.entries(values).some(([key, value]) =>
    String(savedSet[key] ?? '') !== value.trim().replace(',', '.'),
  );
  async function handleSaveSet() {
    onError('');
    setSaving(true);
    try {
      const saved = await saveWorkoutSet({
        id: savedSet?.id,
        sessionId,
        sessionExerciseId: exercise.sessionExerciseId,
        exerciseId: exercise.exerciseId,
        setNumber,
        ...values,
        weightKg: parseDecimalInput(values.weightKg),
        completed: true,
      });
      onSaved?.(saved);
    } catch (err) {
      onError(err?.message || 'Não foi possível salvar a série.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteSet() {
    onError('');
    if (savedSet?.id) {
      try {
        await deleteWorkoutSet(savedSet.id);
      } catch (err) {
        onError(err?.message || 'Não foi possível remover a série.');
      }
    } else if (canRemoveUnsaved) {
      onRemoveExtra?.();
    }
  }

  const isSavedAndClean = Boolean(savedSet && !isDirty);

  return (
    <div
      className={`grid gap-3 rounded-2xl border p-3 transition-colors ${
        isSavedAndClean
          ? 'border-success/55 bg-surface-elevated/90'
          : 'border-border bg-surface-elevated'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs font-semibold text-text tabular-nums">
            Série {setNumber}
          </span>
          <span
            className={`text-xs font-medium ${
              isSavedAndClean ? 'text-success' : 'text-muted'
            }`}
          >
            {isSavedAndClean ? 'Concluída' : savedSet ? 'Alterada' : 'Pendente'}
          </span>
        </div>

        {(savedSet || canRemoveUnsaved) && !disabled ? (
          <Button
            tone="danger"
            className="h-11 w-11 shrink-0 rounded-full p-0"
            onClick={handleDeleteSet}
            aria-label={`Remover série ${setNumber}`}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </Button>
        ) : (
          <span className="h-11 w-11 shrink-0" aria-hidden="true" />
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {[
          ['weightKg', 'Carga (kg)', 'decimal', true],
          ['reps', 'Repetições', 'numeric', fields.reps],
          ['durationSeconds', 'Duração (s)', 'numeric', fields.duration],
          ['distanceMeters', 'Distância (m)', 'decimal', fields.distance],
        ]
          .filter(([, , , enabled]) => enabled)
          .map(([key, label, inputMode]) => (
            <Input
              key={key}
              label={label}
              inputMode={inputMode}
              disabled={disabled || saving}
              className="bg-surface tabular-nums"
              value={values[key]}
              onChange={(event) => setValues({ ...values, [key]: event.target.value })}
            />
          ))}
      </div>

      <Button
        tone={isSavedAndClean ? 'secondary' : 'primary'}
        disabled={disabled || saving}
        onClick={handleSaveSet}
        className={`w-full rounded-full px-4 text-sm ${
          isSavedAndClean ? 'border-success/60 text-success' : 'royal-gold'
        }`}
        aria-label={
          isSavedAndClean ? `Série ${setNumber} salva` : `Salvar série ${setNumber}`
        }
      >
        <Check className="h-4 w-4" aria-hidden="true" />
        {isSavedAndClean ? 'Série concluída' : savedSet ? 'Atualizar série' : 'Concluir série'}
      </Button>
    </div>
  );
}

export default function SessionPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const session = useLiveQuery(async () => (id ? (await db.workoutSessions.get(id)) ?? null : null), [id]);
  const sets = useLiveQuery(
    () => (id ? db.workoutSets.where('sessionId').equals(id).toArray() : []),
    [id],
  );
  const daySummary = useLiveQuery(() => session?.status === 'completed' ? readWorkoutDay(session.date) : null, [session?.date, session?.status]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [extraRowsByExercise, setExtraRowsByExercise] = useState({});
  const [editingSetId, setEditingSetId] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [statusFeedback, setStatusFeedback] = useState('');
  const [restTrigger, setRestTrigger] = useState(null);
  const [showRestModal, setShowRestModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null); // 'finish' | 'cancel' | null
  const [submitting, setSubmitting] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const { showToast, showSuccess } = useToast();
  const showSkeleton = useInitialSkeleton(session !== undefined);
  const summaryRef = useRef(null);
  const focusSummary = useRef(false);
  const isCompleted = session?.status === 'completed';
  const setsLoaded = sets !== undefined;

  useEffect(() => {
    if (!isCompleted || !setsLoaded || !focusSummary.current) return;
    summaryRef.current?.focus();
    focusSummary.current = false;
  }, [isCompleted, setsLoaded]);

  if (showSkeleton) {
    return (
      <div className="grid gap-4">
        <Link
          to="/treinos"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar para Treinos
        </Link>
        <CardSkeleton rows={4} label="Carregando sessão..." />
      </div>
    );
  }

  if (session === null) {
    return (
      <div className="grid gap-4">
        <Link
          to="/treinos"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar para Treinos
        </Link>
        <Card>
          <p className="text-sm text-muted">Sessão não encontrada.</p>
        </Card>
      </div>
    );
  }

  const exercises = session.exercises || [];
  const safeIndex = Math.min(currentIndex, Math.max(0, exercises.length - 1));
  const currentExercise = exercises[safeIndex];
  const isActive = session.status === 'active';
  const isCancelled = session.status === 'cancelled';

  const exerciseSets = (sets || [])
    .filter((s) => currentExercise && s.sessionExerciseId === currentExercise.sessionExerciseId)
    .sort((a, b) => a.setNumber - b.setNumber);

  const plannedSets = currentExercise?.targetSets || 1;
  const exerciseId = currentExercise?.sessionExerciseId;
  const progress = getSetProgress(plannedSets, exerciseSets, extraRowsByExercise[exerciseId]);
  const completedSets = exerciseSets.filter((set) => set.completed);
  const totalPlannedSets = exercises.reduce(
    (sum, ex) => sum + Math.max(ex.targetSets || 1, extraRowsByExercise[ex.sessionExerciseId] || 0),
    0,
  );
  const totalCompletedSets = (sets || []).filter((s) => s.completed).length;
  const workoutPercent = totalPlannedSets > 0
    ? Math.min(100, Math.round((totalCompletedSets / totalPlannedSets) * 100))
    : 0;
  const editingSet = completedSets.find((set) => set.id === editingSetId);
  const setNumber = editingSet?.setNumber ?? (isActive ? progress.next : null);
  const savedSet = setNumber === null ? undefined : progress.byNumber.get(setNumber);

  function handleAddSetRow() {
    if (!currentExercise) return;
    setExtraRowsByExercise((prev) => ({
      ...prev,
      [exerciseId]: progress.limit + 1,
    }));
    setEditingSetId('');
  }

  function handleRemoveExtraRow() {
    if (!currentExercise) return;
    setExtraRowsByExercise((prev) => ({
      ...prev,
      [exerciseId]: Math.max(plannedSets, progress.limit - 1),
    }));
  }

  async function handleFinishSession() {
    setErrorMessage('');
    setSubmitting(true);
    focusSummary.current = true;
    try {
      await finishWorkoutSession(session.id);
      setConfirmAction(null);
      setShowRestModal(false);
      setStatusFeedback('Treino concluído. Confira o resumo da sessão.');
      showSuccess({ title: 'Treino concluído!', subtitle: `${session.routineName} salvo no histórico` });
    } catch (err) {
      focusSummary.current = false;
      setErrorMessage(err?.message || 'Não foi possível finalizar a sessão.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancelSession() {
    setErrorMessage('');
    setSubmitting(true);
    try {
      await cancelWorkoutSession(session.id);
      navigate('/treinos');
    } catch (err) {
      setErrorMessage(err?.message || 'Não foi possível cancelar a sessão.');
      setSubmitting(false);
    }
  }

  async function handleExportPdf() {
    setErrorMessage('');
    setStatusFeedback('');
    setExportingPdf(true);
    try {
      const { exportWorkoutSessionPdf } = await import('./workoutPdf.js');
      await exportWorkoutSessionPdf({ session, sets: sets || [] });
      setStatusFeedback('PDF gerado localmente. Guarde o arquivo em um local privado.');
    } catch (err) {
      setErrorMessage(err?.message || 'Não foi possível exportar o PDF.');
    } finally {
      setExportingPdf(false);
    }
  }

  return (
    <div className="grid gap-4">
      <header className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            to="/treinos"
            aria-label="Voltar para Treinos"
            className="royal-button-glass inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-text"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-semibold tracking-tight">
              {session.routineName}
            </h1>
            <p className="text-xs text-muted tabular-nums">
              {formatLocalDatePtBr(session.date)}
            </p>
          </div>
        </div>

        <span
          className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${
            isActive
              ? 'border-primary/40 bg-primary/15 text-primary'
              : session.status === 'completed'
                ? 'border-success/40 bg-success/15 text-success'
                : 'border-danger/40 bg-danger/15 text-danger'
          }`}
        >
          {isActive
            ? '● Em andamento'
            : session.status === 'completed'
              ? '✓ Concluído'
              : 'Cancelado'}
        </span>
      </header>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-2xl border border-danger/60 bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {errorMessage}
        </div>
      )}

      {statusFeedback && (
        <div
          role="status"
          className="rounded-2xl border border-success/50 bg-success/10 px-3 py-2 text-xs text-success"
        >
          {statusFeedback}
        </div>
      )}

      {isCompleted && sets && (
        <div ref={summaryRef} tabIndex={-1} className="grid gap-3" aria-label="Resumo do treino concluído">
          <WorkoutSummaryCard
            title="Resumo do treino"
            summary={summarizeWorkout([session], sets)}
            onExportPdf={handleExportPdf}
            exportingPdf={exportingPdf}
          />
          {daySummary?.sessionCount > 1 && <WorkoutSummaryCard title={`Resumo do dia · ${daySummary.sessionCount} treinos`} summary={daySummary} />}
        </div>
      )}

      {exercises.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">
            Esta sessão não possui exercícios no snapshot da ficha.
          </p>
        </Card>
      ) : (
        <>
          <div className="royal-card grid gap-2 rounded-card px-4 py-3">
            <div className="flex items-center justify-between gap-2 text-xs font-medium tabular-nums">
              <span className="text-muted">Progresso do treino</span>
              <span className={workoutPercent >= 100 ? 'font-semibold text-success' : 'font-semibold text-primary'}>
                {totalCompletedSets}/{totalPlannedSets} séries · {workoutPercent}%
              </span>
            </div>
            <AnimatedProgressBar
              value={totalCompletedSets}
              max={Math.max(1, totalPlannedSets)}
              tone={workoutPercent >= 100 ? 'success' : 'primary'}
              heightClass="h-2"
              label="Progresso geral do treino"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Exercícios da sessão">
            {exercises.map((ex, idx) => {
              const exCompletedCount = (sets || []).filter(
                (s) => s.sessionExerciseId === ex.sessionExerciseId && s.completed,
              ).length;
              const selected = idx === safeIndex;
              return (
                <button
                  key={ex.sessionExerciseId}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setCurrentIndex(idx);
                    setEditingSetId('');
                    setStatusFeedback('');
                  }}
                  className={`royal-choice shrink-0 rounded-full border px-3.5 text-xs font-semibold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                    selected
                      ? 'border-primary bg-primary/20 text-text'
                      : 'border-border bg-surface text-muted hover:text-text'
                  }`}
                  style={
                    selected
                      ? {
                          backgroundImage:
                            'linear-gradient(180deg, color-mix(in srgb, var(--color-ambient-purple, #5F308B) 55%, transparent), color-mix(in srgb, var(--color-primary, #E7C77D) 22%, transparent))',
                        }
                      : undefined
                  }
                >
                  {idx + 1}. {ex.name} ({exCompletedCount}/{ex.targetSets})
                </button>
              );
            })}
          </div>

          {currentExercise && (
            <Card className="grid gap-4">
              <div className="grid gap-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary tabular-nums">
                  Exercício {safeIndex + 1} de {exercises.length}
                </p>
                <h2 className="text-xl font-semibold text-text">{currentExercise.name}</h2>
                <p className="text-sm text-muted tabular-nums">
                  Meta: {currentExercise.targetSets} séries · {summarizeSet({ reps: currentExercise.targetReps, durationSeconds: currentExercise.targetDurationSeconds, distanceMeters: currentExercise.targetDistanceMeters, weightKg: currentExercise.referenceWeightKg })}
                </p>
              </div>

              <div className="grid gap-1.5">
                <div className="flex items-center justify-between gap-2 text-sm tabular-nums">
                  <p className="font-semibold text-primary" aria-live="polite">{progress.completed}/{progress.limit} séries concluídas</p>
                  <span className={`text-xs font-semibold ${progress.completed >= progress.limit ? 'text-success' : 'text-muted'}`}>
                    {Math.min(100, Math.round((progress.completed / Math.max(1, progress.limit)) * 100))}%
                  </span>
                </div>
                <AnimatedProgressBar
                  value={progress.completed}
                  max={Math.max(1, progress.limit)}
                  tone={progress.completed >= progress.limit ? 'success' : 'primary'}
                  heightClass="h-1.5"
                  label={`Progresso de séries em ${currentExercise.name}`}
                />
              </div>
              {sets && setNumber !== null && (
                <SetRow
                  key={`${exerciseId}-${setNumber}`}
                  sessionId={session.id}
                  exercise={currentExercise}
                  setNumber={setNumber}
                  savedSet={savedSet}
                  previousLoad={progress.previousLoad}
                  previousReps={progress.previousReps}
                  previousDurationSeconds={progress.previousDurationSeconds}
                  previousDistanceMeters={progress.previousDistanceMeters}
                  disabled={isCancelled || submitting}
                  canRemoveUnsaved={!savedSet && setNumber > plannedSets}
                  onRemoveExtra={handleRemoveExtraRow}
                  onError={setErrorMessage}
                  onSaved={(persistedSet) => {
                    const wasEditingCompleted = Boolean(editingSet);
                    setEditingSetId('');
                    if (!isActive || wasEditingCompleted) {
                      setStatusFeedback(`Série ${setNumber} salva no dispositivo ✓`);
                      return;
                    }
                    const syntheticSet = persistedSet ?? {
                      id: savedSet?.id ?? `temp-${exerciseId}-${setNumber}`,
                      sessionId: session.id,
                      sessionExerciseId: exerciseId,
                      exerciseId: currentExercise.exerciseId,
                      setNumber,
                      completed: true,
                    };
                    const nextSets = [
                      ...(sets || []).filter(
                        (s) => !(s.sessionExerciseId === exerciseId && s.setNumber === setNumber),
                      ),
                      syntheticSet,
                    ];
                    const nextExerciseIdx = findNextIncompleteExerciseIndex(
                      exercises,
                      nextSets,
                      safeIndex,
                      extraRowsByExercise,
                    );
                    if (nextExerciseIdx === null) {
                      setStatusFeedback(`Série ${setNumber} salva no dispositivo ✓`);
                      const restSecs = currentExercise.restSeconds ?? 90;
                      setRestTrigger((prev) => ({ id: (prev?.id ?? 0) + 1, seconds: restSecs, exerciseName: currentExercise.name }));
                      setShowRestModal(true);
                      showSuccess({ title: `Série ${setNumber} concluída!`, subtitle: currentExercise.name });
                    } else if (nextExerciseIdx >= 0) {
                      setCurrentIndex(nextExerciseIdx);
                      const restSecs = currentExercise.restSeconds ?? 90;
                      setRestTrigger((prev) => ({ id: (prev?.id ?? 0) + 1, seconds: restSecs, exerciseName: currentExercise.name }));
                      setShowRestModal(true);
                      setStatusFeedback(
                        `${currentExercise.name} concluído ✓ Próximo: ${exercises[nextExerciseIdx].name}`,
                      );
                      showSuccess({ title: `${currentExercise.name} concluído!`, subtitle: `Próximo: ${exercises[nextExerciseIdx].name}` });
                    } else {
                      setShowRestModal(false);
                      setConfirmAction('finish');
                      setStatusFeedback(
                        'Todos os exercícios concluídos ✓ Confirme abaixo para finalizar o treino.',
                      );
                      showSuccess({ title: 'Todos os exercícios concluídos!', subtitle: 'Você já pode finalizar o treino' });
                      showToast({ message: 'Treino pronto para finalizar!', tone: 'success' });
                    }
                  }}
                />
              )}
              {completedSets.length > 0 && (
                <label className="grid gap-1 text-sm text-muted">
                  {isCancelled ? 'Séries registradas' : 'Rever série concluída'}
                  <select className="rounded-control border border-control-edge bg-surface-elevated px-3 text-text" value={editingSet?.id ?? ''} onChange={(event) => setEditingSetId(event.target.value)}>
                    <option value="">{progress.next && isActive ? 'Continuar próxima série' : 'Escolher série'}</option>
                    {completedSets.map((set) => <option key={set.id} value={set.id}>Série {set.setNumber} · {summarizeSet(set)}</option>)}
                  </select>
                </label>
              )}
              {isActive && progress.next === null && (
                <Button tone="secondary" className="rounded-full" onClick={handleAddSetRow}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Adicionar série
                </Button>
              )}
            </Card>
          )}

          {exercises.length > 1 && (
            <div className="grid grid-cols-2 gap-2">
              <Button
                tone="secondary"
                className="rounded-full"
                disabled={safeIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Anterior
              </Button>
              <Button
                tone="secondary"
                className="rounded-full"
                disabled={safeIndex >= exercises.length - 1}
                onClick={() => setCurrentIndex((i) => Math.min(exercises.length - 1, i + 1))}
              >
                Próximo
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          )}
        </>
      )}

      {exercises.length > 0 && (
        <ExpandableCard
          title="Visão geral do treino"
          subtitle={`${exercises.length} ${exercises.length === 1 ? 'exercício' : 'exercícios'} na sessão`}
        >
          <ul className="grid gap-1.5 text-xs">
            {exercises.map((ex, idx) => {
              const done = (sets || []).filter((s) => s.sessionExerciseId === ex.sessionExerciseId && s.completed).length;
              return (
                <li key={ex.sessionExerciseId}>
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentIndex(idx);
                      setEditingSetId('');
                    }}
                    className={`grid w-full gap-1.5 rounded-xl px-2.5 py-2 text-left transition-colors ${
                      idx === safeIndex ? 'bg-primary/15 text-text' : 'text-muted hover:bg-surface-elevated hover:text-text'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="truncate font-medium">{idx + 1}. {ex.name}</span>
                      <span className={`shrink-0 tabular-nums ${done >= ex.targetSets ? 'font-semibold text-success' : ''}`}>
                        {done}/{ex.targetSets} {done >= ex.targetSets ? '✓' : ''}
                      </span>
                    </div>
                    <AnimatedProgressBar
                      value={done}
                      max={Math.max(1, ex.targetSets || 1)}
                      tone={done >= (ex.targetSets || 1) ? 'success' : 'primary'}
                      heightClass="h-1"
                      showGlow={false}
                      label={`Progresso de ${ex.name}`}
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        </ExpandableCard>
      )}

      {isActive && (
        <>
          <RestTimerDialog
            open={showRestModal}
            timerKey={restTrigger?.id ?? 'idle'}
            sessionId={session.id}
            defaultSeconds={restTrigger?.seconds ?? currentExercise?.restSeconds ?? 90}
            autoStartSeconds={restTrigger?.seconds ?? null}
            exerciseName={restTrigger?.exerciseName ?? currentExercise?.name}
            onClose={() => setShowRestModal(false)}
          />

          <Card className="grid gap-3">
            {confirmAction === 'finish' ? (
              <div className="grid gap-2">
                <p className="text-sm font-medium text-text">
                  Confirmar finalização do treino? O registro ficará salvo no histórico.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    tone="primary"
                    className="royal-gold rounded-full"
                    disabled={submitting}
                    onClick={handleFinishSession}
                  >
                    Confirmar
                  </Button>
                  <Button
                    tone="secondary"
                    className="rounded-full"
                    disabled={submitting}
                    onClick={() => setConfirmAction(null)}
                  >
                    Voltar
                  </Button>
                </div>
              </div>
            ) : confirmAction === 'cancel' ? (
              <div className="grid gap-2">
                <p className="text-sm font-medium text-danger">
                  Confirmar cancelamento da sessão? Ela será marcada como cancelada.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    tone="danger"
                    className="rounded-full"
                    disabled={submitting}
                    onClick={handleCancelSession}
                  >
                    Cancelar sessão
                  </Button>
                  <Button
                    tone="secondary"
                    className="rounded-full"
                    disabled={submitting}
                    onClick={() => setConfirmAction(null)}
                  >
                    Voltar
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <Button
                  tone="primary"
                  className="royal-gold rounded-full"
                  onClick={() => setConfirmAction('finish')}
                >
                  Finalizar treino
                </Button>
                <Button
                  tone="danger"
                  className="rounded-full"
                  onClick={() => setConfirmAction('cancel')}
                >
                  Cancelar sessão
                </Button>
              </>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
