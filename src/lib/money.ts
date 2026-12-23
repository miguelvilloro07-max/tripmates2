// Todo en céntimos enteros
export function toCents(text: string): number | null {
  const m = text.trim().replace(',', '.').match(/^(\d{1,9})(?:\.(\d{1,2}))?$/)
  return m ? Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0')) : null
}
export const eur = (c: number) => (c / 100).toLocaleString('es', { style: 'currency', currency: 'EUR' })

// Igual que el redondeo de la base de datos. El tipo lleva 8 decimales.
export function convert(cents: number, rate: string) {
  const [i, d = ''] = rate.split('.')
  const scaled = BigInt(i + d.padEnd(8, '0').slice(0, 8))
  return Number((BigInt(cents) * scaled + 50000000n) / 100000000n)
}

// Reparte según pesos sin perder céntimos (restos mayores)
export function allocate(total: number, weights: number[]) {
  const sum = weights.reduce((a, b) => a + BigInt(b), 0n)
  const exact = weights.map(w => BigInt(total) * BigInt(w))
  const parts = exact.map(x => Number(x / sum))
  let left = total - parts.reduce((a, b) => a + b, 0)
  const order = exact.map((x, i) => [Number(x % sum), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1])
  for (const [, i] of order) if (left-- > 0) parts[i]++
  return parts
}

export function balances(expenses: { paid_by: string; eur_cents: number; shares: Record<string, number> }[],
  payments: { from_user: string; to_user: string; cents: number }[]) {
  const b: Record<string, number> = {}
  const add = (u: string, c: number) => { b[u] = (b[u] ?? 0) + c }
  for (const e of expenses) {
    add(e.paid_by, e.eur_cents)
    for (const [u, c] of Object.entries(e.shares)) add(u, -c)
  }
  for (const p of payments) { add(p.from_user, p.cents); add(p.to_user, -p.cents) }
  return b
}

// El que más debe paga al que más se le debe
export function settle(b: Record<string, number>) {
  const list = Object.entries(b).map(([user, c]) => ({ user, c }))
  const out: { from: string; to: string; cents: number }[] = []
  for (;;) {
    list.sort((x, y) => x.c - y.c || x.user.localeCompare(y.user))
    const debtor = list[0], creditor = list[list.length - 1]
    if (!debtor || debtor.c >= 0 || creditor.c <= 0) return out
    const cents = Math.min(-debtor.c, creditor.c)
    out.push({ from: debtor.user, to: creditor.user, cents })
    debtor.c += cents; creditor.c -= cents
  }
}
