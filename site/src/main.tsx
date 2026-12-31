import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { installBackGuard } from '../../src/lib/back-guard';
import { App } from './app';
import { spracheLaden } from './sprache';
import './styles.css';

// Vor dem Router der Testseite, sonst käme die Rückfrage bei «Zurück» zu spät (#477)
installBackGuard();

// Gespeicherte Sprache vor dem ersten Zeichnen laden, damit kein deutscher Text aufblitzt
await spracheLaden();

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <App />
    </StrictMode>,
);
