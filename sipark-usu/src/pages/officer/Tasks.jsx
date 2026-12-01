import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useCollection } from '../../hooks/useData'
import { PRIORITIES, REPORT_CATEGORIES, REPORT_CATEGORY_LABEL, REPORT_STATUS } from '../../lib/constants'
import { formatDateTime, formatNumber, paginate, timeAgo } from '../../lib/utils'
import {
  Badge,
  Button,
  Card,
  DataModeNotice,
  EmptyState,
  LoadingState,
  PageHeader,
  Pagination,
  ReportStatusBadge,
  SearchInput,
  Select,
  StatCard,
  Tabs,
} from '../../components/ui'

const ACTIVE_STATUSES = ['ditugaskan', 'dalam_penanganan']

export default function OfficerTasks() {
  const { user } = useAuth()
  const { data: reports, loading } = useCollection('reports', {
    filter: (item) => item.assignedOfficerId === user?.id,
  })

  const [search, setSearch] = useState('')
  const [tab, setTab] = useState('aktif')
  const [priority, setPriority] = useState('semua')
  const [category, setCategory] = useState('semua')
  const [page, setPage] = useState(1)

  const counts = {
    aktif: reports.filter((report) => ACTIVE_STATUSES.includes(report.status)).length,
    semua: reports.length,
    selesai: reports.filter((report) => report.status === 'selesai').length,
  }

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return reports.filter((report) => {
      if (tab === 'aktif' && !ACTIVE_STATUSES.includes(report.status)) return false
      if (tab === 'selesai' && report.status !== 'selesai') return false
      if (priority !== 'semua' && report.priority !== priority) return false
      if (category !== 'semua' && report.category !== category) return false
      if (!keyword) return true
      return `${report.ticketNumber} ${report.locationDescription} ${report.description}`
        .toLowerCase()
        .includes(keyword)
    })
  }, [reports, search, tab, priority, category])

  const result = paginate(filtered, page, 8)

  function changeTab(value) {
    setTab(value)
    setPage(1)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Daftar Tugas"
        title="Tugas Penanganan Saya"
        description="Laporan yang ditugaskan administrator kepada Anda. Buka detail untuk memulai penanganan."
        breadcrumb={[{ label: 'Dashboard Petugas', to: '/officer/dashboard' }, { label: 'Daftar Tugas' }]}
        actions={
          <Button to="/officer/history" variant="outline" icon="history">
            Riwayat Tugas
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Tugas Aktif" value={formatNumber(counts.aktif)} icon="assignment" tone={counts.aktif ? 'warning' : 'neutral'} />
        <StatCard label="Selesai" value={formatNumber(counts.selesai)} icon="task_alt" tone="success" />
        <StatCard label="Total Ditugaskan" value={formatNumber(counts.semua)} icon="inventory_2" />
      </div>

      <Card className="p-4">
        <Tabs
          active={tab}
          onChange={changeTab}
          tabs={[
            { value: 'aktif', label: 'Tugas aktif', count: counts.aktif },
            { value: 'semua', label: 'Semua tugas', count: counts.semua },
            { value: 'selesai', label: 'Selesai', count: counts.selesai },
          ]}
        />
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value)
              setPage(1)
            }}
            placeholder="Cari nomor tiket atau lokasi…"
          />
          <Select
            value={priority}
            onChange={(event) => {
              setPriority(event.target.value)
              setPage(1)
            }}
            aria-label="Filter prioritas"
          >
            <option value="semua">Semua prioritas</option>
            {Object.entries(PRIORITIES).map(([value, meta]) => (
              <option key={value} value={value}>{meta.label}</option>
            ))}
          </Select>
          <Select
            value={category}
            onChange={(event) => {
              setCategory(event.target.value)
              setPage(1)
            }}
            aria-label="Filter kategori"
          >
            <option value="semua">Semua kategori</option>
            {REPORT_CATEGORIES.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </Select>
        </div>
      </Card>

      <Card>
        {loading ? (
          <LoadingState />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="assignment"
            title={tab === 'aktif' ? 'Tidak ada tugas aktif' : 'Tidak ada tugas yang cocok'}
            description={
              tab === 'aktif'
                ? 'Tugas baru dari administrator akan muncul di sini.'
                : 'Ubah filter atau kata kunci pencarian untuk melihat tugas lain.'
            }
          />
        ) : (
          <>
            <ul className="divide-y divide-light-outline-variant">
              {result.items.map((report) => (
                <li key={report.id}>
                  <div className="flex flex-col gap-3 p-4 transition-colors hover:bg-light-surface-container-low sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/officer/tasks/${report.id}`}
                          className="font-mono text-mono-md text-light-primary hover:underline"
                        >
                          {report.ticketNumber}
                        </Link>
                        <Badge tone={PRIORITIES[report.priority]?.tone || 'neutral'} icon="flag">
                          {PRIORITIES[report.priority]?.label || report.priority}
                        </Badge>
                        <ReportStatusBadge status={report.status} />
                      </div>
                      <p className="mt-1 font-title text-title-md text-light-on-surface">
                        {REPORT_CATEGORY_LABEL[report.category] || report.category}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {report.locationDescription}
                      </p>
                      <p className="font-body text-body-sm text-light-outline">
                        Kejadian {formatDateTime(report.incidentAt)} • Dilaporkan {timeAgo(report.createdAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Button to={`/officer/tasks/${report.id}`} variant="outline" size="sm" icon="visibility">
                        Detail
                      </Button>
                      {ACTIVE_STATUSES.includes(report.status) && (
                        <Button to={`/officer/tasks/${report.id}/update`} size="sm" icon="edit_note">
                          Update
                        </Button>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <Pagination page={result.page} totalPages={result.totalPages} onChange={setPage} total={result.total} />
          </>
        )}
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(REPORT_STATUS).map(([value, meta]) => (
            <Badge key={value} tone={meta.tone} icon={meta.icon}>{meta.label}</Badge>
          ))}
        </div>
        <DataModeNotice className="max-w-md" />
      </div>
    </div>
  )
}
