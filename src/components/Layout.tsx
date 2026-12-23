import { NavLink, Outlet } from 'react-router-dom'
import { navigation } from '../config/navigation'
import { PwaBanners } from './Pwa'

export default function Layout() {
  return (
    <div className="min-h-dvh md:pl-56">
      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-card pb-[env(safe-area-inset-bottom)] md:right-auto md:top-0 md:w-56 md:flex-col md:gap-1 md:border-r md:border-t-0 md:p-4">
        <p className="mb-6 hidden px-3 font-display text-2xl font-bold md:block">TripMates</p>
        {navigation.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) =>
            `flex flex-1 flex-col items-center gap-1 py-2 text-xs transition-colors md:flex-none md:flex-row md:gap-3 md:rounded-xl md:px-3 md:py-3 md:text-base ${isActive ? 'font-semibold text-sea md:bg-bg' : 'text-muted'}`}>
            <Icon size={22} aria-hidden />{label}
          </NavLink>
        ))}
      </nav>
      <main className="mx-auto max-w-3xl px-5 pb-28 pt-[calc(2rem+env(safe-area-inset-top))] md:pb-10">
        <PwaBanners />
        <Outlet />
      </main>
    </div>
  )
}
