import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { button, secondary } from './ui'

// Clave pública VAPID: es pública, puede ir en el código. La privada vive solo en Supabase.
const VAPID_PUBLIC = 'BMaqz0gasIQahg90_chHP9and7kcbAfPy7skry-w7f0VY8RFKSYL7rQDjCOcQwJ9KitkA-QXE6g0zhz-uPvJ7JQ'

function urlBase64ToUint8Array(base64: string) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4)
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, c => c.charCodeAt(0))
}

export default function Notifications() {
  const [state, setState] = useState<'loading' | 'unsupported' | 'off' | 'on' | 'denied'>('loading')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      setState('unsupported'); return
    }
    if (Notification.permission === 'denied') { setState('denied'); return }
    navigator.serviceWorker.ready
      .then(reg => reg.pushManager.getSubscription())
      .then(sub => setState(sub ? 'on' : 'off'))
      .catch(() => setState('off'))
  }, [])

  async function enable() {
    try {
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') { setState('denied'); return }
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC),
      })
      const json = sub.toJSON()
      const { error } = await supabase.from('push_subscriptions').upsert(
        { endpoint: sub.endpoint, subscription: json },
        { onConflict: 'endpoint' },
      )
      if (error) { setMessage('No se pudo guardar. ¿Has ejecutado fase12.sql en Supabase?'); return }
      setState('on'); setMessage('Notificaciones activadas en este dispositivo.')
    } catch {
      setMessage('No se pudieron activar. En iPhone hay que instalar la app primero.')
    }
  }

  async function disable() {
    const reg = await navigator.serviceWorker.ready
    const sub = await reg.pushManager.getSubscription()
    if (sub) {
      await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
      await sub.unsubscribe()
    }
    setState('off'); setMessage('Notificaciones desactivadas en este dispositivo.')
  }

  return (
    <section className="mt-6 space-y-3 rounded-2xl bg-card p-5">
      <h2 className="text-xl font-bold">Notificaciones</h2>
      <p className="text-muted">Avisos cuando el grupo vota, guarda opciones o Muse responde una petición.</p>
      {state === 'unsupported' && <p>Este navegador no admite notificaciones push. En iPhone, instala la app en la pantalla de inicio primero.</p>}
      {state === 'denied' && <p>Las notificaciones están bloqueadas en los ajustes del navegador para esta web.</p>}
      {state === 'off' && <button onClick={enable} className={button}>Activar notificaciones</button>}
      {state === 'on' && <button onClick={disable} className={secondary}>Desactivar notificaciones</button>}
      {message && <p role="status" className="font-semibold">{message}</p>}
    </section>
  )
}
