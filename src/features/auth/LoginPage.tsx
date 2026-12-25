import { Link } from 'react-router-dom'
import { Mail, MessageCircle } from 'lucide-react'
import { AuthForm, Field, PasswordField } from './AuthForm'

export function LoginPage() {
  return (
    <AuthForm
      endpoint="/auth/login"
      title="Tekrar Hoş Geldin"
      description="Hesabınıza giriş yaparak sohbete devam edin"
      icon={MessageCircle}
      submitLabel="Giriş Yap"
      fallbackError="Giriş başarısız oldu."
      footer={
        <>
          Henüz hesabın yok mu?{' '}
          <Link to="/register" className="font-semibold text-blue-600 hover:underline dark:text-blue-400">
            Hemen Kayıt Ol
          </Link>
        </>
      }
    >
      <Field label="Email Adresi" icon={Mail} name="email" type="email" autoComplete="email" placeholder="ornek@email.com" />
      <PasswordField autoComplete="current-password" />
    </AuthForm>
  )
}
