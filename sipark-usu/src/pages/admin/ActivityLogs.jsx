import { useMemo, useState } from 'react'
import { useCollection } from '../../hooks/useData'
import { ROLE_LABEL } from '../../lib/constants'
import { downloadCSV, formatDateTime, paginate } from '../../lib/utils'
import {
  Badge,
  Button,
  Card,
  DataModeNotice,
  EmptyState,
  LoadingState,
  Modal,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  StatCard,
  Table,
  Td,
  Th,
} from '../../components/ui'

export default function ActivityLogs() {
  const { data: logs, loading } = useCollection('activity_logs')

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('semua')
  const [moduleFilter, setModuleFilter] = useState('semua')
  const [page, setPage] = useState(1)
  const [selectedLog, setSelectedLog] = useState(null)

  const modules = useMemo(() => {
    const set = new Set(logs.map((l) => l.entityType))
    return [...set].filter(Boolean)
  }, [logs])

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return logs.filter((log) => {
      if (roleFilter !== 'semua' && log.actorRole !== roleFilter) return false
      if (moduleFilter !== 'semua' && log.entityType !== moduleFilter) return false
      if (!keyword) return true
      return `${log.actorName} ${log.action} ${log.entityType || ''}`.toLowerCase().includes(keyword)
    })
  }, [logs, search, roleFilter, moduleFilter])

  const result = paginate(filtered, page, 12)

  function exportCSV() {
    const rows = filtered.map((l) => ({
      Waktu: l.createdAt,
      Aktor: l.actorName,
      Peran: l.actorRole,
      Tindakan: l.action,
      Modul: l.entityType,
      ID_Entitas: l.entityId || '',
    }))
    downloadCSV('activity-logs.csv', rows)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Audit Log"
        title="Catatan Aktivitas Sistem (Activity Log)"
        description="Jejak audit seluruh tindakan pengguna, petugas lapangan, dan administrator pada sistem SIPARK USU."
        breadcrumb={[{ label: 'Dashboard Admin', to: '/admin/dashboard' }, { label: 'Activity Log' }]}
        actions={
          <Button variant="outline" icon="download" onClick={exportCSV} disabled={!filtered.length}>
            Ekspor Log CSV
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Aktivitas Tercatat" value={logs.length} icon="receipt_long" />
        <StatCard
          label="Aktivitas Petugas Lapangan"
          value={logs.filter((l) => l.actorRole === 'officer').length}
          icon="engineering"
          tone="warning"
        />
        <StatCard
          label="Aktivitas Administrator"
          value={logs.filter((l) => l.actorRole === 'admin').length}
          icon="admin_panel_settings"
          tone="info"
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
            placeholder="Cari aktor atau deskripsi tindakan…"
          />
          <Select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value)
              setPage(1)
            }}
            aria-label="Filter peran"
          >
            <option value="semua">Semua peran</option>
            <option value="admin">Administrator</option>
            <option value="officer">Petugas Parkir</option>
            <option value="user">Pengguna</option>
            <option value="system">Sistem</option>
          </Select>
          <Select
            value={moduleFilter}
            onChange={(e) => {
              setModuleFilter(e.target.value)
              setPage(1)
            }}
            aria-label="Filter modul entitas"
          >
            <option value="semua">Semua modul</option>
            {modules.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </Select>
        </div>
      </Card>

      <Card>
        {loading ? (
          <LoadingState />
        ) : filtered.length === 0 ? (
          <EmptyState icon="receipt_long" title="Tidak ada catatan aktivitas yang cocok" />
        ) : (
          <>
            <Table minWidth="min-w-[950px]">
              <thead>
                <tr>
                  <Th>Waktu Kejadian</Th>
                  <Th>Aktor / Pengguna</Th>
                  <Th>Peran</Th>
                  <Th>Tindakan yang Dilakukan</Th>
                  <Th>Modul Terkait</Th>
                  <Th align="right">Rincian</Th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((log) => (
                  <tr key={log.id} className="transition-colors hover:bg-light-surface-container-low">
                    <Td className="whitespace-nowrap font-mono text-mono-md text-light-outline">
                      {formatDateTime(log.createdAt)}
                    </Td>
                    <Td>
                      <p className="font-label text-label-md text-light-on-surface">{log.actorName}</p>
                      <span className="text-[11px] text-light-outline">{log.actorId}</span>
                    </Td>
                    <Td>
                      <Badge
                        tone={
                          log.actorRole === 'admin'
                            ? 'error'
                            : log.actorRole === 'officer'
                              ? 'warning'
                              : 'neutral'
                        }
                      >
                        {ROLE_LABEL[log.actorRole] || log.actorRole}
                      </Badge>
                    </Td>
                    <Td className="max-w-md font-body text-body-sm text-light-on-surface">
                      {log.action}
                    </Td>
                    <Td>
                      <Badge tone="neutral">{log.entityType || 'Umum'}</Badge>
                    </Td>
                    <Td align="right">
                      <Button variant="ghost" size="sm" icon="info" onClick={() => setSelectedLog(log)}>
                        Detail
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

      {/* Modal Detail Log */}
      <Modal
        open={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title="Rincian Audit Log"
        size="md"
        footer={
          <Button variant="outline" onClick={() => setSelectedLog(null)}>
            Tutup
          </Button>
        }
      >
        {selectedLog && (
          <div className="flex flex-col gap-3 font-body text-body-sm text-light-on-surface">
            <div>
              <p className="font-label text-light-outline">Waktu Kejadian</p>
              <p className="font-mono text-mono-md">{formatDateTime(selectedLog.createdAt)}</p>
            </div>
            <div>
              <p className="font-label text-light-outline">Aktor</p>
              <p>{selectedLog.actorName} ({selectedLog.actorRole}) - ID: {selectedLog.actorId}</p>
            </div>
            <div>
              <p className="font-label text-light-outline">Tindakan</p>
              <p className="font-medium">{selectedLog.action}</p>
            </div>
            <div>
              <p className="font-label text-light-outline">Modul & ID Entitas</p>
              <p>{selectedLog.entityType} ({selectedLog.entityId || '—'})</p>
            </div>
            <div>
              <p className="font-label text-light-outline">Metadata Tambahan</p>
              <pre className="mt-1 max-h-40 overflow-y-auto rounded bg-light-surface-container-low p-2.5 font-mono text-[11px]">
                {JSON.stringify(selectedLog.metadata || {}, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
