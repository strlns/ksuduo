// @vitest-environment jsdom
import {act, cleanup, renderHook, waitFor} from '@testing-library/react';
import {afterEach, expect, it, vi} from 'vitest';
import {useAppUpdate} from '../src/components/App/useAppUpdate';

afterEach(() => {
    cleanup();
    document.querySelector('meta[name="ksuduo-release"]')?.remove();
    vi.unstubAllGlobals();
});

it('checks on return, retries after going offline, and keeps playing if saving fails', async () => {
    const current = '00000000-0000-4000-8000-000000000001';
    const next = '00000000-0000-4000-8000-000000000002';
    const meta = document.createElement('meta');
    meta.name = 'ksuduo-release';
    meta.content = current;
    document.head.append(meta);
    const fetchRelease = vi.fn()
        .mockResolvedValueOnce({ok: true, json: async () => ({id: current})})
        .mockRejectedValueOnce(new Error('offline'))
        .mockResolvedValueOnce({ok: true, json: async () => ({id: next})});
    vi.stubGlobal('fetch', fetchRelease);
    const save = vi.fn(() => false);
    const {result} = renderHook(() => useAppUpdate(save));
    await waitFor(() => expect(result.current.status).toBe('current'));
    await act(async () => window.dispatchEvent(new Event('pageshow')));
    await waitFor(() => expect(result.current.status).toBe('unreachable'));
    await act(() => result.current.check());
    expect(result.current.available).toBe(true);
    expect(save).not.toHaveBeenCalled();
    act(() => result.current.apply());
    expect(result.current.status).toBe('unsaved');
    expect(save).toHaveBeenCalledOnce();
});
