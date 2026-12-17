import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { DEMO_ACCOUNTS } from '../../lib/demoData'
import { ROLE_HOME } from '../../lib/constants'
import { validateEmail } from '../../lib/utils'
import { authErrorMessage } from '../../lib/authErrors'
import { Alert, Button, FormField, Icon, Input } from '../../components/ui'

export default function Login() {
  const { user, login, isDemo } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const redirectParam = searchParams.get('redirect')

  const [email, setEmail] = useState(() => localStorage.getItem('sipark-remember-email') || '')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(Boolean(localStorage.getItem('sipark-remember-email')))
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (user) {
      const target = redirectParam || location.state?.from || ROLE_HOME[user.role] || '/dashboard'
      navigate(target, { replace: true })
    }
  }, [user, navigate, redirectParam, location.state])

  if (user) return <Navigate to={ROLE_HOME[user.role] || '/dashboard'} replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!validateEmail(email)) {
      setError('Format email tidak valid.')
      return
    }
    if (!password) {
      setError('Password wajib diisi.')
      return
    }

    setLoading(true)
    try {
      const account = await login(email, password)
      if (remember) {
        localStorage.setItem('sipark-remember-email', email.trim().toLowerCase())
      } else {
        localStorage.removeItem('sipark-remember-email')
      }
      const target = redirectParam || ROLE_HOME[account.role] || '/dashboard'
      navigate(target.startsWith('/') ? target : '/', { replace: true })
    } catch (err) {
      setError(authErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  function fillDemo(account) {
    setEmail(account.email)
    setPassword(account.password)
    setError('')
  }

  return (
    <div>
      <div className="mb-6">
        <Link to="/" className="mb-6 inline-flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant hover:text-light-primary lg:hidden">
          <Icon name="arrow_back" className="text-[1.1em]" />
          Beranda
        </Link>
        <h1 className="font-headline text-headline-lg-mobile text-light-on-surface md:text-headline-lg">
          Masuk ke SIPARK USU
        </h1>
        <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
          Gunakan akun sivitas akademika untuk mengelola laporan dan mengakses dashboard.
        </p>
      </div>

      {isDemo && (
        <div className="mb-5 rounded-md border border-dashed border-light-outline-variant bg-light-surface-container-low p-4">
          <div className="flex items-center gap-2">
            <Icon name="science" className="text-title-md text-light-primary" />
            <p className="font-label text-label-sm text-light-on-surface">Mode demo — akun uji</p>
          </div>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => fillDemo(account)}
                className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-2 text-left transition-colors hover:border-light-primary"
              >
                <span className="block font-label text-label-sm text-light-primary">{account.label}</span>
                <span className="block break-all font-body text-body-sm text-light-on-surface-variant">{account.email}</span>
                <span className="block font-mono text-[11px] text-light-outline">{account.password}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {error && <Alert tone="error" title="Gagal masuk">{error}</Alert>}

        <FormField label="Email" htmlFor="email" required>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="nama@usu.ac.id"
          />
        </FormField>

        <FormField label="Password" htmlFor="password" required>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Masukkan password"
              className="pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-light-on-surface-variant hover:bg-light-surface-container"
              aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
            >
              <Icon name={showPassword ? 'visibility_off' : 'visibility'} className="text-title-md" />
            </button>
          </div>
        </FormField>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="flex cursor-pointer items-center gap-2 font-body text-body-sm text-light-on-surface-variant">
            <input
              type="checkbox"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
              className="h-4 w-4 rounded border-light-outline text-light-primary focus:ring-light-primary"
            />
            Ingat email saya
          </label>
          <Link to="/forgot-password" className="font-label text-label-sm text-light-primary hover:underline">
            Lupa password?
          </Link>
        </div>

        <Button type="submit" loading={loading} className="w-full" size="lg">
          Masuk
        </Button>
      </form>

      <p className="mt-5 text-center font-body text-body-sm text-light-on-surface-variant">
        Belum memiliki akun?{' '}
        <Link to="/register" className="font-label text-light-primary hover:underline">
          Daftar sekarang
        </Link>
      </p>

      <div className="mt-6 rounded border border-light-outline-variant p-3">
        <p className="flex items-start gap-2 font-body text-body-sm text-light-on-surface-variant">
          <Icon name="shield" className="mt-0.5 text-title-md text-light-primary" />
          Role akun ditentukan oleh sistem. Anda tidak dapat memilih role pada halaman login.
        </p>
      </div>
    </div>
  )
}
