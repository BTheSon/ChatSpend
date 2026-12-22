import { ReactElement } from 'react';
import { render, RenderResult } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { App } from '../src/App';

/** Render component trong MemoryRouter để test được component dùng NavLink/route. */
export function renderWithRouter(
  ui: ReactElement,
  { route = '/' }: { route?: string } = {},
): RenderResult {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route path="*" element={ui} />
      </Routes>
    </MemoryRouter>,
  );
}

/** Render toàn bộ App (kèm providers) trong MemoryRouter ở route chỉ định. */
export function renderApp({ route = '/' }: { route?: string } = {}): RenderResult {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <App />
    </MemoryRouter>,
  );
}

export interface MockRequest {
  method: string;
  path: string;
  query: URLSearchParams;
  body: unknown;
  url: string;
}

export interface MockResponse {
  status?: number;
  body?: unknown;
}

export type MockApiHandler = (request: MockRequest) => MockResponse | Promise<MockResponse>;

/**
 * Cài mock cho global fetch theo hợp đồng REST `/api`:
 * - Tách method, path (bỏ tiền tố /api), query và body JSON.
 * - Trả về đối tượng Response tối giản (status/ok/text) đủ dùng cho apiRequest.
 */
export function installFetchMock(handler: MockApiHandler) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const rawUrl =
      typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const url = new URL(rawUrl, 'http://localhost');
    const method = (init?.method ?? 'GET').toUpperCase();
    const path = url.pathname.replace(/^\/api/, '');
    let body: unknown;
    if (typeof init?.body === 'string' && init.body.length > 0) {
      body = JSON.parse(init.body);
    }
    const result = await handler({ method, path, query: url.searchParams, body, url: rawUrl });
    const status = result.status ?? 200;
    const text = status === 204 ? '' : JSON.stringify(result.body ?? {});
    return {
      ok: status >= 200 && status < 300,
      status,
      text: async () => text,
    } as Response;
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

export function apiOk<T>(data: T, status = 200): MockResponse {
  return { status, body: { data } };
}

export function apiList<T>(data: T[], meta?: unknown): MockResponse {
  return { status: 200, body: meta === undefined ? { data } : { data, meta } };
}

export function apiError(status: number, code: string, message: string): MockResponse {
  return { status, body: { error: { code, message } } };
}
