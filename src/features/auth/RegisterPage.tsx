import { Link } from 'react-router-dom'
import { Mail, User, UserPlus } from 'lucide-react'
import { AuthForm, Field, PasswordField } from './AuthForm'

export function RegisterPage() {
  return (
    <AuthForm
      endpoint="/auth/register"
      title="Hemen Başla"
      description="Yeni bir hesap oluşturarak sohbet dünyasına katılın"
      icon={UserPlus}
      submitLabel="Kayıt Ol"
      fallbackError="Kayıt başarısız oldu."
      footer={
        <>
          Zaten hesabın var mı?{' '}
          <Link to="/login" className="font-semibold text-blue-600 hover:underline dark:text-blue-400">
            Giriş Yap
          </Link>
        </>
      }
    >
      <Field label="Kullanıcı Adı" icon={User} name="username" autoComplete="username" minLength={2} maxLength={32} placeholder="kullaniciadim" />
      <Field label="Email Adresi" icon={Mail} name="email" type="email" autoComplete="email" placeholder="ornek@email.com" />
      <PasswordField autoComplete="new-password" minLength={8} hint="En az 8 karakter" />
    </AuthForm>
  )
}
