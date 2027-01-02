/* Stromtarife vergleichen: Festpreise und dynamische Tarife in einer Liste, der günstigste steht oben. Die Auswahl gilt für alle Rechner.
   Dazu aktuelle Börsenpreise vom eigenen Server (tarife/boerse.php).
   Einbinden nach wirtschaft-tafel.js (nutzt dessen Fenster-Stil) und haus-daten.js:  <script src="../tarife.js?v=2"></script>

   Die Auswahl liegt in HausDaten unter „tarif“: { art: "fest" | "dyn", anbieter, tarif, ap (€/kWh brutto), grund (€/Monat brutto), ct (Aufschlag ct/kWh brutto, nur dyn), quelle, stand }.
   Bei „dyn“ ist ap der Durchschnittspreis, für Rechner ohne Stundenrechnung.

   Einfache Rechner:   const Z = Tarife.zeile(element, {
       kwh:   () => 1500,          Stromverbrauch im Jahr, danach wird sortiert
       was:   "E-Auto",            wofür dieser Verbrauch ist; der Haushalt kommt dann dazu. Weglassen, wenn kwh schon der Haushalt ist
       feld:  "eHaus",             Name im Link; steht er dort, geht er vor
       setze: t => { … },          Tarif übernehmen und neu rechnen (beim Laden und bei jeder Wahl)
       preis: () => V.eHaus,       gerade eingestellter Preis in €/kWh; weicht er ab, gilt die Wahl hier nicht mehr
       vorgabe: () => { … } });    zurück zum Durchschnittspreis
   Z.kopf() nach jeder Rechnung aufrufen, Z.oeffne() öffnet das Fenster.

   Energie-Rechner:    Tarife.an(element, { kosten: t => €, passt: t => bool, aktiv: t => bool, ohne: () => Text, setze, vorgabe, anlage: () => "Mit PV", mittel: () => €/kWh,
       stand, jahre, vergleich, schluessel, tarif, boerse: (p, info) => …, preis: () => ({ netz, abg, mw, fest }) })

   Von Hand geänderter Preis: eigen: v => [{ art: "fest", ap, grund }, { art: "dyn", ct, grund }] liest die Preise aus den Werten v (grund darf fehlen), std: Werte der Vorgabe,
   art: () => "fest" | "dyn" der gerade benutzte Tarif. Ändert der Nutzer einen davon, gilt er als „Eigener Preis“ in allen Rechnern.
   Rechner für die Wärmepumpe stattdessen: wp: { hol: () => €/kWh oder null, std: €/kWh, frei: () => bool (alles auf Vorgabe), setze: x => { … } }, Schlüssel „wpStrom“ für den eigenen Zähler.

   FEST und ANBIETER nur hier aktualisieren, mindestens zweimal im Jahr. Alle dynamischen Anbieter geben denselben Börsenpreis weiter. */
