import { useCallback, useEffect, useRef, useState } from 'react'

export function useAsync(fn, deps) {
  const [state, setState] = useState({ data: null, error: '', loading: true })
  const latest = useRef(0) // ignore responses from superseded requests

  const reload = useCallback(async () => {
    const id = ++latest.current
    setState((s) => ({ ...s, error: '', loading: true }))
    try {
      const data = await fn()
      if (id === latest.current) setState({ data, error: '', loading: false })
    } catch (e) {
      if (id === latest.current) setState({ data: null, error: e.message, loading: false })
    }
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { reload() }, [reload])
  return { ...state, reload }
}
