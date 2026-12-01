import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useDocument } from '../../hooks/useData'
import { createDoc, logActivity, updateDocById } from '../../lib/store'
import { formatDateInput, formatNumber, remainingSlots } from '../../lib/utils'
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
  ProgressBar,
  Select,
  Textarea,
} from '../../components/ui'

const CONDITIONS = [
  { value: 'normal', label: 'Normal — arus kendaraan lancar' },
  { value: 'padat', label: 'Padat — antrean mulai terjadi' },
  { value: 'penuh', label: 'Penuh — tidak ada slot tersisa' },
  { value: 'tutup', label: 'Tutup — area tidak beroperasi' },
]

export default function UpdateCapacity() {
  const { id } = useParams()
  const { user } = useAuth()
  const { toast } = useToast()
  const { data: location, loading } = useDocument('parking_locations', id)

  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)

  const current = form || {
    newCount: location?.occupiedCount ?? 0,
    vehicleType: location?.vehicleTypes?.[0] || 'motor',
    condition: 'normal',
    notes: '',
    observedAt: formatDateInput(new Date()),
  }

  const numericCount = Number(current.newCount)
  const overCapacity = location ? numericCount > Number(location.capacity) : false
  const nextPercent = location?.capacity ? Math.round((numericCount / Number(location.capacity)) * 100) : 0
  const delta = location ? numericCount - Number(location.occupiedCount || 0) : 0

  const suggestedCondition = useMemo(() => {
    if (!location) return 'normal'
    if (current.condition === 'tutup') return 'tutup'
    if (nextPercent >= 100) return 'penuh'
    if (nextPercent >= 80) return 'padat'
    return 'normal'
  }, [location, nextPercent, current.condition])

  function update(field, value) {
    setForm({ ...current, [field]: value })
    setErrors((existing) => ({ ...existing, [field]: '' }))
  }

  function validate() {
    const next = {}
    if (current.newCount === '' || Number.isNaN(Number(current.newCount))) {
      next.newCount = 'Jumlah kendaraan wajib diisi dengan angka.'
    } else if (Number(current.newCount) < 0) {
      next.newCount = 'Jumlah kendaraan tidak boleh negatif.'
    } else if (location && Number(current.newCount) > Number(location.capacity) * 1.5) {
      next.newCount = 'Jumlah melebihi 150% kapasitas. Periksa kembali hasil pengamatan.'
    }
    if (overCapacity && !current.notes.trim()) {
      next.notes = 'Jumlah melebihi kapasitas. Berikan catatan penjelasan.'
    }
    if (!current.observedAt) next.observedAt = 'Waktu pengamatan wajib diisi.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitError('')
    if (!validate()) return

    setSaving(true)
    try {
      const newCount = Number(current.newCount)
      const observedAt = new Date(current.observedAt).toISOString()

      await updateDocById('parking_locations', location.id, {
        occupiedCount: newCount,
        lastUpdatedAt: observedAt,
        dataSourceType: 'manual',
        operationalStatus: current.condition === 'tutup' ? 'tutup' : 'aktif',
      })

      await createDoc('parking_updates', {
        parkingLocationId: location.id,
        officerId: user.id,
        officerName: user.fullName,
        previousCount: Number(location.occupiedCount || 0),
        newCount,
        vehicleType: current.vehicleType,
        condition: current.condition,
        notes: current.notes.trim(),
        createdAt: observedAt,
      })

      await logActivity({
        actor: user,
        action: `Memperbarui kapasitas ${location.name}`,
        entityType: 'parking_location',
        entityId: location.id,
        metadata: {
          sebelumnya: Number(location.occupiedCount || 0),
          terbaru: newCount,
          kondisi: current.condition,
        },
      })

      toast('Kapasitas lokasi berhasil diperbarui.', 'success')
      setDone(true)
    } catch (error) {
      console.error(error)
      setSubmitError(error.message || 'Pembaruan gagal disimpan. Silakan coba lagi.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <Card><LoadingState label="Memuat data lokasi…" /></Card>
  }

  if (!location) {
    return (
      <Card>
        <EmptyState
          icon="wrong_location"
          title="Lokasi tidak ditemukan"
          description="Lokasi parkir mungkin telah dihapus atau tautan tidak valid."
          action={<Button to="/officer/parking" icon="arrow_back">Kembali ke Lokasi Saya</Button>}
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
          <h1 className="mt-4 font-headline text-headline-lg text-light-on-surface">Kapasitas diperbarui</h1>
          <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
            Data kapasitas {location.name} kini menunjukkan {formatNumber(Number(current.newCount))} kendaraan
            dari {formatNumber(location.capacity)} slot.
          </p>
          <div className="mt-4 rounded border border-light-outline-variant bg-light-surface-container-low p-4 text-left font-body text-body-sm text-light-on-surface-variant">
            <p><span className="font-label text-light-on-surface">Waktu pengamatan:</span> {current.observedAt.replace('T', ' ')}</p>
            <p><span className="font-label text-light-on-surface">Kondisi:</span> {CONDITIONS.find((item) => item.value === current.condition)?.label}</p>
            {current.notes && <p><span className="font-label text-light-on-surface">Catatan:</span> {current.notes}</p>}
          </div>
          <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
            <Button to={`/officer/parking/${location.id}`} icon="visibility">Lihat Detail Lokasi</Button>
            <Button
              variant="outline"
              icon="edit"
              onClick={() => {
                setDone(false)
                setForm(null)
              }}
            >
              Perbarui Lagi
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Update Kapasitas"
        title={location.name}
        description="Masukkan hasil pengamatan langsung di lokasi. Data akan langsung tampil pada halaman publik dengan penanda waktu pembaruan."
        breadcrumb={[
          { label: 'Dashboard Petugas', to: '/officer/dashboard' },
          { label: 'Lokasi Parkir', to: '/officer/parking' },
          { label: location.name, to: `/officer/parking/${location.id}` },
          { label: 'Update Kapasitas' },
        ]}
        className="mb-6"
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="font-body text-body-sm text-light-on-surface-variant">Kapasitas</p>
          <p className="font-headline text-headline-md tabular-nums text-light-primary">{formatNumber(location.capacity)}</p>
        </Card>
        <Card className="p-4">
          <p className="font-body text-body-sm text-light-on-surface-variant">Terisi saat ini</p>
          <p className="font-headline text-headline-md tabular-nums text-light-primary">{formatNumber(location.occupiedCount)}</p>
        </Card>
        <Card className="p-4">
          <p className="font-body text-body-sm text-light-on-surface-variant">Sisa slot</p>
          <p className="font-headline text-headline-md tabular-nums text-light-primary">{formatNumber(remainingSlots(location))}</p>
        </Card>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        {submitError && <Alert tone="error" title="Pembaruan gagal">{submitError}</Alert>}

        <Card className="p-5">
          <CardHeader
            title="Hasil pengamatan"
            description="Isi jumlah kendaraan yang benar-benar terlihat di lokasi."
          />

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="Jumlah kendaraan terisi"
              htmlFor="newCount"
              required
              error={errors.newCount}
              hint={`Kapasitas ${formatNumber(location.capacity)} slot`}
            >
              <Input
                id="newCount"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={current.newCount}
                onChange={(event) => update('newCount', event.target.value)}
              />
            </FormField>

            <FormField label="Jenis kendaraan" htmlFor="vehicleType" required>
              <Select
                id="vehicleType"
                value={current.vehicleType}
                onChange={(event) => update('vehicleType', event.target.value)}
              >
                {(location.vehicleTypes || ['motor']).map((type) => (
                  <option key={type} value={type}>
                    {type === 'motor' ? 'Motor' : type === 'mobil' ? 'Mobil' : 'Bus / Kendaraan Besar'}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              label="Kondisi area"
              htmlFor="condition"
              required
              hint={`Saran sistem berdasarkan angka: ${suggestedCondition === 'normal' ? 'Normal' : suggestedCondition === 'padat' ? 'Padat' : suggestedCondition === 'penuh' ? 'Penuh' : 'Tutup'}`}
            >
              <Select
                id="condition"
                value={current.condition}
                onChange={(event) => update('condition', event.target.value)}
              >
                {CONDITIONS.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </Select>
            </FormField>

            <FormField label="Waktu pengamatan" htmlFor="observedAt" required error={errors.observedAt}>
              <Input
                id="observedAt"
                type="datetime-local"
                value={current.observedAt}
                onChange={(event) => update('observedAt', event.target.value)}
                max={formatDateInput(new Date())}
              />
            </FormField>
          </div>

          <FormField
            label="Catatan pengamatan"
            htmlFor="notes"
            error={errors.notes}
            hint={
              overCapacity
                ? 'Jumlah melebihi kapasitas — catatan wajib diisi.'
                : 'Contoh: Antrean keluar padat, petugas mengarahkan ke Parkir FEB.'
            }
            className="mt-4"
          >
            <Textarea
              id="notes"
              rows={3}
              value={current.notes}
              onChange={(event) => update('notes', event.target.value)}
              placeholder="Tuliskan kondisi lapangan atau tindakan yang dilakukan."
            />
          </FormField>
        </Card>

        <Card className="p-5">
          <CardHeader title="Pratinjau perubahan" />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Badge tone="neutral">{formatNumber(location.occupiedCount)} saat ini</Badge>
            <Icon name="arrow_forward" className="text-title-md text-light-outline" />
            <Badge tone={nextPercent >= 100 ? 'error' : nextPercent >= 80 ? 'warning' : 'success'}>
              {Number.isNaN(numericCount) ? '—' : formatNumber(numericCount)} setelah pembaruan
            </Badge>
            {delta !== 0 && !Number.isNaN(numericCount) && (
              <span className={`font-mono text-mono-md tabular-nums ${delta > 0 ? 'text-light-error' : 'text-success'}`}>
                {delta > 0 ? '+' : ''}{formatNumber(delta)}
              </span>
            )}
          </div>
          <ProgressBar
            value={Number.isNaN(numericCount) ? 0 : nextPercent}
            tone={nextPercent >= 100 ? 'error' : nextPercent >= 80 ? 'warning' : 'success'}
            showLabel
            className="mt-3"
          />

          {overCapacity && (
            <Alert tone="warning" title="Jumlah melebihi kapasitas" className="mt-3">
              Pastikan angka sesuai pengamatan. Kendaraan di luar slot resmi sebaiknya dicatat pada
              laporan parkir liar, bukan dihitung sebagai kapasitas.
            </Alert>
          )}

          <Alert tone="info" className="mt-3">
            Pembaruan ini tercatat atas nama {user.fullName} dan ditampilkan pada riwayat pembaruan
            lokasi. Data bukan hasil pemantauan sensor otomatis.
          </Alert>
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to={`/officer/parking/${location.id}`}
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
