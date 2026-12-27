/** fetch JSON com mensagem de erro da API. Uso só no navegador. */
export async function callApi<T = { message?: string }>(url: string, method: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error || 'Erro inesperado');
  return data;
}

export const errorMessage = (err: unknown) => (err instanceof Error ? err.message : 'Erro inesperado');

export const inputClass =
  'w-full rounded-lg border border-navy-700 bg-navy-900/50 px-3 py-2 text-sm text-white placeholder-polar-500 focus:border-cyan-500 focus:outline-none';
