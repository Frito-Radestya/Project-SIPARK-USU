import { createDoc, notifyUser, updateDocById } from './store'
import { REPORT_STATUS } from './constants'

/**
 * Mengubah status laporan sekaligus menulis riwayat penanganan dan
 * mengirim notifikasi ke pelapor. Dipakai oleh halaman petugas dan admin.
 */
export async function changeReportStatus({
  report,
  actor,
  newStatus,
  note,
  visibility = 'public',
  patch = {},
  notify = true,
}) {
  if (!report?.id) throw new Error('Laporan tidak ditemukan.')
  if (!REPORT_STATUS[newStatus]) throw new Error('Status laporan tidak valid.')

  const resolvedAt =
    newStatus === 'selesai' ? new Date().toISOString() : patch.resolvedAt ?? report.resolvedAt ?? null

  const updated = await updateDocById('reports', report.id, {
    ...patch,
    status: newStatus,
    resolvedAt,
  })

  await createDoc('report_histories', {
    reportId: report.id,
    actorId: actor?.id || 'system',
    actorName: actor?.fullName || 'Sistem',
    actorRole: actor?.role || 'system',
    oldStatus: report.status,
    newStatus,
    note: note?.trim() || `Status laporan diubah menjadi ${REPORT_STATUS[newStatus].label}.`,
    visibility,
  })

  if (notify && report.reporterId) {
    await notifyUser({
      userId: report.reporterId,
      title: `Laporan ${report.ticketNumber}: ${REPORT_STATUS[newStatus].label}`,
      message:
        note?.trim() ||
        `Status laporan Anda diperbarui menjadi ${REPORT_STATUS[newStatus].label}.`,
      type: 'report',
      targetType: 'report',
      targetId: report.id,
    })
  }

  return updated
}

export async function assignReport({ report, actor, officer, note }) {
  if (!report?.id) throw new Error('Laporan tidak ditemukan.')
  if (!officer?.id) throw new Error('Pilih petugas terlebih dahulu.')

  const updated = await changeReportStatus({
    report,
    actor,
    newStatus: 'ditugaskan',
    note: note?.trim() || `Laporan ditugaskan kepada ${officer.fullName}.`,
    patch: { assignedOfficerId: officer.id, rejectionReason: '' },
    notify: true,
  })

  await notifyUser({
    userId: officer.id,
    title: `Tugas baru: ${report.ticketNumber}`,
    message: `${report.locationDescription}. Prioritas ${report.priority}.`,
    type: 'task',
    targetType: 'report',
    targetId: report.id,
  })

  return updated
}

export async function rejectReport({ report, actor, reason }) {
  if (!reason?.trim()) throw new Error('Alasan penolakan wajib diisi.')
  return changeReportStatus({
    report,
    actor,
    newStatus: 'ditolak',
    note: reason.trim(),
    patch: { rejectionReason: reason.trim() },
  })
}
