/* Angebotsanfrage für alle Rechner: funktionale Beschreibung, die der Nutzer selbst an Fachbetriebe schickt.
   Einbinden:  <script src="../anfrage.js?v=1"></script>
   Anfrage.zeige(element, {
     titel, projekt: { plz, ort },
     gewerke: [{ id, name,
       abschnitte: [{ titel, punkte: ["Satz", …], tabelle: { kopf: […], zeilen: [[…]] } }],
       fragen:  [{ id, frage, wahl: ["…", …] }]          freiwillig; die Antwort steht in der Anfrage
       preise:  [{ pos, menge, einheit }],               Preistabelle, die der Fachbetrieb ausfüllt
       kurz:    ["Satz", …] }],                          freiwillig; Eckdaten für den kurzen E-Mail-Text
     hinweis: ["Satz", …] })
   Alles ist reiner Text, der Baustein maskiert selbst. Ein neuer Aufruf ersetzt den Inhalt und behält Eingaben und das gewählte Gewerk.
   Nichts verlässt das Gerät: Verschickt wird nur, was der Nutzer selbst verschickt. Kontaktdaten werden nicht gespeichert. */
(function () {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
  const CSS = `.af{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;min-width:0}.af p{margin:0;max-width:78ch}.af-g{display:flex;flex-wrap:wrap;gap:8px}
.af button{font:600 15px/1.2 var(--body,inherit);min-height:44px;padding:9px 16px;border:1px solid var(--line);border-radius:6px;background:var(--field,var(--panel));color:var(--fg);cursor:pointer}
.af button:hover{border-color:var(--acc)}.af button[aria-pressed=true],.af button.haupt{background:var(--acc);border-color:var(--acc);color:#fff}.af button:focus-visible,.af :is(input,select,textarea):focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.af-ein{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr));gap:10px 14px}.af-ein label{display:grid;gap:4px;font-size:14.5px;color:var(--muted)}.af-ein .breit{grid-column:1/-1}
.af :is(input,select,textarea){font:500 16px/1.35 var(--body,inherit);width:100%;min-height:44px;padding:8px 10px;border:1px solid var(--line);border-radius:6px;background:var(--field,var(--panel));color:var(--fg);box-sizing:border-box}.af textarea{min-height:76px;resize:vertical}
.af-tx{background:#fff;color:#1f2419;border:1px solid #d5dbc3;border-radius:6px;padding:24px 28px;max-height:560px;overflow:auto;font:400 15px/1.5 "Barlow",system-ui,sans-serif}
.af-blatt h2{font:600 22px/1.2 "Barlow",sans-serif;color:#36452a;margin:0 0 6px}.af-blatt h3{display:block;font:600 16.5px/1.3 "Barlow",sans-serif;color:#36452a;margin:18px 0 5px;break-after:avoid}.af-blatt p{margin:0 0 4px;max-width:none}.af-blatt ul{margin:0;padding-left:1.2em}.af-blatt li{margin:0 0 3px}
.af-blatt table{border-collapse:collapse;width:100%;margin:6px 0 4px;font-size:14px}.af-blatt :is(th,td){border:1px solid #c3cab0;padding:6px 8px;text-align:left!important;vertical-align:top;color:#1f2419!important;white-space:normal!important;text-transform:none;letter-spacing:0;background:none}.af-blatt th{font-weight:600;background:#f0f2e7}.af-blatt tr{break-inside:avoid}.af-scr{overflow-x:auto}
.af-pr th:nth-child(1){width:40%}.af-pr th:nth-child(2){width:16%}.af-pr th:nth-child(3){width:26%}.af-hin{margin-top:18px!important;padding-top:8px;border-top:1px solid #d5dbc3;font-size:13.5px;color:#4d5543}.af-meld{min-height:1.5em;font-weight:600}.af-n{font-size:14px;color:var(--muted)}
#af-druck{display:none}@media(max-width:600px){.af-tx{padding:16px 14px}.af-g button{flex:1 1 100%}}
@media print{body.af-an{padding:0!important;margin:0!important;background:#fff!important}body.af-an>*:not(#af-druck){display:none!important}body.af-an #af-druck{display:block!important;color:#1f2419;font:400 10.5pt/1.4 "Barlow",system-ui,sans-serif}}`;
  const KON = [["name", "Dein Name", "text", "name"], ["strasse", "Straße und Hausnummer", "text", "street-address"], ["plzort", "PLZ und Ort", "text", "off"], ["tel", "Telefon", "tel", "tel"], ["mail", "Deine E-Mail", "email", "email"]];
  const PREISKOPF = ["Position", "Menge", "Hersteller und Typ", "Preis in €"];
  const ST = new WeakMap(); let nr = 0;

  const gew = s => s.daten.gewerke.find(g => g.id === s.wahl) || s.daten.gewerke[0];
  const fid = (g, f) => g.id + "/" + f.id;
  // Die Anfrage als Liste von Bausteinen; daraus entstehen Ansicht, Druck und Text, damit alle drei gleich sind
  function teile(s) {
    const g = gew(s), k = s.kontakt, d = s.daten, T = [], frist = s.frist ? s.frist.split("-").reverse().join(".") : "";
    T.push(["h2", `${d.titel || "Angebotsanfrage"}: ${g.name}`]);
    T.push(["p", "Guten Tag,"], ["p", `bitte machen Sie mir ein Angebot für die folgende Leistung.${frist ? ` Ich bitte um Antwort bis ${frist}.` : ""}`]);
    const ab = g.abschnitte.map(a => ({ ...a, punkte: [...(a.punkte || [])] }));
    if (ab[0]) { const ort = k.plzort || [d.projekt?.plz, d.projekt?.ort].filter(Boolean).join(" "), adr = [k.strasse, ort].filter(Boolean).join(", "); if (adr) ab[0].punkte.unshift("Ort: " + adr); }
    const ant = (g.fragen || []).filter(f => s.antwort[fid(g, f)]).map(f => `${f.frage} ${s.antwort[fid(g, f)]}`); if (ant.length) (ab[1] || ab[0]).punkte.push(...ant);
    ab.forEach((a, i) => { T.push(["h3", `${i + 1} ${a.titel}`]); if (a.punkte.length) T.push(["ul", a.punkte]); if (a.tabelle) T.push(["tab", a.tabelle.kopf, a.tabelle.zeilen]); });
    let n = ab.length;
    if (s.wunsch.trim()) T.push(["h3", `${++n} Eigene Wünsche`], ...s.wunsch.trim().split(/\n+/).map(x => ["p", x]));
    if (g.preise?.length) T.push(["h3", `${++n} Preise`], ["p", "Bitte füllen Sie diese Tabelle aus, damit ich Angebote vergleichen kann."],
      ["tab", PREISKOPF, [...g.preise.map((p, i) => [`${i + 1}. ${p.pos}`, [p.menge, p.einheit].filter(x => x != null && x !== "").join(" "), "", ""]), ["Gesamtpreis", "", "", ""]]]);
    if (d.hinweis?.length) T.push(["hin", d.hinweis.join(" ")]);
    T.push(["p", "Mit freundlichen Grüßen"]);
    const von = [k.name, k.tel && "Telefon " + k.tel, k.mail].filter(Boolean); T.push(["p", von.length ? von.join(", ") : "(Name, Telefon, E-Mail)"]);
    return T;
  }
  const html = T => T.map(([a, x, z]) => a === "ul" ? `<ul>${x.map(p => `<li>${esc(p)}</li>`).join("")}</ul>` : a === "hin" ? `<p class="af-hin">${esc(x)}</p>`
    : a === "tab" ? `<div class="af-scr"><table${x === PREISKOPF ? ' class="af-pr"' : ""}><thead><tr>${x.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${z.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : `<${a}>${esc(x)}</${a}>`).join("");
  const text = T => T.map(([a, x, z]) => a === "h2" ? x + "\n" : a === "h3" ? "\n" + x : a === "ul" ? x.map(p => "- " + p).join("\n") : a === "hin" ? "\n" + x + "\n"
    : a === "tab" ? z.map(r => "- " + r.map((c, i) => i === 0 ? c : c ? `${x[i]}: ${c}` : x.at(-1) === "Preis in €" && !(i === 2 && r[0] === "Gesamtpreis") && i > 1 ? `${x[i]}: ________` : "").filter(Boolean).join("; ")).join("\n") : x).join("\n").trim();
  async function kopiere(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {
      const a = document.createElement("textarea"); a.value = t; a.style.cssText = "position:fixed;opacity:0"; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (x) {} a.remove(); return ok; }
  }

  function bau(el, s) {
    const id = "af" + (++nr);
    el.innerHTML = `<div class="af"><div class="af-g af-wahl" role="group" aria-label="Gewerk wählen"></div><div class="af-ein af-fr"></div>
<p class="af-n">Deine Kontaktdaten kannst du auch leer lassen und später eintragen. Sie bleiben auf diesem Gerät und werden nicht gespeichert.</p>
<div class="af-ein">${KON.map(([k, n, t, ac]) => `<label for="${id}${k}">${n}<input id="${id}${k}" data-k="${k}" type="${t}" autocomplete="${ac}"></label>`).join("")}<label for="${id}frist">Antwort bis<input id="${id}frist" class="af-frist" type="date"></label>
<label class="breit" for="${id}w">Eigene Wünsche und Besonderheiten<textarea id="${id}w" class="af-w"></textarea></label></div>
<div class="af-tx" tabindex="0" role="region" aria-label="Vorschau der Anfrage"><div class="af-blatt"></div></div>
<div class="af-g"><button type="button" class="haupt" data-a="kopie">Text kopieren</button><button type="button" data-a="mail">E-Mail öffnen</button><button type="button" data-a="druck">Drucken oder als PDF sichern</button></div><p class="af-meld" role="status"></p></div>`;
    const q = x => el.querySelector(x), meld = t => { q(".af-meld").textContent = t; };
    el.querySelectorAll("[data-k]").forEach(i => i.addEventListener("input", () => { s.kontakt[i.dataset.k] = i.value.trim(); blatt(); }));
    q(".af-frist").addEventListener("input", e => { s.frist = e.target.value; blatt(); });
    q(".af-w").addEventListener("input", e => { s.wunsch = e.target.value; blatt(); });
    const blatt = s.blatt = () => { q(".af-blatt").innerHTML = html(teile(s)); meld(""); };
    s.kopf = () => {
      const G = s.daten.gewerke, g = gew(s); q(".af-wahl").hidden = G.length < 2;
      q(".af-wahl").innerHTML = G.map(x => `<button type="button" data-g="${esc(x.id)}" aria-pressed="${x === g}">${esc(x.name)}</button>`).join("");
      q(".af-wahl").querySelectorAll("button").forEach((b, i) => b.onclick = () => { s.wahl = G[i].id; s.kopf(); blatt(); q(".af-wahl").children[i].focus(); });
      const F = g.fragen || []; q(".af-fr").hidden = !F.length;
      q(".af-fr").innerHTML = F.map((f, i) => `<label for="${id}f${i}">${esc(f.frage)}<select id="${id}f${i}"><option value="">keine Angabe</option>${f.wahl.map(w => `<option${s.antwort[fid(g, f)] === w ? " selected" : ""}>${esc(w)}</option>`).join("")}</select></label>`).join("");
      q(".af-fr").querySelectorAll("select").forEach((x, i) => x.onchange = () => { s.antwort[fid(g, F[i])] = x.value; blatt(); });
    };
    q("[data-a=kopie]").onclick = async () => meld(await kopiere(text(teile(s))) ? "Kopiert. Du kannst den Text jetzt in eine E-Mail oder ein Kontaktformular einfügen." : "Kopieren ging nicht. Markiere den Text in der Vorschau und kopiere ihn von Hand.");
    q("[data-a=mail]").onclick = async () => {
      const g = gew(s), d = s.daten, ok = await kopiere(text(teile(s))), ort = s.kontakt.plzort || [d.projekt?.plz, d.projekt?.ort].filter(Boolean).join(" ");
      const body = ["Guten Tag,", "", "bitte machen Sie mir ein Angebot.", ...(g.kurz || []).map(x => "- " + x), "", "Die vollständige Beschreibung:", ok ? "(Hier den kopierten Text einfügen oder die PDF-Datei anhängen und diese Zeile löschen.)" : "(Hier die Beschreibung einfügen oder die PDF-Datei anhängen und diese Zeile löschen.)", "", "Mit freundlichen Grüßen", s.kontakt.name || ""].join("\r\n");
      meld(ok ? "Dein E-Mail-Programm öffnet sich mit einem kurzen Text. Die ganze Beschreibung ist kopiert: Füge sie dort ein." : "Dein E-Mail-Programm öffnet sich mit einem kurzen Text. Hänge die Beschreibung als PDF an.");
      const a = document.createElement("a"); a.href = `mailto:?subject=${encodeURIComponent(`Angebotsanfrage ${g.name}${ort ? ", " + ort : ""}`)}&body=${encodeURIComponent(body)}`; a.click();
    };
    q("[data-a=druck]").onclick = () => {
      document.getElementById("af-druck")?.remove(); const b = document.createElement("div"); b.id = "af-druck"; b.className = "af-blatt"; b.innerHTML = html(teile(s)); document.body.append(b); document.body.classList.add("af-an");
      const t = document.title; document.title = "Angebotsanfrage " + gew(s).name;
      addEventListener("afterprint", () => { document.body.classList.remove("af-an"); b.remove(); document.title = t; }, { once: true }); print();
    };
  }
  window.Anfrage = {
    zeige(el, daten) {
      if (!el || !daten?.gewerke?.length) return;
      if (!document.getElementById("af-css")) { const c = document.createElement("style"); c.id = "af-css"; c.textContent = CSS; document.head.append(c); }
      let s = ST.get(el); const neu = !s; if (neu) ST.set(el, s = { kontakt: {}, antwort: {}, wunsch: "", frist: "", wahl: daten.gewerke[0].id });
      s.daten = daten; if (neu) bau(el, s);
      // Auswahl nur neu bauen, wenn sie sich geändert hat, sonst verliert ein offenes Feld den Fokus
      const form = JSON.stringify(daten.gewerke.map(g => [g.id, g.name, g.fragen])); if (form !== s.form) { s.form = form; s.kopf(); }
      s.blatt();
    },
    text: el => { const s = ST.get(el); return s ? text(teile(s)) : ""; }
  };
})();
