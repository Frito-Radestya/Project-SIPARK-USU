import { Button, Card, Icon } from '../../components/ui'

export default function Unauthorized() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center p-4">
      <Card className="max-w-md p-8 text-center shadow-card">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-light-surface-container-low text-light-primary">
          <Icon name="lock" className="text-[2.5rem]" />
        </div>
        <p className="mt-4 font-mono text-mono-md font-semibold text-light-primary">401 UNAUTHORIZED</p>
        <h1 className="mt-1 font-headline text-headline-md text-light-on-surface">Sesi Memerlukan Login</h1>
        <p className="mt-2 font-body text-body-md text-light-on-surface-variant">
          Halaman ini memerlukan sesi login yang valid. Silakan masuk terlebih dahulu dengan akun SIPARK USU Anda.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <Button to="/login" icon="login">
            Masuk Sekarang
          </Button>
          <Button to="/" variant="outline" icon="home">
            Beranda
          </Button>
        </div>
      </Card>
    </div>
  )
}
