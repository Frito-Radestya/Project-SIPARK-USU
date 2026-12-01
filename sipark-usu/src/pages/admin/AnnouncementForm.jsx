import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useDocument } from '../../hooks/useData'
import { ANNOUNCEMENT_CATEGORIES } from '../../lib/constants'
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

const EMPTY_ANN = {
  title: '',
  category: 'Operasional',
  content: '',
  affectedArea: '',
  startAt: '',
  endAt: '',
  publicationStatus: 'published',
}

export default function AnnouncementForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { user } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const { data: existing, loading } = useDocument('announcements', id)

  const [form, setForm] = useState(EMPTY_ANN)
  const [ready, setReady] = useState(!isEdit)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!isEdit || !existing) return
    setForm({
      title: existing.title || '',
      category: existing.category || 'Operasional',
      content: existing.content || '',
      affectedArea: existing.affectedArea || '',
      startAt: formatDateInput(existing.startAt),
      endAt: formatDateInput(existing.endAt),
      publicationStatus: existing.publicationStatus || 'published',
    })
    setReady(true)
  }, [isEdit, existing])

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: '' }))
  }

  function validate() {
    const next = {}
    if (!form.title.trim() || form.title.trim().length < 5) next.title = 'Judul pengumuman minimal 5 karakter.'
    if (!form.content.trim() || form.content.trim().length < 15) next.content = 'Isi pengumuman minimal 15 karakter.'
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
        title: form.title.trim(),
        category: form.category,
        content: form.content.trim(),
        affectedArea: form.affectedArea.trim() || 'Seluruh area kampus',
        startAt: form.startAt ? new Date(form.startAt).toISOString() : new Date().toISOString(),
        endAt: form.endAt ? new Date(form.endAt).toISOString() : null,
        publicationStatus: form.publicationStatus,
        createdBy: user?.id || 'admin',
      }

      if (isEdit) {
        await updateDocById('announcements', id, payload)
        await logActivity({
          actor: user,
          action: `Memperbarui pengumuman ${payload.title}`,
          entityType: 'announcement',
          entityId: id,
        })
        toast('Pengumuman berhasil diperbarui.', 'success')
      } else {
        const created = await createDoc('announcements', payload)
        await logActivity({
          actor: user,
          action: `Menyiarkan pengumuman baru ${payload.title}`,
          entityType: 'announcement',
          entityId: created.id,
        })
        toast('Pengumuman berhasil disiarkan.', 'success')
      }

      navigate('/admin/announcements')
    } catch (err) {
      console.error(err)
      setSubmitError(err.message || 'Gagal menyimpan pengumuman.')
    } finally {
      setSaving(false)
    }
  }

  if (isEdit && loading) {
    return <Card><LoadingState label="Memuat pengumuman…" /></Card>
  }

  if (isEdit && !loading && !existing) {
    return (
      <Card>
        <EmptyState
          icon="campaign"
          title="Pengumuman tidak ditemukan"
          action={<Button to="/admin/announcements" icon="arrow_back">Kembali</Button>}
        />
      </Card>
    )
  }

  if (!ready) return null

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        eyebrow={isEdit ? 'Edit Pengumuman' : 'Buat Pengumuman'}
        title={isEdit ? form.title || 'Edit Pengumuman' : 'Siaran Pengumuman Baru'}
        description="Pemberitahuan resmi manajemen parkir kampus mengenai rekayasa lalu lintas, penutupan area, atau pemeliharaan fasilitas."
        breadcrumb={[
          { label: 'Dashboard Admin', to: '/admin/dashboard' },
          { label: 'Pengumuman', to: '/admin/announcements' },
          { label: isEdit ? 'Edit Pengumuman' : 'Buat Pengumuman' },
        ]}
        className="mb-6"
      />

      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        {submitError && <Alert tone="error" title="Gagal menyimpan">{submitError}</Alert>}

        <Card className="p-5">
          <CardHeader title="Rincian Pengumuman" />
          <div className="mt-4 flex flex-col gap-4">
            <FormField label="Judul Pengumuman" htmlFor="ann-title" required error={errors.title}>
              <Input
                id="ann-title"
                value={form.title}
                onChange={(e) => update('title', e.target.value)}
                placeholder="Contoh: Penutupan Sementara Parkir Pintu 2"
              />
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Kategori" htmlFor="ann-cat" required>
                <Select id="ann-cat" value={form.category} onChange={(e) => update('category', e.target.value)}>
                  {ANNOUNCEMENT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Area / Lokasi Terdampak" htmlFor="ann-area" hint="Contoh: Parkir Auditorium & Jalur Pintu 1">
                <Input
                  id="ann-area"
                  value={form.affectedArea}
                  onChange={(e) => update('affectedArea', e.target.value)}
                  placeholder="Seluruh area kampus / Gedung tertentu"
                />
              </FormField>
            </div>

            <FormField label="Isi Lengkap Pengumuman" htmlFor="ann-content" required error={errors.content}>
              <Textarea
                id="ann-content"
                rows={6}
                value={form.content}
                onChange={(e) => update('content', e.target.value)}
                placeholder="Jelaskan detail pengumuman, pengalihan rute alternatif, dan instruksi bagi pengendara…"
              />
            </FormField>
          </div>
        </Card>

        <Card className="p-5">
          <CardHeader title="Periode & Publikasi" />
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Mulai Berlaku" htmlFor="ann-start">
              <Input
                id="ann-start"
                type="datetime-local"
                value={form.startAt}
                onChange={(e) => update('startAt', e.target.value)}
              />
            </FormField>
            <FormField label="Berakhir Pada (opsional)" htmlFor="ann-end">
              <Input
                id="ann-end"
                type="datetime-local"
                value={form.endAt}
                onChange={(e) => update('endAt', e.target.value)}
              />
            </FormField>
          </div>

          <FormField label="Status Publikasi" htmlFor="ann-pub" className="mt-4 max-w-xs">
            <Select id="ann-pub" value={form.publicationStatus} onChange={(e) => update('publicationStatus', e.target.value)}>
              <option value="published">Siarkan Langsung ke Publik</option>
              <option value="draft">Simpan Draf Terlebih Dahulu</option>
            </Select>
          </FormField>
        </Card>

        <DataModeNotice />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/admin/announcements" className="font-label text-label-sm text-light-on-surface-variant hover:text-light-primary">
            Batal dan kembali
          </Link>
          <Button type="submit" size="lg" icon="campaign" loading={saving}>
            {isEdit ? 'Simpan Perubahan' : 'Siarkan Pengumuman'}
          </Button>
        </div>
      </form>
    </div>
  )
}
