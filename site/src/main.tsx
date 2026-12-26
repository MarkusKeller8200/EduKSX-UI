import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app';
import { spracheLaden } from './sprache';
import './styles.css';

// Gespeicherte Sprache vor dem ersten Zeichnen laden, damit kein deutscher Text aufblitzt
await spracheLaden();

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <App />
    </StrictMode>,
);
