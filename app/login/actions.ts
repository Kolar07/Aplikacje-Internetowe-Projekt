'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function login(formData: FormData) {
  const supabase = await createClient()

  const email = formData.get('email') as string
  const password = formData.get('password') as string

  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    console.error('BŁĄD LOGOWANIA:', error)
    redirect(`/login?error=${encodeURIComponent(error.message)}`)
  }

  revalidatePath('/', 'layout')
  redirect('/dashboard')
}

export async function signup(formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const inviteCode = formData.get('inviteCode') as string

  console.log('Próba rejestracji dla URL:', process.env.NEXT_PUBLIC_SUPABASE_URL)

  if (inviteCode !== process.env.INVITE_CODE) {
    redirect('/login?error=Nieprawidłowy kod zaproszenia')
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({ email, password })

  if (error) {
    console.error('PEŁNY BŁĄD REJESTRACJI:', JSON.stringify(error, null, 2))
    redirect(`/login?error=${encodeURIComponent(error.message)}`)
  }

  console.log('SUKCES REJESTRACJI:', data.user?.id)
  revalidatePath('/', 'layout')
  redirect('/dashboard')
}

export async function signout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}