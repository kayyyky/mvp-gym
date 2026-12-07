import { useLiveQuery } from 'dexie-react-hooks';
import { AnimatePresence, motion } from 'motion/react';
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  Plus,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import Input from '../../components/ui/Input.jsx';
import { CardSkeleton } from '../../components/ui/Skeleton.jsx';
import SwipeActionRow from '../../components/ui/SwipeActionRow.jsx';
import { useToast } from '../../components/ui/toastContext.js';
import { db } from '../../db/database.js';
import { useInitialSkeleton } from '../../utils/useInitialSkeleton.js';
import ExercisePicker from './ExercisePicker.jsx';
import { getCatalogExercise } from './exerciseCatalog.js';
import { TRACKING_MODES, trackingFields } from './tracking.js';
import {
  createExercise,
  createRoutine,
  deleteRoutine,
  parseDecimalInput,
  setRoutineArchived,
  updateRoutine,
  WEEK_DAYS,
} from './workoutService.js';

function mapRoutineExercisesToForm(exercises = []) {
  return exercises.map((item) => ({
    id: item.id || crypto.randomUUID(),
    exerciseId: item.exerciseId,
    targetSets: String(item.targetSets ?? 3),
    targetReps: String(item.targetReps ?? '10'),
    trackingMode: item.trackingMode ?? 'reps-load',
    targetDurationSeconds: String(item.targetDurationSeconds ?? ''),
    targetDistanceMeters: String(item.targetDistanceMeters ?? ''),
    referenceWeightKg:
      item.referenceWeightKg === null || item.referenceWeightKg === undefined
        ? ''
        : String(item.referenceWeightKg),
    restSeconds:
      item.restSeconds === null || item.restSeconds === undefined
        ? ''
        : String(item.restSeconds),
  }));
}

