import { useCallback, useEffect, useRef, useState } from 'react'
import { getDocById, listDocs } from '../lib/store'

export function useCollection(name, options = {}) {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const optionsRef = useRef(options)
  optionsRef.current = options
  const whereKey = options?.where ? `${options.where.field}:${options.where.value ?? ''}` : ''

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const items = await listDocs(name, optionsRef.current)
      setData(items)
    } catch (err) {
      console.error(`Gagal memuat ${name}`, err)
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [name])

  useEffect(() => {
    load()
  }, [load, whereKey])

  return { data, loading, error, reload: load, setData }
}

export function useDocument(name, id) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    if (!id) {
      setData(null)
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const item = await getDocById(name, id)
      setData(item)
    } catch (err) {
      console.error(`Gagal memuat ${name}/${id}`, err)
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [name, id])

  useEffect(() => {
    load()
  }, [load])

  return { data, loading, error, reload: load, setData }
}
