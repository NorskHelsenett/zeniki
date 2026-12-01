/**
 * @fileoverview Native fetch mocking helpers built on `node:test` mocks.
 */

import assert from 'node:assert/strict';
import { mock } from 'node:test';

export type FetchMock = ReturnType<typeof mockFetch>;

export interface FetchCall {
  url: string;
  init: RequestInit & { headers?: Record<string, string> };
}

/**
 * Replaces `globalThis.fetch` with a mock that resolves the given responses in order.
 * Any call beyond the provided responses throws, so unexpected requests fail loudly.
 * Restore with `mock.restoreAll()` (typically in `afterEach`).
 */
export function mockFetch(...responses: Response[]) {
  let index = 0;
  return mock.method(globalThis, 'fetch', async () => {
    const response = responses[index++];
    if (!response) {
      throw new Error(`Unexpected fetch call #${index} (only ${responses.length} mocked)`);
    }
    return response;
  });
}

/** Builds a JSON `Response`. */
export function jsonResponse(body: unknown, status = 200, statusText = 'OK'): Response {
  return new Response(JSON.stringify(body), {
    status,
    statusText,
    headers: { 'content-type': 'application/json' },
  });
}

/** Builds an error `Response`, optionally with a JSON body. */
export function errorResponse(status: number, statusText: string, body?: unknown): Response {
  return body === undefined
    ? new Response(null, { status, statusText })
    : jsonResponse(body, status, statusText);
}

/** Returns the URL and init of the nth fetch call. */
export function fetchCall(fetchMock: FetchMock, index = 0): FetchCall {
  const call = fetchMock.mock.calls[index];
  assert.ok(call, `Expected fetch call #${index + 1}, got ${fetchMock.mock.callCount()} call(s)`);
  const [url, init] = call.arguments;
  return { url: String(url), init: (init ?? {}) as FetchCall['init'] };
}
