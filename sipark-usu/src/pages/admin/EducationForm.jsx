import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useDocument } from '../../hooks/useData'
import { ARTICLE_CATEGORIES } from '../../lib/constants'
import { createDoc, logActivity, updateDocById } from '../../lib/store'
import { slugify } from '../../lib/utils'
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

const EMPTY_ARTICLE = {
  title: '',
  slug: '',
  category: 'Tata Tertib',
  summary: '',
  content: '',
  coverImageUrl: '',
  readMinutes: 3,
  publicationStatus: 'published',
}

export default function EducationForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { user } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const { data: existing, loading } = useDocument('articles', id)

  const [form, setForm] = useState(EMPTY_ARTICLE)
  const [ready, setReady] = useState(!isEdit)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!isEdit || !existing) return
    setForm({
      title: existing.title || '',
      slug: existing.slug || '',
      category: existing.category || 'Tata Tertib',
      summary: existing.summary || '',
      content: existing.content || '',
      coverImageUrl: existing.coverImageUrl || '',
      readMinutes: existing.readMinutes || 3,
      publicationStatus: existing.publicationStatus || 'published',
    })
    setReady(true)
  }, [isEdit, existing])

  function update(field, value) {
    setForm((current) => {
      const next = { ...current, [field]: value }
      if (field === 'title' && !isEdit) {
        next.slug = slugify(value)
      }
      return next
    })
    setErrors((current) => ({ ...current, [field]: '' }))
  }

  function validate() {
    const next = {}
    if (!form.title.trim() || form.title.trim().length < 5) next.title = 'Judul artikel minimal 5 karakter.'
    if (!form.summary.trim() || form.summary.trim().length < 10) next.summary = 'Ringkasan minimal 10 karakter.'
    if (!form.content.trim() || form.content.trim().length < 30) next.content = 'Konten artikel minimal 30 karakter.'
    if (Number(form.readMinutes) <= 0) next.readMinutes = 'Estimasi baca harus lebih dari 0 menit.'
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
        slug: form.slug.trim() || slugify(form.title),
        category: form.category,
        summary: form.summary.trim(),
        content: form.content.trim(),
        coverImageUrl: form.coverImageUrl.trim(),
        readMinutes: Number(form.readMinutes),
        publicationStatus: form.publicationStatus,
        authorId: user?.id || 'admin',
        authorName: user?.fullName || 'UPT Parkir USU',
        publishedAt: form.publicationStatus === 'published' ? new Date().toISOString() : null,
      }

      if (isEdit) {
        await updateDocById('articles', id, payload)
        await logActivity({
          actor: user,
          action: `Memperbarui artikel ${payload.title}`,
          entityType: 'article',
          entityId: id,
        })
        toast('Artikel berhasil diperbarui.', 'success')
      } else {
        const created = await createDoc('articles', payload)
        await logActivity({
          actor: user,
          action: `Menerbitkan artikel ${payload.title}`,
          entityType: 'article',
          entityId: created.id,
        })
        toast('Artikel berhasil disimpan.', 'success')
      }

      navigate('/admin/education')
    } catch (err) {
      console.error(err)
      setSubmitError(err.message || 'Gagal menyimpan artikel.')
    } finally {
      setSaving(false)
    }
  }

  if (isEdit && loading) {
    return <Card><LoadingState label="Memuat artikel…" /></Card>
  }

  if (isEdit && !loading && !existing) {
    return (
      <Card>
        <EmptyState
          icon="menu_book"
          title="Artikel tidak ditemukan"
          action={<Button to="/admin/education" icon="arrow_back">Kembali</Button>}
        />
      </Card>
    )
  }

  if (!ready) return null

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        eyebrow={isEdit ? 'Edit Artikel' : 'Tulis Artikel Edukasi'}
        title={isEdit ? form.title || 'Edit Artikel' : 'Artikel Edukasi Baru'}
        description="Materi literasi, tata tertib, dan panduan keselamatan parkir untuk sivitas akademika USU."
        breadcrumb={[
          { label: 'Dashboard Admin', to: '/admin/dashboard' },
          { label: 'Edukasi', to: '/admin/education' },
          { label: isEdit ? 'Edit Artikel' : 'Tulis Artikel' },
        ]}
        className="mb-6"
      />

      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        {submitError && <Alert tone="error" title="Gagal menyimpan">{submitError}</Alert>}

        <Card className="p-5">
          <CardHeader title="Judul & Kategori" />
          <div className="mt-4 flex flex-col gap-4">
            <FormField label="Judul Artikel" htmlFor="title" required error={errors.title}>
              <Input
                id="title"
                value={form.title}
                onChange={(e) => update('title', e.target.value)}
                placeholder="Contoh: Tata Tertib Parkir di Lingkungan USU"
              />
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField label="Kategori" htmlFor="cat" required>
                <Select id="cat" value={form.category} onChange={(e) => update('category', e.target.value)}>
                  {ARTICLE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Slug URL" htmlFor="slug" hint="Otomatis dari judul">
                <Input
                  id="slug"
                  value={form.slug}
                  onChange={(e) => update('slug', e.target.value)}
                />
              </FormField>

              <FormField label="Estimasi Baca (Menit)" htmlFor="readMin" error={errors.readMinutes}>
                <Input
                  id="readMin"
                  type="number"
                  min="1"
                  value={form.readMinutes}
                  onChange={(e) => update('readMinutes', e.target.value)}
                />
              </FormField>
            </div>

            <FormField label="Ringkasan Singkat" htmlFor="summary" required error={errors.summary} hint="Ditampilkan pada kartu artikel di beranda publik.">
              <Textarea
                id="summary"
                rows={2}
                value={form.summary}
                onChange={(e) => update('summary', e.target.value)}
                placeholder="Ringkasan 1-2 kalimat tentang isi panduan ini…"
              />
            </FormField>

            <FormField label="URL Gambar Sampul (opsional)" htmlFor="cover">
              <Input
                id="cover"
                value={form.coverImageUrl}
                onChange={(e) => update('coverImageUrl', e.target.value)}
                placeholder="https://images.unsplash.com/…"
              />
            </FormField>
            {form.coverImageUrl && (
              <SmartImage src={form.coverImageUrl} alt="Sampul artikel" className="mt-2 h-44 w-full rounded object-cover" />
            )}
          </div>
        </Card>

        <Card className="p-5">
          <CardHeader title="Isi Konten Artikel" description="Gunakan pemisah paragraf ganda untuk baris baru." />
          <FormField label="Naskah Artikel" htmlFor="content" required error={errors.content} className="mt-4">
            <Textarea
              id="content"
              rows={12}
              value={form.content}
              onChange={(e) => update('content', e.target.value)}
              placeholder="Tuliskan uraian tata tertib, tips, atau instruksi langkah demi langkah secara mendalam…"
            />
          </FormField>
        </Card>

        <Card className="p-5">
          <CardHeader title="Status Publikasi" />
          <FormField label="Visibilitas" htmlFor="pubStatus" className="mt-3 max-w-xs">
            <Select id="pubStatus" value={form.publicationStatus} onChange={(e) => update('publicationStatus', e.target.value)}>
              <option value="published">Publikasikan (Dapat dibaca semua orang)</option>
              <option value="draft">Draf (Hanya Admin)</option>
            </Select>
          </FormField>
        </Card>

        <DataModeNotice />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/admin/education" className="font-label text-label-sm text-light-on-surface-variant hover:text-light-primary">
            Batal dan kembali
          </Link>
          <Button type="submit" size="lg" icon="save" loading={saving}>
            {isEdit ? 'Simpan Perubahan' : 'Terbitkan Artikel'}
          </Button>
        </div>
      </form>
    </div>
  )
}
