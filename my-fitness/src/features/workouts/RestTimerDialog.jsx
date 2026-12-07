import * as Dialog from '@radix-ui/react-dialog'
import { motion } from 'motion/react'
import RestTimer from './RestTimer.jsx'

/**
 * Popup modal prioritário (Radix UI Dialog) preenchendo verticalmente a tela
 * com barra redonda grande de timer, fade/scale normal (sem subir/descer).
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
            className="fixed inset-0 z-50 bg-[#08050f]/86 backdrop-blur-md"
          />
        </Dialog.Overlay>
        <Dialog.Content asChild>
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-3 top-[calc(0.75rem+var(--safe-top,0px))] bottom-[calc(0.75rem+var(--safe-bottom,0px))] z-50 mx-auto flex max-w-md flex-col outline-none"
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
              exerciseName={exerciseName}
              fullScreen
              onSkip={onClose}
            />
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
