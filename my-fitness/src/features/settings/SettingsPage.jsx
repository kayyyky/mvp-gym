import { useLiveQuery } from 'dexie-react-hooks'
import { Calculator, Check, Droplets, Flame, Palette } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { version as appVersion } from '../../../package.json'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import Input from '../../components/ui/Input.jsx'
import { CardSkeleton } from '../../components/ui/Skeleton.jsx'
import { db } from '../../db/database.js'
import { SETTINGS_ID } from '../../db/seed.js'
import { haptic } from '../../utils/haptics.js'
import { ACTIVITY_LEVELS, calculateNutritionTargets, GOAL_OBJECTIVES, SEX_OPTIONS } from '../../utils/tmb.js'
import { formatNumber } from '../../utils/validation.js'
import BackupPanel from './BackupPanel.jsx'
import { goalLabels, saveSettings } from './settingsService.js'
import { APP_THEMES, readThemePreference, setThemePreference } from './themePreference.js'
import { readTransparencyPreference, setTransparencyPreference } from './transparencyPreference.js'

const selectClass = 'w-full rounded-control border border-control-edge bg-surface-elevated px-3 py-2 text-text'

function parseDecimal(value) {
  const normalized = String(value ?? '').trim().replace(',', '.')
  if (!normalized) return null
  const num = Number(normalized)
  return Number.isFinite(num) && num > 0 ? num : null
}

