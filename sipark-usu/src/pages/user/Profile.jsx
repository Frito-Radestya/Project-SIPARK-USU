import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useCollection } from '../../hooks/useData'
import { ROLE_LABEL } from '../../lib/constants'
import { logActivity } from '../../lib/store'
import { uploadImage, validateImageFile } from '../../lib/upload'
import { formatDate, formatNumber, passwordStrength } from '../../lib/utils'
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  DataModeNotice,
  FormField,
  Icon,
  InfoRow,
  Input,
  PageHeader,
  ProgressBar,
} from '../../components/ui'

export default function Profile() {
  const { user, isDemo, updateProfileData, changePassword, logout } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const { data: reports } = useCollection('reports', { where: { field: 'reporterId', value: user?.id }, filter: (item) => item.reporterId === user?.id })

  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    campusIdentifier: user?.campusIdentifier || '',
    phone: user?.phone || '',
  })
  const [avatarFile, setAvatarFile] = useState(null)
  const [avatarPreview, setAvatarPreview] = useState('')
  const [profileErrors, setProfileErrors] = useState({})
  const [savingProfile, setSavingProfile] = useState(false)

  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' })
  const [passwordErrors, setPasswordErrors] = useState({})
  const [savingPassword, setSavingPassword] = useState(false)

  const [logoutOpen, setLogoutOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const strength = passwordStrength(passwords.next)

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setProfileErrors((current) => ({ ...current, [field]: '' }))
  }

  function handleAvatar(event) {
    const file = event.target.files?.[0]
    if (!file) return
    const error = validateImageFile(file)
    if (error) {
      toast(error, 'error')
      return
    }
    setAvatarFile(file)
    const reader = new FileReader()
    reader.onload = () => setAvatarPreview(reader.result)
    reader.readAsDataURL(file)
  }

  async function saveProfile(event) {
    event.preventDefault()
    const next = {}
    if (!form.fullName.trim() || form.fullName.trim().length < 3) {
      next.fullName = 'Nama lengkap minimal 3 karakter.'
    }
    if (form.phone && !/^[0-9+\s-]{8,20}$/.test(form.phone.trim())) {
      next.phone = 'Nomor telepon tidak valid.'
    }
    setProfileErrors(next)
    if (Object.keys(next).length) return

    setSavingProfile(true)
    try {
      let avatarUrl = user.avatarUrl || ''
      if (avatarFile) {
        avatarUrl = await uploadImage(avatarFile, 'avatars')
      }
      await updateProfileData({
        fullName: form.fullName.trim(),
        campusIdentifier: form.campusIdentifier.trim(),
        phone: form.phone.trim(),
        avatarUrl,
      })
      await logActivity({
        actor: user,
        action: 'Memperbarui profil pengguna',
        entityType: 'user',
        entityId: user.id,
        metadata: { avatarDiperbarui: Boolean(avatarFile) },
      })
      setAvatarFile(null)
      setAvatarPreview('')
      toast('Profil berhasil diperbarui.', 'success')
    } catch (error) {
      console.error(error)
      toast(error.message || 'Profil gagal diperbarui.', 'error')
    } finally {
      setSavingProfile(false)
    }
  }

  async function savePassword(event) {
    event.preventDefault()
    const next = {}
    if (!passwords.current) next.current = 'Masukkan password saat ini.'
    if (passwords.next.length < 8) next.next = 'Password baru minimal 8 karakter.'
    if (passwords.next !== passwords.confirm) next.confirm = 'Konfirmasi password tidak sama.'
    setPasswordErrors(next)
    if (Object.keys(next).length) return

    setSavingPassword(true)
    try {
      await changePassword(passwords.current, passwords.next)
      setPasswords({ current: '', next: '', confirm: '' })
      toast('Password berhasil diubah.', 'success')
    } catch (error) {
      console.error(error)
      setPasswordErrors({ current: error.message || 'Password gagal diubah.' })
    } finally {
      setSavingPassword(false)
    }
  }

  async function handleLogout() {
    setLoggingOut(true)
    try {
      await logout()
      navigate('/login', { replace: true })
    } finally {
      setLoggingOut(false)
      setLogoutOpen(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        eyebrow="Profil"
        title="Profil Pengguna"
        description="Kelola data akun, foto profil, dan keamanan akun SIPARK USU Anda."
        breadcrumb={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Profil' }]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="flex flex-col gap-4 lg:col-span-4">
          <Card className="p-5 text-center">
            <div className="relative mx-auto w-fit">
              <Avatar
                name={user?.fullName}
                src={avatarPreview || user?.avatarUrl}
                size="lg"
                className="h-24 w-24 text-headline-md"
              />
              <label
                htmlFor="avatar"
                className="absolute -bottom-1 -right-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-light-outline-variant bg-light-surface text-light-primary shadow-sm transition-colors hover:bg-light-surface-container"
                title="Ganti foto profil"
              >
                <Icon name="photo_camera" className="text-body-md" />
                <span className="sr-only">Ganti foto profil</span>
              </label>
              <input
                id="avatar"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatar}
                className="sr-only"
              />
            </div>

            <h2 className="mt-3 font-headline text-headline-sm text-light-on-surface">{user?.fullName}</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">{user?.email}</p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
              <Badge tone="gold" icon="verified_user">{ROLE_LABEL[user?.role] || 'Pengguna'}</Badge>
              <Badge tone={user?.accountStatus === 'aktif' ? 'success' : 'error'} icon="circle">
                {user?.accountStatus === 'aktif' ? 'Akun aktif' : 'Akun tidak aktif'}
              </Badge>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-light-outline-variant pt-4 text-left">
              <div>
                <dt className="font-body text-body-sm text-light-on-surface-variant">Total laporan</dt>
                <dd className="font-headline text-headline-md tabular-nums text-light-primary">
                  {formatNumber(reports.length)}
                </dd>
              </div>
              <div>
                <dt className="font-body text-body-sm text-light-on-surface-variant">Terdaftar sejak</dt>
                <dd className="font-body text-body-md text-light-on-surface">{formatDate(user?.createdAt)}</dd>
              </div>
            </dl>
          </Card>

          <Card className="p-5">
            <CardHeader title="Keamanan akun" description="Sesi dan tindakan keamanan." />
            <div className="mt-3 space-y-2">
              <Button variant="outline" className="w-full" icon="lock_reset" to="/forgot-password">
                Kirim tautan reset password
              </Button>
              <Button variant="danger" className="w-full" icon="logout" onClick={() => setLogoutOpen(true)}>
                Keluar dari akun
              </Button>
            </div>
            {isDemo && (
              <p className="mt-3 font-body text-body-sm text-light-on-surface-variant">
                Mode demo: perubahan profil dan password disimpan pada penyimpanan lokal peramban.
              </p>
            )}
          </Card>

          <DataModeNotice />
        </aside>

        <div className="flex flex-col gap-6 lg:col-span-8">
          <Card className="p-5">
            <CardHeader
              title="Data akun"
              description="Perbarui informasi kontak dan identitas kampus Anda."
            />
            <form onSubmit={saveProfile} className="mt-4 flex flex-col gap-4" noValidate>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="Nama lengkap" htmlFor="fullName" required error={profileErrors.fullName}>
                  <Input
                    id="fullName"
                    value={form.fullName}
                    onChange={(event) => update('fullName', event.target.value)}
                    autoComplete="name"
                  />
                </FormField>
                <FormField
                  label="Email"
                  htmlFor="email"
                  hint="Email digunakan untuk login dan tidak dapat diubah di sini."
                >
                  <Input id="email" value={form.email} disabled readOnly />
                </FormField>
                <FormField
                  label="NIM / NIP / Identitas kampus"
                  htmlFor="campusIdentifier"
                  hint="Opsional, membantu verifikasi saat pengaduan."
                >
                  <Input
                    id="campusIdentifier"
                    value={form.campusIdentifier}
                    onChange={(event) => update('campusIdentifier', event.target.value)}
                    placeholder="Contoh: 221401001"
                  />
                </FormField>
                <FormField label="Nomor telepon" htmlFor="phone" error={profileErrors.phone} hint="Opsional, tidak ditampilkan publik.">
                  <Input
                    id="phone"
                    value={form.phone}
                    onChange={(event) => update('phone', event.target.value)}
                    placeholder="08xxxxxxxxxx"
                    autoComplete="tel"
                  />
                </FormField>
              </div>

              {avatarFile && (
                <Alert tone="info" title="Foto profil baru dipilih">
                  {avatarFile.name} • {Math.round(avatarFile.size / 1024)} KB. Simpan perubahan untuk mengunggah.
                </Alert>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-light-outline-variant pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setForm({
                      fullName: user?.fullName || '',
                      email: user?.email || '',
                      campusIdentifier: user?.campusIdentifier || '',
                      phone: user?.phone || '',
                    })
                    setAvatarFile(null)
                    setAvatarPreview('')
                    setProfileErrors({})
                  }}
                >
                  Batalkan perubahan
                </Button>
                <Button type="submit" icon="save" loading={savingProfile}>
                  Simpan Profil
                </Button>
              </div>
            </form>
          </Card>

          <Card className="p-5">
            <CardHeader
              title="Ubah password"
              description="Gunakan minimal 8 karakter dengan kombinasi huruf dan angka."
            />
            <form onSubmit={savePassword} className="mt-4 flex flex-col gap-4" noValidate>
              <FormField label="Password saat ini" htmlFor="currentPassword" required error={passwordErrors.current}>
                <Input
                  id="currentPassword"
                  type="password"
                  value={passwords.current}
                  onChange={(event) => {
                    setPasswords((current) => ({ ...current, current: event.target.value }))
                    setPasswordErrors((current) => ({ ...current, current: '' }))
                  }}
                  autoComplete="current-password"
                />
              </FormField>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="Password baru" htmlFor="newPassword" required error={passwordErrors.next}>
                  <Input
                    id="newPassword"
                    type="password"
                    value={passwords.next}
                    onChange={(event) => {
                      setPasswords((current) => ({ ...current, next: event.target.value }))
                      setPasswordErrors((current) => ({ ...current, next: '' }))
                    }}
                    autoComplete="new-password"
                  />
                </FormField>
                <FormField label="Konfirmasi password baru" htmlFor="confirmPassword" required error={passwordErrors.confirm}>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={passwords.confirm}
                    onChange={(event) => {
                      setPasswords((current) => ({ ...current, confirm: event.target.value }))
                      setPasswordErrors((current) => ({ ...current, confirm: '' }))
                    }}
                    autoComplete="new-password"
                  />
                </FormField>
              </div>

              {passwords.next && (
                <div>
                  <ProgressBar
                    value={(strength.score / 4) * 100}
                    tone={strength.score >= 3 ? 'success' : strength.score >= 2 ? 'warning' : 'error'}
                    showLabel
                  />
                  <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
                    Kekuatan password: {strength.label}
                  </p>
                </div>
              )}

              <div className="flex justify-end border-t border-light-outline-variant pt-4">
                <Button type="submit" icon="lock_reset" loading={savingPassword}>
                  Ubah Password
                </Button>
              </div>
            </form>
          </Card>

          <Card className="p-5">
            <CardHeader title="Privasi data" description="Bagaimana data Anda digunakan pada SIPARK USU." />
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <InfoRow
                icon="visibility_off"
                label="Data publik"
                value="Nama pelapor dan kontak tidak ditampilkan pada halaman publik maupun peta."
              />
              <InfoRow
                icon="photo_library"
                label="Foto bukti"
                value="Hanya dapat diakses pelapor, petugas terkait, dan administrator parkir."
              />
              <InfoRow
                icon="history"
                label="Riwayat laporan"
                value="Disimpan untuk keperluan evaluasi dan peningkatan layanan parkir kampus."
              />
              <InfoRow
                icon="delete"
                label="Penghapusan data"
                value="Ajukan permintaan melalui administrator parkir USU."
              />
            </div>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={handleLogout}
        title="Keluar dari akun?"
        description="Anda perlu masuk kembali untuk mengakses dashboard dan riwayat laporan."
        confirmLabel="Ya, keluar"
        tone="danger"
        loading={loggingOut}
      />
    </div>
  )
}
