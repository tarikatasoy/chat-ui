import { useId, useState, type ComponentProps, type FormEvent, type ReactNode } from 'react'
import { Eye, EyeOff, Loader2, Lock, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { apiClient, errorMessage } from '@/lib/api'
import { useAppDispatch } from '@/store'
import type { User } from '@/types'
import { setCredentials } from './authSlice'

interface FieldProps extends ComponentProps<'input'> {
  label: string
  icon: LucideIcon
  hint?: string
  trailing?: ReactNode
}

export function Field({ label, icon: Icon, hint, trailing, ...input }: FieldProps) {
  const id = useId()
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Icon className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
        <Input id={id} required className="h-11 rounded-xl bg-white/60 px-10 dark:bg-slate-800/60" {...input} />
        {trailing}
      </div>
      {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
    </div>
  )
}

export function PasswordField(props: Omit<FieldProps, 'icon' | 'type' | 'label'>) {
  const [visible, setVisible] = useState(false)
  const label = visible ? 'Şifreyi gizle' : 'Şifreyi göster'
  return (
    <Field
      {...props}
      label="Şifre"
      icon={Lock}
      name="password"
      type={visible ? 'text' : 'password'}
      trailing={
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={label}
          title={label}
          className="absolute top-1/2 right-1 -translate-y-1/2 text-slate-400"
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff /> : <Eye />}
        </Button>
      }
    />
  )
}

interface AuthFormProps {
  endpoint: '/auth/login' | '/auth/register'
  title: string
  description: string
  icon: LucideIcon
  submitLabel: string
  fallbackError: string
  /** Form alanları; değerler `name` özelliğiyle okunur */
  children: ReactNode
  footer: ReactNode
}

/** Giriş ve kayıt sayfalarının ortak kabuğu: alanları gönderir, dönen oturumu saklar */
export function AuthForm({ endpoint, title, description, icon: Icon, submitLabel, fallbackError, children, footer }: AuthFormProps) {
  const dispatch = useAppDispatch()
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const values = Object.fromEntries(new FormData(e.currentTarget))
    setError('')
    setIsLoading(true)
    try {
      const { data } = await apiClient.post<{ token: string; user: User }>(endpoint, values)
      dispatch(setCredentials(data)) // yönlendirmeyi GuestRoute yapar
    } catch (err) {
      setError(errorMessage(err, fallbackError))
      setIsLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-100 p-4 dark:from-slate-950 dark:via-slate-900 dark:to-slate-800">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="animate-blob absolute -top-4 -left-4 size-72 rounded-full bg-gradient-to-r from-blue-400 to-purple-600 opacity-20 blur-3xl" />
        <div className="animate-blob absolute -top-4 -right-4 size-72 rounded-full bg-gradient-to-r from-purple-400 to-pink-600 opacity-20 blur-3xl [animation-delay:2s]" />
        <div className="animate-blob absolute -bottom-8 left-20 size-72 rounded-full bg-gradient-to-r from-indigo-400 to-blue-600 opacity-20 blur-3xl [animation-delay:4s]" />
      </div>

      <Card className="relative w-full max-w-md border-white/20 bg-white/80 shadow-2xl backdrop-blur-md dark:border-slate-700/50 dark:bg-slate-900/80">
        <CardHeader className="justify-items-center gap-4 text-center">
          <div className="flex size-16 items-center justify-center rounded-2xl bg-gradient-to-r from-blue-500 to-purple-600 shadow-lg shadow-blue-500/25">
            <Icon className="size-8 text-white" />
          </div>
          <CardTitle className="text-3xl font-bold">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <CardContent className="space-y-5">
            {error && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800/40 dark:bg-red-900/20 dark:text-red-300">
                {error}
              </p>
            )}
            {children}
          </CardContent>
          <CardFooter className="flex-col gap-4">
            <Button
              type="submit"
              disabled={isLoading}
              className="h-11 w-full rounded-xl bg-gradient-to-r from-blue-500 to-purple-600 font-semibold text-white hover:from-blue-600 hover:to-purple-700"
            >
              {isLoading && <Loader2 className="animate-spin" />}
              {submitLabel}
            </Button>
            <p className="text-muted-foreground text-sm">{footer}</p>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
