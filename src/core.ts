/**
 * Einstieg `@eduksx/ui/core` (#224): alles, was das Backend von EduKSX-Core kennt (Adressen, JSON-Formen, Fehlerformat).
 * Das Design-System selbst (`@eduksx/ui`) bleibt ohne Wissen über ein Backend: Bausteine wie `MailConnections` erhalten
 * ihren Datenzugriff als Eigenschaft (`MailClient`).
 */
export { createCoreMailClient, MailProblem } from './lib/core-mail';
