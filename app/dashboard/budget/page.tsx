import { createClient } from '@/lib/supabase/server'
import { addExpense, deleteExpense, updateCategoryLimit, addCategory } from './actions'
import { Plus, Trash2, Check, Tag } from 'lucide-react'

export default async function BudgetPage() {
  const supabase = await createClient()

  const now = new Date()
  const todayStr = now.toISOString().split('T')[0]
  const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString()
    .split('T')[0]

  const [{ data: categories }, { data: expenses }] = await Promise.all([
    supabase
      .from('budget_categories')
      .select('*')
      .order('name', { ascending: true }),
    supabase
      .from('budget_expenses')
      .select('*, budget_categories(name, color)')
      .order('expense_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(50),
  ])

  // Obliczanie wydatków w bieżącym miesiącu dla każdej kategorii
  const monthlyExpenses =
    expenses?.filter((e) => e.expense_date >= firstDayOfMonth) || []

  const spentByCategory: Record<string, number> = {}
  monthlyExpenses.forEach((exp) => {
    if (exp.category_id) {
      spentByCategory[exp.category_id] =
        (spentByCategory[exp.category_id] || 0) + Number(exp.amount)
    }
  })

  const totalSpentMonth = monthlyExpenses.reduce(
    (sum, exp) => sum + Number(exp.amount),
    0
  )
  const totalLimitMonth =
    categories?.reduce((sum, cat) => sum + Number(cat.monthly_limit), 0) || 0

  return (
    <div className="space-y-8">
      {/* Nagłówek */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Budżet i wydatki</h1>
          <p className="text-slate-400 mt-1">
            Wydano w tym miesiącu:{' '}
            <span className="text-white font-semibold">
              {totalSpentMonth.toFixed(2)} zł
            </span>{' '}
            / {totalLimitMonth.toFixed(2)} zł
          </p>
        </div>
      </div>

      {/* Formularz dodawania wydatku */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Plus className="w-5 h-5 text-emerald-400" />
          Dodaj nowy wydatek
        </h2>

        <form action={addExpense} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Kwota (zł) *</label>
            <input
              name="amount"
              type="number"
              step="0.01"
              min="0.01"
              required
              placeholder="0.00"
              className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Kategoria</label>
            <select
              name="category_id"
              className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
            >
              {categories?.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Data</label>
            <input
              name="expense_date"
              type="date"
              defaultValue={todayStr}
              required
              className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Opis / Notatka</label>
            <input
              name="note"
              type="text"
              placeholder="np. Zakupy Biedronka"
              className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-2 px-4 rounded-lg transition cursor-pointer"
            >
              Zapisz wydatek
            </button>
          </div>
        </form>
      </div>

      {/* Sekcja 2-kolumnowa: Limity kategorii + Lista transakcji */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lewa kolumna: Kategorie i edycja limitów */}
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Tag className="w-4 h-4 text-blue-400" />
              Limity kategorii (mies.)
            </h2>

            <div className="space-y-5">
              {categories?.map((cat) => {
                const spent = spentByCategory[cat.id] || 0
                const limit = Number(cat.monthly_limit)
                const percent =
                  limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0

                return (
                  <div key={cat.id} className="space-y-2 pb-4 border-b border-slate-800 last:border-b-0 last:pb-0">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full inline-block"
                          style={{ backgroundColor: cat.color || '#3b82f6' }}
                        />
                        <span className="font-medium text-slate-200">{cat.name}</span>
                      </div>
                      <span className="text-xs text-slate-400">
                        {spent.toFixed(0)} / {limit.toFixed(0)} zł
                      </span>
                    </div>

                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${percent}%`,
                          backgroundColor: percent > 90 ? '#ef4444' : cat.color || '#3b82f6',
                        }}
                      />
                    </div>

                    {/* Mini formularz zmiany limitu */}
                    <form action={updateCategoryLimit} className="flex items-center gap-2 pt-1">
                      <input type="hidden" name="id" value={cat.id} />
                      <input
                        name="monthly_limit"
                        type="number"
                        step="10"
                        min="0"
                        defaultValue={limit}
                        className="w-full px-2.5 py-1 text-xs rounded bg-slate-800 border border-slate-700 text-slate-200 focus:outline-none focus:border-blue-500"
                      />
                      <button
                        type="submit"
                        title="Zapisz nowy limit"
                        className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  </div>
                )
              })}
            </div>

            {/* Dodawanie nowej kategorii */}
            <form action={addCategory} className="mt-6 pt-4 border-t border-slate-800 space-y-2">
              <p className="text-xs font-medium text-slate-400">Nowa kategoria</p>
              <div className="flex gap-2">
                <input
                  name="name"
                  type="text"
                  required
                  placeholder="Nazwa (np. Paliwo)"
                  className="flex-1 px-2.5 py-1.5 text-xs rounded-lg bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
                />
                <input
                  name="color"
                  type="color"
                  defaultValue="#f59e0b"
                  title="Wybierz kolor"
                  className="w-8 h-8 rounded bg-slate-800 border border-slate-700 cursor-pointer"
                />
              </div>
              <div className="flex gap-2">
                <input
                  name="monthly_limit"
                  type="number"
                  step="10"
                  min="0"
                  placeholder="Limit (zł)"
                  className="flex-1 px-2.5 py-1.5 text-xs rounded-lg bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition cursor-pointer"
                >
                  Dodaj
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Prawa kolumna (2/3 szerokości): Lista transakcji */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4">
            Ostatnie wydatki
          </h2>

          {!expenses || expenses.length === 0 ? (
            <p className="text-slate-500 text-sm py-8 text-center">
              Brak zapisanych wydatków. Dodaj pierwszy wydatek powyżej!
            </p>
          ) : (
            <div className="divide-y divide-slate-800">
              {expenses.map((expense) => {
                const category = expense.budget_categories as {
                  name: string
                  color: string
                } | null

                return (
                  <div
                    key={expense.id}
                    className="py-3.5 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: category?.color || '#64748b' }}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">
                          {expense.note || category?.name || 'Wydatek'}
                        </p>
                        <p className="text-xs text-slate-400">
                          {category?.name || 'Bez kategorii'} • {expense.expense_date}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <span className="text-sm font-semibold text-white">
                        -{Number(expense.amount).toFixed(2)} zł
                      </span>

                      <form action={deleteExpense}>
                        <input type="hidden" name="id" value={expense.id} />
                        <button
                          type="submit"
                          title="Usuń wydatek"
                          className="p-1.5 text-slate-500 hover:text-red-400 rounded-lg hover:bg-slate-800 transition cursor-pointer"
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
    </div>
  )
}