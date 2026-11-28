import {useCallback, useEffect, useRef, useState} from 'react';

type Status = 'idle' | 'checking' | 'current' | 'available' | 'unreachable' | 'unsaved';

export function useAppUpdate(save: () => boolean) {
    const current = document.querySelector<HTMLMetaElement>('meta[name="ksuduo-release"]')?.content;
    const [status, setStatus] = useState<Status>('idle');
    const latest = useRef('');
    const pending = useRef<AbortController | null>(null);
    const check = useCallback(async () => {
        if (!current || pending.current) return;
        const request = new AbortController();
        pending.current = request;
        if (!latest.current) setStatus('checking');
        const timeout = window.setTimeout(() => request.abort(), 10000);
        try {
            const url = new URL('./app-release.json', document.baseURI);
            url.searchParams.set('check', String(Date.now()));
            const result = await fetch(url, {cache: 'no-store', signal: request.signal});
            if (!result.ok) throw new Error('Release check failed');
            const {id} = await result.json();
            if (typeof id !== 'string' || !/^[a-f0-9-]{36}$/i.test(id)) throw new Error('Invalid release');
            if (pending.current !== request) return;
            latest.current = id === current ? '' : id;
            setStatus(latest.current ? 'available' : 'current');
        } catch {
            if (pending.current === request) setStatus(latest.current ? 'available' : 'unreachable');
        } finally {
            clearTimeout(timeout);
            if (pending.current === request) pending.current = null;
        }
    }, [current]);

    useEffect(() => {
        if (!current) return;
        const whenVisible = () => { if (!document.hidden) void check(); };
        whenVisible();
        document.addEventListener('visibilitychange', whenVisible);
        window.addEventListener('pageshow', whenVisible);
        return () => {
            document.removeEventListener('visibilitychange', whenVisible);
            window.removeEventListener('pageshow', whenVisible);
            pending.current?.abort();
            pending.current = null;
        };
    }, [check, current]);

    function apply() {
        if (!latest.current) return;
        if (!save()) { setStatus('unsaved'); return; }
        const url = new URL(window.location.href);
        url.searchParams.set('release', latest.current);
        window.location.replace(url.href);
    }
    return {enabled: Boolean(current), status, available: Boolean(latest.current), check, apply};
}
