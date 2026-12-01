import { Button, Card, Icon } from '../../components/ui'

export default function ServerError() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center p-4">
      <Card className="max-w-md p-8 text-center shadow-card">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-light-error-container text-light-error">
          <Icon name="error" className="text-[2.5rem]" />
        </div>
        <p className="mt-4 font-mono text-mono-md font-semibold text-light-error">500 SERVER ERROR</p>
        <h1 className="mt-1 font-headline text-headline-md text-light-on-surface">Terjadi Gangguan Sistem</h1>
        <p className="mt-2 font-body text-body-md text-light-on-surface-variant">
          Terjadi kesalahan saat memproses data. Silakan coba memuat ulang halaman atau hubungi pengelola UPT Parkir.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <Button variant="outline" icon="refresh" onClick={() => window.location.reload()}>
            Muat Ulang
          </Button>
          <Button to="/" icon="home">
            Ke Beranda
          </Button>
        </div>
      </Card>
    </div>
  )
}
