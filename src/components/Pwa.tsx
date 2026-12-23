import { useEffect, useState, useSyncExternalStore } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { button, card, secondary } from './ui'

type InstallEvent = Event & { prompt: () => Promise<unknown> }
let installEvent: InstallEvent | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach(f => f())
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f) } }
// Se escucha desde el arranque: el navegador lanza el evento una sola vez
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e as InstallEvent; emit() })
window.addEventListener('appinstalled', () => { installEvent = null; emit() })

export function PwaBanners() {
  const { needRefresh: [update, setUpdate], updateServiceWorker } = useRegisterSW({
    onRegisteredSW: (_url, registration) => { if (registration) setInterval(() => { if (navigator.onLine) registration.update() }, 3600000) },
  })
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const check = () => setOnline(navigator.onLine)
    window.addEventListener('online', check)
    window.addEventListener('offline', check)
    return () => { window.removeEventListener('online', check); window.removeEventListener('offline', check) }
  }, [])
  return (
    <>
      {!online && <p role="status" className="mb-4 rounded-2xl border-2 border-sun bg-card p-4">Sin conexión. Tus viajes no se guardan en el dispositivo: conéctate para verlos o guardar cambios.</p>}
      {update && (
        <div role="alert" className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border-2 border-sea bg-card p-4">
          <p className="flex-1">Hay una versión nueva. Guarda lo que estés escribiendo antes de actualizar.</p>
          <button onClick={() => updateServiceWorker(true)} className={button}>Actualizar</button>
          <button onClick={() => setUpdate(false)} className={secondary}>Luego</button>
        </div>
      )}
    </>
  )
}

export function Install() {
  const event = useSyncExternalStore(subscribe, () => installEvent)
  const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)
  if (standalone) return null
  async function install() {
    await event!.prompt()
    installEvent = null; emit()
  }
  return (
    <section className={card}>
      <h2 className="text-xl font-bold">Instalar TripMates</h2>
      {event ? <button onClick={install} className={button}>Instalar app</button>
        : ios ? (
          <ol className="list-decimal space-y-1 pl-5">
            <li>Abre esta página en Safari.</li>
            <li>Pulsa el botón Compartir (cuadrado con flecha hacia arriba).</li>
            <li>Elige «Añadir a pantalla de inicio» y pulsa «Añadir».</li>
            <li>Abre el icono nuevo e inicia sesión.</li>
          </ol>
        ) : <p className="text-muted">En Chrome o Edge usa el menú y «Instalar app» o el icono de la barra de direcciones. Si no aparece, puede que ya esté instalada o que el navegador no lo permita.</p>}
    </section>
  )
}
