import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import RequireAuth from '../components/RequireAuth'
import { supabase } from '../lib/supabase'
import { button, card } from '../components/ui'

function Join() {
  const { code = '' } = useParams()
  const [error, setError] = useState('')
  const navigate = useNavigate()
  async function join() {
    const { data, error } = await supabase.rpc('join_trip', { code })
    if (error) setError('No se pudo unir. Comprueba el código o pide uno nuevo.')
    else navigate(`/viajes/${data}`, { replace: true })
  }
  return (
    <section className={card}>
      <h1 className="text-2xl font-bold">Te han invitado a un viaje</h1>
      <button onClick={join} className={button}>Unirme al viaje</button>
      {error && <p role="alert">{error}</p>}
    </section>
  )
}

export default function Unirse() {
  return <RequireAuth>{() => <Join />}</RequireAuth>
}
