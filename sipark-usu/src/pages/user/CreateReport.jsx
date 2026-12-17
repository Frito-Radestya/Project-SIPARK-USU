import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useCollection } from '../../hooks/useData'
import { PRIORITIES, REPORT_CATEGORIES, REPORT_CATEGORY_LABEL } from '../../lib/constants'
import { createDoc, listDocs, logActivity, notifyUser } from '../../lib/store'
import { uploadImage, validateImageFile } from '../../lib/upload'
import { formatDateInput, formatDateTime, generateTicketNumber } from '../../lib/utils'
import {
  Alert,
  Button,
  Card,
  Checkbox,
  FormField,
  Icon,
  Input,
  PageHeader,
  Select,
  Textarea,
} from '../../components/ui'

export default function CreateReport() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [searchParams] = useSearchParams()
  const { data: locations } = useCollection('parking_locations')

  const preselectedParking = searchParams.get('parking') || ''

  const [form, setForm] = useState({
    category: 'parkir_liar',
    parkingLocationId: preselectedParking,
    locationDescription: '',
    incidentAt: formatDateInput(new Date()),
    description: '',
    consent: false,
  })
  const [photo, setPhoto] = useState(null)
  const [photoPreview, setPhotoPreview] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!preselectedParking) return
    const location = locations.find((item) => item.id === preselectedParking)
    if (location) {
      setForm((current) => ({
        ...current,
        parkingLocationId: location.id,
        locationDescription: current.locationDescription || `${location.name}, ${location.areaName}`,
      }))
    }
  }, [preselectedParking, locations])

  const selectedCategory = REPORT_CATEGORIES.find((item) => item.value === form.category)
  const priority = PRIORITIES[selectedCategory?.priorityHint || 'sedang']

  const selectedParking = useMemo(
    () => locations.find((item) => item.id === form.parkingLocationId),
    [locations, form.parkingLocationId],
  )

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: '' }))
  }

  function handlePhoto(event) {
    const file = event.target.files?.[0]
    setPhotoError('')
    if (!file) {
      setPhoto(null)
      setPhotoPreview('')
      return
    }
    const error = validateImageFile(file)
    if (error) {
      setPhotoError(error)
      return
    }
    setPhoto(file)
    const reader = new FileReader()
    reader.onload = () => setPhotoPreview(reader.result)
    reader.readAsDataURL(file)
  }

  function validate() {
    const next = {}
    if (!form.category) next.category = 'Pilih kategori laporan.'
    if (!form.locationDescription.trim() || form.locationDescription.trim().length < 5) {
      next.locationDescription = 'Jelaskan lokasi kejadian minimal 5 karakter.'
    }
    if (!form.incidentAt) next.incidentAt = 'Waktu kejadian wajib diisi.'
    if (!form.description.trim() || form.description.trim().length < 20) {
      next.description = 'Deskripsi minimal 20 karakter agar laporan dapat diverifikasi.'
    }
    if (!form.consent) next.consent = 'Anda harus menyatakan laporan benar dan menyetujui pemrosesan data.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitError('')
    if (!validate()) return

    setLoading(true)
    try {
      let attachments = []
      if (photo) {
        const fileUrl = await uploadImage(photo, 'reports')
        attachments = [
          {
            id: `att-${Date.now()}`,
            fileUrl,
            fileType: photo.type,
            fileName: photo.name,
            fileSize: photo.size,
          },
        ]
      }

      let existing = null
      try {
        existing = await listDocs('reports')
      } catch {
        // Pengguna biasa tidak diizinkan membaca seluruh laporan (aturan Firestore).
        existing = null
      }
      const ticketNumber = existing
        ? generateTicketNumber(existing)
        : `SPK-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`

      const created = await createDoc('reports', {
        ticketNumber,
        reporterId: user.id,
        reporterName: user.fullName,
        category: form.category,
        description: form.description.trim(),
        locationDescription: form.locationDescription.trim(),
        parkingLocationId: form.parkingLocationId || null,
        geometry: selectedParking?.geometry || null,
        incidentAt: new Date(form.incidentAt).toISOString(),
        priority: selectedCategory?.priorityHint || 'sedang',
        status: 'baru',
        assignedOfficerId: null,
        rejectionReason: '',
        attachments,
        internalNotes: '',
        resolvedAt: null,
      })

      await createDoc('report_histories', {
        reportId: created.id,
        actorId: user.id,
        actorName: user.fullName,
        actorRole: user.role,
        oldStatus: null,
        newStatus: 'baru',
        note: 'Laporan dibuat oleh pelapor dan menunggu verifikasi admin.',
        visibility: 'public',
      })

      const admins = await listDocs('users', { filter: (item) => item.role === 'admin' })
      await Promise.all(
        admins.map((admin) =>
          notifyUser({
            userId: admin.id,
            title: `Laporan baru ${ticketNumber}`,
            message: `${REPORT_CATEGORY_LABEL[form.category]} di ${form.locationDescription}.`,
            type: 'report',
            targetType: 'report',
            targetId: created.id,
          }),
        ),
      )

      await logActivity({
        actor: user,
        action: `Membuat laporan ${ticketNumber}`,
        entityType: 'report',
        entityId: created.id,
        metadata: { kategori: form.category, prioritas: selectedCategory?.priorityHint },
      })

      setResult(created)
      toast(`Laporan ${ticketNumber} berhasil dikirim.`, 'success')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (error) {
      console.error(error)
      setSubmitError(error.message || 'Laporan gagal disimpan. Silakan coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  if (result) {
    return (
      <div className="mx-auto max-w-2xl">
        <Card className="p-6 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success-container text-on-success-container">
            <Icon name="check_circle" className="text-[2rem]" />
          </div>
          <h1 className="mt-4 font-headline text-headline-lg text-light-on-surface">Laporan berhasil dikirim</h1>
          <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
            Simpan nomor tiket berikut untuk melacak status penanganan laporan Anda.
          </p>

          <div className="mx-auto mt-5 max-w-sm rounded-lg border-2 border-dashed border-light-primary bg-light-surface-container-low p-5">
            <p className="font-body text-body-sm text-light-on-surface-variant">Nomor Tiket</p>
            <p className="mt-1 font-mono text-[22px] font-semibold tracking-wide text-light-primary">
              {result.ticketNumber}
            </p>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2 text-left font-body text-body-sm text-light-on-surface-variant sm:grid-cols-2">
            <p><span className="font-label text-light-on-surface">Kategori:</span> {REPORT_CATEGORY_LABEL[result.category]}</p>
            <p><span className="font-label text-light-on-surface">Prioritas awal:</span> {PRIORITIES[result.priority]?.label}</p>
            <p><span className="font-label text-light-on-surface">Waktu kejadian:</span> {formatDateTime(result.incidentAt)}</p>
            <p><span className="font-label text-light-on-surface">Status:</span> Menunggu Verifikasi</p>
          </div>

          <Alert tone="info" className="mt-5 text-left">
            Laporan akan diverifikasi admin sebelum ditugaskan kepada petugas. Anda akan menerima
            notifikasi setiap kali status berubah.
          </Alert>

          <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
            <Button to={`/dashboard/reports/${result.id}`} icon="visibility">
              Lihat Detail Laporan
            </Button>
            <Button
              variant="outline"
              icon="add_alert"
              onClick={() => {
                setResult(null)
                setForm({
                  category: 'parkir_liar',
                  parkingLocationId: '',
                  locationDescription: '',
                  incidentAt: formatDateInput(new Date()),
                  description: '',
                  consent: false,
                })
                setPhoto(null)
                setPhotoPreview('')
              }}
            >
              Buat Laporan Lain
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Buat Laporan"
        title="Formulir Laporan Kendala Parkir"
        description="Isi data kejadian dengan jelas. Laporan akan diverifikasi admin sebelum ditugaskan kepada petugas."
        breadcrumb={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Riwayat Laporan', to: '/dashboard/reports' },
          { label: 'Buat Laporan' },
        ]}
        className="mb-6"
      />

      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        {submitError && <Alert tone="error" title="Laporan gagal dikirim">{submitError}</Alert>}

        <Card className="p-5">
          <h2 className="font-headline text-headline-sm text-light-on-surface">1. Kategori laporan</h2>
          <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
            Pilih kategori yang paling sesuai. Kategori jalur darurat otomatis berprioritas tinggi.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {REPORT_CATEGORIES.map((category) => (
              <button
                key={category.value}
                type="button"
                onClick={() => update('category', category.value)}
                className={`flex items-center gap-2.5 rounded border p-3 text-left transition-colors ${
                  form.category === category.value
                    ? 'border-light-primary bg-light-surface-container-low'
                    : 'border-light-outline-variant hover:bg-light-surface-container-low'
                }`}
              >
                <Icon
                  name={form.category === category.value ? 'radio_button_checked' : 'radio_button_unchecked'}
                  className="text-title-md text-light-primary"
                />
                <span className="flex-1 font-body text-body-sm text-light-on-surface">{category.label}</span>
              </button>
            ))}
          </div>
          {errors.category && <p className="mt-1 font-body text-body-sm text-light-error">{errors.category}</p>}
          <div className="mt-3 flex items-center gap-2 rounded border border-light-outline-variant bg-light-surface-container-low p-2.5">
            <Icon name="flag" className="text-title-md text-light-primary" />
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Prioritas awal: <span className="font-semibold text-light-on-surface">{priority.label}</span>
            </p>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="font-headline text-headline-sm text-light-on-surface">2. Lokasi dan waktu</h2>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Lokasi parkir terkait (opsional)" htmlFor="parkingLocationId" hint="Pilih bila kendala berada di lokasi terdaftar.">
              <Select
                id="parkingLocationId"
                value={form.parkingLocationId}
                onChange={(event) => {
                  const value = event.target.value
                  update('parkingLocationId', value)
                  const location = locations.find((item) => item.id === value)
                  if (location && !form.locationDescription) {
                    update('locationDescription', `${location.name}, ${location.areaName}`)
                  }
                }}
              >
                <option value="">Tidak terkait lokasi tertentu</option>
                {locations.map((location) => (
                  <option key={location.id} value={location.id}>{location.name}</option>
                ))}
              </Select>
            </FormField>

            <FormField label="Waktu kejadian" htmlFor="incidentAt" required error={errors.incidentAt}>
              <Input
                id="incidentAt"
                type="datetime-local"
                value={form.incidentAt}
                onChange={(event) => update('incidentAt', event.target.value)}
                max={formatDateInput(new Date())}
              />
            </FormField>
          </div>

          <FormField
            label="Deskripsi lokasi kejadian"
            htmlFor="locationDescription"
            required
            error={errors.locationDescription}
            hint="Contoh: Trotoar depan Gedung Fasilkom-TI, dekat pintu masuk utama."
            className="mt-4"
          >
            <Input
              id="locationDescription"
              value={form.locationDescription}
              onChange={(event) => update('locationDescription', event.target.value)}
              placeholder="Tuliskan lokasi sedetail mungkin"
            />
          </FormField>

          <FormField
            label="Deskripsi kendala"
            htmlFor="description"
            required
            error={errors.description}
            hint={`${form.description.length} karakter (minimal 20)`}
            className="mt-4"
          >
            <Textarea
              id="description"
              rows={5}
              value={form.description}
              onChange={(event) => update('description', event.target.value)}
              placeholder="Jelaskan kondisi yang terjadi, jumlah kendaraan, dan dampaknya."
            />
          </FormField>
        </Card>

        <Card className="p-5">
          <h2 className="font-headline text-headline-sm text-light-on-surface">3. Foto bukti (opsional)</h2>
          <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
            Format JPG, PNG, atau WEBP. Maksimal 3 MB. Jangan menyertakan foto yang memuat data
            pribadi orang lain tanpa izin.
          </p>

          <div className="mt-3">
            <input
              id="photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhoto}
              className="block w-full cursor-pointer rounded border border-light-outline-variant bg-light-surface text-body-sm file:mr-3 file:border-0 file:bg-light-surface-container-low file:px-4 file:py-2.5 file:font-label file:text-label-sm file:text-light-primary hover:file:bg-light-surface-container"
            />
            {photoError && <p className="mt-1 font-body text-body-sm text-light-error">{photoError}</p>}
            {photoPreview && (
              <div className="mt-3 flex items-start gap-3 rounded border border-light-outline-variant p-2">
                <img src={photoPreview} alt="Pratinjau bukti" className="h-20 w-28 rounded object-cover" />
                <div className="flex-1">
                  <p className="font-label text-label-sm text-light-on-surface">{photo?.name}</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {Math.round((photo?.size || 0) / 1024)} KB
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setPhoto(null)
                      setPhotoPreview('')
                    }}
                    className="mt-1 inline-flex items-center gap-1 font-label text-label-sm text-light-error hover:underline"
                  >
                    <Icon name="delete" className="text-[1.1em]" />
                    Hapus foto
                  </button>
                </div>
              </div>
            )}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="font-headline text-headline-sm text-light-on-surface">4. Pernyataan</h2>
          <div className="mt-3">
            <Checkbox
              checked={form.consent}
              onChange={(event) => update('consent', event.target.checked)}
              label="Saya menyatakan bahwa informasi pada laporan ini benar dan dapat dipertanggungjawabkan, serta menyetujui pemrosesan data untuk keperluan penanganan laporan parkir."
            />
            {errors.consent && <p className="mt-1 font-body text-body-sm text-light-error">{errors.consent}</p>}
          </div>

          <Alert tone="info" className="mt-4">
            Identitas Anda tidak ditampilkan pada halaman publik. Foto bukti hanya dapat diakses
            pihak berwenang.
          </Alert>
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/dashboard/reports" className="font-label text-label-sm text-light-on-surface-variant hover:text-light-primary">
            Batal dan kembali
          </Link>
          <Button type="submit" loading={loading} size="lg" icon="send">
            Kirim Laporan
          </Button>
        </div>
      </form>
    </div>
  )
}
