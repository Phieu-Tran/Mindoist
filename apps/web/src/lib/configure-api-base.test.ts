import { afterEach, describe, expect, it, vi } from 'vitest';
import { configureApiBase } from './configure-api-base';

const originalFetch = window.fetch;

afterEach(() => {
  window.fetch = originalFetch;
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('configureApiBase', () => {
  it('routes Telegram integration requests through the split API domain', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}'));
    window.fetch = fetchMock;
    vi.stubEnv('VITE_API_URL', 'https://api.example.com');

    configureApiBase();
    await window.fetch('/integrations/telegram/status');

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.com/integrations/telegram/status',
      undefined,
    );
  });

  it('routes administrator requests through the split API domain', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}'));
    window.fetch = fetchMock;
    vi.stubEnv('VITE_API_URL', 'https://api.example.com');

    configureApiBase();
    await window.fetch('/admin/providers');

    expect(fetchMock).toHaveBeenCalledWith('https://api.example.com/admin/providers', undefined);
  });

  it('pins the edge function region on relative and absolute API requests', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}'));
    window.fetch = fetchMock;
    vi.stubEnv('VITE_API_URL', 'https://api.example.com');
    vi.stubEnv('VITE_API_REGION', 'ap-south-1');

    configureApiBase();
    await window.fetch('/tasks');
    await window.fetch('/tasks?filter=today');
    await window.fetch('https://api.example.com/notes');
    await window.fetch('https://elsewhere.example.com/notes');

    expect(fetchMock.mock.calls.map(call => call[0])).toEqual([
      'https://api.example.com/tasks?forceFunctionRegion=ap-south-1',
      'https://api.example.com/tasks?filter=today&forceFunctionRegion=ap-south-1',
      'https://api.example.com/notes?forceFunctionRegion=ap-south-1',
      'https://elsewhere.example.com/notes',
    ]);
  });
});
