import { cookies } from 'next/headers';

const BACKEND_ORIGIN = (process.env.BACKEND_URL || 'http://localhost:3001').replace(/\/api\/?$/, '');

export async function backendFetch(path, options = {}) {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.getAll().map(({ name, value }) => `${name}=${value}`).join('; ');
  const response = await fetch(`${BACKEND_ORIGIN}/api/${String(path).replace(/^\//, '')}`, {
    ...options,
    cache: 'no-store',
    headers: { ...(options.headers || {}), ...(cookieHeader ? { Cookie: cookieHeader } : {}) },
  });
  if (!response.ok) return null;
  return response.json();
}

export async function getBackendCurrentUser() {
  const result = await backendFetch('auth/me');
  return result?.user || null;
}
