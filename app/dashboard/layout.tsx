import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { signout } from '@/app/login/actions'
import { LayoutDashboard, Wallet, Repeat, LogOut, PlusCircle } from 'lucide-react'

const modules = [
  { name: 'Pulpit główny', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Budżet i wydatki', href: '/dashboard/budget', icon: Wallet },
  { name: 'Subskrypcje', href: '/dashboard/subscriptions', icon: Repeat },
]

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row">
      {/* Menu boczne (Sidebar) */}
      <aside className="w-full md:w-64 bg-slate-900 border-b md:border-b-0 md:border-r border-slate-800 flex flex-col justify-between p-4">
        <div>
          <div className="px-3 py-2 mb-6">
            <span className="text-xl font-bold tracking-tight text-white">Personal Hub</span>
            <p className="text-xs text-slate-400 truncate mt-1">{user.email}</p>
          </div>

          <nav className="space-y-1">
            {modules.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
                >
                  <Icon className="w-4 h-4 text-blue-400" />
                  {item.name}
                </Link>
              )
            })}
          </nav>

          {/* Zapowiedź modułowości */}
          <div className="mt-8 px-3">
            <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold mb-2">
              Kolejne moduły
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-500 py-1.5">
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Promocje bankowe (wkrótce)</span>
            </div>
          </div>
        </div>

        <form action={signout} className="mt-6 pt-4 border-t border-slate-800">
          <button
            type="submit"
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-slate-400 hover:text-red-400 hover:bg-slate-800/50 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Wyloguj się
          </button>
        </form>
      </aside>

      {/* Główna zawartość wybranego modułu */}
      <main className="flex-1 p-6 md:p-10 max-w-6xl mx-auto w-full">
        {children}
      </main>
    </div>
  )
}