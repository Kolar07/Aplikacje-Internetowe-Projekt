'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function addExpense(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const amount = parseFloat(formData.get('amount') as string)
  const categoryId = formData.get('category_id') as string
  const note = (formData.get('note') as string) || null
  const expenseDate = (formData.get('expense_date') as string) || new Date().toISOString().split('T')[0]

  if (isNaN(amount) || amount <= 0) return

  await supabase.from('budget_expenses').insert({
    user_id: user.id,
    category_id: categoryId || null,
    amount,
    note,
    expense_date: expenseDate,
  })

  revalidatePath('/dashboard/budget')
  revalidatePath('/dashboard')
}

export async function deleteExpense(formData: FormData) {
  const supabase = await createClient()
  const id = formData.get('id') as string
  if (!id) return

  await supabase.from('budget_expenses').delete().eq('id', id)

  revalidatePath('/dashboard/budget')
  revalidatePath('/dashboard')
}

export async function updateCategoryLimit(formData: FormData) {
  const supabase = await createClient()
  const id = formData.get('id') as string
  const monthlyLimit = parseFloat(formData.get('monthly_limit') as string)

  if (!id || isNaN(monthlyLimit) || monthlyLimit < 0) return

  await supabase
    .from('budget_categories')
    .update({ monthly_limit: monthlyLimit })
    .eq('id', id)

  revalidatePath('/dashboard/budget')
  revalidatePath('/dashboard')
}

export async function addCategory(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const name = (formData.get('name') as string)?.trim()
  const monthlyLimit = parseFloat(formData.get('monthly_limit') as string) || 0
  const color = (formData.get('color') as string) || '#3b82f6'

  if (!name) return

  await supabase.from('budget_categories').insert({
    user_id: user.id,
    name,
    monthly_limit: monthlyLimit,
    color,
  })

  revalidatePath('/dashboard/budget')
  revalidatePath('/dashboard')
}