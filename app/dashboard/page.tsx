import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Wallet, Repeat, ArrowRight, Calendar } from 'lucide-react'

export default async function DashboardPage() {
  const supabase = await createClient()

  // Początek bieżącego miesiąca (np. 2026-11-01)
  const now = new Date()
  const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString()
    .split('T')[0]

  // Pobranie wydatków z bieżącego miesiąca oraz limitów kategorii
  const [{ data: expenses }, { data: categories }, { data: subscriptions }] =
    await Promise.all([
      supabase
        .from('budget_expenses')
        .select('amount')
        .gte('expense_date', firstDayOfMonth),
      supabase.from('budget_categories').select('monthly_limit'),
      supabase
        .from('subscriptions')
        .select('*')
        .eq('is_active', true)
        .order('next_payment_date', { ascending: true }),
    ])

  const totalSpent =
    expenses?.reduce((sum, item) => sum + Number(item.amount), 0) || 0
  const totalBudgetLimit =
    categories?.reduce((sum, cat) => sum + Number(cat.monthly_limit), 0) || 0
  const budgetPercent =
    totalBudgetLimit > 0 ? Math.min(100, Math.round((totalSpent / totalBudgetLimit) * 100)) : 0

  // Koszt miesięczny subskrypcji (roczne dzielone przez 12)
  const monthlySubsCost =
    subscriptions?.reduce((sum, sub) => {
      const amount = Number(sub.amount)
      return sum + (sub.billing_cycle === 'yearly' ? amount / 12 : amount)
    }, 0) || 0

  const upcomingSubs = subscriptions?.slice(0, 3) || []

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white">Pulpit główny</h1>
        <p className="text-slate-400 mt-1">
          Podsumowanie Twoich aktywnych modułów w tym miesiącu
        </p>
      </div>

      {/* Kafelki modułów */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Kafelek 1: Budżet */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400">
                  <Wallet className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-semibold">Budżet miesięczny</h2>
              </div>
              <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-800 text-slate-300">
                {budgetPercent}% limitu
              </span>
            </div>

            <div className="mt-2">
              <span className="text-3xl font-bold text-white">
                {totalSpent.toFixed(2)} zł
              </span>
              <span className="text-slate-400 text-sm ml-2">
                / {totalBudgetLimit.toFixed(2)} zł
              </span>
            </div>

            {/* Pasek postępu */}
            <div className="w-full bg-slate-800 h-2.5 rounded-full mt-4 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  budgetPercent > 90 ? 'bg-red-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${budgetPercent}%` }}
              />
            </div>
          </div>

          <Link
            href="/dashboard/budget"
            className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-emerald-400 hover:text-emerald-300"
          >
            Otwórz moduł budżetu <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Kafelek 2: Subskrypcje */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400">
                  <Repeat className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-semibold">Subskrypcje</h2>
              </div>
              <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-800 text-slate-300">
                Aktywne: {subscriptions?.length || 0}
              </span>
            </div>

            <div className="mt-2">
              <span className="text-3xl font-bold text-white">
                {monthlySubsCost.toFixed(2)} zł
              </span>
              <span className="text-slate-400 text-sm ml-2">/ mies.</span>
            </div>

            <div className="mt-4 space-y-2">
              {upcomingSubs.length === 0 ? (
                <p className="text-sm text-slate-500">Brak aktywnych subskrypcji.</p>
              ) : (
                upcomingSubs.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between text-sm bg-slate-800/50 px-3 py-2 rounded-lg"
                  >
                    <span className="font-medium text-slate-200">{sub.name}</span>
                    <div className="flex items-center gap-3 text-slate-400">
                      <span className="flex items-center gap-1 text-xs">
                        <Calendar className="w-3 h-3" />
                        {sub.next_payment_date}
                      </span>
                      <span className="text-slate-200 font-semibold">
                        {Number(sub.amount).toFixed(2)} zł
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <Link
            href="/dashboard/subscriptions"
            className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-blue-400 hover:text-blue-300"
          >
            Zarządzaj subskrypcjami <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  )
}