import { Check, ChevronLeft, Layers } from 'lucide-react';
import { useState } from 'react';
import BottomSheet from '../../components/ui/BottomSheet.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import { categories, findExercises } from './exerciseCatalog.js';

const baseUrl = import.meta.env.BASE_URL;

// Mapeia as 21 categorias musculares com suas miniaturas anatômicas em public/assets/muscles/
const CATEGORY_THUMBNAILS = {
  peito: 'musculo-peito.jpg',
  costas: 'musculo-costas.jpg',
  ombro: 'musculo-ombros.jpg',
  trapezio: 'musculo-trapezio.jpg',
  biceps: 'musculo-biceps.jpg',
  triceps: 'musculo-triceps.jpg',
  antebraco: 'musculo-antebraco.jpg',
  quadriceps: 'musculo-quadriceps.jpg',
  'posterior-coxa': 'musculo-posterior-coxa.jpg',
  gluteos: 'musculo-gluteos.jpg',
  abdutores: 'musculo-abdutores.jpg',
  adutores: 'musculo-adutores.jpg',
  panturrilha: 'musculo-panturrilhas.jpg',
  abdomen: 'musculo-abdomen.jpg',
  lombar: 'musculo-lombar.jpg',
  'corpo-inteiro': 'musculo-corpo-inteiro.jpg',
  'manguito-rotador': 'musculo-manguito-rotador.jpg',
  escapula: 'musculo-escapula.jpg',
  'flexores-quadril': 'musculo-flexores-quadril.jpg',
  tornozelo: 'musculo-tornozelo-perna-inferior.jpg',
  pescoco: 'musculo-pescoco.jpg',
};

