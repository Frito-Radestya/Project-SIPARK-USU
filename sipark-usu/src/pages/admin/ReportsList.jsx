import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCollection } from '../../hooks/useData'
import { PRIORITIES, REPORT_CATEGORIES, REPORT_CATEGORY_LABEL, REPORT_STATUS } from '../../lib/constants'
import { downloadCSV, formatNumber, paginate, timeAgo } from '../../lib/utils'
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
  Table,
  Td,
  Th,
} from '../../components/ui'

export default function ReportsList() {
  const { data: reports, loading } = useCollection('reports')
  const { data: users } = useCollection('users')

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('semua')
  const [priority, setPriority] = useState('semua')
  const [category, setCategory] = useState('semua')
  const [page, setPage] = useState(1)

  const officers = users.filter((u) => u.role === 'officer')

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return reports.filter((item) => {
      if (status !== 'semua' && item.status !== status) return false
      if (priority !== 'semua' && item.priority !== priority) return false
      if (category !== 'semua' && item.category !== category) return false
      if (!keyword) return true
      return `${item.ticketNumber} ${item.locationDescription} ${item.reporterName} ${item.description}`
        .toLowerCase()
        .includes(keyword)
    })
  }, [reports, search, status, priority, category])

  const result = paginate(filtered, page, 10)

  const pendingVerification = reports.filter((r) => r.status === 'baru').length
  const assignedCount = reports.filter((r) => ['ditugaskan', 'dalam_penanganan'].includes(r.status)).length
  const completedCount = reports.filter((r) => r.status === 'selesai').length
  const urgentCount = reports.filter(
    (r) => ['tinggi', 'darurat'].includes(r.priority) && !['selesai', 'ditolak'].includes(r.status),
  ).length

  function officerName(id) {
    if (!id) return 'Belum ditugaskan'
    return officers.find((o) => o.id === id)?.fullName || 'Petugas'
  }

  function exportCSV() {
    const rows = filtered.map((r) => ({
      Tiket: r.ticketNumber,
      Pelapor: r.reporterName,
      Kategori: REPORT_CATEGORY_LABEL[r.category] || r.category,
      Lokasi: r.locationDescription,
      Prioritas: PRIORITIES[r.priority]?.label || r.priority,
      Status: REPORT_STATUS[r.status]?.label || r.status,
      Petugas: officerName(r.assignedOfficerId),
      Waktu: r.createdAt,
    }))
    downloadCSV('laporan-pengguna.csv', rows)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Manajemen Laporan"
        title="Daftar Pengaduan & Laporan Masuk"
        description="Verifikasi laporan pengguna, tetapkan prioritas, tugaskan kepada petugas lapangan, dan pantau penyelesaian kendala parkir."
        breadcrumb={[{ label: 'Dashboard Admin', to: '/admin/dashboard' }, { label: 'Manajemen Laporan' }]}
        actions={
          <Button variant="outline" icon="download" onClick={exportCSV} disabled={!filtered.length}>
            Ekspor CSV
          </Button>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Menunggu Verifikasi"
          value={formatNumber(pendingVerification)}
          icon="schedule"
          tone={pendingVerification ? 'warning' : 'neutral'}
        />
        <StatCard
          label="Dalam Penanganan"
          value={formatNumber(assignedCount)}
          icon="engineering"
          tone="info"
        />
        <StatCard
          label="Selesai Ditangani"
          value={formatNumber(completedCount)}
          icon="task_alt"
          tone="success"
        />
        <StatCard
          label="Prioritas Tinggi / Darurat"
          value={formatNumber(urgentCount)}
          icon="priority_high"
          tone={urgentCount ? 'error' : 'neutral'}
        />
      </div>

      {/* Filter Panel */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val)
              setPage(1)
            }}
            placeholder="Cari tiket, pelapor, atau lokasi…"
          />
          <Select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
            aria-label="Filter status"
          >
            <option value="semua">Semua status</option>
            {Object.entries(REPORT_STATUS).map(([key, meta]) => (
              <option key={key} value={key}>{meta.label}</option>
            ))}
          </Select>
          <Select
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value)
              setPage(1)
            }}
            aria-label="Filter prioritas"
          >
            <option value="semua">Semua prioritas</option>
            {Object.entries(PRIORITIES).map(([key, meta]) => (
              <option key={key} value={key}>{meta.label}</option>
            ))}
          </Select>
          <Select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value)
              setPage(1)
            }}
            aria-label="Filter kategori"
          >
            <option value="semua">Semua kategori</option>
            {REPORT_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </Select>
        </div>
      </Card>

      {/* Table */}
      <Card>
        {loading ? (
          <LoadingState />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="report_off"
            title="Tidak ada laporan"
            description="Tidak ada laporan yang cocok dengan kriteria filter Anda."
          />
        ) : (
          <>
            <Table minWidth="min-w-[1000px]">
              <thead>
                <tr>
                  <Th>Nomor Tiket & Pelapor</Th>
                  <Th>Kategori & Lokasi</Th>
                  <Th>Prioritas</Th>
                  <Th>Status Penanganan</Th>
                  <Th>Petugas</Th>
                  <Th>Dilaporkan</Th>
                  <Th align="right">Aksi</Th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((report) => (
                  <tr key={report.id} className="transition-colors hover:bg-light-surface-container-low">
                    <Td>
                      <Link
                        to={`/admin/reports/${report.id}`}
                        className="font-mono text-mono-md text-light-primary hover:underline"
                      >
                        {report.ticketNumber}
                      </Link>
                      <p className="font-body text-body-sm text-light-outline">{report.reporterName}</p>
                    </Td>
                    <Td className="max-w-[280px]">
                      <p className="font-label text-label-sm text-light-on-surface">
                        {REPORT_CATEGORY_LABEL[report.category] || report.category}
                      </p>
                      <p className="line-clamp-1 font-body text-body-sm text-light-on-surface-variant">
                        {report.locationDescription}
                      </p>
                    </Td>
                    <Td>
                      <Badge tone={PRIORITIES[report.priority]?.tone || 'neutral'}>
                        {PRIORITIES[report.priority]?.label || report.priority}
                      </Badge>
                    </Td>
                    <Td>
                      <ReportStatusBadge status={report.status} />
                    </Td>
                    <Td className="font-body text-body-sm text-light-on-surface">
                      {officerName(report.assignedOfficerId)}
                    </Td>
                    <Td className="whitespace-nowrap font-body text-body-sm text-light-outline">
                      {timeAgo(report.createdAt)}
                    </Td>
                    <Td align="right">
                      <Button to={`/admin/reports/${report.id}`} variant="ghost" size="sm" icon="visibility">
                        Kelola
                      </Button>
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
    </div>
  )
}
