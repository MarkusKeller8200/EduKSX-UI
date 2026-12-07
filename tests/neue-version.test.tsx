import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fetchAppVersion, isNewVersion, NEW_VERSION_STORAGE_KEY, NewVersionNotice } from '../src';

const antwort = (body: unknown, ok = true) => vi.fn(async () => ({ ok, json: async () => body }) as Response);

describe('Neue Version (#162)', () => {
    beforeEach(() => sessionStorage.clear());

    it('vergleicht Build vor Version; ohne Build die Version', () => {
        expect(isNewVersion({ version: '0.7.0', build: 'aaa' }, { version: '0.7.0', build: 'bbb' })).toBe(true);
        expect(isNewVersion({ version: '0.7.0', build: 'aaa' }, { version: '0.7.0', build: 'aaa' })).toBe(false);
        expect(isNewVersion({ version: '0.7.0' }, { version: '0.8.0', build: 'bbb' })).toBe(true);
        expect(isNewVersion({ version: '0.7.0' }, { version: '0.7.0' })).toBe(false);
        expect(isNewVersion({ version: '0.7.0' }, null)).toBe(false);
    });

    it('holt version.json ohne Cache und mit Zeitstempel; Fehler ergeben null', async () => {
        const f = antwort({ version: '0.8.0', stage: 'beta', build: 'abc1234' });
        expect(await fetchAppVersion('version.json', f)).toEqual({ version: '0.8.0', stage: 'beta', build: 'abc1234' });
        const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
        expect(url).toMatch(/^version\.json\?t=\d+$/);
        expect(init.cache).toBe('no-store');
        expect(await fetchAppVersion('version.json', antwort({}, false))).toBeNull();
        expect(await fetchAppVersion('version.json', antwort({ foo: 1 }))).toBeNull();
        expect(await fetchAppVersion('version.json', vi.fn(async () => { throw new Error('offline'); }))).toBeNull();
    });

    it('zeigt das Banner nur bei neuer Version, sagt es an, «Später» merkt sich die Version', async () => {
        const f = antwort({ version: '0.8.0', stage: 'beta', build: 'bbb' });
        render(<NewVersionNotice current={{ version: '0.7.0', build: 'aaa' }} fetcher={f} interval={0} />);
        const banner = await screen.findByRole('region', { name: 'Neue Version' });
        expect(banner).toHaveTextContent('Neue Version verfügbar: Version 0.8.0-beta ist bereit.');
        expect(screen.getByRole('status')).toHaveTextContent('Neue Version verfügbar: 0.8.0');
        expect(screen.getByRole('button', { name: 'Neu laden' })).toBeInTheDocument();
        await userEvent.click(screen.getByRole('button', { name: 'Später' }));
        expect(screen.queryByRole('region', { name: 'Neue Version' })).not.toBeInTheDocument();
        expect(sessionStorage.getItem(NEW_VERSION_STORAGE_KEY)).toBe('0.8.0+bbb');
    });

    it('kein Banner bei gleicher Version, Abfrage beim Zurückkehren in den Tab', async () => {
        const f = antwort({ version: '0.7.0', build: 'aaa' });
        render(<NewVersionNotice current={{ version: '0.7.0', build: 'aaa' }} fetcher={f} interval={0} />);
        await act(async () => {});
        expect(screen.queryByRole('region')).not.toBeInTheDocument();
        await act(async () => document.dispatchEvent(new Event('visibilitychange')));
        expect(f).toHaveBeenCalledTimes(2);
    });

    it('fragt nicht ab, wenn ausgeschaltet', async () => {
        const f = antwort({ version: '0.8.0' });
        render(<NewVersionNotice current={{ version: '0.7.0' }} fetcher={f} enabled={false} />);
        await act(async () => {});
        expect(f).not.toHaveBeenCalled();
    });
});
