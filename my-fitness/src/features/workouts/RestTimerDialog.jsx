import * as Dialog from '@radix-ui/react-dialog'
import { motion } from 'motion/react'
import RestTimer from './RestTimer.jsx'

/**
 * Popup modal prioritário centralizado (Radix UI Dialog) para o cronômetro de descanso pós-série.
 * Aparece apenas ao concluir uma série/exercício com fade/scale normal (sem subir/descer).
 */
export default function RestTimerDialog({ open, sessionId, defaultSeconds, autoStartSeconds, timerKey, exerciseName, onClose }) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose?.()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay asChild>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-[#08050f]/80 backdrop-blur-sm"
          />
        </Dialog.Overlay>
        <Dialog.Content asChild>
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 outline-none"
          >
            <Dialog.Title className="sr-only">Tempo de descanso</Dialog.Title>
            <Dialog.Description className="sr-only">
              {exerciseName ? `Descanso após ${exerciseName}` : 'Cronômetro de descanso entre séries'}
            </Dialog.Description>
            <RestTimer
              key={timerKey}
              sessionId={sessionId}
              defaultSeconds={defaultSeconds}
              autoStartSeconds={autoStartSeconds}
              onSkip={onClose}
            />
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
