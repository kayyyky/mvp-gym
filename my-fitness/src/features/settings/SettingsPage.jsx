import { useLiveQuery } from 'dexie-react-hooks'
import { lazy, Suspense, useState } from 'react'
import { version as appVersion } from '../../../package.json'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import Input from '../../components/ui/Input.jsx'
import { db } from '../../db/database.js'
import { SETTINGS_ID } from '../../db/seed.js'
import { goalLabels, saveSettings } from './settingsService.js'
import { readTransparencyPreference, setTransparencyPreference } from './transparencyPreference.js'

const BackupPanel = lazy(() => import('./BackupPanel.jsx'))

export default function SettingsPage() {
  const current = useLiveQuery(() => db.settings.get(SETTINGS_ID))
  const [message, setMessage] = useState(null)
  const [saving, setSaving] = useState(false)
  const [reduceTransparency, setReduceTransparency] = useState(readTransparencyPreference)

  async function submit(event) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    setMessage(null)
    setSaving(true)
    try {
      await saveSettings(fields)
      setMessage({ text: 'Metas salvas no aparelho.' })
    } catch (error) {
      setMessage({ text: error.message, error: true })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-semibold tracking-tight">Ajustes</h1>
      <Card className="space-y-3">
        <h2 className="font-semibold">Metas pessoais</h2>
        <p className="text-sm text-muted">Deixe em branco as metas que você ainda não definiu.</p>
        {current && (
          <form key={current.updatedAt} className="grid gap-3" onSubmit={submit}>
            {Object.entries(goalLabels).map(([name, label]) => (
              <Input key={name} label={label} name={name} defaultValue={current[name] ?? ''} inputMode="decimal" />
            ))}
            <Button type="submit" disabled={saving}>Salvar metas</Button>
          </form>
        )}
        {message && <p role={message.error ? 'alert' : 'status'} className={message.error ? 'text-danger' : 'text-success'}>{message.text}</p>}
      </Card>
      <Card className="space-y-2">
        <h2 className="font-semibold">Aparência</h2>
        <label className="flex min-h-11 items-center justify-between gap-3 rounded-control text-text">
          <span>Reduzir transparência</span>
          <input type="checkbox" role="switch" className="size-5 shrink-0 accent-primary" checked={reduceTransparency} onChange={(event) => {
            setTransparencyPreference(event.target.checked)
            setReduceTransparency(event.target.checked)
          }} />
        </label>
      </Card>
      <Suspense fallback={<p role="status">Carregando backup…</p>}><BackupPanel /></Suspense>
      <p className="text-sm text-muted">My Fitness · versão {appVersion}</p>
    </div>
  )
}
