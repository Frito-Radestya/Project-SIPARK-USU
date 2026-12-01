import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { authErrorMessage } from '../../lib/authErrors'
import { validateEmail } from '../../lib/utils'
import { Alert, Button, FormField, Icon, Input } from '../../components/ui'

export default function ForgotPassword() {
  const { resetPassword, isDemo } = useAuth()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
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

  return (
    <div>
      <div className="mb-6">
        <Link to="/login" className="mb-4 inline-flex items-center gap-1.5 font-label text-label-sm text-light-primary hover:underline">
          <Icon name="arrow_back" className="text-[1.1em]" />
          Kembali ke login
        </Link>
        <h1 className="font-headline text-headline-lg-mobile text-light-on-surface md:text-headline-lg">
          Lupa Password
        </h1>
        <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
          Masukkan email akun Anda. Kami akan mengirimkan tautan untuk mengatur ulang password.
        </p>
      </div>

      {isDemo && (
        <Alert tone="info" title="Mode demo" className="mb-4">
          Pengiriman email tidak tersedia pada mode demo. Gunakan akun demo yang tertera di halaman
          login untuk mencoba aplikasi.
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {error && <Alert tone="error" title="Gagal mengirim tautan">{error}</Alert>}
        {message && <Alert tone="success" title="Permintaan diterima">{message}</Alert>}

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

        <Button type="submit" loading={loading} className="w-full" size="lg" icon="send">
          Kirim Tautan Reset
        </Button>
      </form>

      <div className="mt-6 rounded border border-light-outline-variant p-3">
        <p className="flex items-start gap-2 font-body text-body-sm text-light-on-surface-variant">
          <Icon name="lock" className="mt-0.5 text-title-md text-light-primary" />
          Demi keamanan, kami tidak mengonfirmasi apakah suatu email terdaftar. Periksa kotak masuk
          dan folder spam Anda.
        </p>
      </div>
    </div>
  )
}
