import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useCollection } from '../../hooks/useData'
import { REPORT_CATEGORY_LABEL, REPORT_STATUS } from '../../lib/constants'
import { formatDate, formatDateTime, formatNumber, paginate } from '../../lib/utils'
import {
  Badge,
  Button,
  Card,
  DataModeNotice,
  EmptyState,
  Input,
  LoadingState,
  PageHeader,
  Pagination,
  ReportStatusBadge,
  SearchInput,
  Select,
  Td,
  Th,
  Table,
} from '../../components/ui'

const STATUS_FILTERS = [
  { value: 'semua', label: 'Semua status' },
  ...Object.entries(REPORT_STATUS).map(([value, meta]) => ({ value, label: meta.label })),
]

export default function MyReports() {
  const { user } = useAuth()
  const { data: reports, loading } = useCollection('reports', {
    where: { field: 'reporterId', value: user?.id },
    filter: (item) => item.reporterId === user?.id,
  })

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('semua')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return reports.filter((report) => {
      if (status !== 'semua' && report.status !== status) return false
      if (fromDate && new Date(report.createdAt) < new Date(`${fromDate}T00:00:00`)) return false
      if (toDate && new Date(report.createdAt) > new Date(`${toDate}T23:59:59`)) return false
      if (!keyword) return true
      const haystack = [
        report.ticketNumber,
        report.locationDescription,
        REPORT_CATEGORY_LABEL[report.category],
        report.description,
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(keyword)
    })
  }, [reports, search, status, fromDate, toDate])

  const result = paginate(filtered, page, 8)

  function resetFilters() {
    setSearch('')
    setStatus('semua')
    setFromDate('')
    setToDate('')
    setPage(1)
  }

  const hasFilter = search || status !== 'semua' || fromDate || toDate

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Riwayat Laporan"
        title="Laporan Parkir Saya"
        description="Telusuri laporan yang pernah Anda kirim, pantau status penanganan, dan buka detail riwayatnya."
        breadcrumb={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Riwayat Laporan' }]}
        actions={
          <Button to="/dashboard/reports/create" icon="add_alert">
            Buat Laporan
          </Button>
        }
      />

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value)
              setPage(1)
            }}
            placeholder="Cari nomor tiket atau lokasi…"
          />
          <Select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value)
              setPage(1)
            }}
            aria-label="Filter status"
          >
            {STATUS_FILTERS.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </Select>
          <Input
            type="date"
            value={fromDate}
            onChange={(event) => {
              setFromDate(event.target.value)
              setPage(1)
            }}
            aria-label="Tanggal mulai"
          />
          <Input
            type="date"
            value={toDate}
            onChange={(event) => {
              setToDate(event.target.value)
              setPage(1)
            }}
            aria-label="Tanggal akhir"
          />
        </div>
        {hasFilter && (
          <div className="mt-3 flex items-center justify-between gap-2">
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {formatNumber(filtered.length)} laporan cocok dengan filter.
            </p>
            <Button variant="ghost" size="sm" icon="filter_alt_off" onClick={resetFilters}>
              Reset filter
            </Button>
          </div>
        )}
      </Card>

      <Card>
        {loading ? (
          <LoadingState />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="confirmation_number"
            title={reports.length ? 'Tidak ada laporan yang cocok' : 'Belum ada laporan'}
            description={
              reports.length
                ? 'Coba ubah kata kunci atau rentang tanggal pencarian Anda.'
                : 'Laporan yang Anda kirim akan muncul di sini beserta status penanganannya.'
            }
            action={
              reports.length ? (
                <Button variant="outline" icon="filter_alt_off" onClick={resetFilters}>
                  Reset filter
                </Button>
              ) : (
                <Button to="/dashboard/reports/create" icon="add_alert">
                  Buat Laporan Pertama
                </Button>
              )
            }
          />
        ) : (
          <>
            <div className="hidden md:block">
              <Table minWidth="min-w-[860px]">
                <thead>
                  <tr>
                    <Th>Nomor Tiket</Th>
                    <Th>Kategori</Th>
                    <Th>Lokasi</Th>
                    <Th>Waktu Kejadian</Th>
                    <Th>Status</Th>
                    <Th align="right">Aksi</Th>
                  </tr>
                </thead>
                <tbody>
                  {result.items.map((report) => (
                    <tr key={report.id} className="transition-colors hover:bg-light-surface-container-low">
                      <Td>
                        <Link
                          to={`/dashboard/reports/${report.id}`}
                          className="font-mono text-mono-md text-light-primary hover:underline"
                        >
                          {report.ticketNumber}
                        </Link>
                        <p className="font-body text-body-sm text-light-outline">{formatDate(report.createdAt)}</p>
                      </Td>
                      <Td>{REPORT_CATEGORY_LABEL[report.category] || report.category}</Td>
                      <Td className="max-w-[240px]">
                        <span className="line-clamp-2">{report.locationDescription}</span>
                      </Td>
                      <Td className="whitespace-nowrap">{formatDateTime(report.incidentAt)}</Td>
                      <Td><ReportStatusBadge status={report.status} /></Td>
                      <Td align="right">
                        <Button to={`/dashboard/reports/${report.id}`} variant="ghost" size="sm" icon="visibility">
                          Detail
                        </Button>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>

            <ul className="divide-y divide-light-outline-variant md:hidden">
              {result.items.map((report) => (
                <li key={report.id}>
                  <Link
                    to={`/dashboard/reports/${report.id}`}
                    className="flex flex-col gap-2 p-4 transition-colors hover:bg-light-surface-container-low"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-mono-md text-light-primary">{report.ticketNumber}</span>
                      <ReportStatusBadge status={report.status} />
                    </div>
                    <p className="font-body text-body-md text-light-on-surface">
                      {REPORT_CATEGORY_LABEL[report.category] || report.category}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant">{report.locationDescription}</p>
                    <p className="font-body text-body-sm text-light-outline">
                      {formatDateTime(report.incidentAt)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>

            <Pagination
              page={result.page}
              totalPages={result.totalPages}
              onChange={setPage}
              total={result.total}
            />
          </>
        )}
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Badge tone="neutral" icon="schedule">
          Status diperbarui berdasarkan tindakan admin dan petugas
        </Badge>
        <DataModeNotice className="max-w-md" />
      </div>
    </div>
  )
}
