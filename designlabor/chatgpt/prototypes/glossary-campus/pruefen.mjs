import assert from "node:assert/strict";
import { seed, termsOf, publication, csv, normalize } from "./model.mjs";
const data = seed();
assert.equal(data.length, 42);
assert.equal(normalize(" Zürich "), "zurich");
assert.deepEqual(
  termsOf(data, "MFA, MFA! aber nie xMFA.").map((x) => x.abbr),
  ["MFA"],
);
const entry = data[0];
const proposal = {
  state: "Offen",
  id: 1,
  data: { ...entry, text: "Korrektur" },
  term: entry.id,
  base: 1,
};
const publish = (p, rows = data) => publication(rows, p, "Redaktion");
assert.throws(() => publication(data, proposal, "Benutzer"));
assert.throws(() => publish({ ...proposal, state: "Abgelehnt" }));
assert.throws(() => publish({ ...proposal, term: null }));
const result = publish(proposal);
assert.equal(result.length, 42);
assert.equal(result.find((x) => x.id === entry.id).history[0].text, entry.text);
assert.throws(() => publish(proposal, result));
assert.equal(publish({ ...proposal, term: null, data: { ...entry, name: "Zusatz" } }).length, 43);
assert.ok(csv([{ ...entry, name: '=5"6' }]).includes('\'=5""6'));
console.log("Glossary – 42 Beispiele, Textprüfung, Rollen, Dubletten, Versionen und CSV geprüft.");
