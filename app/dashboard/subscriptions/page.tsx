import { createClient } from '@/lib/supabase/server'
import {
  addSubscription,
  recordSubscriptionPayment,
  toggleSubscription,
  deleteSubscription,
} from './actions'
import { Plus, CheckCircle2, PauseCircle, PlayCircle, Trash2, CreditCard, Calendar } from 'lucide-react'

export default async function SubscriptionsPage() {
  const supabase = await createClient()
  const todayStr = new Date().toISOString().split('T')[0]

  const { data: subscriptions } = await supabase
    .from('subscriptions')
    .select('*')
    .order('is_active', { ascending: false })
    .order('next_payment_date', { ascending: true })

  const activeSubs = subscriptions?.filter((s) => s.is_active) || []

  const monthlyTotal = activeSubs.reduce((sum, sub) => {
    const amount = Number(sub.amount)
    return sum + (sub.billing_cycle === 'yearly' ? amount / 12 : amount)
  }, 0)

  const yearlyTotal = monthlyTotal * 12

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Subskrypcje</h1>
          <p className="text-slate-400 mt-1">
            Stały koszt:{' '}
            <span className="text-white font-semibold">{monthlyTotal.toFixed(2)} zł / mies.</span>{' '}
            ({yearlyTotal.toFixed(2)} zł / rok)
          </p>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Plus className="w-5 h-5 text-blue-400" />
          Dodaj nową subskrypcję
        </h2>

        <form action={addSubscription} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-xs text-slate-400 mb-1">Nazwa usługi *</label>
            <input
              name="name"
              type="text"
              required
              placeholder="np. Spotify, Netflix, Siłownia"
              className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Kwota (zł) *</label>
            <input
              name="amount"
              type="number"
              step="0.01"
              min="0.01"
              required
              placeholder="29.99"
              className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Cykl rozliczeń</label>
            <select
              name="billing_cycle"
              className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
            >
              <option value="monthly">Miesięcznie</option>
              <option value="yearly">Rocznie</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Następna płatność *</label>
            <input
              name="next_payment_date"
              type="date"
              defaultValue={todayStr}
              required
              className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Etykieta / Karta</label>
            <input
              name="label"
              type="text"
              placeholder="np. Karta główna"
              className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-6 flex justify-end">
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-500 text-white font-medium py-2 px-6 rounded-lg transition cursor-pointer"
            >
              Dodaj subskrypcję
            </button>
          </div>
        </form>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <h2 className="text-lg font-semibold text-white mb-4">Twoje subskrypcje</h2>

        {!subscriptions || subscriptions.length === 0 ? (
          <p className="text-slate-500 text-sm py-8 text-center">
            Nie masz jeszcze żadnych dodanych subskrypcji.
          </p>
        ) : (
          <div className="space-y-3">
            {subscriptions.map((sub) => {
              const isOverdue = sub.is_active && sub.next_payment_date <= todayStr

              return (
                <div
                  key={sub.id}
                  className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-4 transition ${
                    sub.is_active
                      ? isOverdue
                        ? 'bg-amber-500/5 border-amber-500/40'
                        : 'bg-slate-800/40 border-slate-800'
                      : 'bg-slate-900/40 border-slate-800/60 opacity-60'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="font-semibold text-white text-base">{sub.name}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                        {sub.billing_cycle === 'yearly' ? 'Rocznie' : 'Miesięcznie'}
                      </span>
                      {!sub.is_active && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-500">
                          Wstrzymana
                        </span>
                      )}
                      {isOverdue && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-medium">
                          Termin płatności!
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        Następna opłata: <strong className="text-slate-200">{sub.next_payment_date}</strong>
                      </span>
                      {sub.label && (
                        <span className="flex items-center gap-1">
                          <CreditCard className="w-3.5 h-3.5" />
                          {sub.label}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-lg font-bold text-white mr-2">
                      {Number(sub.amount).toFixed(2)} zł
                    </span>

                    {sub.is_active && (
                      <form action={recordSubscriptionPayment}>
                        <input type="hidden" name="id" value={sub.id} />
                        <input type="hidden" name="name" value={sub.name} />
                        <input type="hidden" name="amount" value={sub.amount} />
                        <input type="hidden" name="billing_cycle" value={sub.billing_cycle} />
                        <input type="hidden" name="next_payment_date" value={sub.next_payment_date} />
                        <button
                          type="submit"
                          title="Przesuwa datę na kolejny okres i dodaje wydatek do budżetu"
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 transition cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Zaksięguj w budżecie
                        </button>
                      </form>
                    )}

                    <form action={toggleSubscription}>
                      <input type="hidden" name="id" value={sub.id} />
                      <input type="hidden" name="is_active" value={String(sub.is_active)} />
                      <button
                        type="submit"
                        title={sub.is_active ? 'Wstrzymaj subskrypcję' : 'Wznów subskrypcję'}
                        className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                      >
                        {sub.is_active ? (
                          <PauseCircle className="w-4 h-4" />
                        ) : (
                          <PlayCircle className="w-4 h-4" />
                        )}
                      </button>
                    </form>

                    <form action={deleteSubscription}>
                      <input type="hidden" name="id" value={sub.id} />
                      <button
                        type="submit"
                        title="Usuń subskrypcję"
                        className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800 transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </form>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}