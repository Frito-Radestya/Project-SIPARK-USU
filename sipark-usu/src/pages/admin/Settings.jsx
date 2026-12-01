import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { getSettings, logActivity, resetDemoData, saveSettings, seedFirestore } from '../../lib/store'
import {
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  DataModeNotice,
  FormField,
  Input,
  LoadingState,
  PageHeader,
  Textarea,
} from '../../components/ui'

export default function Settings() {
  const { user, isDemo } = useAuth()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [resetConfirm, setResetConfirm] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [seeding, setSeeding] = useState(false)
  const [seedStatus, setSeedStatus] = useState('')

  const [form, setForm] = useState({
    appName: 'SIPARK USU',
    campusName: 'Universitas Sumatera Utara',
    contactPhone: '(061) 821-1633',
    contactEmail: 'sipark@usu.ac.id',
    address: 'Jl. Dr. T. Mansur No. 9, Kampus USU Padang Bulan, Medan',
    staleThresholdHours: 6,
  })

  useEffect(() => {
    getSettings()
      .then((data) => {
        if (data) {
          setForm({
            appName: data.appName || 'SIPARK USU',
            campusName: data.campusName || 'Universitas Sumatera Utara',
            contactPhone: data.contactPhone || '(061) 821-1633',
            contactEmail: data.contactEmail || 'sipark@usu.ac.id',
            address: data.address || '',
            staleThresholdHours: data.staleThresholdHours || 6,
          })
        }
      })
      .finally(() => setLoading(false))
  }, [])

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function handleSave(event) {
    event.preventDefault()
    setSaving(true)
    try {
      await saveSettings(form)
      await logActivity({
        actor: user,
        action: 'Memperbarui pengaturan aplikasi',
        entityType: 'settings',
      })
      toast('Pengaturan sistem berhasil disimpan.', 'success')
    } catch (err) {
      toast(err.message || 'Gagal menyimpan pengaturan.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleResetData() {
    setResetting(true)
    try {
      await resetDemoData()
      toast('Data prototipe berhasil di-reset ke nilai bawaan.', 'success')
      setResetConfirm(false)
      window.location.reload()
    } catch (err) {
      toast('Gagal mereset data.', 'error')
    } finally {
      setResetting(false)
    }
  }

  async function handleSeedFirestore() {
    setSeeding(true)
    setSeedStatus('Memulai migrasi data ke Firestore…')
    try {
      await seedFirestore((col, count) => {
        setSeedStatus(`Mengisi koleksi ${col} (${count} dokumen)…`)
      })
      toast('Seluruh data demonstrasi berhasil di-seed ke Firebase Firestore!', 'success')
      setSeedStatus('Selesai! Seluruh data telah masuk ke Firestore.')
    } catch (err) {
      toast(err.message || 'Gagal melakukan seed ke Firestore.', 'error')
      setSeedStatus(`Gagal: ${err.message}`)
    } finally {
      setSeeding(false)
    }
  }

  if (loading) {
    return <Card><LoadingState label="Memuat pengaturan…" /></Card>
  }

  return (
    <div className="mx-auto max-w-4xl flex flex-col gap-6">
      <PageHeader
        eyebrow="Pengaturan Sistem"
        title="Konfigurasi & Parameter Aplikasi"
        description="Pengaturan identitas aplikasi, batas kedaluwarsa data lapangan, dan utilitas reset/seed data database."
        breadcrumb={[{ label: 'Dashboard Admin', to: '/admin/dashboard' }, { label: 'Pengaturan' }]}
      />

      <form onSubmit={handleSave} className="flex flex-col gap-5">
        <Card className="p-5">
          <CardHeader title="Identitas Aplikasi & Kampus" />
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Nama Singkat Sistem" htmlFor="app-name" required>
              <Input
                id="app-name"
                value={form.appName}
                onChange={(e) => update('appName', e.target.value)}
              />
            </FormField>
            <FormField label="Nama Perguruan Tinggi" htmlFor="campus-name" required>
              <Input
                id="campus-name"
                value={form.campusName}
                onChange={(e) => update('campusName', e.target.value)}
              />
            </FormField>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Email Kontak Layanan" htmlFor="contact-email">
              <Input
                id="contact-email"
                type="email"
                value={form.contactEmail}
                onChange={(e) => update('contactEmail', e.target.value)}
              />
            </FormField>
            <FormField label="Telepon / Posko UPT" htmlFor="contact-phone">
              <Input
                id="contact-phone"
                value={form.contactPhone}
                onChange={(e) => update('contactPhone', e.target.value)}
              />
            </FormField>
          </div>

          <FormField label="Alamat Kampus" htmlFor="address" className="mt-4">
            <Textarea
              id="address"
              rows={2}
              value={form.address}
              onChange={(e) => update('address', e.target.value)}
            />
          </FormField>
        </Card>

        <Card className="p-5">
          <CardHeader
            title="Ambang Batas Data Kedaluwarsa (Stale Threshold)"
            description="Lama waktu toleransi sebelum data kapasitas ditandai kuning/kedaluwarsa karena tidak diperbarui petugas."
          />
          <div className="mt-4 max-w-xs">
            <FormField label="Ambang Batas (Jam)" htmlFor="stale-hours" hint="Default: 6 jam">
              <Input
                id="stale-hours"
                type="number"
                min="1"
                max="48"
                value={form.staleThresholdHours}
                onChange={(e) => update('staleThresholdHours', Number(e.target.value))}
              />
            </FormField>
          </div>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" size="lg" icon="save" loading={saving}>
            Simpan Pengaturan
          </Button>
        </div>
      </form>

      {/* Database Management & Tools */}
      <Card className="p-5">
        <CardHeader
          title="Manajemen Basis Data & Data Demonstrasi"
          description={
            isDemo
              ? 'Aplikasi sedang berjalan dalam MODE DEMO (Local Storage).'
              : 'Aplikasi terhubung ke Firebase Firestore.'
          }
        />

        <div className="mt-4 flex flex-col gap-4">
          {isDemo ? (
            <div className="rounded border border-warning/30 bg-warning-container p-4">
              <p className="font-label text-label-md text-on-warning-container">
                Mode Demo Aktif
              </p>
              <p className="mt-1 font-body text-body-sm text-on-warning-container">
                Anda dapat mereset seluruh data kembali ke kondisi default awal (24 lokasi, 8 laporan,
                8 kegiatan, dll) jika data simulasi saat ini berantakan.
              </p>
              <Button
                variant="outline"
                className="mt-3"
                icon="restart_alt"
                onClick={() => setResetConfirm(true)}
              >
                Reset Database Demo ke Default
              </Button>
            </div>
          ) : (
            <div className="rounded border border-light-outline-variant bg-light-surface-container-low p-4">
              <p className="font-label text-label-md text-light-on-surface">
                Seed Data Demonstrasi ke Firebase Firestore
              </p>
              <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
                Gunakan tombol di bawah jika Firebase Firestore Anda masih kosong dan Anda ingin mengisi
                24 lokasi parkir USU, 8 kegiatan, artikel, pengumuman, dan data awal lainnya secara otomatis.
              </p>
              {seedStatus && (
                <p className="mt-2 font-mono text-mono-md text-light-primary">{seedStatus}</p>
              )}
              <Button
                className="mt-3"
                icon="cloud_upload"
                onClick={handleSeedFirestore}
                loading={seeding}
              >
                Jalankan Seed Firestore Sekarang
              </Button>
            </div>
          )}
        </div>
      </Card>

      <DataModeNotice />

      <ConfirmDialog
        open={resetConfirm}
        onClose={() => setResetConfirm(false)}
        onConfirm={handleResetData}
        title="Reset Data Demo?"
        description="Seluruh perubahan lokasi, laporan baru, dan simulasi yang dibuat di browser ini akan dihapus dan dikembalikan ke data demo bawaan."
        confirmLabel="Reset Sekarang"
        loading={resetting}
      />
    </div>
  )
}
