import { useState } from 'react'
import { button, card, secondary } from './ui'

const steps = [
  ['👋 Bienvenido a TripMates', 'Aquí el grupo organiza el viaje: propuestas, votaciones, gastos, fotos y chat, todo en un sitio.'],
  ['🗳️ Decide con el grupo', 'Vota las opciones, propón ideas con 👍👎 y marca con ★ lo elegido para ver el presupuesto por persona.'],
  ['🤖 Pide a Muse', 'En Explorar, o escribiendo @Muse en el chat, pide vuelos, alojamiento o actividades y te deja opciones con enlace para votar.'],
]

export default function Welcome() {
  const [step, setStep] = useState(() => localStorage.getItem('welcome-done') ? -1 : 0)
  if (step < 0) return null
  const done = () => { localStorage.setItem('welcome-done', '1'); setStep(-1) }
  return (
    <section className={card} role="dialog" aria-label="Bienvenida a TripMates">
      <h2 className="text-xl font-bold">{steps[step][0]}</h2>
      <p>{steps[step][1]}</p>
      <p className="text-sm text-muted">{step + 1} de {steps.length}</p>
      <div className="flex gap-3">
        {step < steps.length - 1
          ? <button className={button} onClick={() => setStep(step + 1)}>Siguiente</button>
          : <button className={button} onClick={done}>¡Vamos!</button>}
        <button className={secondary} onClick={done}>Saltar</button>
      </div>
    </section>
  )
}
