/**
 * Vorderer Worker des GUI-Testers auf Cloudflare (#82, nur DEV). Prüft das Cloudflare-Access-Token selbst nach
 * (zusätzlich zur Access-Anwendung) und reicht die Anfrage an den Container weiter. Ohne gültiges Token: 403.
 */
import { Container, getContainer } from '@cloudflare/containers';

export class GuiTester extends Container {
    defaultPort = 4180;
    sleepAfter = '15m';
    envVars = { GUI_TESTER_ENV: 'dev', GUI_TESTER_BIND: '0.0.0.0', GUI_TESTER_BERICHTE: '/tmp/berichte' };
}

const b64url = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
let schluessel = null;

async function accessPruefen(request, env) {
    const token = request.headers.get('Cf-Access-Jwt-Assertion');
    if (!token || !env.ACCESS_AUD || !env.ACCESS_TEAM) return false;
    const [kopfB64, inhaltB64, sigB64] = token.split('.');
    if (!sigB64) return false;
    const kopf = JSON.parse(new TextDecoder().decode(b64url(kopfB64)));
    const inhalt = JSON.parse(new TextDecoder().decode(b64url(inhaltB64)));
    const aussteller = `https://${env.ACCESS_TEAM}.cloudflareaccess.com`;
    if (inhalt.iss !== aussteller) return false;
    if (!(Array.isArray(inhalt.aud) ? inhalt.aud : [inhalt.aud]).includes(env.ACCESS_AUD)) return false;
    if (typeof inhalt.exp !== 'number' || inhalt.exp * 1000 < Date.now()) return false;
    if (!schluessel) schluessel = (await (await fetch(`${aussteller}/cdn-cgi/access/certs`)).json()).keys;
    const jwk = schluessel.find((k) => k.kid === kopf.kid);
    if (!jwk || kopf.alg !== 'RS256') return false;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    return crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64url(sigB64), new TextEncoder().encode(`${kopfB64}.${inhaltB64}`));
}

export default {
    async fetch(request, env) {
        const host = new URL(request.url).hostname;
        if (host !== env.GUI_TESTER_PUBLIC_HOST || !/(^|[.-])dev([.-]|$)/.test(host)) return new Response('Nur DEV.', { status: 403 });
        if (!(await accessPruefen(request, env).catch(() => false))) return new Response('Anmeldung über Cloudflare Access nötig.', { status: 403 });
        const container = getContainer(env.GUI_TESTER);
        await container.startAndWaitForPorts({
            startOptions: { envVars: { GUI_TESTER_PUBLIC_HOST: env.GUI_TESTER_PUBLIC_HOST, GUI_TESTER_ZIELE: env.GUI_TESTER_ZIELE ?? '' } },
        });
        return container.fetch(request);
    },
};
