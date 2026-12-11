import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Run an async loader on mount (and whenever `deps` change) and track its state.
 * Returns { data, error, loading, reload, setData }.
 */
export default function useAsync(loader, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const latest = useRef(0)

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(loader, deps)

  const reload = useCallback(async () => {
    const callId = ++latest.current
    setState((s) => ({ ...s, loading: true, error: null }))
    try {
      const data = await run()
      if (callId === latest.current) setState({ data, error: null, loading: false })
    } catch (error) {
      if (callId === latest.current) setState((s) => ({ ...s, error, loading: false }))
    }
  }, [run])

  useEffect(() => {
    reload()
  }, [reload])

  const setData = useCallback((updater) => {
    setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater }))
  }, [])

  return { ...state, reload, setData }
}
