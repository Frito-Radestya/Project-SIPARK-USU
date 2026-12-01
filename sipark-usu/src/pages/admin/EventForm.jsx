import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useCollection, useDocument } from '../../hooks/useData'
import { EVENT_CATEGORIES } from '../../lib/constants'
import { createDoc, logActivity, updateDocById } from '../../lib/store'
import { formatDateInput } from '../../lib/utils'
import {
  Alert,
  Button,
  Card,
  CardHeader,
  DataModeNotice,
  EmptyState,
  FormField,
  Input,
  LoadingState,
  PageHeader,
  Select,
  SmartImage,
  Textarea,
} from '../../components/ui'

const EMPTY_EVENT = {
  name: '',
  description: '',
  category: 'Wisuda',
  venue: '',
  startAt: '',
  endAt: '',
  estimatedAttendees: 500,
  estimatedMotorcycles: 200,
  estimatedCars: 100,
  publicationStatus: 'published',
  eventStatus: 'akan_datang',
  bannerUrl: '',
  relatedParkingIds: [],
}

export default function EventForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { user } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const { data: existing, loading } = useDocument('events', id)
  const { data: parkingLocations } = useCollection('parking_locations')

  const [form, setForm] = useState(EMPTY_EVENT)
  const [ready, setReady] = useState(!isEdit)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!isEdit || !existing) return
    setForm({
      name: existing.name || '',
      description: existing.description || '',
      category: existing.category || 'Wisuda',
      venue: existing.venue || '',
      startAt: formatDateInput(existing.startAt),
      endAt: formatDateInput(existing.endAt),
      estimatedAttendees: existing.estimatedAttendees ?? 0,
      estimatedMotorcycles: existing.estimatedMotorcycles ?? 0,
      estimatedCars: existing.estimatedCars ?? 0,
      publicationStatus: existing.publicationStatus || 'published',
      eventStatus: existing.eventStatus || 'akan_datang',
      bannerUrl: existing.bannerUrl || '',
      relatedParkingIds: existing.relatedParkingIds || [],
    })
    setReady(true)
  }, [isEdit, existing])

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: '' }))
  }

  function toggleParking(parkingId) {
    setForm((current) => {
      const active = current.relatedParkingIds.includes(parkingId)
      const next = active
        ? current.relatedParkingIds.filter((item) => item !== parkingId)
        : [...current.relatedParkingIds, parkingId]
      return { ...current, relatedParkingIds: next }
    })
  }

  function validate() {
    const next = {}
    if (!form.name.trim() || form.name.trim().length < 4) next.name = 'Nama kegiatan minimal 4 karakter.'
    if (!form.venue.trim()) next.venue = 'Lokasi pelaksanaan / gedung wajib diisi.'
    if (!form.startAt) next.startAt = 'Waktu mulai kegiatan wajib diisi.'
    if (!form.endAt) next.endAt = 'Waktu selesai kegiatan wajib diisi.'
    if (form.startAt && form.endAt && new Date(form.endAt) <= new Date(form.startAt)) {
      next.endAt = 'Waktu selesai harus setelah waktu mulai.'
    }
    if (Number(form.estimatedAttendees) < 0) next.estimatedAttendees = 'Estimasi peserta tidak boleh negatif.'
    if (Number(form.estimatedMotorcycles) < 0) next.estimatedMotorcycles = 'Estimasi motor tidak boleh negatif.'
    if (Number(form.estimatedCars) < 0) next.estimatedCars = 'Estimasi mobil tidak boleh negatif.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitError('')
    if (!validate()) return

    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        category: form.category,
        venue: form.venue.trim(),
        startAt: new Date(form.startAt).toISOString(),
        endAt: new Date(form.endAt).toISOString(),
        estimatedAttendees: Number(form.estimatedAttendees),
        estimatedMotorcycles: Number(form.estimatedMotorcycles),
        estimatedCars: Number(form.estimatedCars),
        publicationStatus: form.publicationStatus,
        eventStatus: form.eventStatus,
        bannerUrl: form.bannerUrl.trim(),
        relatedParkingIds: form.relatedParkingIds,
        createdBy: isEdit ? existing?.createdBy || user.id : user.id,
      }

      if (isEdit) {
        await updateDocById('events', id, payload)
        await logActivity({
          actor: user,
          action: `Memperbarui kegiatan ${payload.name}`,
          entityType: 'event',
          entityId: id,
          metadata: { venue: payload.venue },
        })
        toast('Kegiatan berhasil diperbarui.', 'success')
      } else {
        const created = await createDoc('events', payload)
        await logActivity({
          actor: user,
          action: `Menambahkan kegiatan baru ${payload.name}`,
          entityType: 'event',
          entityId: created.id,
          metadata: { venue: payload.venue },
        })
        toast('Kegiatan baru berhasil ditambahkan.', 'success')
      }

      navigate('/admin/events')
    } catch (error) {
      console.error(error)
      setSubmitError(error.message || 'Data gagal disimpan. Silakan coba lagi.')
    } finally {
      setSaving(false)
    }
  }

  if (isEdit && loading) {
    return <Card><LoadingState label="Memuat data kegiatan…" /></Card>
  }

  if (isEdit && !loading && !existing) {
    return (
      <Card>
        <EmptyState
          icon="event_busy"
          title="Kegiatan tidak ditemukan"
          description="Kegiatan mungkin telah dihapus."
          action={<Button to="/admin/events" icon="arrow_back">Kembali</Button>}
        />
      </Card>
    )
  }

  if (!ready) return null

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        eyebrow={isEdit ? 'Edit Kegiatan' : 'Tambah Kegiatan'}
        title={isEdit ? form.name || 'Edit Kegiatan' : 'Kegiatan Kampus Baru'}
        description="Kelola jadwal, venue, estimasi kendaraan tamu, dan penetapan lokasi parkir terkait."
        breadcrumb={[
          { label: 'Dashboard Admin', to: '/admin/dashboard' },
          { label: 'Kegiatan', to: '/admin/events' },
          { label: isEdit ? 'Edit Kegiatan' : 'Tambah Kegiatan' },
        ]}
        className="mb-6"
      />

      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        {submitError && <Alert tone="error" title="Gagal menyimpan">{submitError}</Alert>}

        <Card className="p-5">
          <CardHeader title="Informasi utama" description="Nama, kategori, dan deskripsi kegiatan." />
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Nama kegiatan" htmlFor="name" required error={errors.name}>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => update('name', e.target.value)}
                placeholder="Contoh: Wisuda Periode II 2026"
              />
            </FormField>
            <FormField label="Kategori kegiatan" htmlFor="category" required>
              <Select id="category" value={form.category} onChange={(e) => update('category', e.target.value)}>
                {EVENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </FormField>
          </div>

          <FormField label="Venue / Tempat Pelaksanaan" htmlFor="venue" required error={errors.venue} className="mt-4">
            <Input
              id="venue"
              value={form.venue}
              onChange={(e) => update('venue', e.target.value)}
              placeholder="Contoh: Auditorium USU / Gelanggang Mahasiswa"
            />
          </FormField>

          <FormField label="Deskripsi agenda" htmlFor="description" className="mt-4">
            <Textarea
              id="description"
              rows={4}
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
              placeholder="Rincian kegiatan, tata cara kedatangan, atau imbauan parkir…"
            />
          </FormField>

          <FormField label="URL Foto / Banner" htmlFor="bannerUrl" hint="Opsional. Gunakan tautan gambar publik." className="mt-4">
            <Input
              id="bannerUrl"
              value={form.bannerUrl}
              onChange={(e) => update('bannerUrl', e.target.value)}
              placeholder="https://…"
            />
          </FormField>
          {form.bannerUrl && (
            <SmartImage src={form.bannerUrl} alt="Banner kegiatan" className="mt-3 h-44 w-full rounded object-cover" />
          )}
        </Card>

        <Card className="p-5">
          <CardHeader title="Waktu & Jadwal" description="Tentukan kapan kegiatan dimulai dan berakhir." />
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Waktu mulai" htmlFor="startAt" required error={errors.startAt}>
              <Input
                id="startAt"
                type="datetime-local"
                value={form.startAt}
                onChange={(e) => update('startAt', e.target.value)}
              />
            </FormField>
            <FormField label="Waktu selesai" htmlFor="endAt" required error={errors.endAt}>
              <Input
                id="endAt"
                type="datetime-local"
                value={form.endAt}
                onChange={(e) => update('endAt', e.target.value)}
              />
            </FormField>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Status Kegiatan" htmlFor="eventStatus" required>
              <Select id="eventStatus" value={form.eventStatus} onChange={(e) => update('eventStatus', e.target.value)}>
                <option value="akan_datang">Akan Datang</option>
                <option value="berlangsung">Sedang Berlangsung</option>
                <option value="selesai">Selesai</option>
              </Select>
            </FormField>
            <FormField label="Status Publikasi" htmlFor="publicationStatus" required>
              <Select id="publicationStatus" value={form.publicationStatus} onChange={(e) => update('publicationStatus', e.target.value)}>
                <option value="published">Publikasikan ke Halaman Pengguna</option>
                <option value="draft">Draf (Hanya Admin)</option>
              </Select>
            </FormField>
          </div>
        </Card>

        <Card className="p-5">
          <CardHeader title="Estimasi kehadiran & kendaraan" description="Digunakan pada Simulator Parkir untuk memprediksi kebutuhan slot." />
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField label="Estimasi Hadir (Orang)" htmlFor="est-att" error={errors.estimatedAttendees}>
              <Input
                id="est-att"
                type="number"
                min="0"
                value={form.estimatedAttendees}
                onChange={(e) => update('estimatedAttendees', e.target.value)}
              />
            </FormField>
            <FormField label="Estimasi Motor" htmlFor="est-mot" error={errors.estimatedMotorcycles}>
              <Input
                id="est-mot"
                type="number"
                min="0"
                value={form.estimatedMotorcycles}
                onChange={(e) => update('estimatedMotorcycles', e.target.value)}
              />
            </FormField>
            <FormField label="Estimasi Mobil" htmlFor="est-car" error={errors.estimatedCars}>
              <Input
                id="est-car"
                type="number"
                min="0"
                value={form.estimatedCars}
                onChange={(e) => update('estimatedCars', e.target.value)}
              />
            </FormField>
          </div>
        </Card>

        <Card className="p-5">
          <CardHeader title="Lokasi parkir terkait" description="Pilih kantong parkir utama yang direkomendasikan untuk peserta acara ini." />
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {parkingLocations.map((loc) => (
              <label
                key={loc.id}
                className={`flex cursor-pointer items-start gap-2.5 rounded border p-3 transition-colors ${
                  form.relatedParkingIds.includes(loc.id)
                    ? 'border-light-primary bg-light-surface-container-low'
                    : 'border-light-outline-variant hover:bg-light-surface-container-low'
                }`}
              >
                <input
                  type="checkbox"
                  checked={form.relatedParkingIds.includes(loc.id)}
                  onChange={() => toggleParking(loc.id)}
                  className="mt-0.5 h-4 w-4 rounded border-light-outline text-light-primary focus:ring-light-primary"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-label text-label-sm text-light-on-surface">{loc.name}</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {loc.areaName} • Kapasitas {loc.capacity} slot
                  </p>
                </div>
              </label>
            ))}
          </div>
        </Card>

        <DataModeNotice />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/admin/events" className="font-label text-label-sm text-light-on-surface-variant hover:text-light-primary">
            Batal dan kembali
          </Link>
          <Button type="submit" size="lg" icon="save" loading={saving}>
            {isEdit ? 'Simpan Perubahan' : 'Tambah Kegiatan'}
          </Button>
        </div>
      </form>
    </div>
  )
}
