import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useCollection, useDocument } from '../../hooks/useData'
import { CAMPUS_CENTER } from '../../lib/constants'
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
  Textarea,
} from '../../components/ui'

const EMPTY_TEMP = {
  eventId: '',
  name: '',
  description: '',
  lat: CAMPUS_CENTER.lat,
  lng: CAMPUS_CENTER.lng,
  motorcycleCapacity: 300,
  carCapacity: 150,
  operationalStart: '',
  operationalEnd: '',
  operationalStatus: 'akan_datang',
  assignedOfficerId: '',
}

export default function TemporaryParkingForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { user } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const { data: existing, loading } = useDocument('temporary_parking', id)
  const { data: events } = useCollection('events')
  const { data: users } = useCollection('users')

  const [form, setForm] = useState(EMPTY_TEMP)
  const [ready, setReady] = useState(!isEdit)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  const officers = users.filter((u) => u.role === 'officer')

  useEffect(() => {
    if (!isEdit || !existing) return
    setForm({
      eventId: existing.eventId || '',
      name: existing.name || '',
      description: existing.description || '',
      lat: existing.geometry?.lat ?? CAMPUS_CENTER.lat,
      lng: existing.geometry?.lng ?? CAMPUS_CENTER.lng,
      motorcycleCapacity: existing.motorcycleCapacity ?? 0,
      carCapacity: existing.carCapacity ?? 0,
      operationalStart: formatDateInput(existing.operationalStart),
      operationalEnd: formatDateInput(existing.operationalEnd),
      operationalStatus: existing.operationalStatus || 'akan_datang',
      assignedOfficerId: existing.assignedOfficerId || '',
    })
    setReady(true)
  }, [isEdit, existing])

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: '' }))
  }

  function validate() {
    const next = {}
    if (!form.name.trim() || form.name.trim().length < 4) next.name = 'Nama area minimal 4 karakter.'
    if (!form.operationalStart) next.operationalStart = 'Waktu mulai operasional wajib diisi.'
    if (!form.operationalEnd) next.operationalEnd = 'Waktu selesai operasional wajib diisi.'
    if (form.operationalStart && form.operationalEnd && new Date(form.operationalEnd) <= new Date(form.operationalStart)) {
      next.operationalEnd = 'Waktu selesai harus setelah waktu mulai.'
    }
    if (Number(form.motorcycleCapacity) < 0) next.motorcycleCapacity = 'Kapasitas tidak boleh negatif.'
    if (Number(form.carCapacity) < 0) next.carCapacity = 'Kapasitas tidak boleh negatif.'
    if (Number.isNaN(Number(form.lat)) || Number(form.lat) < -90 || Number(form.lat) > 90) {
      next.lat = 'Latitude tidak valid.'
    }
    if (Number.isNaN(Number(form.lng)) || Number(form.lng) < -180 || Number(form.lng) > 180) {
      next.lng = 'Longitude tidak valid.'
    }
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
        eventId: form.eventId || null,
        name: form.name.trim(),
        description: form.description.trim(),
        geometry: { lat: Number(form.lat), lng: Number(form.lng) },
        motorcycleCapacity: Number(form.motorcycleCapacity),
        carCapacity: Number(form.carCapacity),
        operationalStart: new Date(form.operationalStart).toISOString(),
        operationalEnd: new Date(form.operationalEnd).toISOString(),
        operationalStatus: form.operationalStatus,
        assignedOfficerId: form.assignedOfficerId || null,
      }

      if (isEdit) {
        await updateDocById('temporary_parking', id, payload)
        await logActivity({
          actor: user,
          action: `Memperbarui parkir sementara ${payload.name}`,
          entityType: 'temporary_parking',
          entityId: id,
          metadata: {},
        })
        toast('Parkir sementara berhasil diperbarui.', 'success')
      } else {
        const created = await createDoc('temporary_parking', payload)
        await logActivity({
          actor: user,
          action: `Menambahkan parkir sementara ${payload.name}`,
          entityType: 'temporary_parking',
          entityId: created.id,
          metadata: {},
        })
        toast('Parkir sementara berhasil ditambahkan.', 'success')
      }

      navigate('/admin/temporary-parking')
    } catch (error) {
      console.error(error)
      setSubmitError(error.message || 'Gagal menyimpan data.')
    } finally {
      setSaving(false)
    }
  }

  if (isEdit && loading) {
    return <Card><LoadingState label="Memuat data area…" /></Card>
  }

  if (isEdit && !loading && !existing) {
    return (
      <Card>
        <EmptyState
          icon="car_rental"
          title="Area tidak ditemukan"
          action={<Button to="/admin/temporary-parking" icon="arrow_back">Kembali</Button>}
        />
      </Card>
    )
  }

  if (!ready) return null

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        eyebrow={isEdit ? 'Edit Parkir Sementara' : 'Tambah Parkir Sementara'}
        title={isEdit ? form.name || 'Edit Area' : 'Area Parkir Tambahan Baru'}
        description="Tetapkan kapasitas motor dan mobil cadangan, jadwal operasional, dan petugas piket di lokasi."
        breadcrumb={[
          { label: 'Dashboard Admin', to: '/admin/dashboard' },
          { label: 'Parkir Sementara', to: '/admin/temporary-parking' },
          { label: isEdit ? 'Edit Area' : 'Tambah Area' },
        ]}
        className="mb-6"
      />

      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        {submitError && <Alert tone="error" title="Gagal menyimpan">{submitError}</Alert>}

        <Card className="p-5">
          <CardHeader title="Identitas area" description="Nama dan agenda kegiatan terkait." />
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Nama area sementara" htmlFor="name" required error={errors.name}>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => update('name', e.target.value)}
                placeholder="Contoh: Parkir Sementara Lapangan Merdeka"
              />
            </FormField>
            <FormField label="Terkait kegiatan (opsional)" htmlFor="eventId">
              <Select id="eventId" value={form.eventId} onChange={(e) => update('eventId', e.target.value)}>
                <option value="">Tidak terikat kegiatan tertentu</option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>{ev.name}</option>
                ))}
              </Select>
            </FormField>
          </div>

          <FormField label="Keterangan & Akses" htmlFor="desc" className="mt-4">
            <Textarea
              id="desc"
              rows={3}
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
              placeholder="Contoh: Terhubung dengan shuttle kampus setiap 15 menit…"
            />
          </FormField>
        </Card>

        <Card className="p-5">
          <CardHeader title="Kapasitas & Jadwal Operasional" />
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Kapasitas Motor" htmlFor="motCap" required error={errors.motorcycleCapacity}>
              <Input
                id="motCap"
                type="number"
                min="0"
                value={form.motorcycleCapacity}
                onChange={(e) => update('motorcycleCapacity', e.target.value)}
              />
            </FormField>
            <FormField label="Kapasitas Mobil" htmlFor="carCap" required error={errors.carCapacity}>
              <Input
                id="carCap"
                type="number"
                min="0"
                value={form.carCapacity}
                onChange={(e) => update('carCapacity', e.target.value)}
              />
            </FormField>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Mulai Operasional" htmlFor="start" required error={errors.operationalStart}>
              <Input
                id="start"
                type="datetime-local"
                value={form.operationalStart}
                onChange={(e) => update('operationalStart', e.target.value)}
              />
            </FormField>
            <FormField label="Selesai Operasional" htmlFor="end" required error={errors.operationalEnd}>
              <Input
                id="end"
                type="datetime-local"
                value={form.operationalEnd}
                onChange={(e) => update('operationalEnd', e.target.value)}
              />
            </FormField>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Status Operasional" htmlFor="status" required>
              <Select id="status" value={form.operationalStatus} onChange={(e) => update('operationalStatus', e.target.value)}>
                <option value="akan_datang">Akan Datang (Diumumkan)</option>
                <option value="aktif">Aktif (Dapat Dipakai Sekarang)</option>
                <option value="selesai">Selesai / Ditutup Kembali</option>
              </Select>
            </FormField>
            <FormField label="Petugas Piket" htmlFor="officer">
              <Select id="officer" value={form.assignedOfficerId} onChange={(e) => update('assignedOfficerId', e.target.value)}>
                <option value="">Belum ditugaskan</option>
                {officers.map((o) => (
                  <option key={o.id} value={o.id}>{o.fullName}</option>
                ))}
              </Select>
            </FormField>
          </div>
        </Card>

        <Card className="p-5">
          <CardHeader title="Titik Lokasi Peta" description="Titik tengah area sementara pada peta." />
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Latitude" htmlFor="lat" required error={errors.lat}>
              <Input
                id="lat"
                type="number"
                step="0.000001"
                value={form.lat}
                onChange={(e) => update('lat', e.target.value)}
              />
            </FormField>
            <FormField label="Longitude" htmlFor="lng" required error={errors.lng}>
              <Input
                id="lng"
                type="number"
                step="0.000001"
                value={form.lng}
                onChange={(e) => update('lng', e.target.value)}
              />
            </FormField>
          </div>
        </Card>

        <DataModeNotice />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/admin/temporary-parking" className="font-label text-label-sm text-light-on-surface-variant hover:text-light-primary">
            Batal dan kembali
          </Link>
          <Button type="submit" size="lg" icon="save" loading={saving}>
            {isEdit ? 'Simpan Perubahan' : 'Tambah Area Sementara'}
          </Button>
        </div>
      </form>
    </div>
  )
}
