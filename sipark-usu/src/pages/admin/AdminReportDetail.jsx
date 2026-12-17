import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useCollection, useDocument } from '../../hooks/useData'
import { PRIORITIES, REPORT_CATEGORY_LABEL, REPORT_STATUS } from '../../lib/constants'
import { assignReport, changeReportStatus, rejectReport } from '../../lib/reportWorkflow'
import { logActivity, updateDocById } from '../../lib/store'
import { formatDateTime } from '../../lib/utils'
import MapView from '../../components/map/MapView'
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
  InfoRow,
  LoadingState,
  Modal,
  PageHeader,
  ReportStatusBadge,
  Select,
  SmartImage,
  Textarea,
} from '../../components/ui'

export default function AdminReportDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const { toast } = useToast()
  const { data: report, loading, reload } = useDocument('reports', id)
  const { data: histories } = useCollection('report_histories', {
    filter: (item) => item.reportId === id,
    orderBy: 'createdAt',
    direction: 'asc',
  })
  const { data: locations } = useCollection('parking_locations')
  const { data: users } = useCollection('users')

  const officers = users.filter((u) => u.role === 'officer' && u.accountStatus === 'aktif')

  // Modals state
  const [assignOpen, setAssignOpen] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [selectedOfficerId, setSelectedOfficerId] = useState('')
  const [assignNote, setAssignNote] = useState('')
  const [rejectReason, setRejectReason] = useState('')
  const [internalNote, setInternalNote] = useState('')
  const [busy, setBusy] = useState(false)

  const parkingLocation = useMemo(
    () => locations.find((l) => l.id === report?.parkingLocationId) || null,
    [locations, report],
  )

  const officer = useMemo(
    () => users.find((u) => u.id === report?.assignedOfficerId) || null,
    [users, report],
  )

  async function handleVerify() {
    setBusy(true)
    try {
      await changeReportStatus({
        report,
        actor: user,
        newStatus: 'diverifikasi',
        note: 'Laporan telah diverifikasi oleh administrator.',
      })
      await logActivity({
        actor: user,
        action: `Memverifikasi laporan ${report.ticketNumber}`,
        entityType: 'report',
        entityId: report.id,
      })
      toast('Laporan berhasil diverifikasi.', 'success')
      await reload()
    } catch (err) {
      toast(err.message || 'Gagal memverifikasi.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleAssign() {
    if (!selectedOfficerId) {
      toast('Pilih petugas yang akan ditugaskan.', 'warning')
      return
    }
    const targetOfficer = officers.find((o) => o.id === selectedOfficerId)
    setBusy(true)
    try {
      await assignReport({
        report,
        actor: user,
        officer: targetOfficer,
        note: assignNote || `Ditugaskan kepada ${targetOfficer.fullName}.`,
      })
      await logActivity({
        actor: user,
        action: `Menugaskan ${report.ticketNumber} kepada ${targetOfficer.fullName}`,
        entityType: 'report',
        entityId: report.id,
      })
      toast('Tugas berhasil didelegasikan kepada petugas.', 'success')
      setAssignOpen(false)
      await reload()
    } catch (err) {
      toast(err.message || 'Gagal menugaskan.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleReject() {
    if (!rejectReason.trim()) {
      toast('Alasan penolakan wajib diisi.', 'warning')
      return
    }
    setBusy(true)
    try {
      await rejectReport({
        report,
        actor: user,
        reason: rejectReason,
      })
      await logActivity({
        actor: user,
        action: `Menolak laporan ${report.ticketNumber}`,
        entityType: 'report',
        entityId: report.id,
        metadata: { alasan: rejectReason },
      })
      toast('Laporan ditolak.', 'info')
      setRejectOpen(false)
      await reload()
    } catch (err) {
      toast(err.message || 'Gagal menolak laporan.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handlePriorityChange(newPriority) {
    try {
      await updateDocById('reports', report.id, { priority: newPriority })
      await logActivity({
        actor: user,
        action: `Mengubah prioritas ${report.ticketNumber} ke ${newPriority}`,
        entityType: 'report',
        entityId: report.id,
      })
      toast(`Prioritas diubah menjadi ${PRIORITIES[newPriority].label}.`, 'success')
      await reload()
    } catch (err) {
      toast('Gagal mengubah prioritas.', 'error')
    }
  }

  async function handleSaveInternalNotes() {
    try {
      await updateDocById('reports', report.id, { internalNotes: internalNote })
      toast('Catatan internal disimpan.', 'success')
      await reload()
    } catch (err) {
      toast('Gagal menyimpan catatan.', 'error')
    }
  }

  if (loading) {
    return <Card><LoadingState label="Memuat data laporan…" /></Card>
  }

  if (!report) {
    return (
      <Card>
        <EmptyState
          icon="report_off"
          title="Laporan tidak ditemukan"
          action={<Button to="/admin/reports" icon="arrow_back">Kembali</Button>}
        />
      </Card>
    )
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        eyebrow="Detail & Penanganan Laporan"
        title={report.ticketNumber}
        description={`Kategori ${REPORT_CATEGORY_LABEL[report.category] || report.category} • Dilaporkan ${formatDateTime(report.createdAt)}`}
        breadcrumb={[
          { label: 'Dashboard Admin', to: '/admin/dashboard' },
          { label: 'Manajemen Laporan', to: '/admin/reports' },
          { label: report.ticketNumber },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button to="/admin/reports" variant="outline" icon="arrow_back">
              Kembali
            </Button>
            {report.status === 'baru' && (
              <Button icon="verified" onClick={handleVerify} loading={busy}>
                Verifikasi Laporan
              </Button>
            )}
            {['baru', 'diverifikasi'].includes(report.status) && (
              <Button icon="assignment_ind" onClick={() => setAssignOpen(true)}>
                Tugaskan Petugas
              </Button>
            )}
            {!['selesai', 'ditolak'].includes(report.status) && (
              <Button variant="danger" icon="cancel" onClick={() => setRejectOpen(true)}>
                Tolak Laporan
              </Button>
            )}
          </div>
        }
      />

      {report.status === 'ditolak' && (
        <Alert tone="error" title="Laporan Ditolak">
          Alasan: {report.rejectionReason}
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Kolom Kiri: Rincian Utama */}
        <div className="flex flex-col gap-5 lg:col-span-8">
          <Card className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-body text-body-sm text-light-outline">Status Penanganan</p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <ReportStatusBadge status={report.status} />
                  <Badge tone={PRIORITIES[report.priority]?.tone || 'neutral'}>
                    Prioritas {PRIORITIES[report.priority]?.label || report.priority}
                  </Badge>
                </div>
              </div>

              {/* Ubah Prioritas Cepat */}
              <div className="flex items-center gap-2">
                <span className="font-body text-body-sm text-light-outline">Ubah prioritas:</span>
                <select
                  value={report.priority}
                  onChange={(e) => handlePriorityChange(e.target.value)}
                  className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1 text-label-sm text-light-on-surface"
                >
                  {Object.entries(PRIORITIES).map(([k, v]) => (
                    <option key={k} value={k}>{v.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <dl className="mt-5 grid grid-cols-1 gap-4 border-t border-light-outline-variant pt-4 sm:grid-cols-2">
              <InfoRow label="Nama Pelapor" icon="person" value={`${report.reporterName} (User ID: ${report.reporterId})`} />
              <InfoRow label="Waktu Kejadian" icon="schedule" value={formatDateTime(report.incidentAt)} />
              <InfoRow label="Lokasi Kejadian" icon="location_on" value={report.locationDescription} />
              <InfoRow
                label="Lokasi Parkir Tertaut"
                icon="local_parking"
                value={parkingLocation ? parkingLocation.name : 'Tidak terikat lokasi tertentu'}
              />
              <InfoRow
                label="Petugas yang Menangani"
                icon="badge"
                value={officer ? officer.fullName : 'Belum ada petugas'}
              />
              <InfoRow
                label="Waktu Penyelesaian"
                icon="task_alt"
                value={report.resolvedAt ? formatDateTime(report.resolvedAt) : 'Belum selesai'}
              />
            </dl>

            <div className="mt-5 border-t border-light-outline-variant pt-4">
              <h3 className="font-label text-label-lg text-light-on-surface">Uraian Kendala dari Pelapor</h3>
              <p className="mt-2 whitespace-pre-line font-body text-body-md text-light-on-surface-variant">
                {report.description}
              </p>
            </div>
          </Card>

          {/* Bukti Foto */}
          <Card className="p-5">
            <CardHeader title="Foto Bukti dari Pelapor" />
            {report.attachments?.length ? (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {report.attachments.map((att) => (
                  <a
                    key={att.id}
                    href={att.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="group overflow-hidden rounded border border-light-outline-variant"
                  >
                    <SmartImage
                      src={att.fileUrl}
                      alt={att.fileName || 'Foto bukti'}
                      className="h-44 w-full object-cover transition-transform group-hover:scale-105"
                    />
                    <div className="flex items-center justify-between p-2">
                      <span className="line-clamp-2 break-all font-body text-body-sm text-light-on-surface">
                        {att.fileName || 'Bukti'}
                      </span>
                      <Icon name="open_in_new" className="text-body-md text-light-primary" />
                    </div>
                  </a>
                ))}
              </div>
            ) : (
              <p className="mt-2 font-body text-body-sm text-light-outline">Tidak ada lampiran foto.</p>
            )}
          </Card>

          {/* Timeline / Riwayat Perubahan Status */}
          <Card className="p-5">
            <CardHeader title="Kronologi & Audit Riwayat Penanganan" />
            {histories.length === 0 ? (
              <p className="mt-3 font-body text-body-sm text-light-outline">Belum ada riwayat tercatat.</p>
            ) : (
              <ol className="mt-4 space-y-4">
                {histories.map((entry) => {
                  const meta = REPORT_STATUS[entry.newStatus] || REPORT_STATUS.baru
                  return (
                    <li key={entry.id} className="relative flex gap-3 border-l-2 border-light-outline-variant pl-4">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-light-surface-container-low text-light-primary">
                        <Icon name={meta.icon} className="text-title-sm" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-label text-label-md text-light-on-surface">{meta.label}</p>
                          {entry.visibility === 'internal' && <Badge tone="neutral">Catatan Internal</Badge>}
                          <span className="font-body text-body-sm text-light-outline">
                            {formatDateTime(entry.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">{entry.note}</p>
                        <p className="mt-0.5 font-body text-body-sm text-light-outline">
                          Oleh {entry.actorName} ({entry.actorRole})
                        </p>
                      </div>
                    </li>
                  )
                })}
              </ol>
            )}
          </Card>
        </div>

        {/* Kolom Kanan: Peta, Catatan Internal, dll */}
        <div className="flex flex-col gap-5 lg:col-span-4">
          {parkingLocation?.geometry ? (
            <Card className="overflow-hidden">
              <div className="p-4">
                <p className="font-label text-label-md text-light-on-surface">{parkingLocation.name}</p>
                <p className="font-body text-body-sm text-light-outline">{parkingLocation.areaName}</p>
              </div>
              <MapView
                locations={[parkingLocation]}
                selectedId={parkingLocation.id}
                height={220}
                zoom={17}
                showLegend={false}
                rounded={false}
              />
            </Card>
          ) : (
            <Card className="p-5">
              <CardHeader title="Peta Lokasi" />
              <p className="mt-2 font-body text-body-sm text-light-outline">
                Laporan tidak ditautkan ke koordinat parkir terdaftar.
              </p>
            </Card>
          )}

          {/* Catatan Internal Admin */}
          <Card className="p-5">
            <CardHeader
              title="Catatan Internal Admin"
              description="Hanya terlihat oleh admin & petugas, tidak terlihat oleh pelapor."
            />
            <div className="mt-3">
              <Textarea
                rows={4}
                value={internalNote || report.internalNotes || ''}
                onChange={(e) => setInternalNote(e.target.value)}
                placeholder="Tuliskan arahan internal untuk petugas…"
              />
              <Button size="sm" variant="outline" className="mt-2 w-full" onClick={handleSaveInternalNotes}>
                Simpan Catatan
              </Button>
            </div>
          </Card>

          <DataModeNotice />
        </div>
      </div>

      {/* Modal Penugasan Petugas */}
      <Modal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        title="Tugaskan Laporan ke Petugas"
        description="Pilih petugas parkir yang bertugas di area terkait untuk melakukan penertiban atau pengecekan."
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setAssignOpen(false)} disabled={busy}>
              Batal
            </Button>
            <Button icon="send" onClick={handleAssign} loading={busy}>
              Tugaskan Sekarang
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <FormField label="Pilih Petugas Lapangan" htmlFor="assign-officer" required>
            <Select
              id="assign-officer"
              value={selectedOfficerId}
              onChange={(e) => setSelectedOfficerId(e.target.value)}
            >
              <option value="">— Pilih petugas aktif —</option>
              {officers.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.fullName} ({o.campusIdentifier || 'Petugas'})
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Catatan Penugasan (opsional)" htmlFor="assign-note">
            <Textarea
              id="assign-note"
              rows={3}
              value={assignNote}
              onChange={(e) => setAssignNote(e.target.value)}
              placeholder="Contoh: Segera tertibkan motor di depan lobi, pasang barrier…"
            />
          </FormField>
        </div>
      </Modal>

      {/* Modal Penolakan Laporan */}
      <Modal
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title="Tolak Laporan Pengguna"
        description="Berikan alasan yang jelas mengapa laporan ini tidak dapat diproses (misal: data tidak cukup, laporan palsu, dll)."
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setRejectOpen(false)} disabled={busy}>
              Batal
            </Button>
            <Button variant="danger" icon="cancel" onClick={handleReject} loading={busy}>
              Tolak Laporan
            </Button>
          </>
        }
      >
        <FormField label="Alasan Penolakan" htmlFor="reject-reason" required>
          <Textarea
            id="reject-reason"
            rows={4}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Jelaskan alasan penolakan secara santun dan jelas kepada pelapor…"
          />
        </FormField>
      </Modal>
    </div>
  )
}
