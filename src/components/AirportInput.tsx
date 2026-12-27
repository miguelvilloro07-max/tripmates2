import { useEffect, useState } from 'react'
import { loadAirports, suggestPlaces, type Airport, type Place } from '../lib/flights'
import { input } from './ui'

type Props = { label: string; value: Place[]; onChange: (v: Place[]) => void; multiple?: boolean }

export default function AirportInput({ label, value, onChange, multiple }: Props) {
  const [text, setText] = useState('')
  const [list, setList] = useState<Airport[]>([])
  useEffect(() => { loadAirports().then(setList) }, [])
  return (
    <div>
      <label className="block">{label}
        <input value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && e.preventDefault()} autoComplete="off" placeholder="Ciudad o código" className={input} />
      </label>
      {suggestPlaces(list, text).map(p => (
        <button type="button" key={p.label} className="block w-full border-b border-line p-2 text-left"
          onClick={() => { onChange(multiple ? [...value.filter(v => v.label !== p.label), p] : [p]); setText('') }}>{p.label}</button>
      ))}
      {value.map(p => (
        <button type="button" key={p.label} onClick={() => onChange(value.filter(v => v !== p))} className="mt-2 mr-2 rounded-full border border-sea px-3 py-1 text-sm">{p.label} ✕</button>
      ))}
    </div>
  )
}
