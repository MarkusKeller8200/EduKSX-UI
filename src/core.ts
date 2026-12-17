/**
 * Einstieg `@eduksx/ui/core` (#224): alles, was das Backend von EduKSX-Core kennt (Adressen, JSON-Formen der Antworten).
 * Das Design-System selbst (`@eduksx/ui`) bleibt ohne Wissen über ein Backend: Bausteine wie `MailConnections` erhalten
 * ihren Datenzugriff als Eigenschaft (`MailClient`). Typen, Beschriftungen und die Fehlerklasse `MailProblem` braucht
 * auch der Baustein; sie bleiben im Haupteinstieg.
 */
export { createCoreMailClient } from './lib/core-mail';
export type { CoreMailClientOptions } from './lib/core-mail';
