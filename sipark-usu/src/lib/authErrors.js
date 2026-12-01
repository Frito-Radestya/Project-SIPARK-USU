export function authErrorMessage(error) {
  const code = error?.code || ''
  const messages = {
    'auth/invalid-credential': 'Email atau password tidak sesuai.',
    'auth/invalid-login-credentials': 'Email atau password tidak sesuai.',
    'auth/wrong-password': 'Email atau password tidak sesuai.',
    'auth/user-not-found': 'Email atau password tidak sesuai.',
    'auth/invalid-email': 'Format email tidak valid.',
    'auth/user-disabled': 'Akun ini dinonaktifkan. Hubungi administrator parkir.',
    'auth/too-many-requests': 'Terlalu banyak percobaan. Coba lagi beberapa saat lagi.',
    'auth/email-already-in-use': 'Email sudah terdaftar. Silakan masuk.',
    'auth/weak-password': 'Password terlalu lemah. Gunakan minimal 8 karakter.',
    'auth/requires-recent-login': 'Silakan masuk ulang sebelum mengubah password.',
    'auth/network-request-failed': 'Koneksi bermasalah. Periksa jaringan Anda.',
    'auth/invalid-action-code': 'Tautan reset password tidak valid atau sudah kedaluwarsa.',
    'auth/expired-action-code': 'Tautan reset password sudah kedaluwarsa. Minta tautan baru.',
  }
  return messages[code] || error?.message || 'Terjadi kesalahan. Silakan coba lagi.'
}
