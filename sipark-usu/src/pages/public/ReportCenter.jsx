import { useAuth } from '../../context/AuthContext'
import { PRIORITIES, REPORT_CATEGORIES, REPORT_STATUS } from '../../lib/constants'
import {
  Badge,
  Button,
  Card,
  DataModeNotice,
  Icon,
  PageHeader,
} from '../../components/ui'

const STEPS = [
  { icon: 'edit_note', title: 'Isi formulir', text: 'Pilih kategori, lokasi, waktu kejadian, dan deskripsi kendala.' },
  { icon: 'photo_camera', title: 'Lampirkan bukti', text: 'Tambahkan foto opsional agar laporan lebih mudah diverifikasi.' },
  { icon: 'confirmation_number', title: 'Terima nomor tiket', text: 'Setiap laporan memperoleh nomor tiket unik untuk dilacak.' },
  { icon: 'task_alt', title: 'Pantau penanganan', text: 'Lihat riwayat status dan catatan petugas pada detail laporan.' },
]

export default function ReportCenter() {
  const { user } = useAuth()

  const createLink = user
    ? '/dashboard/reports/create'
    : '/login?redirect=/dashboard/reports/create'

  return (
    <div className="bg-light-surface-container-low pb-section">
      <div className="border-b border-light-outline-variant bg-light-surface">
        <div className="mx-auto max-w-7xl px-page-margin py-10">
          <PageHeader
            eyebrow="Pusat Pelaporan"
            title="Laporkan Kendala Parkir"
            description="Sampaikan parkir liar, lokasi penuh, kerusakan fasilitas, kemacetan akses, jalur darurat terhalang, atau kehilangan barang. Laporan diverifikasi dan ditugaskan kepada petugas."
            breadcrumb={[{ label: 'Beranda', to: '/' }, { label: 'Pusat Pelaporan' }]}
            actions={
              <>
                <Button to={createLink} icon="add_alert">
                  Buat Laporan
                </Button>
                {user && (
                  <Button to="/dashboard/reports" variant="outline" icon="confirmation_number">
                    Lacak Laporan
                  </Button>
                )}
              </>
            }
          />
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-page-margin py-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="flex flex-col gap-6 lg:col-span-8">
            <section>
              <h2 className="font-headline text-headline-lg-mobile text-light-on-surface md:text-headline-lg">
                Kategori laporan
              </h2>
              <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
                Pilih kategori yang paling sesuai. Kategori jalur darurat otomatis diprioritaskan.
              </p>
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {REPORT_CATEGORIES.map((category) => {
                  const priority = PRIORITIES[category.priorityHint]
                  return (
                    <Card key={category.value} className="flex items-start gap-3 p-4">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-light-surface-container-low text-light-primary">
                        <Icon name={category.icon} className="text-title-md" />
                      </span>
                      <div>
                        <p className="font-title text-title-md text-light-on-surface">{category.label}</p>
                        <div className="mt-1">
                          <Badge tone={priority.tone}>Prioritas awal: {priority.label}</Badge>
                        </div>
                      </div>
                    </Card>
                  )
                })}
              </div>
            </section>

            <section>
              <h2 className="font-headline text-headline-lg-mobile text-light-on-surface md:text-headline-lg">
                Alur pelaporan
              </h2>
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {STEPS.map((step, index) => (
                  <div key={step.title} className="flex gap-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-light-primary font-headline text-title-md text-light-on-primary">
                      {index + 1}
                    </span>
                    <div>
                      <p className="font-title text-title-md text-light-on-surface">{step.title}</p>
                      <p className="mt-0.5 font-body text-body-sm text-light-on-surface-variant">{step.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h2 className="font-headline text-headline-lg-mobile text-light-on-surface md:text-headline-lg">
                Status penanganan
              </h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {Object.entries(REPORT_STATUS).map(([key, meta]) => (
                  <span key={key} className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant bg-light-surface px-3 py-1.5 font-label text-label-sm text-light-on-surface">
                    <Icon name={meta.icon} className="text-[1.1em] text-light-primary" />
                    {meta.label}
                  </span>
                ))}
              </div>
            </section>
          </div>

          <aside className="flex flex-col gap-4 lg:col-span-4">
            <Card className="p-5">
              <h2 className="font-headline text-headline-sm text-light-on-surface">Sebelum melapor</h2>
              <ul className="mt-3 space-y-2.5">
                {[
                  'Pastikan lokasi kejadian dapat diidentifikasi dengan jelas.',
                  'Sertakan foto bila aman dan tidak melanggar privasi orang lain.',
                  'Untuk kondisi darurat, hubungi petugas atau layanan darurat kampus.',
                  'Satu laporan untuk satu kejadian agar mudah ditindaklanjuti.',
                ].map((item) => (
                  <li key={item} className="flex gap-2 font-body text-body-sm text-light-on-surface-variant">
                    <Icon name="check_circle" className="mt-0.5 text-[1.1em] shrink-0 text-success" />
                    {item}
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="p-5">
              <h2 className="font-headline text-headline-sm text-light-on-surface">Privasi Anda</h2>
              <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
                Identitas pelapor tidak ditampilkan pada halaman publik. Foto bukti hanya dapat
                diakses oleh pihak berwenang. Data pribadi dikumpulkan seperlunya untuk penanganan
                laporan.
              </p>
              <div className="mt-3 flex items-start gap-2 rounded border border-light-outline-variant p-3">
                <Icon name="lock" className="mt-0.5 text-title-md text-light-primary" />
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Jangan mencantumkan nomor telepon atau data sensitif pada deskripsi laporan.
                </p>
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="font-headline text-headline-sm text-light-on-surface">Butuh akun?</h2>
              <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
                Pelaporan memerlukan akun agar Anda dapat melacak status dan menerima notifikasi.
              </p>
              {user ? (
                <Button to={createLink} className="mt-3 w-full" icon="add_alert">
                  Buat Laporan Sekarang
                </Button>
              ) : (
                <div className="mt-3 flex flex-col gap-2">
                  <Button to="/login?redirect=/dashboard/reports/create" className="w-full">
                    Masuk untuk Melapor
                  </Button>
                  <Button to="/register" variant="outline" className="w-full">
                    Daftar Akun
                  </Button>
                </div>
              )}
            </Card>

            <DataModeNotice />
          </aside>
        </div>
      </div>
    </div>
  )
}
