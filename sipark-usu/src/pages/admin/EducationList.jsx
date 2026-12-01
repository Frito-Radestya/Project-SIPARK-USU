import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useCollection } from '../../hooks/useData'
import { ARTICLE_CATEGORIES } from '../../lib/constants'
import { deleteDocById, logActivity } from '../../lib/store'
import { paginate } from '../../lib/utils'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataModeNotice,
  EmptyState,
  Icon,
  LoadingState,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  SmartImage,
  StatCard,
  Table,
  Td,
  Th,
} from '../../components/ui'

export default function EducationList() {
  const { user } = useAuth()
  const { toast } = useToast()
  const { data: articles, loading, reload } = useCollection('articles')

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('semua')
  const [status, setStatus] = useState('semua')
  const [page, setPage] = useState(1)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return articles.filter((a) => {
      if (category !== 'semua' && a.category !== category) return false
      if (status !== 'semua' && a.publicationStatus !== status) return false
      if (!keyword) return true
      return `${a.title} ${a.summary || ''} ${a.category}`.toLowerCase().includes(keyword)
    })
  }, [articles, search, category, status])

  const result = paginate(filtered, page, 8)

  const publishedCount = articles.filter((a) => a.publicationStatus === 'published').length
  const draftCount = articles.filter((a) => a.publicationStatus === 'draft').length

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteDocById('articles', deleteTarget.id)
      await logActivity({
        actor: user,
        action: `Menghapus artikel edukasi ${deleteTarget.title}`,
        entityType: 'article',
        entityId: deleteTarget.id,
      })
      toast('Artikel berhasil dihapus.', 'success')
      setDeleteTarget(null)
      await reload()
    } catch (err) {
      toast('Gagal menghapus artikel.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Manajemen Edukasi"
        title="Artikel & Panduan Edukasi Parkir"
        description="Kelola materi literasi parkir tertib, keselamatan berkendara, tata tertib kampus, dan tips berkendara."
        breadcrumb={[{ label: 'Dashboard Admin', to: '/admin/dashboard' }, { label: 'Edukasi' }]}
        actions={
          <Button to="/admin/education/create" icon="add">
            Tulis Artikel
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Artikel" value={articles.length} icon="menu_book" />
        <StatCard label="Dipublikasikan" value={publishedCount} icon="check_circle" tone="success" />
        <StatCard label="Draf" value={draftCount} icon="edit_note" tone="neutral" />
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val)
              setPage(1)
            }}
            placeholder="Cari judul artikel atau konten…"
          />
          <Select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value)
              setPage(1)
            }}
            aria-label="Filter kategori"
          >
            <option value="semua">Semua kategori</option>
            {ARTICLE_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>
          <Select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
            aria-label="Filter status publikasi"
          >
            <option value="semua">Semua status</option>
            <option value="published">Dipublikasikan</option>
            <option value="draft">Draf</option>
          </Select>
        </div>
      </Card>

      <Card>
        {loading ? (
          <LoadingState />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="menu_book"
            title="Tidak ada artikel"
            action={<Button to="/admin/education/create" icon="add">Tulis Artikel Pertama</Button>}
          />
        ) : (
          <>
            <Table minWidth="min-w-[900px]">
              <thead>
                <tr>
                  <Th>Artikel & Sampul</Th>
                  <Th>Kategori</Th>
                  <Th>Penulis</Th>
                  <Th>Estimasi Baca</Th>
                  <Th>Status</Th>
                  <Th align="right">Aksi</Th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((art) => (
                  <tr key={art.id} className="transition-colors hover:bg-light-surface-container-low">
                    <Td>
                      <div className="flex items-center gap-3">
                        <SmartImage
                          src={art.coverImageUrl}
                          alt={art.title}
                          icon="article"
                          className="h-12 w-16 shrink-0 rounded object-cover"
                        />
                        <div className="min-w-0">
                          <Link
                            to={`/education/${art.slug || art.id}`}
                            className="font-label text-label-lg text-light-on-surface hover:text-light-primary hover:underline"
                          >
                            {art.title}
                          </Link>
                          {art.summary && (
                            <p className="line-clamp-1 max-w-sm font-body text-body-sm text-light-outline">
                              {art.summary}
                            </p>
                          )}
                        </div>
                      </div>
                    </Td>
                    <Td><Badge tone="neutral">{art.category}</Badge></Td>
                    <Td className="font-body text-body-sm text-light-on-surface">
                      {art.authorName || 'Admin UPT'}
                    </Td>
                    <Td className="font-body text-body-sm text-light-outline">
                      {art.readMinutes || 3} menit
                    </Td>
                    <Td>
                      <Badge tone={art.publicationStatus === 'published' ? 'success' : 'neutral'}>
                        {art.publicationStatus === 'published' ? 'Publik' : 'Draf'}
                      </Badge>
                    </Td>
                    <Td align="right">
                      <div className="flex items-center justify-end gap-1">
                        <Button to={`/admin/education/${art.id}/edit`} variant="ghost" size="sm" icon="edit">
                          Edit
                        </Button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(art)}
                          className="rounded p-1.5 text-light-on-surface-variant transition-colors hover:bg-light-error-container hover:text-light-error"
                          aria-label={`Hapus ${art.title}`}
                        >
                          <Icon name="delete" className="text-title-md" />
                        </button>
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination page={result.page} totalPages={result.totalPages} onChange={setPage} total={result.total} />
          </>
        )}
      </Card>

      <DataModeNotice />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Hapus Artikel?"
        description={`Artikel "${deleteTarget?.title}" akan dihapus permanen.`}
        confirmLabel="Hapus"
        loading={deleting}
      />
    </div>
  )
}
