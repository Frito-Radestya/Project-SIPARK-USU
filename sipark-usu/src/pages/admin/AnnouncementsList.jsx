import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useCollection } from '../../hooks/useData'
import { ANNOUNCEMENT_CATEGORIES } from '../../lib/constants'
import { deleteDocById, logActivity } from '../../lib/store'
import { formatDateTime, paginate } from '../../lib/utils'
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
  StatCard,
  Table,
  Td,
  Th,
} from '../../components/ui'

export default function AnnouncementsList() {
  const { user } = useAuth()
  const { toast } = useToast()
  const { data: announcements, loading, reload } = useCollection('announcements')

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('semua')
  const [status, setStatus] = useState('semua')
  const [page, setPage] = useState(1)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return announcements.filter((a) => {
      if (category !== 'semua' && a.category !== category) return false
      if (status !== 'semua' && a.publicationStatus !== status) return false
      if (!keyword) return true
      return `${a.title} ${a.content || ''} ${a.affectedArea || ''}`.toLowerCase().includes(keyword)
    })
  }, [announcements, search, category, status])

  const result = paginate(filtered, page, 8)

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteDocById('announcements', deleteTarget.id)
      await logActivity({
        actor: user,
        action: `Menghapus pengumuman ${deleteTarget.title}`,
        entityType: 'announcement',
        entityId: deleteTarget.id,
      })
      toast('Pengumuman berhasil dihapus.', 'success')
      setDeleteTarget(null)
      await reload()
    } catch (err) {
      toast('Gagal menghapus pengumuman.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Manajemen Pengumuman"
        title="Pengumuman Operasional Parkir"
        description="Siarkan pengumuman penutupan jalan, rekayasa arus, pemeliharaan marka, atau pemberitahuan darurat ke seluruh pengguna."
        breadcrumb={[{ label: 'Dashboard Admin', to: '/admin/dashboard' }, { label: 'Pengumuman' }]}
        actions={
          <Button to="/admin/announcements/create" icon="campaign">
            Buat Pengumuman
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Pengumuman" value={announcements.length} icon="campaign" />
        <StatCard
          label="Dipublikasikan"
          value={announcements.filter((a) => a.publicationStatus === 'published').length}
          icon="verified"
          tone="success"
        />
        <StatCard
          label="Draf"
          value={announcements.filter((a) => a.publicationStatus === 'draft').length}
          icon="edit_note"
          tone="neutral"
        />
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val)
              setPage(1)
            }}
            placeholder="Cari pengumuman atau area terdampak…"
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
            {ANNOUNCEMENT_CATEGORIES.map((c) => (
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
            icon="campaign"
            title="Tidak ada pengumuman"
            action={<Button to="/admin/announcements/create" icon="campaign">Buat Pengumuman Baru</Button>}
          />
        ) : (
          <>
            <Table minWidth="min-w-[900px]">
              <thead>
                <tr>
                  <Th>Judul Pengumuman</Th>
                  <Th>Kategori</Th>
                  <Th>Area Terdampak</Th>
                  <Th>Periode Berlaku</Th>
                  <Th>Status</Th>
                  <Th align="right">Aksi</Th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((ann) => (
                  <tr key={ann.id} className="transition-colors hover:bg-light-surface-container-low">
                    <Td>
                      <Link
                        to={`/announcements/${ann.id}`}
                        className="font-label text-label-lg text-light-on-surface hover:text-light-primary hover:underline"
                      >
                        {ann.title}
                      </Link>
                      {ann.content && (
                        <p className="line-clamp-1 max-w-sm font-body text-body-sm text-light-outline">
                          {ann.content}
                        </p>
                      )}
                    </Td>
                    <Td><Badge tone="neutral">{ann.category}</Badge></Td>
                    <Td className="max-w-[200px] font-body text-body-sm text-light-on-surface-variant">
                      {ann.affectedArea || 'Seluruh kampus'}
                    </Td>
                    <Td className="whitespace-nowrap font-body text-body-sm text-light-outline">
                      {ann.startAt ? `${formatDateTime(ann.startAt)}` : 'Segera'}
                    </Td>
                    <Td>
                      <Badge tone={ann.publicationStatus === 'published' ? 'success' : 'neutral'}>
                        {ann.publicationStatus === 'published' ? 'Tayang' : 'Draf'}
                      </Badge>
                    </Td>
                    <Td align="right">
                      <div className="flex items-center justify-end gap-1">
                        <Button to={`/admin/announcements/${ann.id}/edit`} variant="ghost" size="sm" icon="edit">
                          Edit
                        </Button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ann)}
                          className="rounded p-1.5 text-light-on-surface-variant transition-colors hover:bg-light-error-container hover:text-light-error"
                          aria-label={`Hapus ${ann.title}`}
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
        title="Hapus Pengumuman?"
        description={`Pengumuman "${deleteTarget?.title}" akan dihapus permanen.`}
        confirmLabel="Hapus"
        loading={deleting}
      />
    </div>
  )
}
