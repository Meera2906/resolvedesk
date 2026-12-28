const BASE = `${import.meta.env.VITE_API_URL || 'http://localhost:4000'}/api/tickets`;

async function request(path = '', { method = 'GET', body, signal } = {}) {
  let response;
  try {
    response = await fetch(BASE + path, {
      method,
      signal,
      headers: body && { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Cannot reach the server. Check that the API is running, then retry.');
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.success) {
    const error = new Error(payload?.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.errors = payload?.errors;
    throw error;
  }
  return payload.data;
}

export const listTickets = (filters = {}, signal) => {
  const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();
  return request(query && `?${query}`, { signal });
};
export const getTicket = (id, signal) => request(`/${encodeURIComponent(id)}`, { signal });
export const createTicket = (body) => request('', { method: 'POST', body });
export const updateStatus = (id, status) => request(`/${encodeURIComponent(id)}`, { method: 'PATCH', body: { status } });
export const deleteTicket = (id) => request(`/${encodeURIComponent(id)}`, { method: 'DELETE' });
