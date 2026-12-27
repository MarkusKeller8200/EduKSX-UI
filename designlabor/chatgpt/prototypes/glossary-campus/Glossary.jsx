import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Card,
  CardContent,
  CardHeader,
  PageHeader,
  Metric,
  EmptyState,
} from "../../../../src/components/card";
import { Button } from "../../../../src/components/button";
import { ToggleGroup } from "../../../../src/components/toggle";
import { Badge } from "../../../../src/components/badge";
import { Alert } from "../../../../src/components/alert";
import { Dialog } from "../../../../src/components/dialog";
import { ModuleSymbol } from "../../../../src/components/module-symbol";
import { BrandWordmark } from "../../../../src/components/brand-wordmark";
import { AlphabetBar, ALPHABET, letterOf } from "../../../../src/components/alphabet-bar";
import { FilterChips } from "../../../../src/components/filter-chips";
import { ExportMenu } from "../../../../src/components/export-menu";
import { SearchField } from "../../../../src/components/input-group";
import { Field, Input, Textarea, NativeSelect } from "../../../../src/components/field";
import {
  Table,
  TableHead,
  TableBody,
  TableHeader,
  TableRow,
  TableCell,
} from "../../../../src/components/table";
import { Heading, Text } from "../../../../src/components/typography";
import { seed, normalize, termsOf, sort, publication, csv } from "./model.mjs";
import "./styles.css";

const options = (arr) => arr.map((value) => ({ value, label: value }));
const roles = ["Gast", "Benutzer", "Redaktion"];
const empty = { abbr: "", name: "", text: "", source: "", cat: "" };
const unique = (data, key) =>
  [...new Set(data.flatMap((x) => x[key].split(" ")))].filter(Boolean).sort();
