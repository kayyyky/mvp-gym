import 'fake-indexeddb/auto';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import BottomSheet from '../src/components/ui/BottomSheet.jsx';
import ExercisePicker from '../src/features/workouts/ExercisePicker.jsx';
import RestTimer from '../src/features/workouts/RestTimer.jsx';
import RoutinePage from '../src/features/workouts/RoutinePage.jsx';
import WorkoutsPage from '../src/features/workouts/WorkoutsPage.jsx';

describe('Royal Liquid Glass — Treinos UI', () => {
  it('renderiza BottomSheet acessível com dialog modal, nome, vidro e safe area', () => {
    const closedHtml = renderToStaticMarkup(
      <BottomSheet open={false} title="Categorias" onClose={() => {}}>
        <p>Conteúdo</p>
      </BottomSheet>,
    );
    expect(closedHtml).toBe('');

    const openHtml = renderToStaticMarkup(
      <BottomSheet
        open
        title="Categorias musculares"
        description="Selecione um grupo"
        onClose={() => {}}
        footer={<button type="button">Confirmar</button>}
      >
        <p>Conteúdo rolável</p>
      </BottomSheet>,
    );

    expect(openHtml).toContain('role="dialog"');
    expect(openHtml).toContain('aria-modal="true"');
    expect(openHtml).toContain('aria-labelledby=');
    expect(openHtml).toContain('aria-label="Fechar"');
    expect(openHtml).toContain('royal-glass');
    expect(openHtml).not.toMatch(/role="dialog"[^>]*bg-surface\b/);
    expect(openHtml).toContain('--safe-bottom');
    expect(openHtml).toContain('--safe-top');
    expect(openHtml).toContain('Categorias musculares');
  });

  it('renderiza ExercisePicker em BottomSheet com categorias, busca e botões preservados', () => {
    const html = renderToStaticMarkup(
      <ExercisePicker
        custom={[]}
        items={[]}
        onConfirm={() => {}}
        onCancel={() => {}}
      />,
    );

    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('Biblioteca de exercícios');
    expect(html).toContain('Buscar por nome');
    expect(html).toContain('aria-label="Categorias musculares"');
    expect(html).toContain('Todas as categorias');
    expect(html).toContain('Adicionar selecionados (0)');
    expect(html).toContain('Cancelar seleção');
    expect(html).toContain('royal-gold');
    expect(html).toContain('royal-choice');
    expect(html).toContain('assets/muscles/musculo-peito.jpg');
    expect(html).toContain('assets/muscles/musculo-trapezio.jpg');
    expect(html).toContain('assets/muscles/musculo-posterior-coxa.jpg');
    expect(html).toContain('assets/muscles/musculo-pescoco.jpg');
    expect(html).toContain('object-contain');
    expect(html).not.toContain('categoria-cardio');
  });

  it('renderiza seletor semanal em cápsulas com indicador de status e texto acessível em WorkoutsPage', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/treinos']}>
        <Routes>
          <Route path="/treinos" element={<WorkoutsPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(html).toContain('aria-label="Dia da semana"');
    expect(html).toContain('royal-glass');
    expect(html).toContain('royal-choice');
    expect(html).toContain('rounded-full');
    expect(html).toContain('dia livre');
    expect(html).toContain('Dia livre');
    expect(html).toContain('Histórico recente');
    expect(html).toContain('aria-expanded="false"');
  });

  it('renderiza seletor de dias compartilhados em cápsulas e ação primária em RoutinePage', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/treinos/fichas/novo']}>
        <Routes>
          <Route path="/treinos/fichas/:id" element={<RoutinePage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(html).toContain('aria-label="Dias da ficha"');
    expect(html).toContain('royal-choice');
    expect(html).toContain('royal-gold');
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('Adicionar exercício');
    expect(html).toContain('Salvar treino');
  });

  it('renderiza RestTimer em cápsula de vidro com arco dourado e números tabulares', () => {
    const html = renderToStaticMarkup(
      <RestTimer sessionId="sessao-1" defaultSeconds={90} />,
    );

    expect(html).toContain('royal-glass');
    expect(html).toContain('var(--color-primary, #E7C77D)');
    expect(html).toContain('tabular-nums');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('royal-choice');
    expect(html).toContain('60s');
    expect(html).toContain('90s');
    expect(html).toContain('120s');
  });
});
