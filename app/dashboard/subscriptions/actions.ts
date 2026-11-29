'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function addSubscription(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    console.error('Brak zalogowanego użytkownika!')
    return
  }

  const name = (formData.get('name') as string)?.trim()
  const amount = parseFloat(formData.get('amount') as string)
  const billingCycle = (formData.get('billing_cycle') as string) || 'monthly'
  const nextPaymentDate = formData.get('next_payment_date') as string
  const label = (formData.get('label') as string)?.trim() || null

  if (!name || isNaN(amount) || amount <= 0 || !nextPaymentDate) return

  const { error } = await supabase.from('subscriptions').insert({
    user_id: user.id,
    name,
    amount,
    billing_cycle: billingCycle,
    next_payment_date: nextPaymentDate,
    label,
    is_active: true,
  })

  if (error) {
    console.error('BŁĄD ZAPISU SUBSKRYPCJI:', error)
    return
  }

  revalidatePath('/dashboard/subscriptions')
  revalidatePath('/dashboard')
}

export async function recordSubscriptionPayment(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const id = formData.get('id') as string
  const name = formData.get('name') as string
  const amount = parseFloat(formData.get('amount') as string)
  const billingCycle = formData.get('billing_cycle') as string
  const currentDueDate = formData.get('next_payment_date') as string

  if (!id || !currentDueDate) return

  const dateObj = new Date(currentDueDate)
  if (billingCycle === 'yearly') {
    dateObj.setFullYear(dateObj.getFullYear() + 1)
  } else {
    dateObj.setMonth(dateObj.getMonth() + 1)
  }
  const newDueDate = dateObj.toISOString().split('T')[0]

  await supabase
    .from('subscriptions')
    .update({ next_payment_date: newDueDate })
    .eq('id', id)

  const { data: categories } = await supabase
    .from('budget_categories')
    .select('id, name')

  const subCategory =
    categories?.find((c) => c.name.toLowerCase().includes('subskrypcj')) ||
    categories?.[0]

  const todayStr = new Date().toISOString().split('T')[0]

  await supabase.from('budget_expenses').insert({
    user_id: user.id,
    category_id: subCategory?.id || null,
    amount,
    note: `Subskrypcja: ${name}`,
    expense_date: todayStr,
  })

  revalidatePath('/dashboard/subscriptions')
  revalidatePath('/dashboard/budget')
  revalidatePath('/dashboard')
}

export async function toggleSubscription(formData: FormData) {
  const supabase = await createClient()
  const id = formData.get('id') as string
  const isActive = formData.get('is_active') === 'true'

  await supabase
    .from('subscriptions')
    .update({ is_active: !isActive })
    .eq('id', id)

  revalidatePath('/dashboard/subscriptions')
  revalidatePath('/dashboard')
}

export async function deleteSubscription(formData: FormData) {
  const supabase = await createClient()
  const id = formData.get('id') as string
  if (!id) return

  await supabase.from('subscriptions').delete().eq('id', id)

  revalidatePath('/dashboard/subscriptions')
  revalidatePath('/dashboard')
}