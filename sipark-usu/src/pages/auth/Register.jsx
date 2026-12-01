import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { authErrorMessage } from '../../lib/authErrors'
import { passwordStrength, validateEmail } from '../../lib/utils'
import { Alert, Button, Checkbox, FormField, Icon, Input } from '../../components/ui'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    campusIdentifier: '',
    phone: '',
    password: '',
    confirmPassword: '',
    terms: false,
  })
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [loading, setLoading] = useState(false)

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: '' }))
  }

  function validate() {
    const next = {}
    if (!form.fullName.trim() || form.fullName.trim().length < 3) {
      next.fullName = 'Nama lengkap minimal 3 karakter.'
    }
    if (!validateEmail(form.email)) next.email = 'Format email tidak valid.'
    if (!form.campusIdentifier.trim()) {
      next.campusIdentifier = 'Identitas kampus wajib diisi (NIM/NIP).'
    }
    if (form.phone && !/^[0-9+\-\s]{8,20}$/.test(form.phone)) {
      next.phone = 'Nomor telepon tidak valid.'
    }
    if (form.password.length < 8) next.password = 'Password minimal 8 karakter.'
    if (form.password !== form.confirmPassword) next.confirmPassword = 'Konfirmasi password tidak sama.'
    if (!form.terms) next.terms = 'Anda harus menyetujui ketentuan penggunaan data.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitError('')
    if (!validate()) return

    setLoading(true)
    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email,
        password: form.password,
        campusIdentifier: form.campusIdentifier.trim(),
        phone: form.phone.trim(),
      })
      navigate('/dashboard', { replace: true })
    } catch (error) {
      setSubmitError(authErrorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  const strength = passwordStrength(form.password)

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-headline text-headline-lg-mobile text-light-on-surface md:text-headline-lg">
          Buat Akun SIPARK
        </h1>
        <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
          Akun diperlukan untuk mengirim laporan dan memantau penanganannya.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {submitError && <Alert tone="error" title="Registrasi gagal">{submitError}</Alert>}

        <FormField label="Nama lengkap" htmlFor="fullName" required error={errors.fullName}>
          <Input
            id="fullName"
            value={form.fullName}
            onChange={(event) => update('fullName', event.target.value)}
            placeholder="Nama sesuai identitas kampus"
            autoComplete="name"
          />
        </FormField>

        <FormField label="Email" htmlFor="email" required error={errors.email}>
          <Input
            id="email"
            type="email"
            value={form.email}
            onChange={(event) => update('email', event.target.value)}
            placeholder="nama@usu.ac.id"
            autoComplete="email"
          />
        </FormField>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            label="NIM / NIP"
            htmlFor="campusIdentifier"
            required
            error={errors.campusIdentifier}
            hint="Contoh: USU-MHS-2214010"
          >
            <Input
              id="campusIdentifier"
              value={form.campusIdentifier}
              onChange={(event) => update('campusIdentifier', event.target.value)}
              placeholder="Identitas kampus"
            />
          </FormField>
          <FormField label="Nomor telepon (opsional)" htmlFor="phone" error={errors.phone}>
            <Input
              id="phone"
              value={form.phone}
              onChange={(event) => update('phone', event.target.value)}
              placeholder="08xx-xxxx-xxxx"
              autoComplete="tel"
            />
          </FormField>
        </div>

        <FormField label="Password" htmlFor="password" required error={errors.password}>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={(event) => update('password', event.target.value)}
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
          {form.password && (
            <div className="mt-1 flex items-center gap-2">
              <div className="flex flex-1 gap-1">
                {[1, 2, 3, 4].map((level) => (
                  <span
                    key={level}
                    className={`h-1.5 flex-1 rounded-full ${
                      strength.score >= level
                        ? strength.score <= 1
                          ? 'bg-light-error'
                          : strength.score === 2
                            ? 'bg-warning'
                            : 'bg-success'
                        : 'bg-light-surface-container-high'
                    }`}
                  />
                ))}
              </div>
              <span className="font-body text-body-sm text-light-on-surface-variant">{strength.label}</span>
            </div>
          )}
        </FormField>

        <FormField label="Konfirmasi password" htmlFor="confirmPassword" required error={errors.confirmPassword}>
          <Input
            id="confirmPassword"
            type={showPassword ? 'text' : 'password'}
            value={form.confirmPassword}
            onChange={(event) => update('confirmPassword', event.target.value)}
            placeholder="Ulangi password"
            autoComplete="new-password"
          />
        </FormField>

        <FormField error={errors.terms}>
          <Checkbox
            label="Saya menyetujui ketentuan penggunaan dan memahami bahwa data pribadi saya diproses seperlunya untuk layanan parkir kampus."
            checked={form.terms}
            onChange={(event) => update('terms', event.target.checked)}
          />
        </FormField>

        <Button type="submit" loading={loading} className="w-full" size="lg">
          Daftar
        </Button>
      </form>

      <p className="mt-5 text-center font-body text-body-sm text-light-on-surface-variant">
        Sudah memiliki akun?{' '}
        <Link to="/login" className="font-label text-light-primary hover:underline">
          Masuk
        </Link>
      </p>

      <div className="mt-6 rounded border border-light-outline-variant p-3">
        <p className="flex items-start gap-2 font-body text-body-sm text-light-on-surface-variant">
          <Icon name="info" className="mt-0.5 text-title-md text-light-primary" />
          Akun baru memiliki role Pengguna. Perubahan role hanya dapat dilakukan administrator dan
          tercatat pada activity log.
        </p>
      </div>
    </div>
  )
}
