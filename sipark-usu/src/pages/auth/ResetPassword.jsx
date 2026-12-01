import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { confirmPasswordReset, verifyPasswordResetCode } from 'firebase/auth'
import { auth, isFirebaseConfigured } from '../../config/firebase'
import { useAuth } from '../../context/AuthContext'
import { authErrorMessage } from '../../lib/authErrors'
import { passwordStrength, validateEmail } from '../../lib/utils'
import { Alert, Button, FormField, Icon, Input } from '../../components/ui'

export default function ResetPassword() {
  const { resetPassword, isDemo } = useAuth()
  const [searchParams] = useSearchParams()
  const oobCode = searchParams.get('oobCode')

  const [email, setEmail] = useState('')
  const [accountEmail, setAccountEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [verifying, setVerifying] = useState(Boolean(oobCode && isFirebaseConfigured))
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!oobCode || !isFirebaseConfigured) return
    verifyPasswordResetCode(auth, oobCode)
      .then((resolvedEmail) => {
        setAccountEmail(resolvedEmail)
        setEmail(resolvedEmail)
      })
      .catch((err) => setError(authErrorMessage(err)))
      .finally(() => setVerifying(false))
  }, [oobCode])

  async function handleRequest(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    if (!validateEmail(email)) {
      setError('Format email tidak valid.')
      return
    }
    setLoading(true)
    try {
      const result = await resetPassword(email)
      setMessage(result)
    } catch (err) {
      setError(authErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  async function handleReset(event) {
    event.preventDefault()
    setError('')
    if (password.length < 8) {
      setError('Password minimal 8 karakter.')
      return
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi password tidak sama.')
      return
    }
    setLoading(true)
    try {
      await confirmPasswordReset(auth, oobCode, password)
      setDone(true)
    } catch (err) {
      setError(authErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const strength = passwordStrength(password)

  if (verifying) {
    return (
      <div className="flex flex-col items-center gap-3 py-10">
        <span className="h-7 w-7 animate-spin rounded-full border-2 border-light-primary border-t-transparent" />
        <p className="font-body text-body-sm text-light-on-surface-variant">Memeriksa tautan reset…</p>
      </div>
    )
  }

  if (done) {
    return (
      <div>
        <div className="mb-6">
          <h1 className="font-headline text-headline-lg-mobile text-light-on-surface md:text-headline-lg">
            Password berhasil diubah
          </h1>
          <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
            Gunakan password baru Anda untuk masuk kembali ke SIPARK USU.
          </p>
        </div>
        <Alert tone="success" title="Selesai">
          Password akun {accountEmail || email} telah diperbarui.
        </Alert>
        <Button to="/login" className="mt-4 w-full" size="lg">
          Masuk Sekarang
        </Button>
      </div>
    )
  }

  if (oobCode && isFirebaseConfigured) {
    return (
      <div>
        <div className="mb-6">
          <h1 className="font-headline text-headline-lg-mobile text-light-on-surface md:text-headline-lg">
            Atur Password Baru
          </h1>
          <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
            {accountEmail ? `Akun: ${accountEmail}` : 'Masukkan password baru untuk akun Anda.'}
          </p>
        </div>

        <form onSubmit={handleReset} className="flex flex-col gap-4" noValidate>
          {error && <Alert tone="error" title="Gagal mengubah password">{error}</Alert>}

          <FormField label="Password baru" htmlFor="password" required>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Minimal 8 karakter"
                autoComplete="new-password"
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
            {password && (
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Kekuatan password: <span className="font-semibold text-light-primary">{strength.label}</span>
              </p>
            )}
          </FormField>

          <FormField label="Konfirmasi password baru" htmlFor="confirmPassword" required>
            <Input
              id="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Ulangi password baru"
              autoComplete="new-password"
            />
          </FormField>

          <Button type="submit" loading={loading} className="w-full" size="lg">
            Simpan Password Baru
          </Button>
        </form>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6">
        <Link to="/login" className="mb-4 inline-flex items-center gap-1.5 font-label text-label-sm text-light-primary hover:underline">
          <Icon name="arrow_back" className="text-[1.1em]" />
          Kembali ke login
        </Link>
        <h1 className="font-headline text-headline-lg-mobile text-light-on-surface md:text-headline-lg">
          Reset Password
        </h1>
        <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
          Tautan reset password hanya dapat digunakan melalui email resmi yang dikirim sistem.
        </p>
      </div>

      <Alert tone="info" title="Cara mengatur ulang password">
        Buka halaman <Link to="/forgot-password" className="font-label text-light-primary underline">Lupa Password</Link>,
        masukkan email terdaftar, lalu ikuti tautan pada email yang dikirim. Tautan memiliki masa
        berlaku terbatas.
      </Alert>

      {isDemo && (
        <Alert tone="warning" title="Mode demo" className="mt-4">
          Reset password melalui email tidak tersedia pada mode demo. Gunakan akun demo yang tertera
          pada halaman login.
        </Alert>
      )}

      {error && <Alert tone="error" title="Tautan tidak valid" className="mt-4">{error}</Alert>}
      {message && <Alert tone="success" title="Permintaan diterima" className="mt-4">{message}</Alert>}

      <form onSubmit={handleRequest} className="mt-4 flex flex-col gap-4" noValidate>
        <FormField label="Email terdaftar" htmlFor="email" required>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="nama@usu.ac.id"
            autoComplete="email"
          />
        </FormField>
        <Button type="submit" loading={loading} variant="outline" className="w-full" icon="send">
          Kirim Tautan Reset
        </Button>
      </form>
    </div>
  )
}
