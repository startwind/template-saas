export async function authRequest(path, data) {
  const response = await fetch(`/api/auth/${path}`, data ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) } : {});
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'An error occurred.');
  return body;
}
