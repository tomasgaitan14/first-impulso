import { Barbell } from '@phosphor-icons/react'
import { useAuth } from '../hooks/useAuth'
import { Button } from '../components/ui/Button'

export function Login() {
  const { signIn, loading } = useAuth()

  return (
    <div className="min-h-dvh bg-zinc-950 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-400/10 border border-amber-400/20 mb-5">
            <Barbell size={28} weight="fill" className="text-amber-400" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100">First Impulso</h1>
          <p className="text-sm text-zinc-500 mt-1">Panel de administración</p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
          <Button
            type="button"
            className="w-full"
            size="lg"
            loading={loading}
            onClick={signIn}
          >
            Ingresar con Google
          </Button>
        </div>
      </div>
    </div>
  )
}
