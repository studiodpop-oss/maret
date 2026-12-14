export async function apiFetch(url: string, options: any = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })
  
  const data = await res.json()
  if (!res.ok) {
    return { data: null, error: data.error || 'Request failed' }
  }
  return { data, error: null }
}
