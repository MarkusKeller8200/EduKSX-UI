// Gemeinsame Einstellung der Microsite und des Icon-Vergleichs.
const campusTheme = (() => {
    const key = 'eduksx-ui:campus:theme';
    function dark() {
        if (location.hash === '#dark') return true;
        try {
            const value = localStorage.getItem(key);
            if (value) return value === 'dark';
        } catch { /* Private Sitzung ohne Speicherzugriff */ }
        return matchMedia('(prefers-color-scheme: dark)').matches;
    }
    function save(night) {
        if (location.hash === '#dark') history.replaceState(null, '', location.pathname + location.search);
        try { localStorage.setItem(key, night ? 'dark' : 'light'); } catch { /* Modus bleibt lokal aktiv */ }
    }
    return { dark, save };
})();
