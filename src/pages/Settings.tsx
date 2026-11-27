import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import { Gear, CheckCircle, Bell, BellSlash, DeviceMobile } from '@phosphor-icons/react'
import { useSettings } from '../hooks/useSettings'
import { useAuth } from '../hooks/useAuth'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Skeleton } from '../components/ui/Skeleton'
import { formatCurrency } from '../utils/format'
import { isSupported, getPermission, requestPermission } from '../lib/notifications'

const schema = z.object({
  monthly_price: z.number({ message: 'El precio no puede ser negativo' }).min(0),
})

type FormValues = z.infer<typeof schema>

const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent)
const isStandalone =
  (navigator as Navigator & { standalone?: boolean }).standalone === true ||
  window.matchMedia('(display-mode: standalone)').matches

export function Settings() {
  const { settings, loading, savePrice } = useSettings()
  const { signOut } = useAuth()
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [permission, setPermission] = useState<NotificationPermission | null>(getPermission)
  const [requesting, setRequesting] = useState(false)

  const notifSupported = isSupported()

  const handleRequestPermission = async () => {
    setRequesting(true)
    const result = await requestPermission()
    setPermission(result)
    setRequesting(false)
  }

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    values: { monthly_price: settings?.monthly_price ?? 0 },
  })

  const onSubmit = async (values: FormValues) => {
    setError(null)
    try {
      await savePrice(values.monthly_price)
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al guardar')
    }
  }

  return (
    <div className="px-4 pt-6 pb-8 max-w-lg mx-auto">
      <div className="flex items-center gap-2 mb-6">
        <Gear size={20} weight="fill" className="text-zinc-500" />
        <h1 className="text-xl font-bold tracking-tight text-zinc-100">Configuración</h1>
      </div>

      <div className="space-y-4">
        {/* Precio mensual */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-zinc-300 mb-1">Cuota mensual</h2>
          <p className="text-xs text-zinc-600 mb-4">
            Este precio se usa como referencia al registrar pagos. Los cambios aplican a partir del próximo cobro.
          </p>

          {loading ? (
            <Skeleton className="h-20" />
          ) : (
            <>
              {settings && (
                <div className="mb-4">
                  <p className="text-xs text-zinc-600 mb-0.5">Precio vigente</p>
                  <p className="text-2xl font-bold text-amber-400">{formatCurrency(settings.monthly_price)}</p>
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <Input
                  label="Nuevo precio ($)"
                  type="number"
                  step="0.01"
                  placeholder="0"
                  error={errors.monthly_price?.message}
                  {...register('monthly_price', { valueAsNumber: true })}
                />

                {error && <p className="text-sm text-red-400">{error}</p>}

                <Button type="submit" className="w-full" loading={isSubmitting}>
                  {saved ? (
                    <motion.span
                      initial={{ scale: 0.8 }}
                      animate={{ scale: 1 }}
                      className="flex items-center gap-2"
                    >
                      <CheckCircle size={16} weight="fill" />
                      Guardado
                    </motion.span>
                  ) : (
                    'Guardar precio'
                  )}
                </Button>
              </form>
            </>
          )}
        </div>

        {/* Notificaciones */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-1">
            <Bell size={16} weight="fill" className="text-zinc-500" />
            <h2 className="text-sm font-semibold text-zinc-300">Notificaciones</h2>
          </div>

          {!notifSupported ? (
            <p className="text-xs text-zinc-500 mt-3">
              {isIOS
                ? 'Las notificaciones en iOS requieren instalar la app. Seguí los pasos de abajo.'
                : 'Tu navegador no soporta notificaciones.'}
            </p>
          ) : permission === 'granted' ? (
            <div className="flex items-center gap-2 mt-3">
              <CheckCircle size={15} weight="fill" className="text-emerald-400" />
              <p className="text-xs text-emerald-400">Notificaciones activadas</p>
            </div>
          ) : permission === 'denied' ? (
            <div className="flex items-center gap-2 mt-3">
              <BellSlash size={15} weight="fill" className="text-red-400" />
              <p className="text-xs text-red-400">
                Notificaciones bloqueadas. Habilitálas desde la configuración del navegador.
              </p>
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              <p className="text-xs text-zinc-500">
                Recibís un aviso cada vez que abrís la app y hay clientes sin pagar.
              </p>
              <Button onClick={handleRequestPermission} className="w-full" loading={requesting}>
                Activar notificaciones
              </Button>
            </div>
          )}

          {/* Guía de instalación */}
          <div className="mt-5 pt-4 border-t border-zinc-800">
            <div className="flex items-center gap-2 mb-3">
              <DeviceMobile size={15} weight="fill" className="text-zinc-500" />
              <p className="text-xs font-semibold text-zinc-400">Instalar en el celular</p>
            </div>

            {isStandalone ? (
              <div className="flex items-center gap-2">
                <CheckCircle size={14} weight="fill" className="text-emerald-400" />
                <p className="text-xs text-emerald-400">App instalada en el dispositivo</p>
              </div>
            ) : isIOS ? (
              <ol className="space-y-2 text-xs text-zinc-500">
                <li className="flex gap-2">
                  <span className="text-amber-400 font-bold shrink-0">1.</span>
                  Abrí esta página en <span className="font-medium text-zinc-300">Safari</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-amber-400 font-bold shrink-0">2.</span>
                  Tocá el botón{' '}
                  <span className="inline-block bg-zinc-800 rounded px-1.5 py-0.5 font-mono text-[11px] text-zinc-300">
                    ↑ Compartir
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="text-amber-400 font-bold shrink-0">3.</span>
                  Seleccioná{' '}
                  <span className="font-medium text-zinc-300">«Agregar a pantalla de inicio»</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-amber-400 font-bold shrink-0">4.</span>
                  Tocá <span className="font-medium text-zinc-300">«Agregar»</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-amber-400 font-bold shrink-0">5.</span>
                  Abrí la app desde el ícono en tu pantalla de inicio y activá las notificaciones
                </li>
                <li className="text-zinc-600 text-[11px] mt-1">Requiere iOS 16.4 o superior.</li>
              </ol>
            ) : (
              <ol className="space-y-2 text-xs text-zinc-500">
                <li className="flex gap-2">
                  <span className="text-amber-400 font-bold shrink-0">1.</span>
                  Tocá el menú{' '}
                  <span className="inline-block bg-zinc-800 rounded px-1.5 py-0.5 font-mono text-[11px] text-zinc-300">
                    ⋮
                  </span>{' '}
                  del navegador
                </li>
                <li className="flex gap-2">
                  <span className="text-amber-400 font-bold shrink-0">2.</span>
                  Seleccioná{' '}
                  <span className="font-medium text-zinc-300">«Instalar app»</span> o{' '}
                  <span className="font-medium text-zinc-300">«Agregar a pantalla de inicio»</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-amber-400 font-bold shrink-0">3.</span>
                  Confirmá la instalación
                </li>
              </ol>
            )}
          </div>
        </div>

        {/* Cuenta */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-zinc-300 mb-1">Cuenta</h2>
          <p className="text-xs text-zinc-600 mb-4">Sesión activa con Google</p>
          <Button variant="danger" onClick={signOut} className="w-full">
            Cerrar sesión
          </Button>
        </div>
      </div>
    </div>
  )
}
