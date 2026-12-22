import type { LucideIcon } from 'lucide-react'

type Props = { title: string; icon: LucideIcon; heading: string; text: string }

export default function EmptyState({ title, icon: Icon, heading, text }: Props) {
  return (
    <>
      <h1 className="text-3xl font-bold">{title}</h1>
      <section className="mt-6 rounded-3xl border border-dashed border-line p-8 text-center">
        <Icon className="mx-auto text-sea" size={40} aria-hidden />
        <h2 className="mt-4 text-xl font-bold">{heading}</h2>
        <p className="mx-auto mt-2 max-w-sm text-muted">{text}</p>
      </section>
    </>
  )
}
