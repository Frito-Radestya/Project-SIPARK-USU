import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
} from 'firebase/auth'
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore'
import { auth, db, isFirebaseConfigured } from '../config/firebase'
import { DEMO_ACCOUNTS } from '../lib/demoData'
import { createDoc, listDocs, updateDocById } from '../lib/store'

const SESSION_KEY = 'sipark-usu-demo-session'
const AuthContext = createContext(null)

function demoDb() {
  return JSON.parse(localStorage.getItem('sipark-usu-demo-db-v1') || 'null')
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isFirebaseConfigured) {
      try {
        const session = localStorage.getItem(SESSION_KEY)
        if (session) {
          const parsed = JSON.parse(session)
          setUser(parsed)
        }
      } catch {
        localStorage.removeItem(SESSION_KEY)
      }
      setLoading(false)
      return undefined
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null)
        setLoading(false)
        return
      }
      try {
        const profileRef = doc(db, 'users', firebaseUser.uid)
        const snapshot = await getDoc(profileRef)
        if (snapshot.exists()) {
          const profile = snapshot.data()
          setUser({
            ...profile,
            id: firebaseUser.uid,
            email: profile.email || firebaseUser.email,
          })
        } else {
          const fallback = {
            fullName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Pengguna',
            email: firebaseUser.email,
            role: 'user',
            accountStatus: 'aktif',
            campusIdentifier: '',
            phone: '',
            avatarUrl: '',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          }
          await setDoc(profileRef, fallback)
          setUser({ ...fallback, id: firebaseUser.uid })
        }
      } catch (error) {
        console.error('Gagal memuat profil pengguna', error)
        setUser({
          id: firebaseUser.uid,
          fullName: firebaseUser.displayName || firebaseUser.email,
          email: firebaseUser.email,
          role: 'user',
          accountStatus: 'aktif',
        })
      } finally {
        setLoading(false)
      }
    })

    return () => unsubscribe()
  }, [])

  async function login(email, password) {
    const normalizedEmail = email.trim().toLowerCase()

    if (!isFirebaseConfigured) {
      const database = demoDb()
      if (!database) throw new Error('Data demo belum siap. Muat ulang halaman.')
      const account = (database.users || []).find((item) => item.email?.toLowerCase() === normalizedEmail)
      if (!account) throw new Error('Email atau password tidak sesuai.')

      const seeded = DEMO_ACCOUNTS.find((item) => item.email === normalizedEmail)
      const expectedPassword = account.demoPassword || seeded?.password
      if (!expectedPassword || expectedPassword !== password) {
        throw new Error('Email atau password tidak sesuai.')
      }
      if (account.accountStatus !== 'aktif') {
        throw new Error('Akun Anda tidak aktif. Hubungi administrator parkir.')
      }
      localStorage.setItem(SESSION_KEY, JSON.stringify(account))
      setUser(account)
      return account
    }

    const credential = await signInWithEmailAndPassword(auth, normalizedEmail, password)
    const profileRef = doc(db, 'users', credential.user.uid)
    const snapshot = await getDoc(profileRef)
    const profile = snapshot.exists() ? snapshot.data() : { role: 'user', accountStatus: 'aktif' }
    if (profile.accountStatus && profile.accountStatus !== 'aktif') {
      await signOut(auth)
      throw new Error('Akun Anda tidak aktif. Hubungi administrator parkir.')
    }
    const resolved = {
      ...profile,
      id: credential.user.uid,
      email: credential.user.email,
    }
    setUser(resolved)
    return resolved
  }

  async function register({ fullName, email, password, campusIdentifier, phone }) {
    const normalizedEmail = email.trim().toLowerCase()

    if (!isFirebaseConfigured) {
      const existing = await listDocs('users', { filter: (item) => item.email?.toLowerCase() === normalizedEmail })
      if (existing.length) throw new Error('Email sudah terdaftar. Silakan login.')
      const created = await createDoc('users', {
        fullName,
        email: normalizedEmail,
        role: 'user',
        accountStatus: 'aktif',
        campusIdentifier: campusIdentifier || '',
        phone: phone || '',
        avatarUrl: '',
        demoPassword: password,
      })
      localStorage.setItem(SESSION_KEY, JSON.stringify(created))
      setUser(created)
      return created
    }

    const credential = await createUserWithEmailAndPassword(auth, normalizedEmail, password)
    const profile = {
      fullName,
      email: normalizedEmail,
      role: 'user',
      accountStatus: 'aktif',
      campusIdentifier: campusIdentifier || '',
      phone: phone || '',
      avatarUrl: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    await setDoc(doc(db, 'users', credential.user.uid), profile)
    const resolved = { ...profile, id: credential.user.uid }
    setUser(resolved)
    return resolved
  }

  async function logout() {
    if (!isFirebaseConfigured) {
      localStorage.removeItem(SESSION_KEY)
      setUser(null)
      return
    }
    await signOut(auth)
    setUser(null)
  }

  async function resetPassword(email) {
    if (!isFirebaseConfigured) {
      const database = demoDb()
      const exists = (database?.users || []).some(
        (item) => item.email?.toLowerCase() === email.trim().toLowerCase(),
      )
      if (!exists) throw new Error('Email tidak ditemukan pada data demo.')
      return 'Mode demo: tautan reset password tidak dikirim melalui email. Gunakan akun demo yang tersedia.'
    }
    await sendPasswordResetEmail(auth, email.trim().toLowerCase())
    return 'Tautan reset password telah dikirim ke email Anda.'
  }

  async function updateProfileData(patch) {
    if (!user) throw new Error('Sesi tidak ditemukan.')
    if (!isFirebaseConfigured) {
      const updated = await updateDocById('users', user.id, patch)
      localStorage.setItem(SESSION_KEY, JSON.stringify(updated))
      setUser(updated)
      return updated
    }
    await updateDoc(doc(db, 'users', user.id), { ...patch, updatedAt: new Date().toISOString() })
    const next = { ...user, ...patch }
    setUser(next)
    return next
  }

  async function changePassword(currentPassword, newPassword) {
    if (!user) throw new Error('Sesi tidak ditemukan.')
    if (!isFirebaseConfigured) {
      const database = demoDb()
      const account = (database?.users || []).find((item) => item.id === user.id)
      const seeded = DEMO_ACCOUNTS.find((item) => item.email === user.email)
      const expected = account?.demoPassword || seeded?.password
      if (expected !== currentPassword) throw new Error('Password saat ini tidak sesuai.')
      const updated = await updateDocById('users', user.id, { demoPassword: newPassword })
      localStorage.setItem(SESSION_KEY, JSON.stringify(updated))
      setUser(updated)
      return true
    }
    await updatePassword(auth.currentUser, newPassword)
    return true
  }

  const value = useMemo(
    () => ({
      user,
      loading,
      isDemo: !isFirebaseConfigured,
      login,
      register,
      logout,
      resetPassword,
      updateProfileData,
      changePassword,
    }),
    [user, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth harus dipakai di dalam AuthProvider')
  return context
}
