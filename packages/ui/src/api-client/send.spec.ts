import { afterEach, describe, expect, it, vi } from 'vitest';

import { sendRequest } from './send';
import { runScript } from './scripts';
import type { Collection, RequestDraft } from './types';

const collectionBase: Collection = { id: 'api:t', name: 'T', auth: { type: 'none' }, folders: [], preRequestScript: '', postResponseScript: '' };
const request: RequestDraft = { id: 't:one', collectionId: 'api:t', name: 'One', method: 'GET', url: 'https://x/one', params: [], headers: [], body: { mode: 'none', raw: '', form: [] }, auth: { type: 'inherit' }, preRequestScript: '', postResponseScript: '' };

vi.mock('./scripts', () => ({ runScript: vi.fn() }));
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

describe('sendRequest', () => {
  it('sends nothing for a collection with sending off', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    try {
      const collection = { ...collectionBase, sendDisabled: 'Demo API.' };
      const outcome = await sendRequest(request, { collection, environment: undefined, globals: [], runVariables: { a: '1' } });
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(outcome.error).toBe('Demo API.');
      expect(outcome.response).toBeUndefined();
      expect(outcome.runVariables).toEqual({ a: '1' });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('applies structured auth after same-origin request scripts', async () => {
    const fetchSpy = vi.fn(async () => new Response('{}'));
    vi.stubGlobal('fetch', fetchSpy);
    vi.mocked(runScript).mockImplementation(async ({ request: before }) => {
      expect(before.headers).toEqual([]);
      return { tests: [], logs: [], request: { ...before, url: '/two' }, variables: {}, environment: {}, globals: {} };
    });
    const outcome = await sendRequest(
      { ...request, auth: { type: 'bearer', token: 'synthetic' }, preRequestScript: 'edit request' },
      { collection: collectionBase, environment: undefined, globals: [] },
    );
    expect(outcome.response?.status).toBe(200);
    expect(fetchSpy).toHaveBeenCalledWith('https://x/two',
      expect.objectContaining({ headers: [['Authorization', 'Bearer synthetic']], redirect: 'error' }));
  });

  it('says a refused redirect may be why an authenticated request failed', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    }));
    vi.mocked(runScript).mockImplementation(async ({ request: before }) => ({
      tests: [], logs: [], request: before, variables: {}, environment: {}, globals: {},
    }));
    const authed = await sendRequest(
      { ...request, auth: { type: 'bearer', token: 'synthetic' } },
      { collection: collectionBase, environment: undefined, globals: [] },
    );
    expect(authed.response?.status).toBe(0);
    expect(authed.response?.error).toContain('does not follow redirects, so send it to the final URL');
    const plain = await sendRequest(request, { collection: collectionBase, environment: undefined, globals: [] });
    expect(plain.response?.error).toBe('Failed to fetch. The API must allow this origin in CORS, or use a proxy.');
  });

  it('requires a new request when the script changes its destination', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    vi.mocked(runScript).mockImplementation(async ({ request: before }) => ({
      tests: [], logs: [], request: { ...before, url: 'https://another.test/edited' }, variables: {}, environment: {}, globals: {},
    }));
    const outcome = await sendRequest(
      { ...request, preRequestScript: 'edit destination' },
      { collection: collectionBase, environment: undefined, globals: [] },
    );
    expect(outcome.error).toContain('request origin changed');
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
