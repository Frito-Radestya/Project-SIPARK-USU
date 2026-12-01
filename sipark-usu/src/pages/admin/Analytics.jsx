import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useCollection } from '../../hooks/useData'
import { REPORT_CATEGORIES } from '../../lib/constants'
import { downloadCSV, formatNumber, occupancyPercent } from '../../lib/utils'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DataModeNotice,
  PageHeader,
  Select,
  StatCard,
} from '../../components/ui'

const COLORS = ['#13412E', '#3B6752', '#E5B342', '#B45309', '#BA1A1A', '#717973', '#2D5B46']

export default function Analytics() {
  const { data: locations } = useCollection('parking_locations')
  const { data: reports } = useCollection('reports')
  const { data: events } = useCollection('events')
  const { data: updates } = useCollection('parking_updates')

  const [timeRange, setTimeRange] = useState('7h')
  const [areaFilter, setAreaFilter] = useState('semua')

  const areas = useMemo(() => {
    const set = new Set(locations.map((l) => l.areaName))
    return [...set].filter(Boolean)
  }, [locations])

  // Top 5 lokasi paling padat
  const topOccupied = useMemo(
    () =>
      [...locations]
        .sort((a, b) => occupancyPercent(b) - occupancyPercent(a))
        .slice(0, 6)
        .map((loc) => ({
          name: loc.name.replace('Parkir ', ''),
          okupansi: occupancyPercent(loc),
          kapasitas: loc.capacity,
          terisi: loc.occupiedCount,
        })),
    [locations],
  )

  // Distribusi kategori laporan
  const categoryChartData = useMemo(
    () =>
      REPORT_CATEGORIES.map((c) => ({
        name: c.label,
        jumlah: reports.filter((r) => r.category === c.value).length,
      })).filter((c) => c.jumlah > 0),
    [reports],
  )

  // Durasi penanganan rata-rata
  const resolvedReports = reports.filter((r) => r.status === 'selesai' && r.resolvedAt)
  const avgResolutionHours = useMemo(() => {
    if (!resolvedReports.length) return 0
    const totalMs = resolvedReports.reduce((acc, r) => {
      const diff = new Date(r.resolvedAt) - new Date(r.createdAt)
      return acc + (diff > 0 ? diff : 0)
    }, 0)
    return Math.round(totalMs / (resolvedReports.length * 3600000))
  }, [resolvedReports])

  // Estimasi dampak kegiatan
  const eventImpactData = useMemo(
    () =>
      events.slice(0, 5).map((e) => ({
        name: e.name.slice(0, 16) + '…',
        Motor: Number(e.estimatedMotorcycles || 0),
        Mobil: Number(e.estimatedCars || 0),
      })),
    [events],
  )

  function exportReport() {
    const rows = locations.map((loc) => ({
      'Nama Lokasi': loc.name,
      Area: loc.areaName,
      Kapasitas: loc.capacity,
      'Terisi (Tercatat)': loc.occupiedCount,
      'Okupansi (%)': occupancyPercent(loc),
      'Pembaruan Terakhir': loc.lastUpdatedAt,
    }))
    downloadCSV('analitik-okupansi-parkir.csv', rows)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Analitik & Evaluasi"
        title="Laporan Analitik Kinerja Parkir"
        description="Statistik komprehensif tingkat okupansi, titik rawan kendala parkir, efisiensi penanganan petugas, dan proyeksi acara kampus."
        breadcrumb={[{ label: 'Dashboard Admin', to: '/admin/dashboard' }, { label: 'Analitik' }]}
        actions={
          <Button variant="outline" icon="download" onClick={exportReport}>
            Ekspor Laporan Analitik
          </Button>
        }
      />

      {/* KPI Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Tingkat Okupansi Keseluruhan"
          value={`${
            locations.reduce((t, l) => t + l.capacity, 0)
              ? Math.round(
                  (locations.reduce((t, l) => t + l.occupiedCount, 0) /
                    locations.reduce((t, l) => t + l.capacity, 0)) *
                    100,
                )
              : 0
          }%`}
          icon="speed"
          tone="info"
        />
        <StatCard
          label="Rata-rata Waktu Penanganan"
          value={`${avgResolutionHours} Jam`}
          icon="timer"
          hint="Dari laporan masuk s/d selesai"
        />
        <StatCard
          label="Total Pengaduan Terverifikasi"
          value={formatNumber(reports.filter((r) => r.status !== 'ditolak').length)}
          icon="verified"
          tone="success"
        />
        <StatCard
          label="Pembaruan Lapangan Tercatat"
          value={formatNumber(updates.length)}
          icon="update"
          tone="warning"
        />
      </div>

      {/* Filter Waktu & Area */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              aria-label="Rentang waktu"
              className="w-48"
            >
              <option value="7h">7 Hari Terakhir</option>
              <option value="30h">30 Hari Terakhir</option>
              <option value="semester">Semester Ini</option>
            </Select>

            <Select
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              aria-label="Filter area"
              className="w-56"
            >
              <option value="semua">Semua Zona Kampus</option>
              {areas.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </Select>
          </div>
          <Badge tone="neutral" icon="science">Data prototipe analitik</Badge>
        </div>
      </Card>

      {/* Baris Grafik 1: Kepadatan Lokasi & Sebaran Kendala */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-5 lg:col-span-7">
          <CardHeader
            title="Lokasi dengan Okupansi Tertinggi (%)"
            description="Titik kantong parkir yang paling sering mengalami kepadatan."
          />
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topOccupied} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-15} textAnchor="end" />
                <YAxis tick={{ fontSize: 11 }} domain={[0, 100]} unit="%" />
                <Tooltip formatter={(value) => [`${value}%`, 'Okupansi']} />
                <Bar dataKey="okupansi" fill="#13412E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 lg:col-span-5">
          <CardHeader
            title="Kategori Pengaduan Terbanyak"
            description="Jenis kendala parkir yang paling sering dilaporkan sivitas."
          />
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryChartData}
                  dataKey="jumlah"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  innerRadius={45}
                  paddingAngle={3}
                >
                  {categoryChartData.map((entry, index) => (
                    <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {categoryChartData.map((entry, index) => (
              <span key={entry.name} className="flex items-center gap-1 text-[11px] text-light-on-surface-variant">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                {entry.name} ({entry.jumlah})
              </span>
            ))}
          </div>
        </Card>
      </div>

      {/* Baris Grafik 2: Estimasi Beban Acara Kampus */}
      <Card className="p-5">
        <CardHeader
          title="Proyeksi Kendaraan Acara Kampus Mendatang"
          description="Perkiraan beban kendaraan motor dan mobil pada agenda besar mendatang."
        />
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={eventImpactData} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="Motor" fill="#13412E" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Mobil" fill="#E5B342" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <DataModeNotice />
    </div>
  )
}
