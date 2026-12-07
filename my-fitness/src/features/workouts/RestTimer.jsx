import { RotateCcw, SkipForward, Timer } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import { haptic } from '../../utils/haptics.js';
import { calculateRemainingSeconds } from './workoutService.js';

const ARC_RADIUS = 36;
const ARC_CIRCUMFERENCE = 2 * Math.PI * ARC_RADIUS;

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

export default function RestTimer({ sessionId, defaultSeconds, autoStartSeconds = null, onSkip }) {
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

  const progress = isRunning
    ? Math.max(0, Math.min(1, remaining / Math.max(1, totalSeconds)))
    : isFinished
      ? 0
      : 1;
  const dashOffset = ARC_CIRCUMFERENCE * (1 - progress);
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
      className="royal-glass grid gap-4 rounded-[28px] p-4"
      style={{
        backgroundImage:
          'radial-gradient(ellipse at 90% 10%, color-mix(in srgb, var(--color-ambient-purple, #5F308B) 28%, transparent) 0%, transparent 55%)',
      }}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="grid gap-1">
          <div className="flex items-center gap-2">
            <Timer className="h-4 w-4 text-primary" aria-hidden="true" />
            <h2 className="text-[13px] font-semibold uppercase tracking-wider text-muted">
              Descanso
            </h2>
          </div>
          <p className="text-sm font-medium text-text" aria-live="polite">
            {isFinished
              ? 'Descanso concluído'
              : isRunning
                ? 'Em andamento'
                : 'Escolha um tempo'}
          </p>
          <span
            className={`text-xs font-semibold tabular-nums ${
              isFinished ? 'text-success' : isRunning ? 'text-primary' : 'text-muted'
            }`}
            role="timer"
          >
            {isFinished ? 'Concluído ✓' : formatClock(remaining)}
          </span>
        </div>

        <div className="relative flex h-[84px] w-[84px] shrink-0 items-center justify-center rounded-full bg-surface/75">
          <svg
            viewBox="0 0 88 88"
            className="h-full w-full -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="44"
              cy="44"
              r={ARC_RADIUS}
              fill="none"
              stroke="rgba(255, 255, 255, 0.14)"
              strokeWidth="5"
            />
            <circle
              cx="44"
              cy="44"
              r={ARC_RADIUS}
              fill="none"
              stroke={
                isFinished
                  ? 'var(--color-success, #80D8AD)'
                  : 'var(--color-primary, #E7C77D)'
              }
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={ARC_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-200 motion-reduce:transition-none"
            />
          </svg>
          <span
            aria-hidden="true"
            className={`absolute text-base font-bold tabular-nums ${
              isFinished ? 'text-success' : isRunning ? 'text-text' : 'text-muted'
            }`}
          >
            {isFinished ? '00:00' : formatClock(remaining)}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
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

        {endTimeMs !== null && (
          <>
            <Button
              tone="secondary"
              className="rounded-full px-3 text-sm tabular-nums"
              onClick={() => adjustSeconds(-15)}
              aria-label="Subtrair 15 segundos"
            >
              -15s
            </Button>
            <Button
              tone="secondary"
              className="rounded-full px-3 text-sm tabular-nums"
              onClick={() => adjustSeconds(15)}
              aria-label="Adicionar 15 segundos"
            >
              +15s
            </Button>
            <Button
              tone="secondary"
              className="rounded-full px-3.5 text-sm text-primary"
              onClick={skipTimer}
              aria-label="Pular descanso"
            >
              {isRunning ? (
                <>
                  <SkipForward className="h-4 w-4" aria-hidden="true" />
                  Pular descanso
                </>
              ) : (
                <>
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Fechar
                </>
              )}
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