const fields = {
  abbr: "Kürzel",
  name: "Bezeichnung",
  cat: "Kategorie",
  source: "Herkunft",
  text: "Erklärung",
};
const letter = (t) => letterOf(t.abbr || t.name);
function save(data, ext) {
  const a = document.createElement("a"),
    url = URL.createObjectURL(new Blob([data], { type: "text/plain;charset=utf-8" }));
  a.href = url;
  a.download = "Glossary." + ext;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function App() {
  const [data, update] = useState(() => seed().sort(sort)),
    [role, roleSet] = useState("Gast");
  const [style, changeStyle] = useState("Campus"),
    [dark, changeDark] = useState(false);
  const [page, show] = useState("Glossar"),
    [view, layout] = useState("Kacheln");
  const [q, search] = useState(""),
    [filters, filter] = useState([]),
    [body, write] = useState("");
  const [popup, open] = useState(null),
    [work, setWork] = useState([]),
    [edited, edit] = useState(empty);
  const [msg, say] = useState(""),
    [error, fail] = useState(""),
    [reverse, flip] = useState(false);
  const [stars, star] = useState([]),
    [more, expand] = useState(false);
  const auth = role !== "Gast",
    admin = role === "Redaktion";
  const own = auth ? work : [],
    pending = own.filter((x) => x.state === "Offen");
  const visible = page === "Merkliste" ? data.filter((t) => stars.includes(t.id)) : data;
  const list = visible.filter(
    (t) =>
      normalize([t.abbr, t.name, t.text, t.cat, t.source].join(" ")).includes(normalize(q)) &&
      ["letter", "cat", "source"].every((key) => {
        const match = filters.filter((x) => x.key === key);
        return (
          !match.length ||
          match.some((x) =>
            key === "letter" ? x.value === letter(t) : t[key].split(" ").includes(x.value),
          )
        );
      }),
  );
  if (reverse) list.reverse();
  const found = termsOf(data, body);
  const navigate = (p) => {
    show(p);
    say("");
    fail("");
    open(null);
  };
  const reset = () => {
    filter([]);
    search("");
    flip(false);
  };
  function toggle(key, value) {
    const id = key + ":" + value;
    const base = filters.filter((x) => key !== "letter" || x.key !== key);
    filter(
      filters.some((x) => x.id === id)
        ? filters.filter((x) => x.id !== id)
        : [
            ...base,
            {
              key,
              id,
              value,
              label: { letter: "Index", cat: "Kategorie", source: "Herkunft" }[key],
            },
          ],
    );
  }
  const filterMenu = (key, label) => (
    <NativeSelect
      aria-label={label}
      value=""
      onChange={(e) => {
        if (e.target.value) toggle(key, e.target.value);
      }}
    >
      <option value="">{label}</option>
      {unique(data, key).map((x) => (
        <option key={x} value={x}>
          {filters.some((f) => f.key === key && f.value === x) ? "✓ " : ""}
          {x}
        </option>
      ))}
    </NativeSelect>
  );
  function suggest(term, old) {
    edit(old?.data || Object.fromEntries(Object.keys(empty).map((k) => [k, term?.[k] || ""])));
    fail("");
    open(auth ? { kind: "edit", term, old } : { kind: "role", next: { kind: "edit", term, old } });
  }
  function send(e) {
    e.preventDefault();
    const values = Object.fromEntries(Object.entries(edited).map(([k, v]) => [k, v.trim()]));
    if (!auth || !values.name || !values.cat || !values.text || !values.source) {
      fail("Bitte alle Pflichtfelder ausfüllen.");
      return;
    }
    const { term, old } = popup;
    const row = {
      id: old?.id || work.length + 1,
      base: old?.base ?? term?.version,
      term: old?.term ?? term?.id,
      data: values,
      state: "Offen",
    };
    setWork([row, ...work.filter((p) => p.id !== row.id)]);
    navigate("Vorschläge");
    say("Der Vorschlag liegt zur Prüfung bereit. Wechseln Sie zur Rolle «Redaktion».");
  }
  function decide(p, state, reason = "") {
    if (!admin || p.state !== "Offen") return;
    try {
      if (state === "Veröffentlicht") update(publication(data, p, role));
      setWork(work.map((w) => (w.id === p.id ? { ...w, state, reason } : w)));
      open(null);
      say(state + " · " + p.data.name);
    } catch (ex) {
      fail(ex.message);
    }
  }
  function mark(t) {
    star(stars.includes(t.id) ? stars.filter((id) => id !== t.id) : [...stars, t.id]);
  }
  const detail = (t) => {
    fail("");
    open({ kind: "term", t });
  };
  const name = (t) => t.abbr || t.name;
  const link = (t) => (
    <Button
      variant="link"
      className="max-w-full whitespace-normal text-left"
      onClick={() => detail(t)}
    >
      {name(t)}
    </Button>
  );
  const tag = (t) => (
    <div className="flex flex-wrap gap-2">
      <Badge variant="info">{t.cat}</Badge>
      <Badge variant="secondary">{t.source}</Badge>
      <Badge variant="outline">V{t.version}</Badge>
    </div>
  );
  const results = (rows) =>
    !rows.length ? (
      <EmptyState
        title={
          page === "Merkliste" && !stars.length ? "Noch keine gemerkten Begriffe" : "Keine Treffer"
        }
        action={
          <Button
            onClick={() => {
              reset();
              navigate("Glossar");
            }}
          >
            Zum ganzen Glossar
          </Button>
        }
      />
    ) : view === "Tabelle" ? (
      <Card>
        <CardContent>
          <Table scrollLabel="Glossar">
            <TableHeader>
              <TableRow>
                <TableHead sort={reverse ? "desc" : "asc"} onSort={() => flip(!reverse)}>
                  Begriff
                </TableHead>
                <TableHead>Bezeichnung</TableHead>
                <TableHead>Kategorie</TableHead>
                <TableHead>Herkunft</TableHead>
                <TableHead>Erklärung</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>{link(t)}</TableCell>
                  <TableCell>{t.name}</TableCell>
                  <TableCell>{t.cat}</TableCell>
                  <TableCell>{t.source}</TableCell>
                  <TableCell>{t.text}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    ) : view === "Balken" ? (
      <Card>
        <CardContent className="divide-y divide-border">
          {rows.map((t) => (
            <div key={t.id} className="grid items-start gap-2 py-3 sm:grid-cols-[1fr_3fr_2fr]">
              {link(t)}
              <div>
                <Text>{t.name}</Text>
                {more && (
                  <Text muted size="small">
                    {t.text}
                  </Text>
                )}
              </div>
              {tag(t)}
            </div>
          ))}
        </CardContent>
      </Card>
    ) : (
      <div className="grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((t) => (
          <Card key={t.id} className="min-w-0 break-words">
            <CardHeader
              title={link(t)}
              description={t.abbr ? t.name : undefined}
              action={<Badge variant="outline">V{t.version}</Badge>}
            />
            <CardContent className="grid flex-1 gap-4">
              <Text>{t.text}</Text>
              <div className="flex flex-wrap items-center gap-2 self-end">
                <Badge variant="info">{t.cat}</Badge>
                <Text size="small" muted>
                  {t.source}
                </Text>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  const t = popup?.t,
    p = popup?.p;
  const formats = [
    { id: "csv", label: "CSV", onExport: () => save(csv(list), "csv") },
    {
      id: "md",
      label: "Markdown",
      onExport: () =>
        save(
          list
            .map(
              (x) =>
                "## " + name(x) + " · " + x.name + "\n\n" + x.text + "\n\nHerkunft: " + x.source,
            )
            .join("\n\n"),
          "md",
        ),
    },
    { id: "json", label: "JSON", onExport: () => save(JSON.stringify(list, null, 2), "json") },
  ];
  return (
    <div className="mx-auto grid max-w-page-wide gap-5 px-4 py-5 sm:px-6">
      <header className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ModuleSymbol name="glossary" size={48} />
            <BrandWordmark suffix="Glossary" className="text-xl" />
            <Badge variant="secondary">Labor</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ToggleGroup
              label="Stil"
              value={style}
              options={options(["Klassisch", "Campus", "Bühne"])}
              onChange={(v) => {
                document.documentElement.dataset.stil = v === "Bühne" ? "buehne" : v.toLowerCase();
                document.documentElement.dataset.symbole = v === "Campus" ? "campus-3d" : "klar";
                changeStyle(v);
              }}
            />
            <Button
              variant="outline"
              onClick={() => {
                document.documentElement.classList.toggle("dark", !dark);
                document.documentElement.style.colorScheme = dark ? "light" : "dark";
                changeDark(!dark);
              }}
            >
              {dark ? "Hell" : "Dunkel"}
            </Button>
            <Button variant="outline" onClick={() => open({ kind: "reset" })}>
              Neu starten
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <nav aria-label="Hauptmenü" className="flex flex-wrap items-center gap-1">
            {[
              "Glossar",
              "Text prüfen",
              ...(auth ? ["Merkliste", "Vorschläge"] : []),
              ...(admin ? ["Administration"] : []),
              "Hilfe",
            ].map((x) => (
              <Button
                key={x}
                variant={page === x ? "default" : "ghost"}
                aria-pressed={page === x}
                onClick={() => navigate(x)}
              >
                {x}
              </Button>
            ))}
          </nav>
          <div className="flex flex-wrap items-center gap-2">
            <Text muted size="small">
              Testrolle
            </Text>
            <ToggleGroup
              label="Testrolle"
              value={role}
              options={options(roles)}
              onChange={(v) => {
                roleSet(v);
                navigate(
                  v === "Redaktion"
                    ? "Administration"
                    : v === "Benutzer" && work.length
                      ? "Vorschläge"
                      : "Glossar",
                );
              }}
            />
          </div>
        </div>
        <Text muted size="small">
          UI 0.17.0 · Lokale Simulation ohne Anmeldung. Nur Beispieldaten verwenden. Beim Neuladen
          werden alle Änderungen verworfen.
        </Text>
      </header>
      <main className="grid min-w-0 gap-4">
        {msg && (
          <Alert announce onDismiss={() => say("")}>
            {msg}
          </Alert>
        )}
        {(page === "Glossar" || page === "Merkliste") && (
          <>
            <PageHeader
              title={page === "Glossar" ? "Begriffe und Abkürzungen" : "Merkliste"}
              description="Das Glossar für Schweizer Volksschulen, Schulgemeinden und Gemeinden."
              actions={<Button onClick={() => suggest()}>Begriff vorschlagen</Button>}
            />
            <Card>
              <CardContent className="grid gap-4">
                <div className="grid gap-3 md:grid-cols-[2fr_1fr_1fr]">
                  <SearchField
                    aria-label="Begriff suchen"
                    placeholder="Begriff oder Abkürzung suchen …"
                    value={q}
                    onValueChange={search}
                  />
                  {filterMenu("cat", "Kategorie")}
                  {filterMenu("source", "Herkunft")}
                </div>
                <AlphabetBar
                  label="Index A–Z"
                  available={visible.map(letter)}
                  letters={[...ALPHABET, "#"]}
                  current={filters.find((x) => x.key === "letter")?.value || null}
                  onSelect={(x) => toggle("letter", x)}
                />
                <FilterChips
                  filters={filters}
                  onClear={() => filter([])}
                  onRemove={(id) => filter(filters.filter((x) => x.id !== id))}
                />
              </CardContent>
            </Card>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Text size="small" role="status">
                {list.length} von {visible.length} Begriffen
              </Text>
              <div className="flex flex-wrap items-center gap-2">
                {(filters.length > 0 || q) && (
                  <Button variant="ghost" onClick={reset}>
                    Zurücksetzen
                  </Button>
                )}
                {view === "Balken" && (
                  <Button variant="outline" aria-pressed={more} onClick={() => expand(!more)}>
                    Mehr Details
                  </Button>
                )}
                <ToggleGroup
                  label="Ansicht"
                  value={view}
                  options={options(["Balken", "Tabelle", "Kacheln"])}
                  onChange={layout}
                />
                {auth ? (
                  <ExportMenu
                    formats={formats.map((x) => ({ ...x, disabled: !list.length }))}
                    scope={list.length + " Begriffe"}
                  />
                ) : (
                  <Button variant="outline" onClick={() => open({ kind: "role" })}>
                    Export
                  </Button>
                )}
              </div>
            </div>
            {results(list)}
          </>
        )}
        {page === "Text prüfen" && (
          <>
            <PageHeader
              title="Text prüfen"
              description="Erkennt ganze Kürzel und Begriffe aus der lokalen Auswahl. Der Text bleibt im Arbeitsspeicher."
            />
            <Card>
              <CardContent className="grid gap-3">
                <Field label="Text">
                  <Textarea rows={5} value={body} onChange={(e) => write(e.target.value)} />
                </Field>
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => write("Die KLP bespricht DaZ und IF mit den SuS.")}>
                    Beispiel einfügen
                  </Button>
                  <Button variant="outline" onClick={() => write("")}>
                    Leeren
                  </Button>
                </div>
              </CardContent>
            </Card>
            <Text role="status">{found.length} erkannte Begriffe</Text>
            {body.trim() && results(found)}
          </>
        )}
        {page === "Administration" && admin && (
          <>
            <PageHeader
              title="Administration"
              description="Redaktion · Simulierte Freigabe"
              actions={<Button onClick={() => navigate("Vorschläge")}>Vorschläge prüfen</Button>}
            />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["Veröffentlicht", data.length, "glossary", "violet"],
                ["Offene Vorschläge", pending.length, "time", "orange"],
                ["Kategorien", unique(data, "cat").length, "codex", "blue"],
                ["Herkünfte", unique(data, "source").length, "ident", "teal"],
              ].map(([label, value, id, tone]) => (
                <Metric
                  key={id}
                  label={label}
                  value={value}
                  symbol={<ModuleSymbol name={id} size={48} />}
                  tone={tone}
                />
              ))}
            </div>
            <Card>
              <CardHeader
                title="Begriffe bearbeiten"
                description="Wählen Sie einen Begriff und öffnen Sie «Korrektur vorschlagen». Jede Änderung durchläuft die Vorschlagsliste."
              />
              <CardContent>
                <Button variant="outline" onClick={() => navigate("Glossar")}>
                  Zum Glossar
                </Button>
              </CardContent>
            </Card>
          </>
        )}
        {page === "Vorschläge" && auth && (
          <>
            <PageHeader
              title={admin ? "Vorschläge prüfen" : "Meine Vorschläge"}
              description="Simulierte Einreichungen dieser Sitzung"
              actions={<Button onClick={() => suggest()}>Begriff vorschlagen</Button>}
            />
            {!own.length && <EmptyState title="Noch keine Vorschläge" />}
            {own.map((row) => (
              <Card key={row.id}>
                <CardHeader
                  title={[row.data.abbr, row.data.name].filter(Boolean).join(" · ")}
                  description={row.data.cat + " · " + row.data.source}
                  action={
                    <Badge variant={row.state === "Veröffentlicht" ? "success" : "info"}>
                      {row.state}
                    </Badge>
                  }
                />
                <CardContent className="grid gap-3">
                  <Text>{row.data.text}</Text>
                  {row.reason && <Alert>{row.reason}</Alert>}
                  {row.state === "Offen" && admin && (
                    <div className="flex flex-wrap gap-2">
                      {["Veröffentlicht", "Rückfrage", "Abgelehnt"].map((state) => (
                        <Button
                          key={state}
                          variant={state === "Veröffentlicht" ? "default" : "outline"}
                          onClick={() => {
                            fail("");
                            open({ kind: "review", p: row, state });
                          }}
                        >
                          {
                            {
                              Veröffentlicht: "Freigeben",
                              Rückfrage: "Rückfrage",
                              Abgelehnt: "Ablehnen",
                            }[state]
                          }
                        </Button>
                      ))}
                    </div>
                  )}
                  {row.state === "Rückfrage" && !admin && (
                    <Button onClick={() => suggest(null, row)}>Überarbeiten</Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </>
        )}
        {page === "Hilfe" && (
          <Card>
            <CardHeader title="Glossary ausprobieren" />
            <CardContent className="grid gap-3">
              <Text>
                Wählen Sie «Benutzer», um eine Korrektur vorzuschlagen oder Begriffe zu merken.
                Unter «Redaktion» können Sie Vorschläge prüfen und veröffentlichen. Wechseln Sie zu
                «Gast», um das Ergebnis zu sehen.
              </Text>
              <Text>
                Die Testrollen ersetzen nur hier die Anmeldung. Konten, Organisationen, E-Mail,
                Schnittstellen und Systemverwaltung gehören zur separaten Serveranwendung. Die
                Fassung im Labor greift auf keinen Server zu.
              </Text>
              <Text>
                Die 42 Kurztexte sind eine bearbeitete Auswahl aus EduKSX-Glossary (CC BY 4.0). Sie
                dienen der Gestaltung und sind keine amtlichen Auskünfte.
              </Text>
            </CardContent>
          </Card>
        )}
      </main>
      <footer>
        <Text size="small" muted>
          EduKSX-Glossary · Designlabor · Beispiele nach EduKSX-Glossary, CC BY 4.0 · Kurztexte
          bearbeitet
        </Text>
      </footer>
      <Dialog
        open={!!popup}
        onOpenChange={(v) => {
          if (!v) open(null);
        }}
        size="lg"
        title={
          t
            ? t.name
            : popup?.kind === "reset"
              ? "Labor neu starten?"
              : popup?.kind === "role"
                ? "Testrolle wählen"
                : p
                  ? p.data.name
                  : popup?.term
                    ? "Korrektur vorschlagen"
                    : "Begriff vorschlagen"
        }
      >
        {popup?.kind === "reset" && (
          <>
            <Text>Alle lokalen Änderungen gehen verloren.</Text>
            <Button onClick={() => location.reload()}>Verwerfen und neu starten</Button>
          </>
        )}
        {popup?.kind === "role" && (
          <>
            <Text>Diese Funktion steht ab der Testrolle «Benutzer» zur Verfügung.</Text>
            <Button
              onClick={() => {
                roleSet("Benutzer");
                open(popup.next || null);
              }}
            >
              Als Benutzer fortfahren
            </Button>
          </>
        )}
        {t && (
          <div className="grid gap-4">
            {tag(t)}
            <Heading level={3}>{t.abbr || t.name}</Heading>
            <Text>{t.text}</Text>
            {t.notice && <Alert>{t.notice}</Alert>}
            {t.history.map((old) => (
              <div key={old.version}>
                <Heading level={3}>
                  Version {old.version} · {old.name}
                </Heading>
                <Text>{old.text}</Text>
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => (auth ? suggest(t) : open({ kind: "role" }))}>
                Korrektur vorschlagen
              </Button>
              {auth && (
                <Button variant="outline" onClick={() => mark(t)}>
                  {stars.includes(t.id) ? "Von Merkliste entfernen" : "Merken"}
                </Button>
              )}
            </div>
          </div>
        )}
        {popup?.kind === "edit" && (
          <form className="grid gap-3" onSubmit={send}>
            {Object.entries(fields).map(([key, label]) => {
              const Control = key === "text" ? Textarea : Input;
              return (
                <Field key={key} label={label} required={key !== "abbr"}>
                  <Control
                    maxLength={key === "text" ? 2000 : 100}
                    value={edited[key]}
                    onChange={(e) => edit({ ...edited, [key]: e.target.value })}
                  />
                </Field>
              );
            })}
            {error && <Alert variant="destructive">{error}</Alert>}
            <Button type="submit">Einreichen</Button>
          </form>
        )}
        {p && (
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const val = String(new FormData(e.currentTarget).get("reason") || "").trim();
              if (popup.state !== "Veröffentlicht" && !val) {
                fail("Bitte eine Nachricht eingeben.");
                return;
              }
              decide(p, popup.state, val);
            }}
          >
            {p.term && <Text muted>Bisher · {data.find((x) => x.id === p.term)?.text}</Text>}
            <Text>{p.data.text}</Text>
            {popup.state !== "Veröffentlicht" && (
              <Field label="Nachricht" required>
                <Textarea name="reason" />
              </Field>
            )}
            {error && <Alert variant="destructive">{error}</Alert>}
            <Button type="submit">
              {popup.state === "Veröffentlicht"
                ? "Jetzt veröffentlichen"
                : popup.state === "Rückfrage"
                  ? "Rückfrage senden"
                  : "Ablehnung bestätigen"}
            </Button>
          </form>
        )}
      </Dialog>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
