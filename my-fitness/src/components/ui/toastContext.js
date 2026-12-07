import { createContext, useContext } from 'react'

export const ToastContext = createContext({
  showToast: () => {},
  dismissToast: () => {},
  showSuccess: () => {},
})

export function useToast() {
  return useContext(ToastContext)
}
