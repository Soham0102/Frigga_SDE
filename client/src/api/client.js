export class ApiError extends Error {
  constructor(message, status, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

/** Drops empty filters, so "no filter" never turns into "?type=". */
export function toQueryString(params = {}) {
  const entries = Object.entries(params).filter(([, value]) => value !== '' && value != null);
  return entries.length > 0 ? `?${new URLSearchParams(entries)}` : '';
}

export async function api(path, { method = 'GET', body, params } = {}) {
  let response;
  try {
    response = await fetch(`/api${path}${toQueryString(params)}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check your connection and try again.');
  }

  if (response.status === 204) return null;
  // A proxy can answer with an HTML error page, so do not assume JSON.
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      data?.error?.message ?? 'The server is not responding correctly. Please try again.',
      response.status,
      data?.error?.fields,
    );
  }
  return data;
}
