import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useDocument } from '../../hooks/useData'
import { PRIORITIES, REPORT_CATEGORY_LABEL, REPORT_STATUS } from '../../lib/constants'
import { changeReportStatus } from '../../lib/reportWorkflow'
import { createDoc, logActivity, updateDocById } from '../../lib/store'
import { uploadImage, validateImageFile } from '../../lib/upload'
import { formatDateTime, formatNumber, getParkingStatus, occupancyPercent } from '../../lib/utils'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  DataModeNotice,
  EmptyState,
  FormField,
  Icon,
  Input,
  LoadingState,
  PageHeader,
  ParkingStatusBadge,
  ProgressBar,
  ReportStatusBadge,
  Textarea,
} from '../../components/ui'

const FIELD_CONDITIONS = [
  { value: 'normal', label: 'Tersedia / belum penuh', hint: 'Slot masih tersedia di lokasi.' },
  { value: 'padat', label: 'Padat', hint: 'Kendaraan banyak, antrean mulai terjadi.' },
  { value: 'penuh', label: 'Penuh', hint: 'Tidak ada slot tersisa.' },
  { value: 'tutup', label: 'Tutup', hint: 'Area sedang tidak beroperasi.' },
]

export default function TaskUpdate() {
  const { id } = useParams()
  const { user } = useAuth()
  const { toast } = useToast()
  const { data: report, loading } = useDocument('reports', id)
  const { data: location } = useDocument('parking_locations', report?.parkingLocationId)

  const [form, setForm] = useState({
    status: 'dalam_penanganan',
    note: '',
    internal: false,
  })
  const [field, setField] = useState({ count: '', condition: 'normal', notes: '' })
  const [photo, setPhoto] = useState(null)
  const [photoPreview, setPhotoPreview] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)

  const status = form.status

  useEffect(() => {
    if (!location) return
    setField((current) => {
      if (current.count !== '') return current
      const label = getParkingStatus(location).label
      const condition = label === 'Penuh' ? 'penuh' : label === 'Padat' ? 'padat' : label === 'Tutup' ? 'tutup' : 'normal'
      return { count: location.occupiedCount ?? 0, condition, notes: '' }
    })
  }, [location])

  function update(fieldName, value) {
    setForm((current) => ({ ...current, [fieldName]: value }))
    setErrors((current) => ({ ...current, [fieldName]: '' }))
  }

  function updateField(fieldName, value) {
    setField((current) => ({ ...current, [fieldName]: value }))
    setErrors((current) => ({ ...current, fieldCount: '' }))
  }

  function selectCondition(value) {
    setField((current) => ({
      ...current,
      condition: value,
      count: value === 'penuh' && location ? String(location.capacity) : current.count,
    }))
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

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitError('')
    const next = {}
    if (!form.note.trim() || form.note.trim().length < 10) {
      next.note = 'Catatan tindakan minimal 10 karakter agar dapat dipertanggungjawabkan.'
    }
    if (status === 'selesai' && !form.note.trim()) {
      next.note = 'Jelaskan tindakan yang telah diselesaikan.'
    }
    if (location) {
      if (field.count === '' || Number.isNaN(Number(field.count))) {
        next.fieldCount = 'Jumlah kendaraan terisi wajib diisi dengan angka.'
      } else if (Number(field.count) < 0) {
        next.fieldCount = 'Jumlah kendaraan tidak boleh negatif.'
      } else if (Number(field.count) > Number(location.capacity) * 1.5) {
        next.fieldCount = 'Jumlah melebihi 150% kapasitas. Periksa kembali hasil pengamatan.'
      }
    }
    setErrors(next)
    if (Object.keys(next).length) return

    setSaving(true)
    try {
      let attachments = report.attachments || []
      if (photo) {
        const fileUrl = await uploadImage(photo, 'reports')
        attachments = [
          ...attachments,
          {
            id: `att-${Date.now()}`,
            fileUrl,
            fileType: photo.type,
            fileName: photo.name,
            fileSize: photo.size,
          },
        ]
      }

      await changeReportStatus({
        report,
        actor: user,
        newStatus: status,
        note: form.note.trim(),
        visibility: form.internal ? 'internal' : 'public',
        patch: photo ? { attachments } : {},
      })

      await logActivity({
        actor: user,
        action: `Memperbarui penanganan ${report.ticketNumber}`,
        entityType: 'report',
        entityId: report.id,
        metadata: { statusBaru: status, catatanInternal: form.internal },
      })

      if (location && field.count !== '') {
        const newCount = Number(field.count)
        const observedAt = new Date().toISOString()
        await updateDocById('parking_locations', location.id, {
          occupiedCount: newCount,
          lastUpdatedAt: observedAt,
          dataSourceType: 'manual',
          operationalStatus: field.condition === 'tutup' ? 'tutup' : 'aktif',
        })
        await createDoc('parking_updates', {
          parkingLocationId: location.id,
          officerId: user.id,
          officerName: user.fullName,
          previousCount: Number(location.occupiedCount || 0),
          newCount,
          vehicleType: location.vehicleTypes?.[0] || 'motor',
          condition: field.condition,
          notes: field.notes.trim() || form.note.trim(),
          createdAt: observedAt,
        })
        await logActivity({
          actor: user,
          action: `Memperbarui kondisi lapangan ${location.name}`,
          entityType: 'parking_location',
          entityId: location.id,
          metadata: {
            sebelumnya: Number(location.occupiedCount || 0),
            terbaru: newCount,
            kondisi: field.condition,
            laporan: report.ticketNumber,
          },
        })
      }

      toast(
        status === 'selesai'
          ? 'Tugas ditandai selesai. Pelapor menerima notifikasi.'
          : 'Status penanganan berhasil diperbarui.',
        'success',
      )
      setDone(true)
    } catch (error) {
      console.error(error)
      setSubmitError(error.message || 'Pembaruan gagal disimpan. Silakan coba lagi.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <Card><LoadingState label="Memuat data tugas…" /></Card>
  }

  if (!report) {
    return (
      <Card>
        <EmptyState
          icon="search_off"
          title="Tugas tidak ditemukan"
          description="Tugas mungkin telah dihapus atau tautan tidak valid."
          action={<Button to="/officer/tasks" icon="arrow_back">Kembali ke Daftar Tugas</Button>}
        />
      </Card>
    )
  }

  if (!['ditugaskan', 'dalam_penanganan'].includes(report.status)) {
    return (
      <Card>
        <EmptyState
          icon="task_alt"
          title="Tugas ini sudah tidak aktif"
          description={`Status laporan saat ini: ${REPORT_STATUS[report.status]?.label || report.status}. Pembaruan penanganan hanya tersedia untuk tugas aktif.`}
          action={<Button to={`/officer/tasks/${report.id}`} icon="visibility">Lihat Detail Tugas</Button>}
        />
      </Card>
    )
  }

  if (done) {
    return (
      <div className="mx-auto max-w-2xl">
        <Card className="p-6 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success-container text-on-success-container">
            <Icon name="check_circle" className="text-[2rem]" />
          </div>
          <h1 className="mt-4 font-headline text-headline-lg text-light-on-surface">
            {status === 'selesai' ? 'Tugas selesai' : 'Penanganan diperbarui'}
          </h1>
          <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
            {status === 'selesai'
              ? 'Pelapor telah menerima notifikasi bahwa laporan telah diselesaikan.'
              : 'Pelapor menerima pembaruan bahwa laporan sedang dalam penanganan.'}
          </p>
          <div className="mt-4 rounded border border-light-outline-variant bg-light-surface-container-low p-4 text-left">
            <p className="font-body text-body-sm text-light-on-surface-variant">Catatan tindakan</p>
            <p className="mt-1 font-body text-body-md text-light-on-surface">{form.note}</p>
          </div>
          {location && (
            <div className="mt-3 rounded border border-light-outline-variant bg-light-surface-container-low p-4 text-left">
              <p className="font-body text-body-sm text-light-on-surface-variant">Kondisi lapangan parkir</p>
              <p className="mt-1 font-body text-body-md text-light-on-surface">
                {location.name}: {FIELD_CONDITIONS.find((item) => item.value === field.condition)?.label} —{' '}
                {formatNumber(Number(field.count))} / {formatNumber(location.capacity)} slot
              </p>
            </div>
          )}
          <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
            <Button to={`/officer/tasks/${report.id}`} icon="visibility">Lihat Detail Tugas</Button>
            <Button to="/officer/tasks" variant="outline" icon="assignment">Daftar Tugas</Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Update Penanganan"
        title={report.ticketNumber}
        description="Catat tindakan yang telah dilakukan. Pembaruan akan dikirim kepada pelapor sebagai notifikasi."
        breadcrumb={[
          { label: 'Dashboard Petugas', to: '/officer/dashboard' },
          { label: 'Daftar Tugas', to: '/officer/tasks' },
          { label: report.ticketNumber, to: `/officer/tasks/${report.id}` },
          { label: 'Update Penanganan' },
        ]}
        className="mb-6"
      />

      <Card className="mb-5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-label text-label-lg text-light-on-surface">
              {REPORT_CATEGORY_LABEL[report.category] || report.category}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant">{report.locationDescription}</p>
            <p className="font-body text-body-sm text-light-outline">
              Kejadian {formatDateTime(report.incidentAt)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <ReportStatusBadge status={report.status} />
            <Badge tone={PRIORITIES[report.priority]?.tone || 'neutral'} icon="flag">
              {PRIORITIES[report.priority]?.label || report.priority}
            </Badge>
          </div>
        </div>
      </Card>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        {submitError && <Alert tone="error" title="Pembaruan gagal">{submitError}</Alert>}

        <Card className="p-5">
          <CardHeader title="Status penanganan" description="Pilih tahap penanganan yang sesuai kondisi saat ini." />
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {['dalam_penanganan', 'selesai'].map((value) => {
              const meta = REPORT_STATUS[value]
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => update('status', value)}
                  className={`flex items-start gap-2.5 rounded border p-3 text-left transition-colors ${
                    status === value
                      ? 'border-light-primary bg-light-surface-container-low'
                      : 'border-light-outline-variant hover:bg-light-surface-container-low'
                  }`}
                >
                  <Icon
                    name={status === value ? 'radio_button_checked' : 'radio_button_unchecked'}
                    className="mt-0.5 text-title-md text-light-primary"
                  />
                  <span>
                    <span className="block font-label text-label-lg text-light-on-surface">{meta.label}</span>
                    <span className="block font-body text-body-sm text-light-on-surface-variant">
                      {value === 'dalam_penanganan'
                        ? 'Tindakan sedang dilakukan di lokasi.'
                        : 'Kendala telah ditangani dan tugas ditutup.'}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>

          <FormField
            label="Catatan tindakan"
            htmlFor="note"
            required
            error={errors.note}
            hint={`${form.note.length} karakter (minimal 10)`}
            className="mt-4"
          >
            <Textarea
              id="note"
              rows={4}
              value={form.note}
              onChange={(event) => update('note', event.target.value)}
              placeholder="Contoh: Kendaraan di trotoar telah dipindahkan dan pengendara diberikan imbauan."
            />
          </FormField>

          <label className="mt-3 flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              checked={form.internal}
              onChange={(event) => update('internal', event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-light-outline text-light-primary focus:ring-light-primary"
            />
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Simpan catatan sebagai internal (tidak ditampilkan kepada pelapor).
            </span>
          </label>
        </Card>

        {location && (
          <Card className="p-5">
            <CardHeader
              title="Kondisi lapangan parkir"
              description="Tinjau lokasi yang dilaporkan lalu perbarui kondisi parkir saat ini — sudah penuh atau belum."
            />
            <div className="mt-3 rounded border border-light-outline-variant bg-light-surface-container-low p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-label text-label-lg text-light-on-surface">{location.name}</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">{location.areaName}</p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <ParkingStatusBadge location={location} />
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    {formatNumber(location.occupiedCount)} / {formatNumber(location.capacity)} slot
                  </span>
                </div>
              </div>
              <ProgressBar
                value={occupancyPercent(location)}
                tone={occupancyPercent(location) >= 100 ? 'error' : occupancyPercent(location) >= 80 ? 'warning' : 'success'}
                showLabel
                className="mt-3"
              />
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {FIELD_CONDITIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => selectCondition(option.value)}
                  className={`flex items-start gap-2.5 rounded border p-3 text-left transition-colors ${
                    field.condition === option.value
                      ? 'border-light-primary bg-light-surface-container-low'
                      : 'border-light-outline-variant hover:bg-light-surface-container-low'
                  }`}
                >
                  <Icon
                    name={field.condition === option.value ? 'radio_button_checked' : 'radio_button_unchecked'}
                    className="mt-0.5 text-title-md text-light-primary"
                  />
                  <span>
                    <span className="block font-label text-label-lg text-light-on-surface">{option.label}</span>
                    <span className="block font-body text-body-sm text-light-on-surface-variant">{option.hint}</span>
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Jumlah kendaraan terisi"
                htmlFor="fieldCount"
                required
                error={errors.fieldCount}
                hint={`Kapasitas ${formatNumber(location.capacity)} slot`}
              >
                <Input
                  id="fieldCount"
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  value={field.count}
                  onChange={(event) => updateField('count', event.target.value)}
                />
              </FormField>
              <FormField label="Catatan kondisi lapangan" htmlFor="fieldNotes" hint="Opsional.">
                <Input
                  id="fieldNotes"
                  value={field.notes}
                  onChange={(event) => updateField('notes', event.target.value)}
                  placeholder="Contoh: Area penuh, kendaraan diarahkan ke parkir lain."
                />
              </FormField>
            </div>

            {Number(field.count) > Number(location.capacity) && (
              <Alert tone="warning" title="Jumlah melebihi kapasitas" className="mt-3">
                Pastikan angka sesuai pengamatan di lapangan.
              </Alert>
            )}
            <p className="mt-2 font-body text-body-sm text-light-on-surface-variant">
              Pembaruan kondisi langsung tampil di halaman publik (Informasi Parkir &amp; Peta Kampus) dengan
              waktu pembaruan terbaru dan tercatat pada riwayat pembaruan lokasi.
            </p>
          </Card>
        )}

        <Card className="p-5">
          <CardHeader
            title="Foto hasil penanganan (opsional)"
            description="Lampirkan bukti kondisi setelah ditangani. Format JPG, PNG, atau WEBP maksimal 3 MB."
          />
          <div className="mt-3">
            <input
              id="resultPhoto"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhoto}
              className="block w-full cursor-pointer rounded border border-light-outline-variant bg-light-surface text-body-sm file:mr-3 file:border-0 file:bg-light-surface-container-low file:px-4 file:py-2.5 file:font-label file:text-label-sm file:text-light-primary hover:file:bg-light-surface-container"
            />
            {photoError && <p className="mt-1 font-body text-body-sm text-light-error">{photoError}</p>}
            {photoPreview && (
              <div className="mt-3 flex items-start gap-3 rounded border border-light-outline-variant p-2">
                <img src={photoPreview} alt="Pratinjau hasil penanganan" className="h-20 w-28 rounded object-cover" />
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

        <Alert tone="info">
          Status yang Anda simpan akan dikirim sebagai notifikasi kepada pelapor. Pastikan catatan
          tindakan jelas dan tidak memuat data pribadi pihak lain.
        </Alert>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to={`/officer/tasks/${report.id}`}
            className="font-label text-label-sm text-light-on-surface-variant hover:text-light-primary"
          >
            Batal dan kembali
          </Link>
          <Button type="submit" size="lg" icon="save" loading={saving}>
            Simpan Pembaruan
          </Button>
        </div>
      </form>

      <DataModeNotice className="mt-6" />
    </div>
  )
}
