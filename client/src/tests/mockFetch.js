// Replaces window.fetch with a fake API for component tests.
// routes: { 'GET /api/auth/me': { status: 401, body: {...} }, ... }
// Unknown routes answer 404. Returns the vi.fn() so tests can inspect the calls.
import { vi } from 'vitest';

export function mockFetch(routes) {
  const fetchMock = vi.fn(async (url, options = {}) => {
    const key = `${options.method || 'GET'} ${url}`;
    const route = routes[key] ?? { status: 404, body: { error: 'Not found.' } };
    const answer = typeof route === 'function' ? route(options) : route;
    return {
      ok: answer.status >= 200 && answer.status < 300,
      status: answer.status,
      json: async () => answer.body
    };
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

// The calls made to one "METHOD /path"
export function callsTo(fetchMock, method, path) {
  return fetchMock.mock.calls.filter(
    ([url, options = {}]) => url === path && (options.method || 'GET') === method
  );
}
