import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useCollection } from '../../hooks/useData'
import { PRIORITIES, REPORT_CATEGORY_LABEL } from '../../lib/constants'
import { downloadCSV, formatDateTime, formatNumber, paginate } from '../../lib/utils'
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
} from '../../components/ui'

function hoursBetween(start, end) {
  if (!start || !end) return null
  const diff = new Date(end).getTime() - new Date(start).getTime()
  if (Number.isNaN(diff) || diff < 0) return null
  return Math.max(1, Math.round(diff / 3600000))
}

export default function OfficerHistory() {
  const { user } = useAuth()
  const { data: reports, loading } = useCollection('reports', {
    filter: (item) => item.assignedOfficerId === user?.id,
  })
  const { data: histories } = useCollection('report_histories')

  const [search, setSearch] = useState('')
  const [priority, setPriority] = useState('semua')
  const [month, setMonth] = useState('semua')
  const [page, setPage] = useState(1)

  const completed = useMemo(
    () =>
      reports
        .filter((report) => report.status === 'selesai')
        .sort((a, b) => new Date(b.resolvedAt || b.updatedAt) - new Date(a.resolvedAt || a.updatedAt)),
    [reports],
  )

  const months = useMemo(() => {
    const set = new Set()
    completed.forEach((report) => {
      const date = new Date(report.resolvedAt || report.updatedAt)
      if (!Number.isNaN(date.getTime())) {
        set.add(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`)
      }
    })
    return [...set].sort().reverse()
  }, [completed])

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return completed.filter((report) => {
      if (priority !== 'semua' && report.priority !== priority) return false
      if (month !== 'semua') {
        const date = new Date(report.resolvedAt || report.updatedAt)
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
        if (key !== month) return false
      }
      if (!keyword) return true
      return `${report.ticketNumber} ${report.locationDescription} ${REPORT_CATEGORY_LABEL[report.category]}`
        .toLowerCase()
        .includes(keyword)
    })
  }, [completed, search, priority, month])

  const result = paginate(filtered, page, 8)

  const avgHours = useMemo(() => {
    const values = completed
      .map((report) => hoursBetween(report.createdAt, report.resolvedAt || report.updatedAt))
      .filter(Boolean)
    if (!values.length) return null
    return Math.round(values.reduce((total, value) => total + value, 0) / values.length)
  }, [completed])

  function lastNoteFor(reportId) {
    const entries = histories
      .filter((item) => item.reportId === reportId && item.newStatus === 'selesai')
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    return entries[0]?.note || ''
  }

  function exportCSV() {
    const rows = filtered.map((report) => ({
      Tiket: report.ticketNumber,
      Kategori: REPORT_CATEGORY_LABEL[report.category] || report.category,
      Lokasi: report.locationDescription,
      Prioritas: PRIORITIES[report.priority]?.label || report.priority,
      'Dilaporkan': formatDateTime(report.createdAt),
      'Diselesaikan': formatDateTime(report.resolvedAt || report.updatedAt),
      'Durasi (jam)': hoursBetween(report.createdAt, report.resolvedAt || report.updatedAt) ?? '',
    }))
    downloadCSV('riwayat-tugas-petugas.csv', rows)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Riwayat Tugas"
        title="Riwayat Penanganan Selesai"
        description="Rekap tugas yang telah Anda selesaikan beserta ringkasan tindakan."
        breadcrumb={[{ label: 'Dashboard Petugas', to: '/officer/dashboard' }, { label: 'Riwayat Tugas' }]}
        actions={
          <>
            <Button variant="outline" icon="download" onClick={exportCSV} disabled={!filtered.length}>
              Ekspor CSV
            </Button>
            <Button to="/officer/tasks" icon="assignment">
              Tugas Aktif
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Selesai" value={formatNumber(completed.length)} icon="task_alt" tone="success" />
        <StatCard
          label="Rata-rata Durasi"
          value={avgHours === null ? '—' : `${formatNumber(avgHours)} jam`}
          icon="timer"
          hint="Dari laporan dibuat hingga selesai"
        />
        <StatCard
          label="Ditampilkan"
          value={formatNumber(filtered.length)}
          icon="filter_alt"
          hint={filtered.length === completed.length ? 'Seluruh riwayat' : 'Sesuai filter aktif'}
        />
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value)
              setPage(1)
            }}
            placeholder="Cari tiket atau lokasi…"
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
            value={month}
            onChange={(event) => {
              setMonth(event.target.value)
              setPage(1)
            }}
            aria-label="Filter bulan"
          >
            <option value="semua">Semua bulan</option>
            {months.map((value) => {
              const [year, monthNumber] = value.split('-')
              const label = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(
                new Date(Number(year), Number(monthNumber) - 1, 1),
              )
              return <option key={value} value={value}>{label}</option>
            })}
          </Select>
        </div>
      </Card>

      <Card>
        {loading ? (
          <LoadingState />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="history"
            title={completed.length ? 'Tidak ada riwayat yang cocok' : 'Belum ada tugas selesai'}
            description={
              completed.length
                ? 'Ubah filter atau kata kunci untuk melihat riwayat lain.'
                : 'Tugas yang Anda selesaikan akan tercatat di sini sebagai bahan evaluasi.'
            }
          />
        ) : (
          <>
            <ul className="divide-y divide-light-outline-variant">
              {result.items.map((report) => {
                const note = lastNoteFor(report.id)
                const duration = hoursBetween(report.createdAt, report.resolvedAt || report.updatedAt)
                return (
                  <li key={report.id} className="flex flex-col gap-2 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/officer/tasks/${report.id}`}
                          className="font-mono text-mono-md text-light-primary hover:underline"
                        >
                          {report.ticketNumber}
                        </Link>
                        <Badge tone={PRIORITIES[report.priority]?.tone || 'neutral'}>
                          {PRIORITIES[report.priority]?.label || report.priority}
                        </Badge>
                        <ReportStatusBadge status={report.status} />
                      </div>
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        {formatDateTime(report.resolvedAt || report.updatedAt)}
                      </span>
                    </div>
                    <p className="font-title text-title-md text-light-on-surface">
                      {REPORT_CATEGORY_LABEL[report.category] || report.category} • {report.locationDescription}
                    </p>
                    {note && (
                      <p className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-body text-body-sm text-light-on-surface-variant">
                        Tindakan: {note}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 font-body text-body-sm text-light-outline">
                      <span>Dilaporkan {formatDateTime(report.createdAt)}</span>
                      {duration !== null && <span>• Durasi {formatNumber(duration)} jam</span>}
                    </div>
                  </li>
                )
              })}
            </ul>
            <Pagination page={result.page} totalPages={result.totalPages} onChange={setPage} total={result.total} />
          </>
        )}
      </Card>

      <DataModeNotice />
    </div>
  )
}