function RoutineForm({ isNew, routineId, existingRoutine, allExercises, weekday }) {
  const navigate = useNavigate();

  const [name, setName] = useState(() => (isNew ? '' : existingRoutine?.name || ''));
  const [weekdays, setWeekdays] = useState(() =>
    isNew ? (weekday ? [weekday % 7] : []) : existingRoutine?.weekdays || [],
  );
  const [items, setItems] = useState(() =>
    isNew ? [] : mapRoutineExercisesToForm(existingRoutine?.exercises || []),
  );
  const [showPicker, setShowPicker] = useState(false);
  const [showQuickCreate, setShowQuickCreate] = useState(false);
  const [quickExName, setQuickExName] = useState('');
  const [quickExMuscle, setQuickExMuscle] = useState('');
  const [quickExEquipment, setQuickExEquipment] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [expandedItemId, setExpandedItemId] = useState(() => (isNew ? null : existingRoutine?.exercises?.[0]?.id ?? null));
  const { showToast } = useToast();

  const exerciseMap = new Map();
  for (const ex of allExercises || []) {
    exerciseMap.set(ex.id, ex);
  }
  function toggleWeekday(dayValue) {
    setWeekdays((prev) =>
      prev.includes(dayValue)
        ? prev.filter((d) => d !== dayValue)
        : [...prev, dayValue].sort((a, b) => a - b),
    );
  }

  function addExercises(ids) {
    const added = ids.map((exerciseId) => {
      const exercise = getCatalogExercise(exerciseId)
      return {
        id: crypto.randomUUID(), exerciseId, targetSets: '3', targetReps: '10',
        trackingMode: exercise?.categoryId === 'cardio' ? 'duration' : 'reps-load',
        targetDurationSeconds: '', targetDistanceMeters: '', referenceWeightKg: '', restSeconds: '90',
      }
    })
    setItems((previous) => [...previous, ...added])
    if (added.length > 0) setExpandedItemId(added[0].id)
    setShowPicker(false)
  }
  function updateItem(itemId, field, value) {
    setItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, [field]: value } : item)),
    );
  }

  function removeItem(itemId) {
    const removedIndex = items.findIndex((item) => item.id === itemId);
    const removedItem = items[removedIndex];
    if (!removedItem) return;
    const removedName = getCatalogExercise(removedItem.exerciseId)?.name ?? exerciseMap.get(removedItem.exerciseId)?.name ?? 'Exercício';
    setItems((prev) => prev.filter((item) => item.id !== itemId));
    showToast({
      message: `"${removedName}" removido da ficha.`,
      onUndo: () => {
        setItems((prev) => {
          if (prev.some((i) => i.id === removedItem.id)) return prev;
          const next = [...prev];
          next.splice(Math.min(removedIndex, next.length), 0, removedItem);
          return next;
        });
      },
    });
  }

  function moveItem(index, direction) {
    setItems((prev) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(targetIndex, 0, moved);
      return copy;
    });
  }

  async function handleQuickCreateExercise(event) {
    event.preventDefault();
    setErrorMessage('');
    try {
      const created = await createExercise({
        name: quickExName,
        muscleGroup: quickExMuscle,
        equipment: quickExEquipment,
      });
      addExercises([created.id]);
      setQuickExName('');
      setQuickExMuscle('');
      setQuickExEquipment('');
      setShowQuickCreate(false);
    } catch (err) {
      setErrorMessage(err?.message || 'Não foi possível criar o exercício.');
    }
  }

  async function handleSave(event) {
    event.preventDefault();
    if (showPicker || saving) return;
    setErrorMessage('');
    setSaving(true);
    try {
      const payload = {
        name,
        weekdays,
        weekday,
        exercises: items.map((item) => ({
          id: item.id,
          exerciseId: item.exerciseId,
          targetSets: Number(item.targetSets),
          targetReps: item.targetReps,
          trackingMode: item.trackingMode,
          targetDurationSeconds: item.targetDurationSeconds,
          targetDistanceMeters: item.targetDistanceMeters,
          referenceWeightKg: parseDecimalInput(item.referenceWeightKg),
          restSeconds: item.restSeconds === '' ? null : Number(item.restSeconds),
        })),
      };

      const routine = isNew ? await createRoutine(payload) : await updateRoutine(routineId, payload);
      navigate(routine.weekday ? `/treinos?dia=${routine.weekday}` : '/treinos');
    } catch (err) {
      setErrorMessage(err?.message || 'Não foi possível salvar a ficha.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleArchive() {
    if (!existingRoutine) return;
    setErrorMessage('');
    try {
      await setRoutineArchived(existingRoutine.id, !existingRoutine.archived);
      navigate('/treinos');
    } catch (err) {
      setErrorMessage(err?.message || 'Não foi possível arquivar a ficha.');
    }
  }

  async function handleDelete() {
    if (!existingRoutine) return;
    setErrorMessage('');
    try {
      await deleteRoutine(existingRoutine.id);
      navigate('/treinos');
    } catch (err) {
      setErrorMessage(err?.message || 'Não foi possível excluir a ficha.');
      setConfirmDelete(false);
    }
  }

  return (
    <div className="grid gap-4">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Link
            to="/treinos"
            aria-label="Voltar para Treinos"
            className="royal-glass inline-flex h-11 w-11 items-center justify-center rounded-full text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight">
            {weekday ? WEEK_DAYS[weekday - 1] : isNew ? 'Nova ficha' : 'Editar ficha'}
          </h1>
        </div>
        <Button
          type="submit"
          form="routine-form"
          tone="primary"
          className="royal-gold rounded-full"
          disabled={saving || showPicker}
        >
          {saving ? 'Salvando...' : 'Salvar treino'}
        </Button>
      </header>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-2xl border border-danger/60 bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {errorMessage}
        </div>
      )}

      <form id="routine-form" onSubmit={handleSave} className="grid gap-4">
        <Card className="grid gap-4">
          <Input
            label={weekday ? 'Nome da ficha (opcional)' : 'Nome da ficha'}
            placeholder="Ex.: Push, Pull, Legs..."
            value={name}
            onChange={(e) => setName(e.target.value)}
            required={!weekday}
          />
          <div className="grid gap-2">
            <span className="text-sm font-medium text-text">Usar esta ficha nos dias</span>
            <div role="group" aria-label="Dias da ficha" className="grid grid-cols-7 gap-1.5">
              {WEEK_DAYS.map((day, index) => {
                const value = (index + 1) % 7;
                const active = weekdays.includes(value);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={active}
                    aria-label={`${day}${active ? ': incluído na ficha' : ': não selecionado'}`}
                    disabled={Boolean(weekday && active && weekdays.length === 1)}
                    onClick={() => toggleWeekday(value)}
                    className={`royal-choice flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-full border text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60 ${
                      active
                        ? 'border-primary bg-primary/20 text-text'
                        : 'border-border bg-surface-elevated text-muted hover:text-text'
                    }`}
                    style={
                      active
                        ? {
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
                        active ? 'bg-primary' : 'border border-muted/50'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        <section className="grid gap-3" aria-labelledby="routine-exercises-heading">
          <div className="flex items-center justify-between gap-2">
            <h2
              id="routine-exercises-heading"
              className="text-[13px] font-semibold uppercase tracking-wider text-muted tabular-nums"
            >
              Exercícios ({items.length})
            </h2>
            <Button
              tone="secondary"
              className="rounded-full px-3 text-xs"
              onClick={() => setShowQuickCreate((prev) => !prev)}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Novo exercício
            </Button>
          </div>

          <Card className="grid gap-3">
            <Button
              className="royal-gold rounded-full"
              aria-haspopup="dialog"
              aria-expanded={showPicker}
              onClick={() => setShowPicker(true)}
            >
              <Plus className="h-4 w-4" aria-hidden="true" /> Adicionar exercício
            </Button>
            {showPicker && (
              <ExercisePicker
                open
                custom={allExercises || []}
                items={items}
                onConfirm={addExercises}
                onCancel={() => setShowPicker(false)}
              />
            )}
            {showQuickCreate && (
              <div className="grid gap-2 border-t border-border pt-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Cadastrar e incluir exercício
                </p>
                <Input
                  label="Nome do exercício"
                  placeholder="Ex.: Supino reto"
                  value={quickExName}
                  onChange={(e) => setQuickExName(e.target.value)}
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    label="Grupo muscular"
                    placeholder="Peito"
                    value={quickExMuscle}
                    onChange={(e) => setQuickExMuscle(e.target.value)}
                  />
                  <Input
                    label="Equipamento"
                    placeholder="Barra"
                    value={quickExEquipment}
                    onChange={(e) => setQuickExEquipment(e.target.value)}
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    tone="primary"
                    className="royal-gold flex-1 rounded-full text-sm"
                    onClick={handleQuickCreateExercise}
                  >
                    Criar e adicionar
                  </Button>
                  <Button
                    tone="secondary"
                    className="rounded-full text-sm"
                    onClick={() => setShowQuickCreate(false)}
                  >
                    Cancelar
                  </Button>
                </div>
              </div>
            )}
          </Card>

          {items.length === 0 ? (
            <Card>
              <p className="text-sm text-muted">
                Nenhum exercício adicionado à ficha ainda. Selecione um acima ou crie um novo.
              </p>
            </Card>
          ) : (
            <div className="grid gap-3">
              {items.map((item, index) => {
                const catalogEx = getCatalogExercise(item.exerciseId) ?? exerciseMap.get(item.exerciseId);
                const fields = trackingFields(item.trackingMode);
                const isItemExpanded = expandedItemId === item.id;
                return (
                  <SwipeActionRow
                    key={item.id}
                    actions={[
                      {
                        label: 'Excluir',
                        tone: 'danger',
                        icon: <Trash2 className="h-4 w-4" aria-hidden="true" />,
                        onClick: () => removeItem(item.id),
                      },
                    ]}
                  >
                  <Card className="grid gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.985 }}
                        aria-expanded={isItemExpanded}
                        onClick={() => setExpandedItemId(isItemExpanded ? null : item.id)}
                        className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                      >
                        <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-primary/40 bg-primary/15 text-xs font-semibold text-primary tabular-nums">
                          {index + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-text">
                            {catalogEx?.name || 'Exercício'}
                          </p>
                          <p className="text-xs text-muted tabular-nums">
                            {item.targetSets}×{item.targetReps || '—'} · {item.restSeconds || '90'}s
                            {catalogEx?.muscleGroup ? ` · ${catalogEx.muscleGroup}` : ''}
                          </p>
                          {catalogEx?.archived && (
                            <span className="text-xs text-warning">Arquivado no catálogo</span>
                          )}
                        </div>
                        <motion.span
                          animate={{ rotate: isItemExpanded ? 180 : 0 }}
                          transition={{ duration: 0.22 }}
                          className={`mt-1 shrink-0 ${isItemExpanded ? 'text-primary' : 'text-muted'}`}
                          aria-hidden="true"
                        >
                          <ChevronDown className="h-4 w-4" />
                        </motion.span>
                      </motion.button>
                      <div className="flex gap-1">
                        <Button
                          tone="secondary"
                          className="rounded-full px-2.5"
                          disabled={index === 0}
                          onClick={() => moveItem(index, -1)}
                          aria-label="Mover para cima"
                        >
                          <ArrowUp className="h-4 w-4" aria-hidden="true" />
                        </Button>
                        <Button
                          tone="secondary"
                          className="rounded-full px-2.5"
                          disabled={index === items.length - 1}
                          onClick={() => moveItem(index, 1)}
                          aria-label="Mover para baixo"
                        >
                          <ArrowDown className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>

                    <AnimatePresence initial={false}>
                      {isItemExpanded && (
                        <motion.div
                          key="item-fields"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-3">
                            <Input
                              label="Séries"
                              inputMode="numeric"
                              className="tabular-nums"
                              value={item.targetSets}
                              onChange={(e) => updateItem(item.id, 'targetSets', e.target.value)}
                              required
                            />
                            <label className="col-span-2 grid gap-1 text-sm font-medium">
                              Modo de registro
                              <select
                                className="min-h-[44px] rounded-[16px] border border-border bg-surface-elevated px-3 text-base text-text focus-visible:outline-2 focus-visible:outline-primary"
                                value={item.trackingMode}
                                onChange={(event) => updateItem(item.id, 'trackingMode', event.target.value)}
                              >
                                {Object.entries(TRACKING_MODES).map(([value, label]) => (
                                  <option key={value} value={value}>
                                    {label}
                                  </option>
                                ))}
                              </select>
                            </label>
                            {fields.reps && (
                              <Input
                                label="Reps (meta)"
                                placeholder="Ex.: 8-10"
                                className="tabular-nums"
                                value={item.targetReps}
                                onChange={(event) => updateItem(item.id, 'targetReps', event.target.value)}
                                required
                              />
                            )}
                            {fields.duration && (
                              <Input
                                label="Duração (s)"
                                inputMode="numeric"
                                className="tabular-nums"
                                value={item.targetDurationSeconds}
                                onChange={(event) =>
                                  updateItem(item.id, 'targetDurationSeconds', event.target.value)
                                }
                                required
                              />
                            )}
                            {fields.distance && (
                              <Input
                                label="Distância (m)"
                                inputMode="decimal"
                                className="tabular-nums"
                                value={item.targetDistanceMeters}
                                onChange={(event) =>
                                  updateItem(item.id, 'targetDistanceMeters', event.target.value)
                                }
                                required
                              />
                            )}
                            <Input
                              label="Carga ref (kg)"
                              inputMode="decimal"
                              placeholder="Opcional (0 = corporal)"
                              className="tabular-nums"
                              value={item.referenceWeightKg}
                              onChange={(e) =>
                                updateItem(item.id, 'referenceWeightKg', e.target.value)
                              }
                            />
                            <Input
                              label="Descanso (s)"
                              inputMode="numeric"
                              placeholder="Ex.: 90"
                              className="tabular-nums"
                              value={item.restSeconds}
                              onChange={(e) => updateItem(item.id, 'restSeconds', e.target.value)}
                            />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                    <p className="text-[11px] text-muted">Toque para editar · ← Deslize para excluir</p>
                  </Card>
                  </SwipeActionRow>
                );
              })}
            </div>
          )}
        </section>
      </form>

      {!isNew && existingRoutine && (
        <Card className="grid gap-3">
          <div className="flex flex-wrap gap-2">
            <Button tone="secondary" className="flex-1 rounded-full" onClick={handleToggleArchive}>
              {existingRoutine.archived ? (
                <>
                  <ArchiveRestore className="h-4 w-4" aria-hidden="true" />
                  Restaurar ficha
                </>
              ) : (
                <>
                  <Archive className="h-4 w-4" aria-hidden="true" />
                  Arquivar ficha
                </>
              )}
            </Button>
            <Button tone="danger" className="rounded-full" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Excluir
            </Button>
          </div>

          {confirmDelete && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-danger/50 bg-danger/10 p-2.5 text-xs">
              <span className="text-danger">Excluir esta ficha definitivamente?</span>
              <div className="flex gap-2">
                <Button tone="danger" className="rounded-full px-3 text-xs" onClick={handleDelete}>
                  Confirmar
                </Button>
                <Button
                  tone="secondary"
                  className="rounded-full px-3 text-xs"
                  onClick={() => setConfirmDelete(false)}
                >
                  Voltar
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

export default function RoutinePage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const day = Number(params.get('dia'));
  const isNew = !id || id === 'novo' || id === 'nova';

  const existingRoutine = useLiveQuery(
    async () => (isNew ? null : (await db.routines.get(id)) ?? null),
    [id, isNew],
  );
  const weeklyDay = isNew && Number.isInteger(day) && day >= 1 && day <= 7 ? day : existingRoutine?.weekday;
  const allExercises = useLiveQuery(() => db.exercises.toArray(), []);
  const showSkeleton = useInitialSkeleton(isNew || existingRoutine !== undefined);

  if (!isNew && showSkeleton) {
    return (
      <div className="grid gap-4">
        <Link
          to="/treinos"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar para Treinos
        </Link>
        <CardSkeleton rows={4} label="Carregando ficha..." />
      </div>
    );
  }

  if (!isNew && existingRoutine === null) {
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
          <p className="text-sm text-muted">Ficha não encontrada.</p>
        </Card>
      </div>
    );
  }

  return (
    <RoutineForm
      key={isNew ? (weeklyDay ?? 'novo') : existingRoutine.id}
      isNew={isNew}
      routineId={id}
      existingRoutine={existingRoutine}
      allExercises={allExercises}
      weekday={weeklyDay}
    />
  );
}
