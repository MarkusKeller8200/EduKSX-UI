export function cookie(name: string): string | null {
    if (typeof document === 'undefined') return null;
    const hit = document.cookie.split('; ').find((c) => c.startsWith(`${name}=`));
    return hit ? decodeURIComponent(hit.slice(name.length + 1)) : null;
}
