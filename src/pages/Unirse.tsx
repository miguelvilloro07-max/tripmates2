import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import RequireAuth from '../components/RequireAuth'
import { Install } from '../components/Pwa'
import { supabase } from '../lib/supabase'
import { button, card } from '../components/ui'

function Join() {
  const { code = '' } = useParams()
  const [error, setError] = useState('')
  const [joining, setJoining] = useState(true)
  const tried = useRef(false)
  const navigate = useNavigate()
  async function join() {
    setJoining(true); setError('')
    const { data, error } = await supabase.rpc('join_trip', { code })
    if (error) { setJoining(false); setError('No se pudo unir. El enlace puede haber caducado: pide uno nuevo a quien te invitó.') }
    else navigate(`/viajes/${data}`, { replace: true })
  }
  useEffect(() => {
    if (tried.current) return
    tried.current = true
    join()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <>
      <section className={card}>
        <h1 className="text-2xl font-bold">🎉 Te han invitado a un viaje</h1>
        <p>{joining ? 'Entrando al viaje…' : 'Ya casi estás dentro.'}</p>
        {error && <><p role="alert">{error}</p><button onClick={join} className={button}>Reintentar</button></>}
      </section>
      <Install />
    </>
  )
}

export default function Unirse() {
  return <RequireAuth>{() => <Join />}</RequireAuth>
}
