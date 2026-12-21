import '@testing-library/jest-dom/vitest';

// jsdom kennt showModal()/close() von <dialog> nicht; minimaler Ersatz für die Tests (echter Browser: siehe KONZEPT-BAUSTEINE).
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
        this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
        if (!this.hasAttribute('open')) return;
        this.removeAttribute('open');
        this.dispatchEvent(new Event('close'));
    };
}

// Ab jsdom 31.1 gibt es window.matchMedia mit einem festen Bildschirm von 1024 × 768 (Desktop-Abfragen treffen zu).
// Die Tests sind auf «keine Medienabfrage trifft zu» geschrieben (= Handy, hell, Bewegung erlaubt); dieser Ersatz hält
// das unabhängig von der jsdom-Version fest. Ein Test, der eine Bildschirmbreite braucht, ersetzt matchMedia selbst.
if (typeof window !== 'undefined') {
    window.matchMedia = (query: string): MediaQueryList =>
        ({
            matches: false,
            media: query,
            onchange: null,
            addEventListener: () => undefined,
            removeEventListener: () => undefined,
            addListener: () => undefined,
            removeListener: () => undefined,
            dispatchEvent: () => false,
        }) as MediaQueryList;
}
