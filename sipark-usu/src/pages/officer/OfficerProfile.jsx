import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useCollection } from '../../hooks/useData'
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
  Input,
  PageHeader,
  ParkingStatusBadge,
  ProgressBar,
} from '../../components/ui'

export default function OfficerProfile() {
  const { user, isDemo, updateProfileData, changePassword, logout } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const { data: locations } = useCollection('parking_locations')
  const { data: reports } = useCollection('reports', {
    filter: (item) => item.assignedOfficerId === user?.id,
  })

  const myLocations = useMemo(
    () =>
      locations.filter(
        (location) =>
          location.assignedOfficerId === user?.id ||
          (user?.assignedLocationIds || []).includes(location.id),
      ),
    [locations, user],
  )

  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    campusIdentifier: user?.campusIdentifier || '',
    phone: user?.phone || '',
  })
  const [avatarFile, setAvatarFile] = useState(null)
  const [avatarPreview, setAvatarPreview] = useState('')
  const [errors, setErrors] = useState({})
  const [savingProfile, setSavingProfile] = useState(false)

  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' })
  const [passwordErrors, setPasswordErrors] = useState({})
  const [savingPassword, setSavingPassword] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const strength = passwordStrength(passwords.next)
  const activeTasks = reports.filter((report) => !['selesai', 'ditolak'].includes(report.status))
  const completedTasks = reports.filter((report) => report.status === 'selesai')

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: '' }))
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
    setErrors(next)
    if (Object.keys(next).length) return

    setSavingProfile(true)
    try {
      let avatarUrl = user.avatarUrl || ''
      if (avatarFile) avatarUrl = await uploadImage(avatarFile, 'avatars')
      await updateProfileData({
        fullName: form.fullName.trim(),
        campusIdentifier: form.campusIdentifier.trim(),
        phone: form.phone.trim(),
        avatarUrl,
      })
      await logActivity({
        actor: user,
        action: 'Memperbarui profil petugas',
        entityType: 'user',
        entityId: user.id,
        metadata: {},
      })
      setAvatarFile(null)
      setAvatarPreview('')
      toast('Profil petugas berhasil diperbarui.', 'success')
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
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Profil Petugas"
        title="Profil Petugas Parkir"
        description="Kelola data petugas, lokasi penugasan, dan keamanan akun."
        breadcrumb={[{ label: 'Dashboard Petugas', to: '/officer/dashboard' }, { label: 'Profil Petugas' }]}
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
                htmlFor="officer-avatar"
                className="absolute -bottom-1 -right-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-light-outline-variant bg-light-surface text-light-primary shadow-sm transition-colors hover:bg-light-surface-container"
                title="Ganti foto profil"
              >
                <Icon name="photo_camera" className="text-body-md" />
                <span className="sr-only">Ganti foto profil</span>
              </label>
              <input
                id="officer-avatar"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatar}
                className="sr-only"
              />
            </div>
            <h2 className="mt-3 font-headline text-headline-sm text-light-on-surface">{user?.fullName}</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">{user?.email}</p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
              <Badge tone="gold" icon="badge">Petugas Parkir</Badge>
              <Badge tone={user?.accountStatus === 'aktif' ? 'success' : 'error'} icon="circle">
                {user?.accountStatus === 'aktif' ? 'Aktif' : 'Tidak aktif'}
              </Badge>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-light-outline-variant pt-4 text-left">
              <div>
                <dt className="font-body text-body-sm text-light-on-surface-variant">Lokasi tugas</dt>
                <dd className="font-headline text-headline-md tabular-nums text-light-primary">{formatNumber(myLocations.length)}</dd>
              </div>
              <div>
                <dt className="font-body text-body-sm text-light-on-surface-variant">Tugas aktif</dt>
                <dd className="font-headline text-headline-md tabular-nums text-light-primary">{formatNumber(activeTasks.length)}</dd>
              </div>
              <div>
                <dt className="font-body text-body-sm text-light-on-surface-variant">Selesai</dt>
                <dd className="font-body text-body-md text-light-on-surface">{formatNumber(completedTasks.length)}</dd>
              </div>
              <div>
                <dt className="font-body text-body-sm text-light-on-surface-variant">Bergabung</dt>
                <dd className="font-body text-body-md text-light-on-surface">{formatDate(user?.createdAt)}</dd>
              </div>
            </dl>
          </Card>

          <Card className="p-5">
            <CardHeader title="Lokasi penugasan" description="Lokasi parkir yang Anda awasi." />
            {myLocations.length === 0 ? (
              <p className="mt-3 font-body text-body-sm text-light-on-surface-variant">
                Belum ada lokasi penugasan. Hubungi administrator parkir.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {myLocations.map((location) => (
                  <li key={location.id} className="rounded border border-light-outline-variant p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        to={`/officer/parking/${location.id}`}
                        className="font-label text-label-sm text-light-primary hover:underline"
                      >
                        {location.name}
                      </Link>
                      <ParkingStatusBadge location={location} />
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface-variant">{location.areaName}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <CardHeader title="Keamanan akun" />
            <div className="mt-3 space-y-2">
              <Button variant="outline" className="w-full" icon="lock_reset" to="/forgot-password">
                Kirim tautan reset password
              </Button>
              <Button variant="danger" className="w-full" icon="logout" onClick={() => setLogoutOpen(true)}>
                Keluar dari akun
              </Button>
            </div>
          </Card>

          <DataModeNotice />
        </aside>

        <div className="flex flex-col gap-6 lg:col-span-8">
          <Card className="p-5">
            <CardHeader title="Data petugas" description="Perbarui nama, nomor telepon, dan identitas petugas." />
            <form onSubmit={saveProfile} className="mt-4 flex flex-col gap-4" noValidate>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="Nama lengkap" htmlFor="officer-name" required error={errors.fullName}>
                  <Input
                    id="officer-name"
                    value={form.fullName}
                    onChange={(event) => update('fullName', event.target.value)}
                    autoComplete="name"
                  />
                </FormField>
                <FormField label="Email" htmlFor="officer-email" hint="Email login tidak dapat diubah di sini.">
                  <Input id="officer-email" value={user?.email || ''} disabled readOnly />
                </FormField>
                <FormField label="NIP / ID petugas" htmlFor="officer-nip" hint="Identitas internal UPT Parkir.">
                  <Input
                    id="officer-nip"
                    value={form.campusIdentifier}
                    onChange={(event) => update('campusIdentifier', event.target.value)}
                    placeholder="USU-PTR-000"
                  />
                </FormField>
                <FormField label="Nomor telepon" htmlFor="officer-phone" error={errors.phone}>
                  <Input
                    id="officer-phone"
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
                      campusIdentifier: user?.campusIdentifier || '',
                      phone: user?.phone || '',
                    })
                    setAvatarFile(null)
                    setAvatarPreview('')
                    setErrors({})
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
            <CardHeader title="Ubah password" description="Minimal 8 karakter dengan kombinasi huruf dan angka." />
            <form onSubmit={savePassword} className="mt-4 flex flex-col gap-4" noValidate>
              <FormField label="Password saat ini" htmlFor="officer-current" required error={passwordErrors.current}>
                <Input
                  id="officer-current"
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
                <FormField label="Password baru" htmlFor="officer-next" required error={passwordErrors.next}>
                  <Input
                    id="officer-next"
                    type="password"
                    value={passwords.next}
                    onChange={(event) => {
                      setPasswords((current) => ({ ...current, next: event.target.value }))
                      setPasswordErrors((current) => ({ ...current, next: '' }))
                    }}
                    autoComplete="new-password"
                  />
                </FormField>
                <FormField label="Konfirmasi password" htmlFor="officer-confirm" required error={passwordErrors.confirm}>
                  <Input
                    id="officer-confirm"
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
                <Button type="submit" icon="lock_reset" loading={savingPassword}>Ubah Password</Button>
              </div>
            </form>
          </Card>

          <Card className="p-5">
            <CardHeader title="Kewajiban petugas" description="Ketentuan penggunaan akun petugas parkir." />
            <ul className="mt-3 space-y-2 font-body text-body-sm text-light-on-surface-variant">
              <li className="flex gap-2">
                <Icon name="verified_user" className="mt-0.5 text-body-md text-light-primary" />
                Gunakan akun hanya untuk pembaruan kapasitas dan penanganan tugas resmi.
              </li>
              <li className="flex gap-2">
                <Icon name="photo_camera" className="mt-0.5 text-body-md text-light-primary" />
                Sertakan bukti foto hasil penanganan bila memungkinkan.
              </li>
              <li className="flex gap-2">
                <Icon name="privacy_tip" className="mt-0.5 text-body-md text-light-primary" />
                Jangan menyebarkan identitas pelapor atau data pribadi pihak lain.
              </li>
              {isDemo && (
                <li className="flex gap-2">
                  <Icon name="science" className="mt-0.5 text-body-md text-light-primary" />
                  Mode demo aktif — akun dan data disimpan pada penyimpanan lokal peramban.
                </li>
              )}
            </ul>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={handleLogout}
        title="Keluar dari akun petugas?"
        description="Anda perlu masuk kembali untuk mengakses tugas dan lokasi penugasan."
        confirmLabel="Ya, keluar"
        tone="danger"
        loading={loggingOut}
      />
    </div>
  )
}