export default function ExercisePicker({
  open = true,
  custom = [],
  items = [],
  onConfirm,
  onCancel,
}) {
  const [category, setCategory] = useState('');
  const [viewingAll, setViewingAll] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState([]);
  const [confirmedDuplicates, setConfirmedDuplicates] = useState(false);

  const activeCustomCount = custom.filter(({ archived }) => !archived).length;
  const totalCatalogCount =
    categories.reduce((sum, item) => sum + item.count, 0) + activeCustomCount;
  const matches = findExercises(category, search, custom);
  const existingIds = new Set(items.map((item) => item.exerciseId));
  const duplicates = selected.filter((id) => existingIds.has(id));
  const showingCategories = !category && !viewingAll && search.trim() === '';
  const activeCategoryName =
    category === 'personalizados'
      ? 'Personalizados'
      : categories.find(({ id }) => id === category)?.name ?? 'Todas as categorias';

  function toggle(id) {
    setConfirmedDuplicates(false);
    setSelected((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }

  function selectCategory(nextCategory) {
    setCategory(nextCategory);
    setViewingAll(nextCategory === '');
  }

  function resetToCategories() {
    setCategory('');
    setViewingAll(false);
    setSearch('');
  }

  const footer = (
    <div className="grid gap-3">
      {duplicates.length > 0 && (
        <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-warning/50 bg-warning/10 px-3 py-2 text-xs text-text">
          <input
            type="checkbox"
            className="h-5 w-5 shrink-0 accent-primary"
            checked={confirmedDuplicates}
            onChange={(event) => setConfirmedDuplicates(event.target.checked)}
          />
          <span>
            Confirmar repetição de {duplicates.length} exercício(s) já na ficha
          </span>
        </label>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          className="royal-gold flex-1 rounded-full"
          disabled={!selected.length || (duplicates.length > 0 && !confirmedDuplicates)}
          onClick={() => onConfirm(selected)}
        >
          Adicionar selecionados ({selected.length})
        </Button>
        <Button tone="secondary" className="rounded-full" onClick={onCancel}>
          Cancelar seleção
        </Button>
      </div>
    </div>
  );

  return (
    <BottomSheet
      open={open}
      onClose={onCancel}
      title="Biblioteca de exercícios"
      description={
        showingCategories
          ? 'Escolha uma categoria muscular ou busque pelo nome'
          : `${activeCategoryName} · ${matches.length} ${matches.length === 1 ? 'exercício' : 'exercícios'}`
      }
      footer={footer}
    >
      <div className="grid gap-3" aria-label="Seletor de exercícios">
        <Input
          label="Buscar por nome"
          type="search"
          placeholder="Ex.: Supino, agachamento, remada..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        {showingCategories ? (
          <div className="grid gap-2.5" role="group" aria-label="Categorias musculares">
            <button
              type="button"
              aria-pressed={false}
              onClick={() => selectCategory('')}
              className="royal-choice flex min-h-[48px] w-full items-center justify-between gap-2 rounded-2xl border border-primary/40 bg-surface px-3.5 py-2.5 text-left text-sm font-semibold text-text transition-colors hover:border-primary/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="inline-flex items-center gap-2">
                <Layers className="h-4 w-4 text-primary" aria-hidden="true" />
                Todas as categorias
              </span>
              <span className="rounded-full bg-surface-elevated px-2.5 py-0.5 text-xs font-medium text-primary tabular-nums">
                {totalCatalogCount}
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              {categories.map(({ id, name, count }) => {
                const thumbnail = CATEGORY_THUMBNAILS[id];
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={category === id}
                    onClick={() => selectCategory(id)}
                    className="royal-choice flex min-h-[60px] items-center gap-2.5 rounded-2xl border border-border bg-surface px-2.5 py-2 text-left transition-colors hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    {thumbnail && (
                      <img
                        src={`${baseUrl}assets/muscles/${thumbnail}`}
                        alt=""
                        aria-hidden="true"
                        width="44"
                        height="44"
                        loading="lazy"
                        decoding="async"
                        className="h-11 w-11 shrink-0 rounded-xl object-contain"
                      />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold leading-tight text-text">{name}</span>
                      <span className="mt-0.5 block text-xs text-muted tabular-nums">
                        {count} {count === 1 ? 'exercício' : 'exercícios'}
                      </span>
                    </span>
                  </button>
                );
              })}

              {activeCustomCount > 0 && (
                <button
                  type="button"
                  aria-pressed={category === 'personalizados'}
                  onClick={() => selectCategory('personalizados')}
                  className="royal-choice flex min-h-[60px] items-center gap-2.5 rounded-2xl border border-primary/40 bg-surface px-2.5 py-2 text-left transition-colors hover:border-primary/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold leading-tight text-text">
                      Personalizados
                    </span>
                    <span className="mt-0.5 block text-xs text-primary tabular-nums">
                      {activeCustomCount} {activeCustomCount === 1 ? 'exercício' : 'exercícios'}
                    </span>
                  </span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={resetToCategories}
                className="royal-choice inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-semibold text-text transition-colors hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <ChevronLeft className="h-4 w-4 text-primary" aria-hidden="true" />
                Categorias
              </button>

              <label className="min-w-[160px] flex-1">
                <span className="sr-only">Categoria</span>
                <select
                  aria-label="Categoria"
                  className="min-h-[44px] w-full rounded-2xl border border-border bg-surface px-3 text-sm text-text focus-visible:outline-2 focus-visible:outline-primary"
                  value={category}
                  onChange={(event) => {
                    setCategory(event.target.value);
                    setViewingAll(event.target.value === '');
                  }}
                >
                  <option value="">Todas as categorias ({totalCatalogCount})</option>
                  {categories.map(({ id, name, count }) => (
                    <option key={id} value={id}>
                      {name} ({count})
                    </option>
                  ))}
                  {activeCustomCount > 0 && (
                    <option value="personalizados">
                      Personalizados ({activeCustomCount})
                    </option>
                  )}
                </select>
              </label>
            </div>

            {matches.length === 0 ? (
              <div className="rounded-2xl border border-border bg-surface p-4 text-center">
                <p className="text-sm text-muted">Nenhum exercício encontrado.</p>
              </div>
            ) : (
              <ul className="grid gap-2">
                {matches.map((exercise) => {
                  const isSelected = selected.includes(exercise.id);
                  const isAlreadyInRoutine = existingIds.has(exercise.id);
                  return (
                    <li key={exercise.id}>
                      <label
                        className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3 transition-colors ${
                          isSelected
                            ? 'border-primary bg-surface-elevated'
                            : 'border-border bg-surface hover:border-primary/40'
                        }`}
                      >
                        <input
                          className="mt-0.5 h-5 w-5 shrink-0 accent-primary"
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggle(exercise.id)}
                        />
                        <span className="min-w-0 flex-1 text-sm">
                          <span className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-text">{exercise.name}</span>
                            {isAlreadyInRoutine && (
                              <span className="rounded-full border border-warning/40 bg-warning/10 px-2 py-0.5 text-[11px] font-medium text-warning">
                                Já na ficha
                              </span>
                            )}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted">
                            {[exercise.muscleGroup, exercise.equipment]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                          {exercise.primaryMuscles?.length > 0 && (
                            <span className="mt-0.5 block text-xs text-muted">
                              Primários: {exercise.primaryMuscles.join(', ')}
                            </span>
                          )}
                          {exercise.secondaryMuscles && (
                            <span className="block text-xs text-muted">
                              Secundários: {exercise.secondaryMuscles.join(', ') || '—'}
                            </span>
                          )}
                        </span>
                        {isSelected && (
                          <span
                            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary"
                            aria-hidden="true"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