function SettingsGoalsForm({ current, onMessage }) {
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(() => ({
    goalType: current.goalType ?? 'hypertrophy',
    sex: current.sex ?? '',
    currentWeightKg: current.currentWeightKg ?? '',
    heightCm: current.heightCm ?? '',
    ageYears: current.ageYears ?? '',
    activityLevel: current.activityLevel ?? 'moderate',
    calorieGoal: current.calorieGoal ?? '',
    proteinGoal: current.proteinGoal ?? '',
    carbsGoal: current.carbsGoal ?? '',
    fatGoal: current.fatGoal ?? '',
    waterGoalMl: current.waterGoalMl ?? '',
    weightGoal: current.weightGoal ?? '',
  }))

  const preview = calculateNutritionTargets({
    sex: form.sex,
    weightKg: parseDecimal(form.currentWeightKg),
    heightCm: parseDecimal(form.heightCm),
    ageYears: parseDecimal(form.ageYears),
    activityLevel: form.activityLevel || 'moderate',
    goalType: form.goalType || 'hypertrophy',
  })

  function updateProfileField(field, value) {
    setForm((prev) => {
      const next = { ...prev, [field]: value }
      const computed = calculateNutritionTargets({
        sex: next.sex,
        weightKg: parseDecimal(next.currentWeightKg),
        heightCm: parseDecimal(next.heightCm),
        ageYears: parseDecimal(next.ageYears),
        activityLevel: next.activityLevel || 'moderate',
        goalType: next.goalType || 'hypertrophy',
      })
      if (!computed) return next
      return {
        ...next,
        calorieGoal: String(computed.calorieGoal),
        proteinGoal: String(computed.proteinGoal),
        carbsGoal: String(computed.carbsGoal),
        fatGoal: String(computed.fatGoal),
        waterGoalMl: String(computed.waterGoalMl),
      }
    })
  }

  function updateGoalField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function submit(event) {
    event.preventDefault()
    onMessage(null)
    setSaving(true)
    try {
      await saveSettings(form)
      onMessage({ text: 'Metas e perfil de TMB salvos no aparelho.' })
    } catch (error) {
      onMessage({ text: error.message, error: true })
    } finally {
      setSaving(false)
    }
  }

  const activeObjective = GOAL_OBJECTIVES[form.goalType]

  return (
    <form className="grid gap-4" onSubmit={submit}>
      <div className="space-y-2">
        <p className="text-sm font-medium text-text">Objetivo (treino + alimentação)</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Objetivo principal">
          {Object.entries(GOAL_OBJECTIVES).map(([key, item]) => (
            <button
              key={key}
              type="button"
              aria-pressed={form.goalType === key}
              onClick={() => updateProfileField('goalType', key)}
              className="royal-choice px-3.5 py-2 text-sm font-medium"
            >
              {item.label}
            </button>
          ))}
        </div>
        {activeObjective && <p className="text-xs text-muted">{activeObjective.description}</p>}
      </div>

      <div className="space-y-3 border-t border-border pt-3">
        <div className="flex items-center gap-2">
          <Calculator size={18} strokeWidth={1.85} className="text-primary" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-text">Calculadora de TMB (Mifflin-St Jeor)</h3>
        </div>
        <p className="text-xs text-muted">
          Preencha seus dados corporais para calcular a TMB e preencher automaticamente calorias, macros e água.
        </p>

        <div className="space-y-1.5">
          <span className="text-sm text-muted">Sexo biológico</span>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Sexo biológico">
            {Object.entries(SEX_OPTIONS).map(([key, item]) => (
              <button
                key={key}
                type="button"
                aria-pressed={form.sex === key}
                onClick={() => updateProfileField('sex', key)}
                className="royal-choice px-3 py-2 text-sm font-medium"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <Input
            label="Peso (kg)"
            name="currentWeightKg"
            value={form.currentWeightKg}
            onChange={(event) => updateProfileField('currentWeightKg', event.target.value)}
            inputMode="decimal"
            placeholder="75"
          />
          <Input
            label="Altura (cm)"
            name="heightCm"
            value={form.heightCm}
            onChange={(event) => updateProfileField('heightCm', event.target.value)}
            inputMode="decimal"
            placeholder="175"
          />
          <Input
            label="Idade"
            name="ageYears"
            value={form.ageYears}
            onChange={(event) => updateProfileField('ageYears', event.target.value)}
            inputMode="numeric"
            placeholder="25"
          />
        </div>

        <label className="grid gap-1.5 text-sm">
          <span className="text-muted">Frequência de treino / atividade</span>
          <select
            name="activityLevel"
            className={selectClass}
            value={form.activityLevel}
            onChange={(event) => updateProfileField('activityLevel', event.target.value)}
          >
            {Object.entries(ACTIVITY_LEVELS).map(([key, item]) => (
              <option key={key} value={key}>{item.label}</option>
            ))}
          </select>
        </label>

        {preview && (
          <div className="royal-glass rounded-control p-3 text-sm" role="status" aria-live="polite">
            <dl className="grid grid-cols-3 gap-2 tabular-nums">
              <div>
                <dt className="text-xs text-muted">TMB basal</dt>
                <dd className="font-semibold text-text">{formatNumber(preview.tmb)} kcal</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Gasto diário</dt>
                <dd className="font-semibold text-text">{formatNumber(preview.tdee)} kcal</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-xs text-muted">
                  <Droplets size={13} aria-hidden="true" className="text-primary" />
                  Água
                </dt>
                <dd className="font-semibold text-primary">{formatNumber(preview.waterGoalMl / 1000)} L</dd>
              </div>
            </dl>
          </div>
        )}
      </div>

      <div className="space-y-3 border-t border-border pt-3">
        <div className="flex items-center gap-2">
          <Flame size={18} strokeWidth={1.85} className="text-primary" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-text">Metas diárias (editáveis)</h3>
        </div>
        <p className="text-xs text-muted">
          Preenchidas automaticamente pela TMB e objetivo; você pode ajustar qualquer valor manualmente.
        </p>
        <div className="grid grid-cols-2 gap-3">
          {Object.entries(goalLabels).map(([name, label]) => (
            <Input
              key={name}
              label={label}
              name={name}
              value={form[name]}
              onChange={(event) => updateGoalField(name, event.target.value)}
              inputMode="decimal"
            />
          ))}
        </div>
      </div>

      <Button type="submit" disabled={saving}>Salvar metas</Button>
    </form>
  )
}

export default function SettingsPage() {
  const current = useLiveQuery(async () => (await db.settings.get(SETTINGS_ID)) ?? {})
  const [message, setMessage] = useState(null)
  const [theme, setTheme] = useState(readThemePreference)
  const [reduceTransparency, setReduceTransparency] = useState(readTransparencyPreference)

  function handleSelectTheme(nextThemeId) {
    haptic('medium')
    setTheme(setThemePreference(nextThemeId))
  }

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-semibold tracking-tight">Ajustes</h1>
      <Card className="space-y-3">
        <h2 className="font-semibold">Metas pessoais e TMB</h2>
        {current ? (
          <SettingsGoalsForm key={current.updatedAt ?? 'default'} current={current} onMessage={setMessage} />
        ) : (
          <CardSkeleton rows={4} label="Carregando metas..." />
        )}
        {message && <p role={message.error ? 'alert' : 'status'} className={message.error ? 'text-danger' : 'text-success'}>{message.text}</p>}
      </Card>
      <Card className="space-y-4">
        <h2 className="font-semibold">Aparência</h2>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Palette size={17} strokeWidth={1.85} className="text-primary" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-text">Temas</h3>
          </div>
          <div className="grid gap-2" role="radiogroup" aria-label="Temas do aplicativo">
            {APP_THEMES.map((option) => {
              const active = theme === option.id
              return (
                <motion.button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleSelectTheme(option.id)}
                  className={`royal-pressable flex min-h-13 w-full items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-colors ${
                    active
                      ? 'border-primary/70 bg-primary-soft'
                      : 'border-border bg-surface-elevated/80 hover:border-primary/40'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`size-9 shrink-0 rounded-full border-2 shadow-md ${
                      active ? 'border-primary ring-2 ring-primary/35' : 'border-white/25'
                    }`}
                    style={{ background: option.sphereGradient }}
                  />
                  <span className="flex-1 text-sm font-semibold text-text">
                    {option.name}
                  </span>
                  {active && (
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-on-primary">
                      <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                    </span>
                  )}
                </motion.button>
              )
            })}
          </div>
        </div>
        <label className="flex min-h-11 items-center justify-between gap-3 border-t border-border pt-3 text-text">
          <span>Reduzir transparência</span>
          <input type="checkbox" role="switch" className="size-5 shrink-0 accent-primary" checked={reduceTransparency} onChange={(event) => {
            setTransparencyPreference(event.target.checked)
            setReduceTransparency(event.target.checked)
          }} />
        </label>
      </Card>
      <BackupPanel />
      <p className="text-sm text-muted">MVP · versão {appVersion}</p>
    </div>
  )
}
