import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CircleMarker, MapContainer, TileLayer, useMapEvents } from 'react-leaflet'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useCollection, useDocument } from '../../hooks/useData'
import { CAMPUS_CENTER, EVENT_CATEGORIES } from '../../lib/constants'
import { createDoc, logActivity, updateDocById } from '../../lib/store'
import { formatDateInput } from '../../lib/utils'
import { uploadImage, validateImageFile } from '../../lib/upload'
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

const EMPTY_NEW_PARKING = {
  name: '',
  capacity: 50,
  motorcycle: true,
  car: true,
  officerId: '',
  areaName: '',
}

function MapClickHandler({ onPick }) {
  useMapEvents({
    click(event) {
      onPick({ lat: event.latlng.lat, lng: event.latlng.lng })
    },
  })
  return null
}

function ParkingPickerMap({ picked, onPick, locations }) {
  const center = picked ? [picked.lat, picked.lng] : [CAMPUS_CENTER.lat, CAMPUS_CENTER.lng]
  return (
    <div className="relative overflow-hidden rounded-md border border-light-outline-variant" style={{ height: 300 }}>
      <MapContainer center={center} zoom={16} scrollWheelZoom style={{ height: '100%', width: '100%', zIndex: 0 }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapClickHandler onPick={onPick} />
        {locations.map(
          (loc) =>
            loc.geometry && (
              <CircleMarker
                key={loc.id}
                center={[loc.geometry.lat, loc.geometry.lng]}
                radius={4}
                pathOptions={{ color: '#13412E', fillColor: '#13412E', fillOpacity: 0.55, weight: 1 }}
              />
            ),
        )}
        {picked && (
          <CircleMarker
            center={[picked.lat, picked.lng]}
            radius={10}
            pathOptions={{ color: '#13412E', fillColor: '#E5B342', fillOpacity: 0.95, weight: 3 }}
          />
        )}
      </MapContainer>
    </div>
  )
}

export default function EventForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { user } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const fileInputRef = useRef(null)

  const { data: existing, loading } = useDocument('events', id)
  const { data: parkingLocations, reload: reloadParking } = useCollection('parking_locations')
  const { data: users } = useCollection('users')

  const [form, setForm] = useState(EMPTY_EVENT)
  const [ready, setReady] = useState(!isEdit)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  const [newParking, setNewParking] = useState(EMPTY_NEW_PARKING)
  const [pickedPoint, setPickedPoint] = useState(null)
  const [parkingError, setParkingError] = useState('')
  const [addingParking, setAddingParking] = useState(false)

  const officers = useMemo(
    () => (users || []).filter((item) => item.role === 'officer').sort((a, b) => (a.fullName || '').localeCompare(b.fullName || '')),
    [users],
  )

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

  // default officer untuk lokasi parkir baru
  useEffect(() => {
    if (!newParking.officerId && officers.length) {
      setNewParking((current) => ({ ...current, officerId: officers[0].id }))
    }
  }, [officers, newParking.officerId])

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

  async function handleBannerFile(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const error = validateImageFile(file)
    if (error) {
      toast(error, 'error')
      return
    }
    setUploading(true)
    try {
      const url = await uploadImage(file, 'banners')
      update('bannerUrl', url)
      toast('Foto banner berhasil diunggah.', 'success')
    } catch (err) {
      toast(err.message || 'Gagal mengunggah foto.', 'error')
    } finally {
      setUploading(false)
    }
  }

  async function handleAddParking() {
    setParkingError('')
    const name = newParking.name.trim()
    if (name.length < 3) {
      setParkingError('Nama lokasi parkir minimal 3 karakter.')
      return
    }
    if (!pickedPoint) {
      setParkingError('Klik peta untuk menentukan titik lokasi parkir.')
      return
    }
    const vehicleTypes = []
    if (newParking.motorcycle) vehicleTypes.push('motor')
    if (newParking.car) vehicleTypes.push('mobil')
    if (!vehicleTypes.length) {
      setParkingError('Pilih minimal satu jenis kendaraan.')
      return
    }
    const capacity = Number(newParking.capacity)
    if (!Number.isFinite(capacity) || capacity < 1) {
      setParkingError('Kapasitas minimal 1 slot.')
      return
    }

    setAddingParking(true)
    try {
      const now = new Date().toISOString()
      const payload = {
        name,
        areaName: newParking.areaName.trim() || form.venue.trim() || name,
        description: `Lokasi parkir ditambahkan admin melalui peta kegiatan${form.name.trim() ? ` (${form.name.trim()})` : ''}.`,
        vehicleTypes,
        capacity,
        occupiedCount: 0,
        operationalStatus: 'aktif',
        openingHours: '07.00 – 18.00 WIB',
        geometry: { lat: Number(pickedPoint.lat.toFixed(6)), lng: Number(pickedPoint.lng.toFixed(6)) },
        coordinateStatus: 'verified',
        verified: true,
        verificationSource: 'Ditambahkan admin melalui peta',
        facilities: ['Penerangan'],
        assignedOfficerId: newParking.officerId || null,
        lastUpdatedAt: now,
        imageUrl: '',
        dataSourceType: 'manual',
      }
      const created = await createDoc('parking_locations', payload)

      if (newParking.officerId) {
        const officer = officers.find((item) => item.id === newParking.officerId)
        const assigned = officer?.assignedLocationIds || []
        if (!assigned.includes(created.id)) {
          await updateDocById('users', newParking.officerId, {
            assignedLocationIds: [...assigned, created.id],
          })
        }
      }

      await logActivity({
        actor: user,
        action: `Menambahkan lokasi parkir ${created.name}`,
        entityType: 'parking_location',
        entityId: created.id,
        metadata: { lat: payload.geometry.lat, lng: payload.geometry.lng },
      })

      await reloadParking()
      const nextRelated = [...form.relatedParkingIds, created.id]
      setForm((current) => ({ ...current, relatedParkingIds: nextRelated }))
      // Saat mengedit kegiatan yang sudah ada, langsung simpan relasinya agar titik baru
      // segera muncul di halaman publik kegiatan tanpa menunggu tombol simpan.
      if (isEdit && id) {
        await updateDocById('events', id, { relatedParkingIds: nextRelated })
      }
      setNewParking((current) => ({
        ...EMPTY_NEW_PARKING,
        officerId: current.officerId,
        areaName: '',
      }))
      setPickedPoint(null)
      toast(
        isEdit
          ? 'Lokasi parkir baru ditambahkan, tampil di halaman publik, dan langsung terkait dengan kegiatan ini.'
          : 'Lokasi parkir baru ditambahkan & tampil di halaman publik. Jangan lupa simpan kegiatan agar ikut tercantum di halaman kegiatan.',
        'success',
      )
    } catch (error) {
      console.error(error)
      setParkingError(error.message || 'Lokasi parkir gagal ditambahkan.')
    } finally {
      setAddingParking(false)
    }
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
        bannerUrl: form.bannerUrl,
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

          <FormField
            label="Foto / Banner Kegiatan"
            htmlFor="bannerFile"
            hint="Upload foto kegiatan (JPG, PNG, atau WEBP, maks. 3 MB). Opsional."
            className="mt-4"
          >
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                id="bannerFile"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleBannerFile}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                icon="upload"
                loading={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                {form.bannerUrl ? 'Ganti Foto' : 'Upload Foto'}
              </Button>
              {form.bannerUrl && (
                <Button type="button" variant="ghost" icon="delete" onClick={() => update('bannerUrl', '')}>
                  Hapus Foto
                </Button>
              )}
            </div>
          </FormField>
          {form.bannerUrl && (
            <SmartImage
              src={form.bannerUrl}
              alt="Banner kegiatan"
              icon="event"
              className="mt-3 h-44 w-full rounded object-cover"
            />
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
          <CardHeader
            title="Lokasi parkir terkait"
            description="Pilih lokasi parkir yang direkomendasikan untuk peserta acara ini, atau tambahkan lokasi baru dengan mengklik peta."
          />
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

          <div className="mt-6 rounded-md border border-dashed border-light-outline-variant bg-light-surface-container-low p-4">
            <h3 className="font-headline text-headline-sm text-light-on-surface">Tambah lokasi parkir baru</h3>
            <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
              Klik pada peta untuk menentukan titik parkir (misalnya bahu jalan yang biasa dipakai parkir saat acara).
              Lokasi baru langsung tampil di halaman publik (Informasi Parkir, Peta Kampus, Beranda) dan halaman
              petugas (Lokasi Parkir Saya). Saat mengedit kegiatan, lokasi baru otomatis terkait dengan kegiatan ini;
              untuk kegiatan baru, klik simpan kegiatan agar ikut tercantum di halaman kegiatan.
            </p>

            {parkingError && (
              <p className="mt-3 flex items-center gap-1 font-body text-body-sm text-light-error">
                {parkingError}
              </p>
            )}

            <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-3">
                <FormField label="Nama lokasi parkir" htmlFor="newParkingName" required>
                  <Input
                    id="newParkingName"
                    value={newParking.name}
                    onChange={(e) => setNewParking((c) => ({ ...c, name: e.target.value }))}
                    placeholder="Contoh: Parkir Sementara Jl. Universitas"
                  />
                </FormField>
                <FormField label="Area / Keterangan lokasi" htmlFor="newParkingArea">
                  <Input
                    id="newParkingArea"
                    value={newParking.areaName}
                    onChange={(e) => setNewParking((c) => ({ ...c, areaName: e.target.value }))}
                    placeholder="Contoh: Depan Fakultas Hukum"
                  />
                </FormField>
                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Kapasitas (slot)" htmlFor="newParkingCapacity" required>
                    <Input
                      id="newParkingCapacity"
                      type="number"
                      min="1"
                      value={newParking.capacity}
                      onChange={(e) => setNewParking((c) => ({ ...c, capacity: e.target.value }))}
                    />
                  </FormField>
                  <FormField label="Petugas penanggung jawab" htmlFor="newParkingOfficer">
                    <Select
                      id="newParkingOfficer"
                      value={newParking.officerId}
                      onChange={(e) => setNewParking((c) => ({ ...c, officerId: e.target.value }))}
                    >
                      <option value="">Belum ditugaskan</option>
                      {officers.map((officer) => (
                        <option key={officer.id} value={officer.id}>
                          {officer.fullName} — {officer.email}
                        </option>
                      ))}
                    </Select>
                  </FormField>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-2 font-body text-body-sm text-light-on-surface">
                    <input
                      type="checkbox"
                      checked={newParking.motorcycle}
                      onChange={(e) => setNewParking((c) => ({ ...c, motorcycle: e.target.checked }))}
                      className="h-4 w-4 rounded border-light-outline text-light-primary"
                    />
                    Motor
                  </label>
                  <label className="flex items-center gap-2 font-body text-body-sm text-light-on-surface">
                    <input
                      type="checkbox"
                      checked={newParking.car}
                      onChange={(e) => setNewParking((c) => ({ ...c, car: e.target.checked }))}
                      className="h-4 w-4 rounded border-light-outline text-light-primary"
                    />
                    Mobil
                  </label>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {pickedPoint
                    ? `Titik dipilih: ${pickedPoint.lat.toFixed(6)}, ${pickedPoint.lng.toFixed(6)}`
                    : 'Belum ada titik dipilih. Klik peta di sebelah kanan.'}
                </p>
                <div>
                  <Button type="button" icon="add_location_alt" loading={addingParking} onClick={handleAddParking}>
                    Tambah Lokasi Parkir
                  </Button>
                </div>
              </div>

              <div>
                <ParkingPickerMap picked={pickedPoint} onPick={setPickedPoint} locations={parkingLocations} />
                <p className="mt-2 font-body text-body-sm text-light-on-surface-variant">
                  Titik hijau kecil = lokasi parkir yang sudah ada. Klik di peta untuk memilih titik lokasi baru.
                </p>
              </div>
            </div>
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
