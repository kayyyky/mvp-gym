import { RotateCcw, SkipForward, Timer } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import { haptic } from '../../utils/haptics.js';
import { calculateRemainingSeconds } from './workoutService.js';

function formatClock(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function readStoredTimer(storageKey, fallbackSeconds) {
  const fallback = { endTimeMs: null, totalSeconds: fallbackSeconds };
  if (typeof window === 'undefined' || !storageKey) return fallback;
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return fallback;
    if (raw.startsWith('{')) {
      const parsed = JSON.parse(raw);
      const endTimeMs = Number(parsed?.endTimeMs);
      const totalSeconds = Number(parsed?.totalSeconds);
      if (Number.isFinite(endTimeMs) && endTimeMs > Date.now()) {
        return {
          endTimeMs,
          totalSeconds:
            Number.isFinite(totalSeconds) && totalSeconds > 0
              ? totalSeconds
              : fallbackSeconds,
        };
      }
      return fallback;
    }
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > Date.now()
      ? { endTimeMs: parsed, totalSeconds: fallbackSeconds }
      : fallback;
  } catch {
    return fallback;
  }
}

export default function RestTimer({
  sessionId,
  defaultSeconds,
  autoStartSeconds = null,
  exerciseName = '',
  fullScreen = false,
  onSkip,
}) {
  const safeDefault = Number.isInteger(defaultSeconds) && defaultSeconds > 0 ? defaultSeconds : 90;
  const storageKey = sessionId ? `my-fitness:rest-timer:${sessionId}` : null;
  const [timerState, setTimerState] = useState(() => {
    if (Number.isInteger(autoStartSeconds) && autoStartSeconds > 0) {
      return { endTimeMs: Date.now() + autoStartSeconds * 1000, totalSeconds: autoStartSeconds };
    }
    return readStoredTimer(storageKey, safeDefault);
  });
  const [nowMs, setNowMs] = useState(() => Date.now());

  const { endTimeMs, totalSeconds } = timerState;
  const remaining = endTimeMs ? calculateRemainingSeconds(endTimeMs, nowMs) : 0;
  const isRunning = endTimeMs !== null && remaining > 0;
  const isFinished = endTimeMs !== null && remaining === 0;

  const arcRadius = fullScreen ? 96 : 64;
  const viewBoxSize = fullScreen ? 220 : 152;
  const center = viewBoxSize / 2;
  const strokeWidth = fullScreen ? 10 : 7;
  const arcCircumference = 2 * Math.PI * arcRadius;

  const progress = isRunning
    ? Math.max(0, Math.min(1, remaining / Math.max(1, totalSeconds)))
    : isFinished
      ? 0
      : 1;
  const dashOffset = arcCircumference * (1 - progress);
  const finishedNotifiedRef = useRef(false);

  useEffect(() => {
    if (isFinished && !finishedNotifiedRef.current) {
      finishedNotifiedRef.current = true;
      haptic('success');
    } else if (!isFinished) {
      finishedNotifiedRef.current = false;
    }
  }, [isFinished]);

  useEffect(() => {
    if (!autoStartSeconds || !storageKey || typeof window === 'undefined') return;
    if (!endTimeMs) return;
    try {
      window.sessionStorage.setItem(storageKey, JSON.stringify({ endTimeMs, totalSeconds }));
    } catch { /* ignore */ }
  }, [autoStartSeconds, endTimeMs, totalSeconds, storageKey]);

  useEffect(() => {
    if (!isRunning) return undefined;
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 250);
    return () => clearInterval(interval);
  }, [isRunning]);

  function persistTimer(nextEndTime, nextTotalSeconds) {
    setTimerState({ endTimeMs: nextEndTime, totalSeconds: nextTotalSeconds });
    setNowMs(Date.now());
    if (typeof window === 'undefined' || !storageKey) return;
    try {
      if (nextEndTime) {
        window.sessionStorage.setItem(
          storageKey,
          JSON.stringify({ endTimeMs: nextEndTime, totalSeconds: nextTotalSeconds }),
        );
      } else {
        window.sessionStorage.removeItem(storageKey);
      }
    } catch {
      // Ignore storage quota / private mode errors
    }
  }

  function startTimer(seconds) {
    if (!seconds || seconds <= 0) return;
    haptic('medium');
    persistTimer(Date.now() + seconds * 1000, seconds);
  }

  function adjustSeconds(deltaSeconds) {
    haptic('medium');
    const now = Date.now();
    const base = endTimeMs && endTimeMs > now ? endTimeMs : now;
    const nextEnd = base + deltaSeconds * 1000;
    if (nextEnd <= now) {
      persistTimer(now, totalSeconds);
      return;
    }
    const nextRemaining = calculateRemainingSeconds(nextEnd, now);
    const nextTotal = Math.max(totalSeconds + Math.max(0, deltaSeconds), nextRemaining);
    persistTimer(nextEnd, nextTotal);
  }

  function skipTimer() {
    haptic('medium');
    persistTimer(null, safeDefault);
    onSkip?.();
  }

  const presets = [
    ...new Set([defaultSeconds, 60, 90, 120].filter((s) => Number.isInteger(s) && s > 0)),
  ].sort((a, b) => a - b);

  return (
    <section
      aria-label="Cronômetro de descanso"
      className={`royal-glass flex flex-col justify-between gap-6 rounded-[30px] ${
        fullScreen ? 'h-full p-6' : 'p-5'
      }`}
      style={{
        backgroundImage:
          'radial-gradient(ellipse at 50% 15%, color-mix(in srgb, var(--color-ambient-purple, #5F308B) 42%, transparent) 0%, transparent 62%)',
      }}
    >
      <div className="grid justify-items-center gap-1 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/35 bg-primary/10 px-3 py-1">
          <Timer className="h-4 w-4 text-primary" aria-hidden="true" />
          <h2 className="text-xs font-semibold uppercase tracking-widest text-primary">
            Descanso
          </h2>
        </div>
        {exerciseName && (
          <p className="mt-1 text-base font-semibold text-text">{exerciseName}</p>
        )}
        <p className="text-sm text-muted" aria-live="polite">
          {isFinished
            ? 'Descanso concluído ✓'
            : isRunning
              ? 'Recupere o fôlego para a próxima série'
              : 'Escolha um tempo'}
        </p>
      </div>

      <div className="flex flex-1 items-center justify-center py-2">
        <div
          className={`relative flex shrink-0 items-center justify-center rounded-full bg-surface/70 shadow-2xl ${
            fullScreen ? 'h-[248px] w-[248px]' : 'h-[164px] w-[164px]'
          }`}
        >
          <svg
            viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
            className="h-full w-full -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx={center}
              cy={center}
              r={arcRadius}
              fill="none"
              stroke="rgba(255, 255, 255, 0.12)"
              strokeWidth={strokeWidth}
            />
            <circle
              cx={center}
              cy={center}
              r={arcRadius}
              fill="none"
              stroke={
                isFinished
                  ? 'var(--color-success, #80D8AD)'
                  : 'var(--color-primary, #E7C77D)'
              }
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={arcCircumference}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-200 motion-reduce:transition-none"
            />
          </svg>
          <div className="absolute flex flex-col items-center justify-center text-center">
            <span
              role="timer"
              className={`font-bold tracking-tight tabular-nums ${
                fullScreen ? 'text-5xl' : 'text-3xl'
              } ${
                isFinished ? 'text-success' : isRunning ? 'text-text' : 'text-muted'
              }`}
            >
              {isFinished ? '00:00' : formatClock(remaining)}
            </span>
            <span className="mt-1 text-xs font-medium text-muted tabular-nums">
              meta {totalSeconds}s
            </span>
          </div>
        </div>
      </div>

      <div className="grid gap-3">
        {endTimeMs !== null && (
          <div className="grid grid-cols-2 gap-2.5">
            <Button
              tone="secondary"
              className="min-h-12 rounded-full text-base tabular-nums"
              onClick={() => adjustSeconds(-15)}
              aria-label="Subtrair 15 segundos"
            >
              -15s
            </Button>
            <Button
              tone="secondary"
              className="min-h-12 rounded-full text-base tabular-nums"
              onClick={() => adjustSeconds(15)}
              aria-label="Adicionar 15 segundos"
            >
              +15s
            </Button>
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-2">
          {presets.map((seconds) => {
            const active = isRunning && totalSeconds === seconds;
            return (
              <Button
                key={seconds}
                tone="secondary"
                aria-pressed={active}
                className={`royal-choice rounded-full px-3.5 text-sm tabular-nums ${
                  active ? 'border-primary text-primary' : ''
                }`}
                onClick={() => startTimer(seconds)}
              >
                {seconds}s
              </Button>
            );
          })}
        </div>

        {(endTimeMs !== null || fullScreen) && (
          <Button
            tone={isFinished ? 'primary' : 'secondary'}
            className={`min-h-13 w-full rounded-full text-base ${isFinished ? 'royal-gold' : 'text-primary'}`}
            onClick={skipTimer}
            aria-label={isFinished ? 'Continuar treino' : 'Pular descanso'}
          >
            {isFinished ? (
              <>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Continuar treino
              </>
            ) : (
              <>
                <SkipForward className="h-4 w-4" aria-hidden="true" />
                Pular descanso
              </>
            )}
          </Button>
        )}
      </div>
    </section>
  );
}
