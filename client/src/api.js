// Small fetch wrapper for the CampusFix REST API.
// - Sends and receives JSON
// - The session cookie is httpOnly, so the browser attaches it automatically (same origin)
// - Turns error responses into an ApiError with the server's message and per-field errors

export class ApiError extends Error {
  constructor(message, status, fields = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

// Called when a protected request returns 401 (for example the session expired),
// so the app can return to the login page. Set by AuthContext.
let unauthorizedHandler = null;
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

async function request(method, path, body) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new ApiError('Cannot reach the server. Please check that it is running.', 0);
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const isAuthCall = path.startsWith('/auth/');
    if (response.status === 401 && !isAuthCall && unauthorizedHandler) unauthorizedHandler();
    throw new ApiError(
      data.error || `Request failed (${response.status}).`,
      response.status,
      data.fields || {}
    );
  }
  return data;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body = {}) => request('POST', path, body),
  patch: (path, body = {}) => request('PATCH', path, body)
};
