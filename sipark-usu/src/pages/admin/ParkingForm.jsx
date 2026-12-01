import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useCollection, useDocument } from '../../hooks/useData'
import { createDoc, logActivity, updateDocById } from '../../lib/store'
import { CAMPUS_CENTER, VEHICLE_TYPES } from '../../lib/constants'
import { formatNumber, occupancyPercent } from '../../lib/utils'
import MapView from '../../components/map/MapView'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  Checkbox,
  DataModeNotice,
  EmptyState,
  FormField,
  Icon,
  Input,
  LoadingState,
  PageHeader,
  ProgressBar,
  Select,
  SmartImage,
  Textarea,
} from '../../components/ui'

const EMPTY_FORM = {
  name: '',
  areaName: '',
  description: '',
  vehicleTypes: ['motor'],
  capacity: 100,
  occupiedCount: 0,
  operationalStatus: 'aktif',
  openingHours: '06.00 – 22.00 WIB',
  facilities: '',
  assignedOfficerId: '',
  lat: CAMPUS_CENTER.lat,
  lng: CAMPUS_CENTER.lng,
  imageUrl: '',
  dataSourceType: 'manual',
}

export default function ParkingForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { user } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const { data: existing, loading } = useDocument('parking_locations', id)
  const { data: users } = useCollection('users')

  const [form, setForm] = useState(EMPTY_FORM)
  const [ready, setReady] = useState(!isEdit)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  const officers = users.filter((item) => item.role === 'officer')

  useEffect(() => {
    if (!isEdit || !existing) return
    setForm({
      name: existing.name || '',
      areaName: existing.areaName || '',
      description: existing.description || '',
      vehicleTypes: existing.vehicleTypes || ['motor'],
      capacity: existing.capacity ?? 0,
      occupiedCount: existing.occupiedCount ?? 0,
      operationalStatus: existing.operationalStatus || 'aktif',
      openingHours: existing.openingHours || '',
      facilities: (existing.facilities || []).join(', '),
      assignedOfficerId: existing.assignedOfficerId || '',
      lat: existing.geometry?.lat ?? CAMPUS_CENTER.lat,
      lng: existing.geometry?.lng ?? CAMPUS_CENTER.lng,
      imageUrl: existing.imageUrl || '',
      dataSourceType: existing.dataSourceType || 'manual',
    })
    setReady(true)
  }, [isEdit, existing])

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: '' }))
  }

  function toggleVehicle(type) {
    setForm((current) => {
      const active = current.vehicleTypes.includes(type)
      const next = active ? current.vehicleTypes.filter((item) => item !== type) : [...current.vehicleTypes, type]
      return { ...current, vehicleTypes: next.length ? next : current.vehicleTypes }
    })
  }

  const previewLocation = useMemo(
    () => ({
      id: 'preview',
      name: form.name || 'Lokasi baru',
      areaName: form.areaName || 'Pratinjau koordinat',
      capacity: Number(form.capacity) || 0,
      occupiedCount: Number(form.occupiedCount) || 0,
      operationalStatus: form.operationalStatus,
      geometry: { lat: Number(form.lat), lng: Number(form.lng) },
      vehicleTypes: form.vehicleTypes,
    }),
    [form],
  )

  function validate() {
    const next = {}
    if (!form.name.trim() || form.name.trim().length < 3) next.name = 'Nama lokasi minimal 3 karakter.'
    if (!form.areaName.trim()) next.areaName = 'Nama area wajib diisi.'
    if (!form.vehicleTypes.length) next.vehicleTypes = 'Pilih minimal satu jenis kendaraan.'
    if (form.capacity === '' || Number(form.capacity) <= 0) next.capacity = 'Kapasitas harus lebih dari 0.'
    if (Number(form.occupiedCount) < 0) next.occupiedCount = 'Jumlah terisi tidak boleh negatif.'
    if (Number(form.occupiedCount) > Number(form.capacity)) {
      next.occupiedCount = 'Jumlah terisi tidak boleh melebihi kapasitas.'
    }
    if (!form.openingHours.trim()) next.openingHours = 'Jam operasional wajib diisi.'
    if (Number.isNaN(Number(form.lat)) || Number(form.lat) < -90 || Number(form.lat) > 90) {
      next.lat = 'Latitude harus antara -90 dan 90.'
    }
    if (Number.isNaN(Number(form.lng)) || Number(form.lng) < -180 || Number(form.lng) > 180) {
      next.lng = 'Longitude harus antara -180 dan 180.'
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
        name: form.name.trim(),
        areaName: form.areaName.trim(),
        description: form.description.trim(),
        vehicleTypes: form.vehicleTypes,
        capacity: Number(form.capacity),
        occupiedCount: Number(form.occupiedCount),
        operationalStatus: form.operationalStatus,
        openingHours: form.openingHours.trim(),
        facilities: form.facilities
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
        assignedOfficerId: form.assignedOfficerId || null,
        geometry: { lat: Number(form.lat), lng: Number(form.lng) },
        imageUrl: form.imageUrl.trim(),
        dataSourceType: form.dataSourceType,
        lastUpdatedAt: new Date().toISOString(),
      }

      if (isEdit) {
        await updateDocById('parking_locations', id, payload)
        await logActivity({
          actor: user,
          action: `Memperbarui lokasi parkir ${payload.name}`,
          entityType: 'parking_location',
          entityId: id,
          metadata: { kapasitas: payload.capacity },
        })
        toast('Lokasi parkir berhasil diperbarui.', 'success')
      } else {
        const created = await createDoc('parking_locations', payload)
        await logActivity({
          actor: user,
          action: `Menambahkan lokasi parkir ${payload.name}`,
          entityType: 'parking_location',
          entityId: created.id,
          metadata: { kapasitas: payload.capacity },
        })
        toast('Lokasi parkir berhasil ditambahkan.', 'success')
      }
      navigate('/admin/parking')
    } catch (error) {
      console.error(error)
      setSubmitError(error.message || 'Data gagal disimpan. Silakan coba lagi.')
    } finally {
      setSaving(false)
    }
  }

  if (isEdit && loading) {
    return <Card><LoadingState label="Memuat data lokasi…" /></Card>
  }

  if (isEdit && !loading && !existing) {
    return (
      <Card>
        <EmptyState
          icon="wrong_location"
          title="Lokasi tidak ditemukan"
          description="Lokasi parkir mungkin telah dihapus."
          action={<Button to="/admin/parking" icon="arrow_back">Kembali</Button>}
        />
      </Card>
    )
  }

  if (!ready) return null

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        eyebrow={isEdit ? 'Edit Lokasi Parkir' : 'Tambah Lokasi Parkir'}
        title={isEdit ? form.name || 'Edit Lokasi' : 'Lokasi Parkir Baru'}
        description="Lengkapi identitas lokasi, kapasitas, jam operasional, dan penugasan petugas."
        breadcrumb={[
          { label: 'Dashboard Admin', to: '/admin/dashboard' },
          { label: 'Manajemen Parkir', to: '/admin/parking' },
          { label: isEdit ? 'Edit Lokasi' : 'Tambah Lokasi' },
        ]}
        className="mb-6"
      />

      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        {submitError && <Alert tone="error" title="Data gagal disimpan">{submitError}</Alert>}

        <Card className="p-5">
          <CardHeader title="Identitas lokasi" description="Informasi yang ditampilkan kepada pengguna." />
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Nama lokasi" htmlFor="name" required error={errors.name}>
              <Input id="name" value={form.name} onChange={(event) => update('name', event.target.value)} placeholder="Parkir Fasilkom-TI" />
            </FormField>
            <FormField label="Area / gedung" htmlFor="areaName" required error={errors.areaName}>
              <Input id="areaName" value={form.areaName} onChange={(event) => update('areaName', event.target.value)} placeholder="Fakultas Ilmu Komputer dan Teknologi Informasi" />
            </FormField>
          </div>
          <FormField label="Deskripsi" htmlFor="description" hint="Jelaskan akses masuk dan patokan lokasi." className="mt-4">
            <Textarea id="description" rows={3} value={form.description} onChange={(event) => update('description', event.target.value)} />
          </FormField>
          <FormField label="URL foto lokasi" htmlFor="imageUrl" hint="Opsional. Gunakan URL gambar publik (JPG/PNG/WEBP)." className="mt-4">
            <Input id="imageUrl" value={form.imageUrl} onChange={(event) => update('imageUrl', event.target.value)} placeholder="https://…" />
          </FormField>
          {form.imageUrl && (
            <SmartImage src={form.imageUrl} alt="Pratinjau foto lokasi" className="mt-3 h-40 w-full rounded object-cover" />
          )}
        </Card>

        <Card className="p-5">
          <CardHeader title="Kapasitas dan operasional" description="Angka kapasitas menjadi acuan status tersedia, padat, dan penuh." />
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Kapasitas total" htmlFor="capacity" required error={errors.capacity}>
              <Input id="capacity" type="number" min="1" value={form.capacity} onChange={(event) => update('capacity', event.target.value)} />
            </FormField>
            <FormField label="Jumlah terisi saat ini" htmlFor="occupiedCount" required error={errors.occupiedCount}>
              <Input id="occupiedCount" type="number" min="0" value={form.occupiedCount} onChange={(event) => update('occupiedCount', event.target.value)} />
            </FormField>
            <FormField label="Jam operasional" htmlFor="openingHours" required error={errors.openingHours}>
              <Input id="openingHours" value={form.openingHours} onChange={(event) => update('openingHours', event.target.value)} placeholder="06.00 – 22.00 WIB" />
            </FormField>
            <FormField label="Status operasional" htmlFor="operationalStatus" required>
              <Select id="operationalStatus" value={form.operationalStatus} onChange={(event) => update('operationalStatus', event.target.value)}>
                <option value="aktif">Aktif / beroperasi</option>
                <option value="tutup">Tutup sementara</option>
                <option value="nonaktif">Nonaktif</option>
              </Select>
            </FormField>
            <FormField label="Sumber data kapasitas" htmlFor="dataSourceType" hint="Prototipe tidak menggunakan sensor real-time.">
              <Select id="dataSourceType" value={form.dataSourceType} onChange={(event) => update('dataSourceType', event.target.value)}>
                <option value="manual">Pembaruan manual petugas</option>
                <option value="simulasi">Data demonstrasi / simulasi</option>
                <option value="sensor">Sensor otomatis (rencana)</option>
              </Select>
            </FormField>
            <FormField label="Petugas penanggung jawab" htmlFor="assignedOfficerId">
              <Select id="assignedOfficerId" value={form.assignedOfficerId} onChange={(event) => update('assignedOfficerId', event.target.value)}>
                <option value="">Belum ditugaskan</option>
                {officers.map((item) => (
                  <option key={item.id} value={item.id}>{item.fullName}</option>
                ))}
              </Select>
            </FormField>
          </div>

          <div className="mt-4">
            <p className="font-label text-label-lg text-light-on-surface">Jenis kendaraan <span className="text-light-error">*</span></p>
            <div className="mt-1.5 flex flex-wrap gap-3">
              {VEHICLE_TYPES.map((type) => (
                <Checkbox
                  key={type.value}
                  checked={form.vehicleTypes.includes(type.value)}
                  onChange={() => toggleVehicle(type.value)}
                  label={type.label}
                />
              ))}
            </div>
            {errors.vehicleTypes && <p className="mt-1 font-body text-body-sm text-light-error">{errors.vehicleTypes}</p>}
          </div>

          <FormField
            label="Fasilitas"
            htmlFor="facilities"
            hint="Pisahkan dengan koma. Contoh: Penerangan, CCTV, Jalur Difabel."
            className="mt-4"
          >
            <Input id="facilities" value={form.facilities} onChange={(event) => update('facilities', event.target.value)} />
          </FormField>

          <div className="mt-4 flex flex-wrap items-center gap-2 rounded border border-light-outline-variant bg-light-surface-container-low p-3">
            <Badge tone="neutral" icon="grid_view">Kapasitas {formatNumber(form.capacity)}</Badge>
            <Badge tone="neutral" icon="directions_car">Terisi {formatNumber(form.occupiedCount)}</Badge>
            <Badge tone={occupancyPercent({ capacity: form.capacity, occupiedCount: form.occupiedCount }) >= 100 ? 'error' : 'success'}>
              Okupansi {occupancyPercent({ capacity: form.capacity, occupiedCount: form.occupiedCount })}%
            </Badge>
            <ProgressBar
              value={occupancyPercent({ capacity: form.capacity, occupiedCount: form.occupiedCount })}
              tone={occupancyPercent({ capacity: form.capacity, occupiedCount: form.occupiedCount }) >= 100 ? 'error' : 'success'}
              className="min-w-[120px] flex-1"
            />
          </div>
        </Card>

        <Card className="p-5">
          <CardHeader title="Koordinat lokasi" description="Digunakan untuk menampilkan marker pada peta kampus." />
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Latitude" htmlFor="lat" required error={errors.lat}>
              <Input id="lat" type="number" step="0.00001" value={form.lat} onChange={(event) => update('lat', event.target.value)} />
            </FormField>
            <FormField label="Longitude" htmlFor="lng" required error={errors.lng}>
              <Input id="lng" type="number" step="0.00001" value={form.lng} onChange={(event) => update('lng', event.target.value)} />
            </FormField>
          </div>
          <div className="mt-3 overflow-hidden rounded border border-light-outline-variant">
            <MapView
              locations={[previewLocation]}
              selectedId="preview"
              height={220}
              zoom={17}
              showLegend={false}
              rounded={false}
              className="border-0"
            />
          </div>
          <p className="mt-2 flex items-center gap-1 font-body text-body-sm text-light-on-surface-variant">
            <Icon name="info" className="text-body-md text-light-primary" />
            Untuk penempatan visual yang lebih mudah, gunakan Manajemen Peta.
          </p>
        </Card>

        <DataModeNotice />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/admin/parking" className="font-label text-label-sm text-light-on-surface-variant hover:text-light-primary">
            Batal dan kembali
          </Link>
          <Button type="submit" size="lg" icon="save" loading={saving}>
            {isEdit ? 'Simpan Perubahan' : 'Tambah Lokasi'}
          </Button>
        </div>
      </form>
    </div>
  )
}
