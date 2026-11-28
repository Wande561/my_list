import { Toaster } from 'sonner'
import { useTheme } from '../features/theme/ThemeProvider'

export function AppToaster() {
  const { theme } = useTheme()
  return <Toaster position="top-center" richColors closeButton theme={theme} />
}