(function () {
  const BI = { q: "biallo.de, Vergleich", u: "https://www.biallo.de/_Resources/Persistent/5/c/b/8/5cb89b60a22a576f7f65887e13c35cb38eab6eb6/2026-11-%20flexible%20Stromtarife-und-smart-meter.pdf", stand: "März 2026" }, FF = { q: "fluxfuchs.de, Tarifübersicht", u: "https://fluxfuchs.de/tarifuebersicht/", stand: "Januar 2027" };
  const ANBIETER = [
    { n: "Tibber", t: "Dynamischer Tarif", ct: 2.49, grund: 5.99, web: "https://tibber.com/de", q: "Tibber", u: "https://support.tibber.com/de/articles/12310314-grund-und-arbeitspreis-bei-tibber", stand: "30.12.2026" },
    { n: "LichtBlick", t: "ÖkoStrom Dynamic", ct: 0.87, grund: 5.99, web: "https://www.lichtblick.de/", ...BI },
    { n: "naturstrom", t: "naturstrom smart", ct: 1.19, grund: 5.95, web: "https://www.naturstrom.de/privatkunden/oekostrom/naturstrom-smart", ...BI },
    { n: "Ostrom", t: "SimplyDynamic", ct: 1.26, grund: 6.00, web: "https://www.ostrom.de/", ...BI },
    { n: "Octopus Energy", t: "dynamicOctopus", ct: 1.79, grund: 3.90, web: "https://octopusenergy.de/dynamic-octopus", ...BI },
    { n: "Rabot Energy", t: "rabot.dynamic", ct: 1.79, grund: 4.99, web: "https://www.rabot.energy/dynamischer-stromtarif/", q: "Rabot Energy, 1,5 ct netto", u: "https://www.rabot.energy/fragen-antworten/", stand: "Dezember 2026" },
    { n: "EnBW", t: "Strom dynamisch", ct: 2.15, grund: 5.99, web: "https://www.enbw.com/", ...FF },
    { n: "Entega", t: "Ökostrom dynamisch", ct: 2.39, grund: 4.99, web: "https://www.entega.de/", ...BI },
    { n: "Vattenfall", t: "ÖkoStrom Dynamik", ct: 2.44, grund: 9.00, web: "https://www.vattenfall.de/stromtarife/dynamischer-stromtarif", wort: "12 Monate Laufzeit", ...FF }
  ];
  // Festpreise ohne Bonus: Arbeitspreis in ct je kWh und Grundpreis in € im Monat, brutto. Mittel über alle Postleitzahlen, in denen es den Tarif gibt.
  const SV = { q: "stromvermittlung.de, Mittel der Postleitzahlen", u: "https://www.stromvermittlung.de/stromanbieter/guenstige-stromanbieter", stand: "1.1.2027" }, SVA = "https://www.stromvermittlung.de/stromanbieter/";
  const FEST = [
    { n: "MONTANA", t: "ÖkoStrom Basic, 24 Monate", ap: 29.99, grund: 14.78, ...SV }, { n: "NEW Energie", t: "NEWstrom easy 24", ap: 30.01, grund: 13.33, ...SV }, { n: "Volkswagen Naturstrom", t: "Classic24", ap: 29.63, grund: 15.09, ...SV },
    { n: "RHEINPOWER", t: "MeinStrom 12", ap: 31.69, grund: 10.13, ...SV }, { n: "KlickEnergie", t: "KlickStrom24 plus", ap: 30.50, grund: 14.33, ...SV }, { n: "Stadtwerke Flensburg", t: "Flensburg eXtra", ap: 30.77, grund: 14.29, ...SV },
    { n: "Ostrom", t: "SimplyFair Plus, monatlich kündbar", ap: 32.68, grund: 15.43, ...SV, wort: "Grundpreis aus den Jahreskosten berechnet" },
    // Nur Preise für zwölf Großstädte veröffentlicht: Arbeitspreis um 1,0 ct gesenkt (so viel liegen die Städte beim Anbieter MONTANA über dem Mittel aller Postleitzahlen), Grundpreis aus den Jahreskosten berechnet
    { n: "Vattenfall", t: "ÖkoStrom24 Standard", ap: 33.36, grund: 14.20, q: "stromvermittlung.de, zwölf Großstädte", u: SVA + "vattenfall", stand: "1.1.2027", wort: "umgerechnet" },
    { n: "Octopus Energy", t: "OctopusSelect+ Secure 12", ap: 33.60, grund: 13.70, q: "stromvermittlung.de, zwölf Großstädte", u: SVA + "octopus-energy", stand: "1.1.2027", wort: "umgerechnet" },
    { n: "E.ON", t: "ÖkoStrom Extra 24", ap: 34.40, grund: 14.30, q: "stromvermittlung.de, zwölf Großstädte", u: SVA + "eon", stand: "1.1.2027", wort: "umgerechnet" },
    { n: "Grundversorgung", t: "Durchschnitt beim Anbieter vor Ort", ap: 35.50, grund: 14.30, q: "stromauskunft.de, 40,40 ct bei 3.500 kWh", u: "https://www.stromauskunft.de/strompreise/", stand: "1.1.2027", wort: "Aufteilung geschätzt" }
  ];
  // Zu jedem dynamischen Tarif kommen Grundpreis des Netzes (Syna 2027, 112,93 €) und intelligentes Messsystem (40 €) dazu, brutto im Jahr; beim Festpreis steckt beides im Grundpreis
  const NETZ = { jahr: 152.93, netz: 112.93, zaehler: 40, netzQ: ["Syna, vorläufiges Preisblatt 2027", "https://www.syna.de/content/dam/syna-de/dokumente/netz/netzentgelte-strom/vorlaeufige-preisblaetter-strom-2027_-syna-gmbh.pdf"], zaehlerQ: ["Verbraucherzentrale Niedersachsen", "https://www.verbraucherzentrale-niedersachsen.de/wissen/energie/preise-tarife-anbieterwechsel/smart-meter-preisobergrenzen-gestiegen-120196"] };
  // Durchschnittspreis eines dynamischen Tarifs für Rechner, die nicht stundenweise rechnen: Börsenmittel 2025, Netz und Abgaben netto in ct je kWh
  const MITTEL = { boerse: 8.93, netz: 9.01, abg: 6.6, mw: 1.19 };
  const fmt = (x, d = 0) => (Math.round(x * 10 ** d) / 10 ** d || 0).toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d }).replace("-", "−"), esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
  const PFAD = new URL("tarife/", document.currentScript.src).href, STD = 3600e3, TAG = 24 * STD;
  let LIVE = null;
  /* Preise der letzten zwölf Monate auf das Rechenjahr legen: 365 Tage ab 1. Januar, Tag 0 ist ein Montag.
     Jeder Rechentag bekommt einen echten Tag mit gleichem Wochentag und fast gleichem Datum (höchstens drei Tage daneben, am Rand des Zeitraums höchstens sieben). */
  function rechenjahr(von, p) {
    const t0 = von + STD, d0 = Math.ceil(t0 / TAG), tage = Math.floor((t0 + p.length * STD) / TAG) - d0, start = (d0 * TAG - t0) / STD, aus = new Array(8760);   // MEZ = UTC + 1
    if (tage < 365) throw new Error("zu wenige Tage");
    for (let d = 0; d < 365; d++) {
      let best = -1, bw = 1e9;
      for (let k = tage - 365; k < tage; k++) { const D = d0 + k, x = new Date(D * TAG); if ((D + 3) % 7 !== d % 7) continue;   // 1.1.1970 war ein Donnerstag
        let w = Math.abs(Math.round((Date.UTC(2023, x.getUTCMonth(), Math.min(x.getUTCDate(), x.getUTCMonth() === 1 ? 28 : 31)) - Date.UTC(2023, 0, 1)) / TAG) - d); w = Math.min(w, 365 - w); if (w < bw) { bw = w; best = k; } }
      for (let h = 0; h < 24; h++) aus[d * 24 + h] = p[start + best * 24 + h];
    }
    return aus;
  }
  async function holen() {
    const c = new AbortController(), z = setTimeout(() => c.abort(), 60000);
    try { const r = await fetch(PFAD + "boerse.php", { signal: c.signal, credentials: "omit" }), j = await r.json(); if (!j.ok || !Array.isArray(j.p) || j.p.some(x => typeof x !== "number")) throw new Error(j.text || "Abruf fehlgeschlagen"); return LIVE = j; } finally { clearTimeout(z); }
  }
  const datum = ms => new Date(ms).toLocaleDateString("de-DE", { timeZone: "Europe/Berlin", day: "numeric", month: "long", year: "numeric" });
  // Preis heute und morgen, brutto mit allem
  function bild(tag, pr, a, W) {
    const H = 250, l = 48, r = 8, o = 16, u = 40, P = tag.map(([t, p]) => ({ t, x: (p / 1000 + pr.netz + pr.abg) * pr.mw * 100 + a.ct })), fest = pr.fest * 100, hi = Math.ceil(Math.max(fest, ...P.map(q => q.x)) / 10) * 10, lo = Math.min(0, Math.floor(Math.min(...P.map(q => q.x)) / 10) * 10), b = (W - l - r) / P.length, y = x => o + (hi - x) / (hi - lo) * (H - o - u), st = hi - lo > 60 ? 20 : 10;
    const std = t => +new Date(t).toLocaleTimeString("de-DE", { timeZone: "Europe/Berlin", hour: "2-digit", hour12: false }).slice(0, 2), jetzt = Date.now(); let h = "";
    for (let g = lo; g <= hi; g += st) h += `<line x1="${l}" x2="${W - r}" y1="${y(g)}" y2="${y(g)}" stroke="var(--line)"/><text x="${l - 6}" y="${y(g) + 4}" text-anchor="end">${fmt(g)} ct</text>`;
    P.forEach((q, i) => { const s = std(q.t), nun = q.t <= jetzt && jetzt < q.t + STD; h += `<rect x="${(l + i * b + .7).toFixed(1)}" y="${Math.min(y(q.x), y(0)).toFixed(1)}" width="${(b - 1.4).toFixed(1)}" height="${Math.abs(y(q.x) - y(0)).toFixed(1)}" fill="var(${nun ? "--wt2" : "--wt1"})"><title>${s} bis ${s + 1} Uhr: ${fmt(q.x, 1)} ct</title></rect>`;
      if (s % (P.length > 30 && W < 600 ? 12 : 6) === 0) h += `<text x="${(l + i * b).toFixed(1)}" y="${H - 22}" text-anchor="middle">${s}</text>`; if (s === 12) h += `<text x="${(l + i * b).toFixed(1)}" y="${H - 5}" text-anchor="middle">${new Date(q.t).toLocaleDateString("de-DE", { timeZone: "Europe/Berlin", weekday: "long", day: "numeric", month: "numeric" })}</text>`; });
    h += `<line x1="${l}" x2="${W - r}" y1="${y(fest)}" y2="${y(fest)}" stroke="var(--fg)" stroke-width="1.6" stroke-dasharray="6 4"/><text x="${W - r}" y="${y(fest) - 5}" text-anchor="end" class="wt-ob">Festpreis ${fmt(fest, 1)} ct</text>`;
    const min = P.reduce((m, q) => q.x < m.x ? q : m), max = P.reduce((m, q) => q.x > m.x ? q : m), wann = q => `${new Date(q.t).toLocaleDateString("de-DE", { timeZone: "Europe/Berlin", weekday: "long" })} um ${std(q.t)} Uhr`;
    return `<svg class="wt-kurve" viewBox="0 0 ${W} ${H}" role="img" aria-label="Strompreis je Stunde bei ${esc(a.n)}, von ${fmt(min.x, 1)} bis ${fmt(max.x, 1)} Cent">${h}</svg><p class="wt-n">Preis je kWh mit Netzentgelt, Abgaben und Mehrwertsteuer bei ${esc(a.n)}. Am billigsten ${wann(min)} mit ${fmt(min.x, 1)} ct, am teuersten ${wann(max)} mit ${fmt(max.x, 1)} ct.${P.some(q => q.t <= jetzt && jetzt < q.t + STD) ? " Die Stunde jetzt ist orange." : ""}${P.length < 30 ? " Die Preise für morgen gibt es ab etwa 14 Uhr." : ""}</p>`;
  }
  const HD = () => window.HausDaten || { hol() {}, setze() {}, ab() {} }, zahlOk = (x, a, b) => typeof x === "number" && x >= a && x <= b;
  const gut = t => t && ["fest", "dyn"].includes(t.art) && zahlOk(t.ap, .03, 1.5) && zahlOk(t.grund, 0, 100) && (t.art === "fest" || zahlOk(t.ct, -5, 30)) ? t : null, hol = () => gut(HD().hol("tarif"));
  const mittel = ct => ((MITTEL.boerse + MITTEL.netz + MITTEL.abg) * MITTEL.mw + ct) / 100, rund = x => Math.round(x * 1e5) / 1e5;
  const LISTE = m => [...FEST.map(a => ({ a, t: { art: "fest", anbieter: a.n, tarif: a.t, ap: rund(a.ap / 100), grund: a.grund, quelle: a.q, stand: a.stand } })), ...ANBIETER.map(a => ({ a, t: { art: "dyn", anbieter: a.n, tarif: a.t, ap: rund(m(a.ct)), grund: a.grund, ct: a.ct, quelle: a.q, stand: a.stand } }))];
  const gleich = (x, y) => !!x && !!y && x.art === y.art && x.anbieter === y.anbieter && x.tarif === y.tarif && Math.abs(x.grund - y.grund) < .006 && Math.abs(x.art === "dyn" ? x.ct - y.ct : (x.ap - y.ap) * 100) < .006;
  const EIGEN = "Eigener Preis", GRUND = 14.3, wpHol = () => { const x = HD().hol("wpStrom"); return zahlOk(x, .03, 1.5) ? x : null; };
  const wortlaut = t => t.anbieter === EIGEN ? `deinem Preis von ${t.art === "dyn" ? `im Mittel ${fmt(t.ap * 100, 1)}` : fmt(t.ap * 100, 2)} ct je kWh, er gilt in allen Rechnern` : `${esc(t.anbieter)}${t.art === "dyn" ? `, dynamisch, im Mittel ${fmt(t.ap * 100, 1)} ct je kWh` : `, ${fmt(t.ap * 100, 2)} ct je kWh`}`;
  let GEWAEHLT = () => null;
  function an(el, o) {
    const MERK = new Map(), d = document.createElement("dialog"), B = !!o.jahre; d.className = "wt td"; d.dataset.noinfo = ""; d.setAttribute("aria-label", "Stromtarife vergleichen");
    d.innerHTML = `<div class="wt-kopf"><h2>Stromtarife vergleichen</h2><button type="button" class="wt-zu">Schließen</button></div><div class="wt-in"><p class="wt-faz" data-e aria-live="polite"></p><div class="td-art" role="group" aria-label="Welche Tarife?"><button type="button" data-f="">Alle</button><button type="button" data-f="fest">Festpreis</button><button type="button" data-f="dyn">Dynamisch</button></div><div class="wt-scr" data-t></div>
<form class="td-eigen"><h3>Dein eigener Tarif oder ein Angebot</h3><p>Die Zahlen stehen auf deiner Stromrechnung oder beim Anbieter nach Eingabe deiner Postleitzahl.</p><div><label>Arbeitspreis<span><input type="number" name="ap" inputmode="decimal" step="any" min="5" max="100" required> ct je kWh</span></label><label>Grundpreis<span><input type="number" name="grund" inputmode="decimal" step="any" min="0" max="100" required> € im Monat</span></label><button type="submit" class="wt-k">Damit rechnen</button></div></form>
<h3>Gut zu wissen</h3><p class="wt-n">Festpreise hängen stark vom Ort ab, weil das Netz unterschiedlich viel kostet. Derselbe Tarif von Vattenfall kostet in Köln 30,8 und in Stuttgart 38,9 ct je kWh. Die Liste zeigt deshalb Mittelwerte für Deutschland, ohne Bonus für neue Kunden. Hol dir den genauen Preis beim Anbieter und trag ihn oben ein.</p><p class="wt-n">Ein dynamischer Tarif folgt jede Stunde dem Börsenpreis. Dafür brauchst du ein intelligentes Messsystem (Smart Meter). In den Kosten sind bei diesen Tarifen ${fmt(NETZ.jahr)} € im Jahr für Netzanschluss und Zähler dabei (<a href="${NETZ.netzQ[1]}" target="_blank" rel="noopener">${NETZ.netzQ[0]}</a>, ${fmt(NETZ.netz)} €, und <a href="${NETZ.zaehlerQ[1]}" target="_blank" rel="noopener">${NETZ.zaehlerQ[0]}</a>, ${fmt(NETZ.zaehler)} €). Beim Festpreis stecken sie im Grundpreis.</p><p class="wt-n">Die Liste ist eine Auswahl und keine Empfehlung. Wir verdienen daran nichts.</p>
${B ? `<h3>Börsenpreise für dynamische Tarife</h3><p data-s aria-live="polite"></p><div data-b></div><p class="wt-sicht" data-j></p><h3>Wie viel hängt vom Jahr ab?</h3><p data-v></p><div class="wt-scr" data-y></div><p class="wt-n">Alles im Jahr, mit Anlage und Speicher auf die Laufzeit verteilt. Wähle das Jahr, mit dem der Rechner arbeiten soll. Vorgewählt ist ${o.stand().n}, das mittlere der letzten drei Jahre.</p>` : ""}</div>`;
    document.body.append(d);
    el.innerHTML = `<div class="wt-knopf"><button type="button" aria-haspopup="dialog">Stromtarife vergleichen</button><span></span></div><p class="td-druck"></p>`;
    const q = s => d.querySelector(s), zeile = el.querySelector("span"), F = q("form"); let lade = false, fehler = "", filter = "", P8760 = null, Z = [], setzt = false;
    const m = o.mittel || mittel; let da = false, still = false;
    // Gewählter Tarif, solange Preis und Grundgebühr im Rechner dazu passen; wer sie von Hand ändert, hebt die Wahl auf
    const wahl = () => { const t = hol(); if (o.wp && wpHol() !== null) return null; if (t && !still && !o.passt(t)) { if (da) { da = false; setzt = true; HD().setze({ tarif: null }); setzt = false; } return null; } return t && !still && (!o.aktiv || o.aktiv(t)) ? t : null; };
    const nimm = t => { still = true; try { o.setze(t); } finally { still = false; } da = true; merke(); kopf(); };
    // Von Hand geänderte Preise an die anderen Rechner weitergeben
    let alt = null, altWp = null;
    const merke = () => { if (o.eigen) alt = o.eigen(); if (o.wp) altWp = o.wp.hol(); }, teile = x => { setzt = true; HD().setze(x); setzt = false; }, heute = () => new Date().toLocaleDateString("de-DE");
    const selbst = c => ({ art: c.art, anbieter: EIGEN, tarif: "von Hand eingestellt", ap: rund(c.art === "dyn" ? m(c.ct) : c.ap), grund: c.grund, ...(c.art === "dyn" ? { ct: c.ct } : {}), quelle: "eigene Angabe", stand: heute() });
    const nah = (a, b) => Math.abs((a.ap ?? a.ct / 100) - (b.ap ?? b.ct / 100)) < 1e-5 && Math.abs((a.grund ?? 0) - (b.grund ?? 0)) < .005;
    function hand() {
      if (still || setzt) return;
      if (o.wp) { const x = o.wp.hol(); if (x === null || altWp === null) return; if (Math.abs(x - altWp) < 1e-6) return; altWp = x; const t = hol();
        if (da && t && wpHol() === null) { const n = o.wp.frei() ? null : selbst({ art: "fest", ap: x, grund: t.grund }); if (n && !gut(n)) return; da = !!n; teile({ tarif: n }); }
        else teile({ wpStrom: Math.abs(x - o.wp.std) < 1e-6 && !t ? null : x }); return; }
      if (!o.eigen || !alt) return; const A = o.eigen(), S = o.eigen(o.std), B = alt; alt = A;
      A.forEach((c, i) => { if (nah(c, B[i])) return; const t = hol(); if (t && t.art !== c.art && o.art() !== c.art) return;
        const n = nah(c, S[i]) ? null : selbst({ ...c, grund: c.grund ?? (t && t.art === c.art ? t.grund : GRUND) }); if (n && !gut(n)) return; da = !!n; teile({ tarif: n }); });
    }
    function kopf() { hand(); const t = wahl(), a = t ? `Gerechnet mit ${wortlaut(t)}.` : o.ohne();
      zeile.innerHTML = a + (B && (!t || t.art === "dyn") ? ` Börsenpreise ${esc(o.stand().n)}.` : "") + ((da && hol()) || (o.wp && wpHol() !== null) ? ` <button type="button" class="td-weg">Zurück zum Durchschnitt</button>` : "");
      el.querySelector(".td-druck").textContent = a.startsWith("Gerechnet") ? a.replace("Gerechnet", "Strompreis: gerechnet") : ""; const b = zeile.querySelector("button"); if (b) b.onclick = weg; GEWAEHLT = wahl; if (d.open) tabelle(); }
    function weg() { da = false; teile({ tarif: null, ...(o.wp ? { wpStrom: null } : {}) }); zurueck(); }
    function zurueck() { still = true; try { o.vorgabe(); } finally { still = false; } merke(); kopf(); }
    function waehle(t) { teile({ tarif: t, wpStrom: null }); nimm(t); }
    function tabelle() {
      const w = wahl(); Z = LISTE(m); if (w && !Z.some(z => gleich(z.t, w))) Z.push({ a: { n: w.anbieter, t: w.tarif, eigen: true }, t: w });
      Z.forEach(z => z.k = o.kosten(z.t)); Z.sort((x, y) => x.k - y.k); const S = Z.filter(z => !filter || z.t.art === filter), b = Z[0], f = Z.find(z => z.t.art !== b.t.art), nu = w && Z.find(z => gleich(z.t, w));
      q("[data-e]").innerHTML = `Für dich am günstigsten ist <b>${esc(b.a.n)}</b> mit ${b.t.art === "dyn" ? "einem dynamischen Tarif" : "Festpreis"}: ${fmt(b.k)} € im Jahr.${f ? ` Der beste ${f.t.art === "dyn" ? "dynamische Tarif" : "Festpreis"} kostet ${fmt(f.k - b.k)} € mehr (${esc(f.a.n)}).` : ""}${nu && nu !== b ? ` Dein gewählter Tarif kostet ${fmt(nu.k - b.k)} € mehr.` : ""}`;
      d.querySelectorAll("[data-f]").forEach(x => x.setAttribute("aria-pressed", x.dataset.f === filter));
      q("[data-t]").innerHTML = `<table><thead><tr><th>Anbieter</th><th>Preis je kWh</th><th>Grundpreis im Monat</th><th>${o.anlage ? "Kosten im Jahr" : "Stromkosten im Jahr"}</th><th></th></tr></thead><tbody>${S.map(z => { const { a, t, k } = z, g = gleich(t, w); return `<tr${g ? ' class="td-ist"' : ""}><td>${a.web ? `<a href="${a.web}" target="_blank" rel="noopener">${esc(a.n)}</a>` : `<b>${esc(a.n)}</b>`}<small>${esc(a.t)}${a.wort ? ", " + esc(a.wort) : ""}.${a.u ? ` Quelle: <a href="${a.u}" target="_blank" rel="noopener">${esc(a.q)}</a>, ${esc(a.stand)}` : ""}</small></td><td class="wt-nb" data-l="Preis je kWh">${t.art === "dyn" ? `im Mittel ${fmt(t.ap * 100, 1)} ct<small>Börse plus ${fmt(t.ct, 2)} ct</small>` : fmt(t.ap * 100, 2) + " ct"}</td><td class="wt-nb" data-l="Grundpreis/Monat">${fmt(t.grund, 2)} €${t.art === "dyn" ? `<small>plus Netz und Zähler</small>` : ""}</td><td class="wt-nb" data-l="Kosten im Jahr"><b>${fmt(k)} €</b></td><td><button type="button" class="wt-k" data-a="${Z.indexOf(z)}" aria-pressed="${g}">${g ? "Gewählt" : "Wählen"}</button></td></tr>`; }).join("")}</tbody></table><p class="wt-n">${o.anlage ? `${esc(o.anlage())}, mit Strom, Grundpreis und Anlage, Einspeisevergütung abgezogen, als Mittel über die Laufzeit.` : `Gerechnet für: ${o.worte()}, ohne Solaranlage und ohne Preissteigerung. Beim dynamischen Tarif zählt hier der Durchschnittspreis. Wer Auto, Wärmepumpe oder Speicher in billigen Stunden laufen lässt, zahlt weniger; das rechnet der Energie-Rechner Stunde für Stunde.`}</p>`;
    }
    function zeige() {
      tabelle(); if (!B) return; const s = o.stand(), w = wahl(), a = w && w.art === "dyn" ? { n: w.anbieter, ct: w.ct } : ANBIETER[1];
      q("[data-s]").textContent = lade ? "Die aktuellen Börsenpreise werden abgerufen …" : fehler || (LIVE ? `Aktuelle Börsenpreise abgerufen. Der Rechner nutzt jetzt ${s.live ? "die letzten zwölf Monate" : "das gespeicherte Jahr " + s.n}.` : `Der Rechner nutzt die gespeicherten Börsenpreise ${s.n}. Du kannst die Preise der letzten zwölf Monate und von heute abrufen.`);
      q("[data-b]").innerHTML = LIVE && LIVE.tag && LIVE.tag.length ? bild(LIVE.tag, o.preis(), a, d.clientWidth && d.clientWidth < 620 ? 430 : 940) : "";
      const sl = o.schluessel(), J = JAHRE().map(j => { const k = j.n + sl; if (!MERK.has(k)) { if (MERK.size > 40) MERK.clear(); MERK.set(k, o.vergleich(j)); } return { j, ...MERK.get(k) }; }), besser = J.filter(x => x.dyn < x.fest - 20).length;
      q("[data-v]").textContent = J.length < 2 ? "" : besser === J.length ? `Der Tarif „${o.tarif()}“ ist mit den Preisen jedes dieser Jahre günstiger als der eingestellte Festpreis. Wie viel du sparst, schwankt aber stark.` : besser ? `Nicht in jedem Jahr lohnt sich „${o.tarif()}“. Waren die Börsenpreise hoch, war der Festpreis gleich gut oder besser.` : `Mit deinen Angaben ist „${o.tarif()}“ in keinem dieser Jahre klar günstiger als der Festpreis.`;
      q("[data-y]").innerHTML = `<table><thead><tr><th>Börsenpreise</th><th>Mittel je kWh</th><th>Festpreis</th><th>${esc(o.tarif())}</th><th></th></tr></thead><tbody>${J.map(({ j, fest, dyn }, i) => `<tr${j.n === s.n ? ' class="td-ist"' : ""}><td>${esc(j.live ? "Letzte zwölf Monate" : j.n)}</td><td class="wt-nb" data-l="Mittel je kWh">${fmt(j.p.reduce((a, x) => a + x, 0) / 87600, 1)} ct</td><td class="wt-nb" data-l="Festpreis">${fmt(fest)} €</td><td class="wt-nb" data-l="${esc(o.tarif())}"><b>${fmt(dyn)} €</b></td><td><button type="button" class="wt-k" data-w="${i}" aria-pressed="${j.n === s.n}">${j.n === s.n ? "Gewählt" : "Wählen"}</button></td></tr>`).join("")}</tbody></table>`;
      q("[data-j]").innerHTML = lade ? "" : `<button type="button" class="wt-k" data-n>${LIVE ? "Erneut abrufen" : fehler ? "Noch einmal versuchen" : "Aktuelle Börsenpreise abrufen"}</button>` + `<span class="wt-n">${LIVE ? `Quelle: ${esc(LIVE.quelle)}, Stand ${datum(LIVE.stand * 1000)}` : ""}</span>`;
    }
    const live = () => ({ p: P8760, n: `vom ${datum(LIVE.bis * 1000 - 365 * TAG)} bis ${datum(LIVE.bis * 1000 - STD)}`, q: LIVE.quelle, live: true }), nutze = j => o.boerse(j.p, j), JAHRE = () => [...o.jahre, ...(LIVE && P8760 ? [live()] : [])];
    async function abrufen() { if (lade) return; lade = true; fehler = ""; zeige();
      try { await holen(); P8760 = rechenjahr(LIVE.von * 1000, LIVE.p); nutze(live()); } catch (e) { console.warn(e); LIVE = null; fehler = `Die aktuellen Börsenpreise sind gerade nicht erreichbar. Der Rechner nutzt weiter die gespeicherten Preise ${o.stand().n}.`; }
      lade = false; zeige(); }
    const oeffne = () => { const t = wahl(); F.ap.value = t && t.art === "fest" ? +(t.ap * 100).toFixed(2) : ""; F.grund.value = t && t.art === "fest" ? t.grund : ""; zeige(); d.showModal(); d.scrollTop = 0; };
    el.querySelector("button").addEventListener("click", oeffne);
    F.addEventListener("submit", e => { e.preventDefault(); waehle({ art: "fest", anbieter: "Eigener Tarif", tarif: "deine Angaben", ap: rund(+F.ap.value / 100), grund: +F.grund.value, quelle: "eigene Angabe", stand: new Date().toLocaleDateString("de-DE") }); zeige(); d.scrollTop = 0; });
    d.addEventListener("click", e => { const t = e.target; if (t === d || t.closest(".wt-zu")) return d.close(); if (t.dataset.a) { waehle(Z[+t.dataset.a].t); zeige(); } if ("f" in t.dataset) { filter = t.dataset.f; tabelle(); } if ("n" in t.dataset) abrufen(); if ("w" in t.dataset) { nutze(JAHRE()[+t.dataset.w]); zeige(); } });
    if (!document.getElementById("wt-css") && !document.getElementById("td-basis")) document.head.insertAdjacentHTML("afterbegin", `<style id="td-basis">.wt{width:min(1040px,calc(100vw - 20px));max-width:none;max-height:calc(100dvh - 20px);padding:0;border:1px solid var(--line);border-radius:6px;background:var(--panel);color:var(--fg);font:16px/1.5 var(--body);overflow:auto}.wt::backdrop{background:rgb(20 24 15/.55)}.wt *{box-sizing:border-box}.wt-kopf{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 22px;background:var(--panel);border-bottom:1px solid var(--line)}.wt h2{font-size:23px;line-height:1.2;margin:0}.wt h3{font-size:18px;line-height:1.3;margin:26px 0 6px}.wt p{margin:0 0 10px;max-width:74ch;font-size:16px}.wt-in{padding:16px 22px 26px}.wt .wt-faz{font-size:20px;line-height:1.4}.wt .wt-n{font-size:14px;color:var(--muted)}.wt .wt-zu,.wt .wt-k{font:500 15px/1.2 var(--body);min-height:44px;padding:6px 14px;border:1px solid var(--line);border-radius:4px;background:var(--field);color:var(--fg);cursor:pointer;width:auto}.wt .wt-k{min-height:34px;padding:4px 10px;font-size:14px}.wt .wt-k[aria-pressed=true]{background:var(--hc-gruen);color:#fff}.wt-sicht{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}.wt-sicht .wt-k{min-height:44px}.wt-scr{overflow-x:auto}.wt table{border-collapse:collapse;width:100%;font-size:15px;font-variant-numeric:tabular-nums;margin:0}.wt th,.wt td{padding:7px 8px;border:0;border-bottom:1px solid var(--line);text-align:right;vertical-align:top;background:none;color:var(--fg);font-size:15px}.wt th{font-weight:600;text-transform:none!important;letter-spacing:0!important;font-family:var(--body)}.wt th:first-child,.wt td:first-child{text-align:left;padding-left:0}.wt td small{display:block;color:var(--muted);font-size:14px;line-height:1.35}.wt :focus-visible{outline:3px solid var(--hh);outline-offset:1px}.wt details{border:0;padding:0;margin:12px 0 0;background:none}.wt summary{cursor:pointer;font-weight:600;padding:6px 0;font-size:16px}.wt td.wt-nb{white-space:nowrap}@media(max-width:620px){.wt-kopf{padding:10px 14px}.wt-in{padding:14px 14px 22px}.wt h2{font-size:20px}.wt .wt-faz{font-size:18px}}</style>`);   // Seiten ohne wirtschaft-tafel.js
    if (!document.getElementById("td-css")) document.head.insertAdjacentHTML("beforeend", `<style id="td-css">.td .td-ist td{background:var(--field)}.td th:not(:first-child){white-space:normal}.td table a{color:inherit}.td td small{display:block}.td [data-j]{align-items:center;margin-top:14px}.td-art{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 10px}.td-art button{font:600 14px var(--body);min-height:44px;padding:6px 14px;border:1px solid var(--line);border-radius:6px;background:transparent;color:var(--fg);cursor:pointer}.td-art button[aria-pressed=true]{background:var(--fg);color:var(--bg);border-color:var(--fg)}.wt-knopf .td-weg,.wt-knopf .td-weg:hover{font:inherit!important;border:0!important;background:none!important;display:inline;color:inherit!important;text-decoration:underline;cursor:pointer;padding:6px 0!important;min-height:0!important;width:auto!important}.td-eigen>div{display:flex;flex-wrap:wrap;gap:12px 20px;align-items:flex-end}.td-eigen label{display:block;font-size:15px}.td-eigen label span{display:flex;align-items:center;gap:6px;margin-top:4px;color:var(--muted)}.td-eigen select{font:600 16px var(--body);min-height:44px;padding:4px 8px;border:1px solid var(--line);border-radius:4px;background:var(--field);color:var(--fg)}.td-eigen+.wt-n{margin-top:10px}.td-eigen input{font:600 17px var(--body);width:96px;min-height:44px;padding:4px 8px;text-align:right;border:1px solid var(--line);border-radius:4px;background:var(--field);color:var(--fg)}.td-druck{display:none}#br .td-druck{display:block;margin:6px 0 0;font-size:15px}@media(max-width:620px){.td thead{display:none}.td table,.td tbody{display:block}.td tbody tr{display:grid;grid-template-columns:1fr auto;gap:2px 12px;padding:10px 0;border-bottom:1px solid var(--line)}.td tbody td{border:0;padding:0;text-align:left}.td tbody td:first-child,.td tbody td[data-l]{grid-column:1/-1}.td tbody td[data-l]{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}.td tbody td[data-l] small{order:-1;margin-left:auto;align-self:center}.td tbody td[data-l]::before{content:attr(data-l);order:-2}.td tbody td:last-child{grid-column:1/-1;margin-top:6px}}</style>`);
    const wpNimm = x => { still = true; try { o.wp.setze(x); } finally { still = false; } merke(); kopf(); };
    HD().ab(k => { if (setzt || !(k.includes("tarif") || (o.wp && k.includes("wpStrom")))) return; const t = hol(), x = o.wp ? wpHol() : null; if (x !== null) wpNimm(x); else if (t) nimm(t); else if (da || o.wp) { da = false; zurueck(); } });
    return { laden: () => { const t = hol(), x = o.wp ? wpHol() : null; if (x !== null) wpNimm(x); else if (t) nimm(t); else { merke(); if (o.eigen) alt = o.eigen(o.std); } }, merke, kopf, zeige, abrufen, oeffne, d };
  }
  // Einfache Rechner: ein Strompreis für das ganze Jahr
  function zeile(el, o) {
    // Zum Verbrauch des Rechners kommt der Haushalt dazu, weil ein Tarif für das ganze Haus gilt
    const hh = () => o.was ? Math.round(HD().hol("hh") || 3500) : 0, kwh = () => hh() + Math.max(0, o.kwh() || 0);
    const T = an(el, { ohne: () => `Gerechnet mit ${fmt(o.preis() * 100, 1)} ct je kWh.`, passt: t => Math.abs(o.preis() - t.ap) < 1e-4, ...o, kwh, worte: () => o.was ? `Haushalt mit ${fmt(hh())} kWh und ${o.was} mit ${fmt(kwh() - hh())} kWh im Jahr` : `Haushalt mit ${fmt(kwh())} kWh im Jahr`,
      kosten: t => kwh() * t.ap + 12 * t.grund + (t.art === "dyn" ? NETZ.jahr : 0) });
    // Ein Preis im Link, zum Beispiel vom Energie-Rechner, geht vor
    if (!o.feld || !new URLSearchParams(location.search).has(o.feld)) T.laden(); else T.merke(); T.kopf(); return T;
  }
  // Nur das Fenster, für Seiten mit eigenem Knopf: Verbrauch aus den gemeinsamen Angaben, die Auswahl kommt über HausDaten zurück
  let F = null;
  function vergleichen() {
    const g = (k, x) => +(HD().hol(k) ?? x), teile = () => [["Haushalt", g("hh", 3500)], ["Wärmepumpe", g("waerme", 0) / 3.3], ["E-Auto", g("km", 0) * g("evVerb", 17) / 100 * .9]].map(([n, x]) => [n, Math.round(x / 100) * 100]).filter(x => x[1] > 0), kwh = () => teile().reduce((a, x) => a + x[1], 0);
    if (!F) { F = an(document.createElement("div"), { passt: () => true, ohne: () => "", setze() {}, vorgabe() {}, kwh, worte: () => teile().map(([n, x]) => `${n} ${fmt(x)}`).join(", ") + " kWh im Jahr", kosten: t => kwh() * t.ap + 12 * t.grund + (t.art === "dyn" ? NETZ.jahr : 0) }); F.laden(); }
    F.oeffne();
  }
  window.Tarife = { an, zeile, vergleichen, gewaehlt: () => GEWAEHLT(), hol, ANBIETER, FEST, NETZ, MITTEL, mittel, rechenjahr, holen };
})();
