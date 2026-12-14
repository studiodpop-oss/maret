/** Calls a whitelisted analytics SQL function through /api/analytics (drop-in for supabase.rpc). */
export async function rpc(fn: string, params: Record<string, string>): Promise<{ data: any; error: string | null }> {
  try {
    const res = await fetch('/api/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fn, params }),
    })
    const json = await res.json()
    return { data: json.data ?? null, error: res.ok ? null : json.error || 'Request failed' }
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : String(err) }
  }
}
