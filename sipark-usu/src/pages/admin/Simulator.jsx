import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useCollection } from '../../hooks/useData'
import { createDoc, logActivity } from '../../lib/store'
import { formatDateTime, formatNumber } from '../../lib/utils'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  DataModeNotice,
  FormField,
  Input,
  PageHeader,
  ProgressBar,
  Select,
} from '../../components/ui'

export default function Simulator() {
  const { user } = useAuth()
  const { toast } = useToast()
  const { data: events } = useCollection('events')
  const { data: locations } = useCollection('parking_locations')
  const { data: temporary } = useCollection('temporary_parking')
  const { data: simulations, reload: reloadSimulations } = useCollection('event_parking_simulations')

  const [selectedEventId, setSelectedEventId] = useState('')
  const [scenarioName, setScenarioName] = useState('Skenario Rencana Utama')
  const [estMotor, setEstMotor] = useState(0)
  const [estCar, setEstCar] = useState(0)
  const [selectedLocations, setSelectedLocations] = useState([])
  const [selectedTemporary, setSelectedTemporary] = useState([])
  const [saving, setSaving] = useState(false)

  // Auto-fill when event is chosen
  function handleSelectEvent(eventId) {
    setSelectedEventId(eventId)
    const ev = events.find((e) => e.id === eventId)
    if (ev) {
      setScenarioName(`Skenario Parkir ${ev.name}`)
      setEstMotor(Number(ev.estimatedMotorcycles || 0))
      setEstCar(Number(ev.estimatedCars || 0))
      setSelectedLocations(ev.relatedParkingIds || [])
      const matchedTemp = temporary.filter((t) => t.eventId === ev.id).map((t) => t.id)
      setSelectedTemporary(matchedTemp)
    }
  }

  const selectedEvent = events.find((e) => e.id === selectedEventId)

  const regularCapacity = useMemo(
    () =>
      locations
        .filter((loc) => selectedLocations.includes(loc.id))
        .reduce((sum, loc) => sum + Number(loc.capacity || 0), 0),
    [locations, selectedLocations],
  )

  const tempCapacity = useMemo(
    () =>
      temporary
        .filter((t) => selectedTemporary.includes(t.id))
        .reduce((sum, t) => sum + Number(t.motorcycleCapacity || 0) + Number(t.carCapacity || 0), 0),
    [temporary, selectedTemporary],
  )

  const totalDemand = Number(estMotor) + Number(estCar)
  const totalCap = regularCapacity + tempCapacity
  const difference = totalCap - totalDemand
  const isDeficit = difference < 0
  const occupancyRate = totalCap > 0 ? Math.round((totalDemand / totalCap) * 100) : 0

  const chartData = [
    {
      name: 'Kebutuhan vs Kapasitas',
      Kebutuhan: totalDemand,
      'Kapasitas Reguler': regularCapacity,
      'Kapasitas Tambahan': tempCapacity,
    },
  ]

  function toggleLocation(id) {
    setSelectedLocations((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    )
  }

  function toggleTemporary(id) {
    setSelectedTemporary((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    )
  }

  async function handleSaveScenario() {
    if (!selectedEventId) {
      toast('Pilih kegiatan terlebih dahulu.', 'warning')
      return
    }
    setSaving(true)
    try {
      const payload = {
        eventId: selectedEventId,
        eventName: selectedEvent?.name || 'Kegiatan',
        scenarioName: scenarioName.trim() || 'Skenario Tanpa Nama',
        estimatedMotorcycles: Number(estMotor),
        estimatedCars: Number(estCar),
        regularCapacity,
        temporaryCapacity: tempCapacity,
        totalDemand,
        totalCapacity: totalCap,
        capacityDifference: difference,
        includedLocationIds: selectedLocations,
        includedTemporaryIds: selectedTemporary,
        createdBy: user?.id || 'admin',
      }

      await createDoc('event_parking_simulations', payload)
      await logActivity({
        actor: user,
        action: `Menyimpan simulasi parkir untuk ${selectedEvent?.name}`,
        entityType: 'event_parking_simulation',
        metadata: { selisih: difference },
      })

      toast('Hasil simulasi berhasil disimpan.', 'success')
      await reloadSimulations()
    } catch (error) {
      console.error(error)
      toast('Gagal menyimpan simulasi.', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Simulator Parkir"
        title="Simulasi Kapasitas Parkir Acara Kampus"
        description="Bandingkan estimasi kendaraan tamu dengan kapasitas kantong parkir reguler dan area cadangan untuk memitigasi defisit lahan parkir."
        breadcrumb={[{ label: 'Dashboard Admin', to: '/admin/dashboard' }, { label: 'Simulator Parkir' }]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Panel Konfigurasi Simulasi */}
        <div className="flex flex-col gap-5 lg:col-span-7">
          <Card className="p-5">
            <CardHeader
              title="1. Pilih Kegiatan & Parameter"
              description="Pilih agenda kampus yang akan disimulasikan."
            />

            <div className="mt-4 flex flex-col gap-4">
              <FormField label="Pilih Kegiatan" htmlFor="sim-event" required>
                <Select
                  id="sim-event"
                  value={selectedEventId}
                  onChange={(e) => handleSelectEvent(e.target.value)}
                >
                  <option value="">— Pilih kegiatan kampus —</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.name} ({ev.venue})
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Nama Skenario" htmlFor="sim-scenario" required>
                <Input
                  id="sim-scenario"
                  value={scenarioName}
                  onChange={(e) => setScenarioName(e.target.value)}
                  placeholder="Contoh: Skenario A - Rekayasa Pintu 1 & 2"
                />
              </FormField>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="Estimasi Motor" htmlFor="sim-mot">
                  <Input
                    id="sim-mot"
                    type="number"
                    min="0"
                    value={estMotor}
                    onChange={(e) => setEstMotor(Number(e.target.value))}
                  />
                </FormField>
                <FormField label="Estimasi Mobil" htmlFor="sim-car">
                  <Input
                    id="sim-car"
                    type="number"
                    min="0"
                    value={estCar}
                    onChange={(e) => setEstCar(Number(e.target.value))}
                  />
                </FormField>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <CardHeader
              title="2. Kantong Parkir Reguler yang Dilibatkan"
              description="Centang lokasi parkir kampus yang dialokasikan untuk kegiatan ini."
            />
            <div className="mt-3 max-h-56 space-y-2 overflow-y-auto">
              {locations.map((loc) => (
                <label
                  key={loc.id}
                  className={`flex cursor-pointer items-center justify-between rounded border p-2.5 transition-colors ${
                    selectedLocations.includes(loc.id)
                      ? 'border-light-primary bg-light-surface-container-low'
                      : 'border-light-outline-variant hover:bg-light-surface-container-low'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={selectedLocations.includes(loc.id)}
                      onChange={() => toggleLocation(loc.id)}
                      className="h-4 w-4 rounded border-light-outline text-light-primary focus:ring-light-primary"
                    />
                    <div>
                      <p className="font-label text-label-sm text-light-on-surface">{loc.name}</p>
                      <p className="font-body text-body-sm text-light-outline">{loc.areaName}</p>
                    </div>
                  </div>
                  <span className="font-mono text-mono-md text-light-primary">
                    {formatNumber(loc.capacity)} slot
                  </span>
                </label>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <CardHeader
              title="3. Area Parkir Tambahan / Sementara"
              description="Centang kantong cadangan (lapangan, pelataran gedung) yang akan dibuka."
            />
            <div className="mt-3 max-h-48 space-y-2 overflow-y-auto">
              {temporary.map((temp) => (
                <label
                  key={temp.id}
                  className={`flex cursor-pointer items-center justify-between rounded border p-2.5 transition-colors ${
                    selectedTemporary.includes(temp.id)
                      ? 'border-light-primary bg-light-surface-container-low'
                      : 'border-light-outline-variant hover:bg-light-surface-container-low'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={selectedTemporary.includes(temp.id)}
                      onChange={() => toggleTemporary(temp.id)}
                      className="h-4 w-4 rounded border-light-outline text-light-primary focus:ring-light-primary"
                    />
                    <div>
                      <p className="font-label text-label-sm text-light-on-surface">{temp.name}</p>
                      <p className="font-body text-body-sm text-light-outline">
                        Motor: {temp.motorcycleCapacity} • Mobil: {temp.carCapacity}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-mono-md text-gold-accent">
                    +{formatNumber(Number(temp.motorcycleCapacity || 0) + Number(temp.carCapacity || 0))} slot
                  </span>
                </label>
              ))}
            </div>
          </Card>
        </div>

        {/* Panel Hasil Simulasi & Rekomendasi */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          <Card className="p-5">
            <CardHeader title="Hasil Perhitungan Simulasi" />

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded border border-light-outline-variant bg-light-surface-container-low p-3">
                <p className="font-body text-body-sm text-light-outline">Total Kebutuhan</p>
                <p className="font-headline text-headline-md tabular-nums text-light-on-surface">
                  {formatNumber(totalDemand)}
                </p>
                <p className="text-[11px] text-light-outline">kendaraan (motor + mobil)</p>
              </div>

              <div className="rounded border border-light-outline-variant bg-light-surface-container-low p-3">
                <p className="font-body text-body-sm text-light-outline">Total Kapasitas</p>
                <p className="font-headline text-headline-md tabular-nums text-light-primary">
                  {formatNumber(totalCap)}
                </p>
                <p className="text-[11px] text-light-outline">
                  {formatNumber(regularCapacity)} reg + {formatNumber(tempCapacity)} cad
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-md border p-4 text-center">
              <p className="font-body text-body-sm text-light-outline">Status Neraca Lahan Parkir</p>
              <p
                className={`mt-1 font-headline text-headline-lg tabular-nums ${
                  isDeficit ? 'text-light-error' : 'text-success'
                }`}
              >
                {isDeficit ? `Defisit ${formatNumber(Math.abs(difference))} slot` : `Surplus ${formatNumber(difference)} slot`}
              </p>
              <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
                Tingkat okupansi proyeksi: <span className="font-semibold">{occupancyRate}%</span>
              </p>
              <ProgressBar
                value={occupancyRate}
                tone={occupancyRate > 100 ? 'error' : occupancyRate >= 80 ? 'warning' : 'success'}
                className="mt-2"
              />
            </div>

            {/* Rekomendasi Sistem */}
            <div className="mt-4">
              <p className="font-label text-label-md text-light-on-surface">Rekomendasi Rekayasa Parkir:</p>
              {isDeficit ? (
                <Alert tone="error" className="mt-2" title="Defisit Kapasitas Terdeteksi!">
                  Jumlah kendaraan melebihi kapasitas yang dialokasikan. Diperlukan penambahan area
                  sementara (misal Lapangan Merdeka / Futsal) atau penyediaan shuttle bus dari kantong
                  parkir luar kampus.
                </Alert>
              ) : occupancyRate > 85 ? (
                <Alert tone="warning" className="mt-2" title="Kapasitas Kritis (>85%)">
                  Kapasitas mencukupi namun sangat mepet. Siapkan petugas pengatur arus di gerbang masuk
                  dan siapkan rute pembuangan bila ada kemacetan internal.
                </Alert>
              ) : (
                <Alert tone="success" className="mt-2" title="Kapasitas Memadai">
                  Kapasitas aman untuk menampung seluruh kendaraan terestimasi. Pastikan penempatan rambu
                  penunjuk arah ke lokasi parkir terkait.
                </Alert>
              )}
            </div>

            {/* Grafik Perbandingan */}
            <div className="mt-4 h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Kebutuhan" fill="#BA1A1A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Kapasitas Reguler" fill="#13412E" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Kapasitas Tambahan" fill="#E5B342" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <Button
              className="mt-5 w-full"
              icon="bookmark"
              onClick={handleSaveScenario}
              loading={saving}
              disabled={!selectedEventId}
            >
              Simpan Hasil Skenario Simulasi
            </Button>
          </Card>

          {/* Riwayat Skenario yang Pernah Disimpan */}
          <Card className="p-5">
            <CardHeader title="Skenario Tersimpan" description="Riwayat simulasi yang telah dibuat." />
            {simulations.length === 0 ? (
              <p className="mt-3 font-body text-body-sm text-light-outline">Belum ada skenario yang disimpan.</p>
            ) : (
              <ul className="mt-3 divide-y divide-light-outline-variant">
                {simulations.slice(0, 4).map((sim) => (
                  <li key={sim.id} className="py-2.5">
                    <p className="font-label text-label-sm text-light-on-surface">{sim.scenarioName}</p>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {sim.eventName} • {formatDateTime(sim.createdAt)}
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <Badge tone={sim.capacityDifference < 0 ? 'error' : 'success'}>
                        {sim.capacityDifference < 0
                          ? `Defisit ${formatNumber(Math.abs(sim.capacityDifference))}`
                          : `Surplus ${formatNumber(sim.capacityDifference)}`}
                      </Badge>
                      <span className="font-mono text-[11px] text-light-outline">
                        Kebutuhan: {formatNumber(sim.totalDemand)} / Kap: {formatNumber(sim.totalCapacity)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <DataModeNotice />
    </div>
  )
}
