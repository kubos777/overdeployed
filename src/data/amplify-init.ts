import { Amplify } from 'aws-amplify'

// Carga opcional en build time: si aún no existe amplify_outputs.json, devuelve {} sin fallar tsc/vite.
const outputsModules = import.meta.glob('../../amplify_outputs.json', { eager: true }) as Record<
  string,
  { default?: Record<string, unknown> }
>

let configured = false

export function initAmplify(): boolean {
  if (configured) return true
  const entry = Object.values(outputsModules)[0]
  const raw = entry?.default ?? (entry as unknown as Record<string, unknown> | undefined)
  if (raw && typeof raw === 'object' && ('auth' in raw || 'data' in raw)) {
    Amplify.configure(raw as Parameters<typeof Amplify.configure>[0])
    configured = true
    return true
  }
  return false
}

export function isAmplifyConfigured(): boolean {
  return configured
}
