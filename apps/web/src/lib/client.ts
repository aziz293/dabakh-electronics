/** Appel de l'API depuis le navigateur. Lève une erreur dont le message peut être affiché tel quel. */
export async function request<T>(path: string, { body, ...init }: Omit<RequestInit, 'body'> & { body?: unknown } = {}): Promise<T> {
  const form = body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      ...init,
      headers: body && !form ? { 'content-type': 'application/json' } : undefined,
      body: form ? body : body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error('Connexion impossible. Vérifiez votre réseau, puis réessayez.');
  }
  const text = await response.text();
  if (response.ok) return (text ? JSON.parse(text) : undefined) as T;
  if (response.status === 429) throw new Error('Trop d’essais. Patientez une minute, puis réessayez.');
  if (response.status === 413) throw new Error('Fichier trop lourd : 20 Mo maximum.');
  let message = '';
  if (response.status < 500) try { message = JSON.parse(text).message; } catch {}
  throw new Error(message || 'Le service ne répond pas. Réessayez dans un instant.');
}
