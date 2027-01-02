/* Wirtschaftlichkeit nach VDI 4703 zum Anklicken, in jedem Rechner gleich.
   Einbinden nach wirtschaft.js:  <script src="../wirtschaft-tafel.js"></script>, dann im Rechner
     Tafel.an({ quelle: "Balkon-Rechner", nach: "#verdict", daten: sicht => ({ … }) });
   daten liefert (auch als Promise):
     preise:    [{ name, wert, einheit, richt, text, von: "pv" (Schlüssel in PREISE), setze: x => … }]   ohne setze nur Anzeige
     varianten: [{ name, posten: [{ name, art, mf, nf, pf, j, tn, einheit, feld }], zusatz: [[Name, €]] }]
        art wie in Wirtschaft.lzk ("invest", "jahr", "einmal"), dazu
        "ende"    mf = heutiger Wert einer Zahlung am Ende (Verkauf, Restwert)
        "verlauf" mf = heutiger Wert unregelmäßiger Zahlungen, gezeigt als gleich hoher Jahresbetrag
        feld      "strom", "waerme" oder "wartung": wohin die Angabe im Lebenszyklus-Rechner gehört
     variante.kumuliert (freiwillig): [Kosten bis Jahr 0 … T, abgezinst] aus dem Rechner, damit „Mehrpreis hereingeholt“ mit ihm übereinstimmt
     energie (freiwillig): [{ art: "strom" | "gas" | "oel" | "fern", name, wert, setze: x => … }]   Energiepreise mit Auswahl aus standardwerte.js
   o.finde, o.findeSicht (freiwillig): Text für einen zweiten Knopf, der direkt zu den Kurven springt, und die Ansicht dazu
   o.energie:   ["strom", "gas", "co2" …]   Preissteigerungen, die in diesem Rechner wirken; jede bekommt einen Regler; auch als Funktion, wenn es vom Energieträger abhängt
     optimum (freiwillig): [{ name, einheit, d, x: [Werte], ist, reihen: x => [{ name, posten, T }], worte: x => Text, setze: x => …, neben: { kopf: […], zeile: x => […] }, jeJahr, hinweis }]
                beste Größe: rechnet die Lebenszykluskosten für jeden Wert, zeigt Satz, Knopf und Kurve. namen: { Wert: Text } macht Balken statt einer Kurve. reihen darf auf das Wetter warten (async)
     projekt:   { pStrom, pWaerme, h }   T, setzeT (eigener Zeitraum)   hinweis   leer: Text statt Tafel
   Richtpreise stehen nur hier in PREISE, jeweils mit Quelle und Stand. */
(function () {
  const VZE = "https://verbraucherzentrale-energieberatung.de/heizen/neue-heiztechnik/entwicklung-heiztechnikpreise/", VZP = "https://www.verbraucherzentrale.nrw/wissen/energie/erneuerbare-energien/was-kostet-eine-photovoltaikanlage-49155";
  const PREISE = {
    // Mittelwerte aus 71 Angeboten für Dachanlagen: [Mitte der Größenklasse in kWp, € je kWp]
    pv: { stufen: [[5, 2090], [7, 1820], [8.5, 1520], [9.5, 1410], [11, 1290], [13, 1240], [15, 1220], [18, 1010]], q: "Verbraucherzentrale NRW", u: VZP, stand: "November 2026" },
    // 70 Angebote, 510 €/kWh bei 5 kWh bis 360 €/kWh bei 14 kWh; als Gerade: fester Teil und Teil je kWh
    speicherFest: { wert: 1200, q: "Verbraucherzentrale NRW, umgerechnet", u: VZP, stand: "November 2026" },
    speicherKwh: { wert: 275, q: "Verbraucherzentrale NRW, umgerechnet", u: VZP, stand: "November 2026" },
    balkon: { q: "Verbraucherzentrale", u: "https://www.verbraucherzentrale.de/wissen/energie/erneuerbare-energien/steckersolar-solarstrom-vom-balkon-direkt-in-die-steckdose-8189", stand: "Juli 2026" },
    balkonspeicher: { q: "Preisvergleich steckersolarcharts.com", u: "https://steckersolarcharts.com/", stand: "Dezember 2026" },
    wp: { wert: 36000, q: "Energieberatung der Verbraucherzentrale", u: VZE, stand: "Juni 2026" },
    gas: { wert: 16000, q: "Energieberatung der Verbraucherzentrale", u: VZE, stand: "Juni 2026" },
    oel: { wert: 17500, q: "Mitte der Spanne bei Aroundhome", u: "https://www.aroundhome.de/heizung/oelheizung/kosten-preise/", stand: "Oktober 2026" },
    wallbox: { wert: 2000, q: "ADAC", u: "https://www.adac.de/rund-ums-fahrzeug/elektromobilitaet/laden/wallbox-kosten/", stand: "November 2026" },
    daemmung: { q: "co2online", u: "https://www.co2online.de/modernisieren-und-bauen/daemmung/waermedaemmung-kosten/", stand: "September 2025" },
    fenster: { q: "enter.de nach Verband Fenster und Fassade", u: "https://www.enter.de/blog/was-kostet-ein-fenster-mit-einbau", stand: "November 2026" },
    lueftung: { q: "BKI bei Schwäbisch Hall", u: "https://www.schwaebisch-hall.de/kosten-bauen-sanieren/kosten-haustechnik/kosten-lueftungsanlage.html", stand: "3. Quartal 2026" },
    klima: { q: "WattRatgeber", u: "https://wattratgeber.de/klimaanlage-buero/", stand: "Juli 2026" },
    decke: { q: "klimatechniker.net", u: "https://www.klimatechniker.net/magazin/kuehldecke-einbauen-20152633", stand: "September 2023" },
    schaetz: { q: "eigener Schätzwert" }
  };
  // Richtpreis einer Dachanlage in € je kWp, zwischen den Größenklassen gemittelt
  function pv(kwp) {
    const S = PREISE.pv.stufen; let p = S[0][1];
    if (kwp >= S.at(-1)[0]) p = S.at(-1)[1];
    else for (let k = 1; k < S.length; k++) if (kwp > S[k - 1][0] && kwp <= S[k][0]) p = S[k - 1][1] + (S[k][1] - S[k - 1][1]) * (kwp - S[k - 1][0]) / (S[k][0] - S[k - 1][0]);
    return Math.round(p / 10) * 10;
  }
  const fmt = (x, d = 0) => { const y = Math.round(x * 10 ** d) / 10 ** d; return (y === 0 ? 0 : y).toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d }).replace("-", "−"); };
  const eur = x => fmt(x) + " €", esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
  const zahl = s => { const x = parseFloat(String(s).replace(/\s/g, "").replace(",", ".")); return isFinite(x) ? x : null; };

  // Eine Variante rechnen; „verlauf“ und „ende“ kommen zu den drei Arten des Bausteins dazu
  function rechne(v, w) {
    const f0 = Wirtschaft.ffBetrieb(w.zins, 0, w.T), ende = v.posten.filter(p => p.art === "ende");
    const P = v.posten.filter(p => p.art !== "ende").map(p => p.art === "verlauf" ? { ...p, art: "jahr", mf: p.mf / f0, nf: 1, pf: 1, j: 0, gleich: true } : p);
    const e = Wirtschaft.lzk(P, w), eS = ende.reduce((s, p) => s + p.mf, 0), verlauf = v.kumuliert && v.kumuliert.length === w.T + 1 ? v.kumuliert.slice() : e.verlauf.slice(); if (!v.kumuliert) verlauf[w.T] += eS;
    const rest = e.posten.reduce((s, p) => s + (p.art === "invest" ? p.mf * p.nf * p.pf * p.rf : 0), 0) - eS, summe = e.summe + eS;
    return { name: v.name, zusatz: v.zusatz || [], posten: [...e.posten, ...ende.map(p => ({ ...p, lzk: p.mf }))], summe, annuitaet: summe * Wirtschaft.annuitaet(w.zins, w.T), verlauf, rest };
  }
  // Preissteigerungen, mit denen der Rechner gerechnet hat; sie gehen mit in den Lebenszyklus-Rechner
  const raten = (E, w) => { const j = f => E.flatMap(e => e.posten).find(p => p.feld === f && !p.gleich)?.j; return { jStrom: j("strom") ?? w.strom, jWaerme: j("waerme") ?? w.gas, jDienst: w.infl, jInvest: w.infl }; };
  // Varianten in die Felder des Lebenszyklus-Rechners übersetzen; was dort kein Feld hat, wird ein gleichwertiger Jahresbetrag. Die Summe bleibt gleich.
  function fuerLzk(E, D, w) {
    const pr = D.projekt || {}, F = Wirtschaft.ffBetrieb, J = raten(E, w), r2 = x => Math.round(x * 100) / 100;
    return E.slice(0, 4).map(e => {
      const o = { name: e.name.slice(0, 40), preis: 0, tn: w.T, kw: 0, waerme: 0, wartung: 0, raum: 0, sonst: 0, nutzen: 0, strom: 0, preis2: 0, tn2: 10, fest: 0 };
      const inv = e.posten.filter(p => p.art === "invest" && p.mf > 0).sort((a, b) => b.mf - a.mf), einmal = e.posten.filter(p => p.art === "einmal").reduce((s, p) => s + p.lzk, 0);
      if (inv[0]) { o.preis = inv[0].mf; o.tn = inv[0].tn; } if (inv[1]) { o.preis2 = inv[1].mf; o.tn2 = inv[1].tn; }
      o.preis = Math.round(Math.max(0, o.preis + einmal)); o.preis2 = Math.round(o.preis2);
      e.posten.forEach(p => { if (p.mf <= 0 || p.art !== "jahr" || p.gleich) return; const a = p.mf * p.nf * p.pf;
        if (p.feld === "strom" && pr.pStrom) o.strom += a / pr.pStrom; if (p.feld === "waerme" && pr.pWaerme) o.waerme += a / pr.pWaerme; if (p.feld === "wartung") o.wartung += a; });
      ["strom", "waerme", "wartung"].forEach(k => { o[k] = r2(o[k]); });
      const da = o.preis * Wirtschaft.ffInvest(w.zins, w.infl, w.T, o.tn).ff + o.preis2 * Wirtschaft.ffInvest(w.zins, w.infl, w.T, o.tn2).ff
        + o.strom * (pr.pStrom || 0) * F(w.zins, J.jStrom, w.T) + o.waerme * (pr.pWaerme || 0) * F(w.zins, J.jWaerme, w.T) + o.wartung * F(w.zins, w.infl, w.T), fehlt = e.summe - da;
      if (fehlt > 0) o.sonst = r2(fehlt / F(w.zins, w.infl, w.T)); else o.fest = r2(-fehlt / F(w.zins, 0, w.T));
      return o; });
  }

  const FV = ["--wt1", "--wt2", "--wt3", "--wt4", "--wt5", "--wt6"], FK = ["--wk1", "--wk2", "--wk3", "--wk4", "--wk5", "--wk6", "--wk7", "--wk8"];
  // Balken: Was kostet jede Variante, aufgeteilt nach Kostenart. Einsparungen und Restwerte stehen links der Nulllinie.
  // Abzüge (Ersparnis, Einnahmen, Förderung, Restwert) mindern zuerst den Posten, zu dem sie gehören, dann die anderen. Die Summe bleibt gleich. Bleibt etwas übrig, verdient die Variante Geld
  const worte = n => n.toLowerCase().split(/[^a-zäöüß]+/).filter(w => w.length > 4 && !/^(preis|kosten)$/.test(w));
  function netto(e) {
    const Z = new Map(); e.posten.forEach(p => { const z = Z.get(p.name) || { n: p.name, x: 0, kauf: ["invest", "einmal", "ende"].includes(p.art) }; z.x += p.lzk; Z.set(p.name, z); }); Z.forEach(z => { z.voll = z.x; z.weg = []; });
    const A = [...Z.values()], P = A.filter(z => z.x > 0), M = A.filter(z => z.x < -.5), ab = []; let uebrig = 0;
    M.forEach(m => { let r = -m.x; const w = worte(m.n), nah = p => (p.kauf === m.kauf ? 2 : 0) + (worte(p.n).some(a => w.some(b => a.includes(b) || b.includes(a))) ? 4 : 0);
      const nimm = (p, d) => { if (d < .005) return; p.x -= d; r -= d; p.weg.push([m.n, d]); };
      // gleich nahe Käufe teilen sich den Abzug (Förderung), sonst zuerst der größte Posten
      for (const k of [...new Set(P.map(nah))].sort((a, b) => b - a)) { const G = P.filter(p => nah(p) === k).sort((a, b) => b.x - a.x); if (m.kauf) { const g = G.reduce((s, p) => s + p.x, 0), f = g ? Math.min(1, r / g) : 0; G.forEach(p => nimm(p, p.x * f)); } else G.forEach(p => nimm(p, Math.min(p.x, r))); if (r < .01) break; } uebrig += r; ab.push([m.n, -m.x]); });
    return { P, ab, uebrig };
  }
  // Name mit Zusatz, damit niemand den Kaufpreis eines Geräts für laufende Kosten oder Verluste hält
  const wort = (n, E, T) => { const P = E.flatMap(e => e.posten).filter(p => p.name === n && p.art === "invest" && p.lzk > .5); if (!P.length) return n; const neu = P.some(p => p.tn < T); return n === "Anschaffung" ? (neu ? "Anschaffung und Ersatz" : n) : /,|kauf|dämmung/i.test(n) ? n : n + (neu ? ": Kauf und Ersatz" : ": Kauf"); };
  const jahre = T => `${T} ${T === 1 ? "Jahr" : "Jahre"}`, jahren = T => `${T} ${T === 1 ? "Jahr" : "Jahren"}`;
  const kurz = (E, T) => T < 10 && E.some(e => e.posten.some(p => p.art === "ende" || p.art === "invest" && p.tn > T)) ? `<p class="wt-n"><b>Kurzer Zeitraum:</b> Hier entscheidet der Restwert. Was nach ${jahren(T)} noch gut ist, ist schon abgezogen, gleichmäßig über die Lebensdauer gerechnet. Für eingebaute Technik bekommst du beim Verkauf meist weniger.</p>` : "";
  // Rechenweg eines Postens in Worten
  function rechenweg(p, T, zins) {
    const [u, ] = (p.einheit || "").split("|"), me = u.split("/")[1] || "", b = Math.abs(p.mf * (p.nf ?? 1) * (p.pf ?? 1)), x = eur(Math.abs(p.lzk));
    if (p.art === "ende") return `am Ende der ${jahre(T)}, auf heute umgerechnet ${x}`;
    if (p.art === "einmal") return `einmal am Anfang, ${x}`;
    if (p.art === "invest") { const n = Math.ceil(T / p.tn - 1e-9) - 1; return `Kaufpreis heute ${eur(b)}, hält ${jahre(fmt(p.tn) * 1 || p.tn)}${n > 0 ? `, wird in ${jahren(T)} ${n === 1 ? "einmal" : n + "-mal"} ersetzt` : p.tn > T ? ", der Restwert am Ende ist abgezogen" : ""}. Mit Zins und Preissteigerung × ${fmt(p.ff, 2)} = ${x}`; }
    if (p.gleich) return `schwankt von Jahr zu Jahr, über ${jahre(T)} zusammen ${x}`;
    const dyn = /^Ersparter/.test(p.name) && (document.getElementById("i_tarif") || {}).value === "dyn"; return `${u && p.pf !== 1 && !dyn ? `${fmt(Math.abs(p.mf * (p.nf ?? 1)))} ${me} × ${fmt(p.pf, 3)} ${u} = ` : ""}${b < 2 ? fmt(b, 2) + " €" : eur(b)} im Jahr. Über ${jahre(T)} mit ${fmt(p.j || 0, 1)} % Preissteigerung und ${fmt(zins, 1)} % Zins × ${fmt(p.ff, 2)} = ${x}`;
  }
  // Wann eine Variante ihren Mehrpreis gegenüber der mit dem kleinsten Kaufpreis hereingeholt hat: Schnittpunkt der Kurven
  function bezahlt(E, T) {
    const B = [...E].sort((x, y) => x.verlauf[0] - y.verlauf[0])[0]; return E.flatMap((e, i) => { if (e === B) return []; const f = t => B.verlauf[t] - e.verlauf[t]; let t = T; if (f(T) < 0) return []; while (t > 0 && f(t - 1) >= 0) t--; if (!t) return [];
      const a = f(t - 1), b = f(t), k = a / (a - b); return [{ i, t: t - 1 + k, y: e.verlauf[t - 1] + (e.verlauf[t] - e.verlauf[t - 1]) * k }]; });
  }
  const knoepfe = (an, a, b) => `<div class="wt-um" role="group" aria-label="Darstellung">${[["a", "Amortisation", a], ["l", "Lebenszyklus", b]].map(([k, n, x]) => `<button type="button" data-um="${k}" aria-pressed="${k === an}">${n}<small>${x}</small></button>`).join("")}</div>`;
  // Aufgeklappte Zeile: Zusammensetzung je Variante und die Quellen der Preise
  function woher(n, E, R, w, D) {
    const je = E.map((e, i) => { const z = R[i].P.find(p => p.n === n); if (!z || z.voll < .5) return ""; const Q = e.posten.filter(p => p.name === n && Math.abs(p.lzk) > .5);
      return `<li><b>${esc(e.name)}:</b> ${Q.map(p => esc(rechenweg(p, w.T, w.zins))).join("; ")}.${z.weg.map(([m, d]) => { const A = e.posten.filter(p => p.name === m), a = A.length === 1 ? A[0] : null, ganz = a && Math.abs(-a.lzk - d) < 1; return ` Davon ab: ${esc(m)} ${eur(d)}${ganz && a.art !== "einmal" ? ` (${esc(rechenweg(a, w.T, w.zins))})` : ""}.`; }).join("")}${z.weg.length ? ` Es bleiben <b>${eur(z.x)}</b>.` : ""}</li>`; }).join("");
    const L = window.Bericht && Bericht.quellen ? Bericht.quellen([n, ...new Set(R.flatMap(r => r.P.filter(p => p.n === n).flatMap(p => p.weg.map(a => a[0]))))], D) : [];
    return `<ul>${je}</ul>${/^(Batterie)?[Ss]peicher/.test(n) ? "<p>Das sind Kauf und Ersatz des Geräts, keine Verluste. Was beim Laden und Entladen verloren geht, mindert den gesparten Strom.</p>" : ""}${L.length ? `<p><b>Woher die Preise kommen</b></p><ul>${L.map(z => `<li>${esc(z[0])}: ${esc(z[1])}, ${esc(z[2])}. ${z[4] ? `<a href="${esc(z[4])}" target="_blank" rel="noopener">${esc(z[3])}</a>` : esc(z[3] || (z[2] === "eigener Wert" ? "Von dir eingetragen." : ""))}</li>`).join("")}</ul>` : ""}`;
  }
  // Kostentabelle: dieselben Zahlen wie die Balken. Im Fenster lässt sich jede Zeile aufklappen, im Ausdruck stehen Nummern der Quellen
  function kosten(E, w, D, B, herein, druck) {
    const R = E.map(netto), T = w.T, N = [...new Set(E.flatMap(e => e.posten.filter(p => p.lzk >= .5).map(p => p.name)))].filter(n => R.some(r => r.P.some(p => p.n === n))), nb = x => `<td class="wt-nb">${x}</td>`;
    const zelle = (r, n) => { const z = r.P.find(p => p.n === n); return nb(!z || z.voll < .5 ? "–" : eur(z.x) + (z.weg.length && z.voll - z.x > .5 ? `<small>statt ${eur(z.voll)}</small>` : "")); };
    return `<div class="wt-scr"><table><thead><tr><th>In Euro von heute, über ${jahre(T)}</th>${E.map(e => `<th>${esc(e.name)}</th>`).join("")}</tr></thead><tbody>${N.map((n, i) => `<tr>${druck ? `<td>${esc(wort(n, E, T))} <sup data-q="${esc(n)}"></sup></td>` : `<td><button type="button" class="wt-wo" data-wo="${i}" aria-expanded="false">${esc(wort(n, E, T))}</button></td>`}${R.map(r => zelle(r, n)).join("")}</tr>${druck ? "" : `<tr class="wt-wz" hidden><td colspan="${E.length + 1}">${woher(n, E, R, w, D)}</td></tr>`}`).join("")}${R.some(r => r.uebrig > .5) ? `<tr><td>Gewinn<small>mehr eingenommen als ausgegeben</small></td>${R.map(r => nb(r.uebrig > .5 ? eur(-r.uebrig) : "–")).join("")}</tr>` : ""}<tr class="wt-s"><td>Lebenszykluskosten über ${jahre(T)}</td>${E.map(e => nb(eur(e.summe))).join("")}</tr>`
      + `<tr><td>gleich hoher Betrag je Jahr<small>mit Zins gerechnet, nicht einfach durch ${T} geteilt</small></td>${E.map(e => nb(eur(e.annuitaet))).join("")}</tr><tr><td>Mehrpreis hereingeholt<small>gegenüber ${esc(B.name)}</small></td>${herein.map(x => `<td>${x || "–"}</td>`).join("")}</tr>`
      + [...new Set(E.flatMap(e => e.zusatz.map(x => x[0])))].map(n => `<tr><td>${esc(n)}</td>${E.map(e => { const x = e.zusatz.find(x => x[0] === n); return nb(x ? eur(x[1]) : "–"); }).join("")}</tr>`).join("") + `</tbody></table></div>`;
  }
  function balken(E, T = 20) {
    const R = E.map(netto), N = [...new Set(E.flatMap(e => e.posten.filter(p => p.lzk >= .5).map(p => p.name)))].filter(n => R.some(r => r.P.some(p => p.n === n && p.x >= .5))), teuer = Math.max(1, ...E.map(e => e.summe)), minus = (m => m > .5 ? m : 0)(Math.max(0, ...R.map(r => r.uebrig))), g = teuer + minus, ab = [...new Set(R.flatMap(r => r.ab.map(a => a[0])))];
    const pr = x => (x / g * 100).toFixed(3) + "%";
    return `<div class="wt-bal" data-nosatz>${E.map((e, i) => { const r = R[i], d = teuer - Math.max(0, e.summe);
      return `<div><div class="wt-bz"><span>${esc(e.name)}</span><b>${eur(e.summe)}</b></div><div class="wt-bar wt-bn" role="img" aria-label="${esc(e.name)}: ${e.summe < 0 ? "bringt" : "kostet"} zusammen ${eur(Math.abs(e.summe))}. ${r.P.filter(p => p.x >= .5).map(p => `${esc(p.n)} ${eur(p.x)}`).join(", ")}${r.ab.length ? `. Schon abgezogen: ${r.ab.map(a => `${esc(a[0])} ${eur(a[1])}`).join(", ")}` : ""}">${minus ? `<span class="wt-m" style="width:${pr(minus)}">${r.uebrig > .5 ? `<i style="width:${r.uebrig / minus * 100}%;background:var(--wk2)" title="Gewinn: ${eur(r.uebrig)}"></i>` : ""}</span>` : ""}${N.map((n, k) => { const p = r.P.find(q => q.n === n); return p && p.x >= .5 ? `<i style="width:${pr(p.x)};background:var(${FK[k % 8]})" title="${esc(n)}: ${eur(p.x)}"></i>` : ""; }).join("")}${d > teuer * .004 ? `<u style="width:${pr(d)}">${d / g > .2 ? `<em${d / g < .42 ? ' class="wt-br"' : ""}>${eur(d)} weniger</em>` : ""}</u>` : ""}</div></div>`; }).join("")}</div><p class="wt-leg" data-nosatz>${N.map((n, i) => `<span><i style="background:var(${FK[i % 8]})"></i>${esc(wort(n, E, T))}</span>`).join("")}${minus ? '<span><i style="background:var(--wk2)"></i>Gewinn</span>' : ""}</p><p class="wt-n">Je kürzer der Balken, desto günstiger.${ab.length ? ` Schon abgezogen: ${ab.map(esc).join(", ")}.` : ""} Gestrichelt: so viel weniger als bei der teuersten Variante.${minus ? " Links vom Strich: Die Variante bringt mehr ein, als sie kostet." : ""}</p>${kurz(E, T)}`;
  }
  // Linien: Kosten bis zum jeweiligen Jahr
  function verlauf(E, T, W = 940, punkte = []) {
    const H = 300, r = 14, o = 12, u = 32, alle = E.flatMap(e => e.verlauf), hi = Math.max(1, ...alle), lo = Math.min(0, ...alle), roh = (hi - lo) / 5, m = 10 ** Math.floor(Math.log10(roh)), st = [1, 2, 2.5, 5, 10].map(k => k * m).find(k => k >= roh);
    const y1 = Math.ceil(hi / st) * st, y0 = Math.floor(lo / st) * st, l = Math.max(66, 16 + 7.5 * Math.max(eur(y0).length, eur(y1).length)), X = t => l + t / T * (W - l - r), Y = x => o + (y1 - x) / (y1 - y0) * (H - o - u), ts = [1, 2, 5, 10, 20, 40].find(k => k * (W - l - r) / T >= 58) || T; let h = "";
    { const q = st / (/^2(0|\.0)*$/.test(String(+(st).toPrecision(6)).replace(/^0\.0*/, "")) ? 4 : 5); for (let v = y0 + q; v < y1 - q / 2; v += q) h += `<line x1="${l}" x2="${W - r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" stroke-width=".7" opacity=".55"/>`; }
  for (let x = y0; x <= y1 + st / 2; x += st) h += `<line x1="${l}" x2="${W - r}" y1="${Y(x)}" y2="${Y(x)}" stroke="var(${Math.abs(x) < 1e-6 ? "--muted" : "--line"})"/><text x="${l - 8}" y="${Y(x) + 4}" text-anchor="end">${eur(x)}</text>`;
    for (let t = 0; t <= T; t += ts) h += `<text x="${X(t)}" y="${H - 10}" text-anchor="middle">${t ? (t === ts ? "Jahr " : "") + t : "heute"}</text>`;
    const strich = ["", "9 4", "3 4", "12 4 3 4", "6 3", "2 3"];
    E.forEach((e, i) => { h += `<polyline fill="none" stroke="var(${FV[i % 6]})" stroke-width="2.6" stroke-linejoin="round" stroke-dasharray="${strich[i % 6]}" points="${e.verlauf.map((x, t) => X(t).toFixed(1) + "," + Y(x).toFixed(1)).join(" ")}"/>`; });
    const gesetzt = [], oben = [...punkte].sort((a, b) => b.y - a.y)[0];
    punkte.forEach(p => { const x = X(p.t), y = Y(p.y), hoch = punkte.length > 1 && p === oben && x > W * .48, rechts = !hoch && x < W * .62; let ty = hoch ? y - 14 : y + 30; while (!hoch && gesetzt.some(g => Math.abs(g[0] - x) < 190 && Math.abs(g[1] - ty) < 18)) ty += 19; ty = Math.min(ty, H - u - 6); gesetzt.push([x, ty]);
      h += `<circle cx="${x}" cy="${y}" r="6.5" fill="var(${FV[p.i % 6]})" stroke="var(--panel)" stroke-width="2"/><text class="wt-ob" x="${x + (rechts ? 10 : -10)}" y="${ty}" text-anchor="${rechts ? "start" : "end"}" style="paint-order:stroke;stroke:var(--panel);stroke-width:4px">${W < 500 ? "" : esc(E[p.i].name) + " "}bezahlt nach ${jahren(Math.ceil(p.t - 1e-9))}</text>`; });
    return `<svg class="wt-kurve" viewBox="0 0 ${W} ${H}" role="img" aria-label="Kosten bis zum jeweiligen Jahr. Nach ${T} Jahren: ${E.map(e => `${esc(e.name)} ${eur(e.summe)}`).join(", ")}">${h}</svg><p class="wt-leg" data-nosatz>${E.map((e, i) => `<span><svg width="30" height="10" aria-hidden="true"><line x1="0" x2="30" y1="5" y2="5" stroke="var(${FV[i % 6]})" stroke-width="3" stroke-dasharray="${strich[i % 6]}"/></svg>${esc(e.name)}</span>`).join("")}</p>`;
  }

  // Bereich ohne Werte zwischen „ohne“ und dem kleinsten zulässigen Wert: Feld mit der Erklärung, bei wenig Platz nur die Kurzform (der ganze Satz steht dann darunter)
  const lueckeText = (o, K) => { const d = K.duenn || 0, l = o.luecke; return [`Mindestens ${fmt(l.bis)} ${o.einheit} sind Vorschrift,`, "wenn du das Bauteil erneuerst.", d > 50 ? `Dünner spart höchstens ${fmt(Math.round(d / 10) * 10)} €:` : "Dünner lohnt sich auch nicht:", `${fmt(l.fest * 100)} % der Kosten sind ${l.wofuer[0]}`, l.wofuer[1]]; };
  const lueckeEng = (o, px) => px(o.luecke.bis) - px(0) < 250;
  function luecke(o, K, px, y0, y1) {
    const a = px(0) + 14, b = px(o.luecke.bis) - 8, eng = lueckeEng(o, px), L = eng ? [`unter ${fmt(o.luecke.bis)} ${o.einheit}`, "nicht erlaubt"] : lueckeText(o, K); if (b - a < (eng ? 84 : 200)) return "";
    const h = L.length * 19 + 16, m = (a + b) / 2, y = (y0 + y1 - h) / 2;
    return `<rect x="${a}" y="${y0}" width="${b - a}" height="${y1 - y0}" fill="var(--muted)" opacity=".1"/><rect x="${a + 2}" y="${y}" width="${b - a - 4}" height="${h}" rx="6" fill="var(--panel)" stroke="var(--hc-gold)" stroke-width="1.5"/>` + L.map((z, i) => `<text x="${m}" y="${y + 23 + i * 19}" text-anchor="middle"${i === 0 || (!eng && i === 2) ? ' class="wt-ob"' : ""}>${z}</text>`).join("");
  }
  const lueckeUnten = (o, K) => o.luecke ? `<p class="wt-n wt-lu">${lueckeText(o, K).join(" ")}</p>` : "";
  // Beste Größe: Lebenszykluskosten über einer Größe, Tiefpunkt und eigener Wert markiert. Der Wert 0 („ohne“) steht als eigener Punkt.
  function optKurve(o, K, W = 940) {
    const H = 310, r = 22, ob = 34, u = 46, R = K.reihen, X = K.x, alle = R.flatMap(q => q.y), mi = Math.min(...alle), ma = Math.max(...alle), sp = Math.max(ma - mi, Math.abs(ma) * .02, 1), roh = sp * 1.35 / 5, m = 10 ** Math.floor(Math.log10(roh)), st = [1, 2, 2.5, 5, 10].map(k => k * m).find(k => k >= roh);
    const y0 = Math.floor((mi - sp * .16) / st) * st, y1 = Math.ceil((ma + sp * .1) / st) * st, l = Math.max(74, 16 + 7.5 * Math.max(eur(y0).length, eur(y1).length)), a = Math.min(...X), b = Math.max(...X), px = x => l + (x - a) / (b - a || 1) * (W - l - r), py = y => ob + (y1 - y) / (y1 - y0) * (H - ob - u), T = (x, y, t, c = "", an = "middle") => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${an}"${c}>${t}</text>`; let h = "";
    { const q = st / (/^2(0|\.0)*$/.test(String(+(st).toPrecision(6)).replace(/^0\.0*/, "")) ? 4 : 5); for (let v = y0 + q; v < y1 - q / 2; v += q) h += `<line x1="${l}" x2="${W - r}" y1="${py(v)}" y2="${py(v)}" stroke="var(--line)" stroke-width=".7" opacity=".55"/>`; }
  for (let y = y0; y <= y1 + st / 2; y += st) h += `<line x1="${l}" x2="${W - r}" y1="${py(y)}" y2="${py(y)}" stroke="var(--line)"/>` + T(l - 8, py(y) + 4, eur(y), "", "end");
    if (o.luecke && X[0] === 0) h += luecke(o, K, px, ob, H - u); let vor = -99; X.forEach(x => { if (px(x) - vor < (W < 600 ? 34 : 40)) return; vor = px(x); h += T(px(x), H - 24, x === 0 && o.ohne ? (W < 600 ? "ohne" : o.nullwort || "ohne") : fmt(x, x % 1 ? 1 : 0)); }); h += T((l + W - r) / 2, H - 5, esc(o.achse || `${o.name} in ${o.einheit}`));
    R.forEach((q, i) => { const los = X[0] === 0 && o.ohne ? 1 : 0, c = `var(${FV[i % 6]})`; h += `<polyline fill="none" stroke="${c}" stroke-width="2.6" stroke-linejoin="round" stroke-dasharray="${["", "9 4", "3 4"][i % 3]}" points="${X.slice(los).map((x, k) => px(x).toFixed(1) + "," + py(q.y[k + los]).toFixed(1)).join(" ")}"/>` + (los ? `<circle cx="${px(0)}" cy="${py(q.y[0])}" r="4.5" fill="${c}"/>` : "")
      + `<circle cx="${px(X[q.b])}" cy="${py(q.y[q.b])}" r="7" fill="var(--wk4)" stroke="var(--panel)" stroke-width="2"/>`; });
    const q = R[0], an = x => px(x) > W - 130 ? "end" : px(x) < l + 90 ? "start" : "middle"; h += T(px(X[q.b]), py(q.y[q.b]) + 24, `am günstigsten: ${esc(o.kurzwort ? o.kurzwort(X[q.b]) : fmt(X[q.b], o.d || 0) + " " + o.einheit)}`, ' class="wt-ob"', an(X[q.b]));
    if (K.ist >= 0 && K.ist !== q.b) h += `<circle cx="${px(X[K.ist])}" cy="${py(q.y[K.ist])}" r="7" fill="var(--panel)" stroke="var(${FV[0]})" stroke-width="3"/>` + T(px(X[K.ist]), py(q.y[K.ist]) - 14, "eingestellt", ' class="wt-ob"', an(X[K.ist]));
    return `<svg class="wt-kurve" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.name)}: ${R.map(q => `${esc(q.name || "Kosten")} am niedrigsten bei ${esc(o.worte(X[q.b]))} mit ${eur(q.y[q.b])}`).join(", ")}">${h}</svg>${R.length > 1 ? `<p class="wt-leg" data-nosatz>${R.map((q, i) => `<span><svg width="30" height="10" aria-hidden="true"><line x1="0" x2="30" y1="5" y2="5" stroke="var(${FV[i % 6]})" stroke-width="3" stroke-dasharray="${["", "9 4", "3 4"][i % 3]}"/></svg>${esc(q.name)}</span>`).join("")}</p>` : ""}`;
  }
  // Investition, Betriebskosten und Gesamtkosten über der Größe, Skala ab null; nur wenn die Investition von der Größe abhängt
  const hatDrei = K => { if (K.linien) return true; const a = K.reihen[0].inv; return !!a && Math.max(...a) - Math.min(...a) > 1; };
  const DREI = [["Gesamtkosten", "--wt2"], ["Investition mit Ersatz und Restwert", "--wt1"], ["Betriebskosten", "--wt3"]];
  function optDrei(o, K, W = 940) {
    if (K.linien) return linBild(o, K, W);
    const H = W < 600 ? 330 : 370, r = 22, ob = 40, u = 46, R = K.reihen, q = R[0], X = K.x, L = [q.y, q.inv, q.bet], alle = [...L.flat(), ...R.slice(1).flatMap(z => z.y)], mi = Math.min(0, ...alle), ma = Math.max(1, ...alle), roh = (ma - mi) / 5, m = 10 ** Math.floor(Math.log10(roh)), st = [1, 2, 2.5, 5, 10].map(k => k * m).find(k => k >= roh);
    const y0 = Math.floor(mi / st) * st, y1 = Math.ceil(ma / st) * st, l = Math.max(74, 16 + 7.5 * Math.max(eur(y0).length, eur(y1).length)), a = Math.min(...X), b = Math.max(...X), px = x => l + 14 + (x - a) / (b - a || 1) * (W - l - r - 14), py = y => ob + (y1 - y) / (y1 - y0) * (H - ob - u), T = (x, y, t, c = "", an = "middle") => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${an}"${c}>${t}</text>`; let h = "";
    { const q = st / (/^2(0|\.0)*$/.test(String(+(st).toPrecision(6)).replace(/^0\.0*/, "")) ? 4 : 5); for (let v = y0 + q; v < y1 - q / 2; v += q) h += `<line x1="${l}" x2="${W - r}" y1="${py(v)}" y2="${py(v)}" stroke="var(--line)" stroke-width=".7" opacity=".55"/>`; }
  for (let y = y0; y <= y1 + st / 2; y += st) h += `<line x1="${l}" x2="${W - r}" y1="${py(y)}" y2="${py(y)}" stroke="var(${Math.abs(y) < 1e-6 ? "--muted" : "--line"})"/>` + T(l - 8, py(y) + 4, eur(y), "", "end");
    if (o.luecke && X[0] === 0) h += luecke(o, K, px, ob, H - u); let vor = -99; X.forEach(x => { if (px(x) - vor < (W < 600 ? 34 : 40)) return; vor = px(x); h += T(px(x), H - 24, x === 0 && o.ohne ? (W < 600 ? "ohne" : o.nullwort || "ohne") : fmt(x, x % 1 ? 1 : 0)); }); h += T((l + W - r) / 2, H - 5, esc(o.achse || `${o.name} in ${o.einheit}`));
    const bx = px(X[q.b]), an = x => x > W - 150 ? "end" : x < l + 110 ? "start" : "middle", los = X[0] === 0 && o.ohne ? 1 : 0;
    h += `<line x1="${bx}" x2="${bx}" y1="${ob - 12}" y2="${H - u}" stroke="var(--fg)" stroke-dasharray="3 4"/>` + T(bx, ob - 20, `am günstigsten: ${esc(o.kurzwort ? o.kurzwort(X[q.b]) : fmt(X[q.b], o.d || 0) + " " + o.einheit)}`, ' class="wt-ob"', an(bx));
    const linie = (y, c, strich, b) => `<polyline fill="none" stroke="var(${c})" stroke-width="${b}" stroke-linejoin="round" stroke-dasharray="${strich}" points="${X.slice(los).map((x, k) => px(x).toFixed(1) + "," + py(y[k + los]).toFixed(1)).join(" ")}"/>` + (los ? `<circle cx="${px(0)}" cy="${py(y[0])}" r="4" fill="var(${c})"/>` : "");
    R.slice(1).forEach((z, i) => { h += linie(z.y, ["--wt4", "--wt5"][i % 2], ["9 4", "3 4"][i % 2], 2.2); });
    [2, 1, 0].forEach(i => { h += linie(L[i], DREI[i][1], "", i ? 2.4 : 3.6); });
    h += `<circle cx="${bx}" cy="${py(q.y[q.b])}" r="7" fill="var(--wt2)" stroke="var(--panel)" stroke-width="2"/>`;
    if (K.ist >= 0 && K.ist !== q.b) { const x = px(X[K.ist]); h += `<circle cx="${x}" cy="${py(q.y[K.ist])}" r="7" fill="var(--panel)" stroke="var(--wt2)" stroke-width="3"/>` + T(x, py(q.y[K.ist]) - 14, "eingestellt", ' class="wt-ob"', an(x)); }
    const leg = [...DREI.map(([n, c], i) => [i ? n : n + (q.name ? `, ${q.name}` : ""), c, "", i ? 2.4 : 3.6]), ...R.slice(1).map((z, i) => [`Gesamtkosten, ${z.name}`, ["--wt4", "--wt5"][i % 2], ["9 4", "3 4"][i % 2], 2.2])];
    return `<svg class="wt-kurve" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.name)}: Investition, Betriebskosten und Gesamtkosten. Am günstigsten ${esc(o.worte(X[q.b]))}: Investition ${eur(q.inv[q.b])}, Betriebskosten ${eur(q.bet[q.b])}, zusammen ${eur(q.y[q.b])}">${h}</svg><p class="wt-leg" data-nosatz>${leg.map(([n, c, s, b]) => `<span><svg width="30" height="10" aria-hidden="true"><line x1="0" x2="30" y1="5" y2="5" stroke="var(${c})" stroke-width="${b}" stroke-dasharray="${s}"/></svg>${esc(n)}</span>`).join("")}</p>`;
  }
  // dasselbe für Werte ohne Reihenfolge, zum Beispiel Himmelsrichtungen
  function optBalken(o, K) {
    const q = K.reihen[0], mi = Math.min(...q.y), ma = Math.max(...q.y), g = Math.max(ma - mi, 1);
    return `<div class="wt-obal">${K.x.map((x, i) => `<div${i === q.b ? ' class="b"' : ""}><span>${esc(o.namen[x])}${i === K.ist ? " (eingestellt)" : ""}</span><i style="width:${(8 + (q.y[i] - mi) / g * 92).toFixed(1)}%"></i><b>${eur(q.y[i])}</b></div>`).join("")}</div>`;
  }
  // Eigene Linien über derselben Achse (Vorlauftemperatur): je Linie Tiefpunkt markiert, Achse trägt den Zeitraum. Skala beginnt nicht bei null
  // o: { name, achse, ist, einheit = "°C", istWort = "heute", schritt = 5, nur: [[Zeilen breit], [Zeilen schmal]], linien(w, S) → [Linie, …], satz(K, tief, rund), spalten: [...], hinweis, setze? }
  // Linie: { name, punkt: "Bestpunkt …", farbe: "--wt2", p: [{ x, y, wort, zeile: [...] }], marken: [{ x, text }] }; S(posten) gibt die Kosten eines Postens über den Zeitraum
  const tief = l => l.p.reduce((a, c) => c.y < a.y - .5 ? c : a), rund = v => eur(Math.round(v / 100) * 100);
  function linBild(o, K, W = 940) {
    const k = W < 600, eh = o.einheit ?? "°C", st5 = o.schritt || 5, H = k ? 470 : 500, r = 24, ob = k ? 106 : 84, u = 60, L = K.linien, alle = L.flatMap(l => l.p.map(q => q.y)), mi = Math.min(...alle), ma = Math.max(...alle), sp = Math.max(ma - mi, 100), roh = sp * 1.35 / 5, m = 10 ** Math.floor(Math.log10(roh)), st = [1, 2, 2.5, 5, 10].map(f => f * m).find(f => f >= roh);
    const y0 = Math.max(0, Math.floor((mi - sp * (k ? .42 : .24)) / st) * st), y1 = Math.ceil((ma + sp * .04) / st) * st, l = Math.max(74, 16 + 7.5 * eur(y1).length), X = L.flatMap(z => z.p.map(q => q.x)), a = Math.min(...X), b = Math.max(...X), px = x => l + 12 + (x - a) / (b - a || 1) * (W - l - r - 12), py = y => ob + (y1 - y) / (y1 - y0) * (H - ob - u);
    const T = (x, y, s, c = "", an = "middle") => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${an}" class="wt-li${c}">${s}</text>`, an = (x, n) => x - n * 4.2 < l ? "start" : x + n * 4.2 > W - 4 ? "end" : "middle"; let h = "";
    for (let v = y0, i = 0; v <= y1 + 1e-6; v += st / 4, i++) h += `<line x1="${l}" x2="${W - r}" y1="${py(v)}" y2="${py(v)}" stroke="var(--line)"${i % 4 ? ' stroke-width=".7" opacity=".55"' : ""}/>` + (i % 4 ? "" : T(l - 8, py(v) + 5, eur(v), "", "end"));
    for (let x = Math.ceil(a / st5) * st5; x <= b; x += k && (b - a) / st5 > 5 ? 2 * st5 : st5) h += T(px(x), H - u + 22, fmt(x));
    h += T((l + W - r) / 2, H - 10, esc(o.achse)) + T(2, 20, `Lebenszykluskosten über ${K.T} Jahre`, " wt-ob", "start") + o.nur[k ? 1 : 0].map((z, i) => T(2, 42 + i * 19, esc(z), "", "start")).join("");
    L.forEach(z => { h += `<polyline fill="none" stroke="var(${z.farbe})" stroke-width="3.6" stroke-linejoin="round" points="${z.p.map(q => px(q.x).toFixed(1) + "," + py(q.y).toFixed(1)).join(" ")}"/>`; });
    if (L[1]) { const p = tief(L[0]), q = tief(L[1]); if (Math.abs(px(p.x) - px(q.x)) < (k ? 210 : 260) && Math.abs(py(p.y) - py(q.y)) < 48) L[1].ab = py(p.y) - py(q.y) + 74; }
    L.forEach(z => { const q = tief(z), x = px(q.x), y = py(q.y), t = [`${z.punkt}: ${fmt(q.x, q.x % 1 ? 1 : 0)} ${eh}`, k ? [rund(q.y)] : [[rund(q.y), q.wort].filter(Boolean).join(", ")]].flat(), A = an(x, Math.max(...t.map(s => s.length)));
      h += `<line x1="${x}" x2="${x}" y1="${y}" y2="${H - u}" stroke="var(${z.farbe})" stroke-dasharray="3 5"/><circle cx="${x}" cy="${y}" r="8" fill="var(${z.farbe})" stroke="var(--panel)" stroke-width="2"/>` + t.map((s, i) => T(A === "start" ? x + 2 : x, y + (z.ab || 28) + i * 20, esc(s), i ? "" : " wt-ob", A)).join(""); });
    L.forEach(z => (z.marken || []).forEach(m => { const q = z.p.find(c => c.x === m.x); if (q) h += `<circle cx="${px(q.x)}" cy="${py(q.y)}" r="5" fill="var(${z.farbe})"/>` + T(px(q.x), py(q.y) - 14, esc(m.text), "", an(px(q.x), m.text.length)); }));
    const z = L[0], q = z.p.find(c => c.x === K.ist0), g = tief(z); if (q && Math.abs(q.x - g.x) > (b - a) * .04) h += `<circle cx="${px(q.x)}" cy="${py(q.y)}" r="7" fill="var(--panel)" stroke="var(${z.farbe})" stroke-width="3"/>` + T(px(q.x) - 6, py(q.y) - 16, `${o.istWort || "heute"}: ${fmt(q.x, q.x % 1 ? 1 : 0)} ${eh}`, " wt-ob", "end");
    return `<svg class="wt-kurve" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.name)}: Lebenszykluskosten über ${K.T} Jahre. ${L.map(z => `${esc(z.name)} am günstigsten bei ${fmt(tief(z).x)} ${eh} mit ${rund(tief(z).y)}`).join(", ")}">${h}</svg><p class="wt-leg" data-nosatz>${L.map(z => `<span><svg width="30" height="10" aria-hidden="true"><line x1="0" x2="30" y1="5" y2="5" stroke="var(${z.farbe})" stroke-width="3.6"/></svg>${esc(z.name)}</span>`).join("")}</p>`;
  }
  const linTab = (o, K, eh = o.einheit ?? "°C", st5 = o.schritt || 5) => K.linien.map(z => `<h5>${esc(z.name[0].toUpperCase() + z.name.slice(1))}</h5><div class="wt-scr"><table><thead><tr><th>${esc(o.kopf || "Vorlauf")}</th><th>Kosten</th>${o.spalten.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${z.p.filter(q => q.x % st5 === 0 || (z.marken || []).some(m => m.x === q.x) || q === tief(z) || q.x === K.ist0).map(q => `<tr${q === tief(z) ? ' class="wt-s"' : ""}><td>${fmt(q.x, q.x % 1 ? 1 : 0)} ${eh}</td><td class="wt-nb">${rund(q.y)}</td>${q.zeile.map(c => `<td class="wt-nb">${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`).join("");
  async function optRechne(o, w) {
    if (o.linien) return { T: w.T, ist0: o.ist, linien: o.linien(w, p => rechne({ posten: [p] }, w).summe) };
    const x = [...o.x]; if (!o.namen && o.ist != null && !x.some(q => Math.abs(q - o.ist) < 1e-6)) { x.push(o.ist); x.sort((a, b) => a - b); }
    const roh = await Promise.all(x.map(q => o.reihen(q))), real = ((1 + w.zins / 100) / (1 + w.infl / 100) - 1) * 100;
    const reihen = roh[0].map((r0, i) => { const y = roh.map(r => { const q = r[i], W_ = q.T ? { ...w, T: q.T } : w, s = q.wert ?? rechne(q, W_).summe; return o.jeJahr ? s * Wirtschaft.annuitaet(real, W_.T) : s; }); let b = 0; y.forEach((v, k) => { if (v < y[b] - .5) b = k; });
      // Aufteilung für das Diagramm: alles rund um den Kauf (mit Förderung, Ersatz und Restwert) und alles, was jedes Jahr anfällt
      const inv = r0.posten && !o.jeJahr && !o.namen ? roh.map(r => rechne(r[i], r[i].T ? { ...w, T: r[i].T } : w).posten.reduce((s, p) => s + (["invest", "einmal", "ende"].includes(p.art) ? p.lzk : 0), 0)) : null;
      return { name: r0.name, y, b, inv, bet: inv && y.map((v, k) => v - inv[k]) }; });
    // Was kostet es unterhalb des zulässigen Bereichs? Nur für den Satz im Feld, die Kurve zeigt diese Werte nicht
    let duenn = null; if (o.luecke) { const D = []; for (let c = 2; c < o.luecke.bis; c += 1) { const r = (await o.reihen(c))[0]; D.push(r.wert ?? rechne(r, r.T ? { ...w, T: r.T } : w).summe); } if (D.length) duenn = Math.min(...reihen[0].y.slice(1)) - Math.min(...D); }
    return { x, reihen, duenn, ist: x.findIndex(q => o.namen ? q === o.ist : Math.abs(q - o.ist) < 1e-6) };
  }
  function optSatz(o, K, T) {
    if (K.linien) return o.satz(K, tief, rund);
    const q = K.reihen[0], x = K.x[q.b], best = `<b>${esc(o.worte(x))}</b>`, je = o.jeJahr ? " im Jahr" : ` über ${T} Jahre`; let t;
    if (K.ist === q.b) t = `${best} ist am günstigsten, und genau das ist eingestellt.`;
    else if (K.ist < 0) t = `${best} ist am günstigsten.`;
    else { const d = q.y[K.ist] - q.y[q.b]; t = knapp(K) ? `Es macht kaum einen Unterschied: ${best} und ${esc(o.worte(K.x[K.ist]))} kosten fast gleich viel.` : `${best} ist am günstigsten. Das spart ${eur(d)}${je} gegenüber dem, was eingestellt ist: ${esc(o.worte(K.x[K.ist]))}.`; }
    if (!o.namen) { let a = q.b, b = q.b; const g = q.y[q.b] + Math.max(Math.abs(q.y[q.b]) * .01, 1); while (a > (o.ohne ? 1 : 0) && q.y[a - 1] <= g) a--; while (b < K.x.length - 1 && q.y[b + 1] <= g) b++; if (b - a > 1 && !(o.ohne && q.b === 0)) t += ` Von ${fmt(K.x[a], K.x[a] % 1 ? 1 : 0)} bis ${fmt(K.x[b], K.x[b] % 1 ? 1 : 0)} ${o.einheit} liegen die Kosten höchstens 1 % auseinander.`; }
    if (o.ohne && q.b === 0) { let k = 1; q.y.forEach((v, i) => { if (i && v < q.y[k] - .5) k = i; }); t += ` Wenn doch, dann am besten: ${esc(o.worte(K.x[k]))}.`; }
    if (!o.namen && q.b === K.x.length - 1 && !o.ohne) t += " " + esc(o.rand || "Das ist der größte Wert, den der Rechner hier prüft.");
    K.reihen.slice(1).forEach(r => { t += ` ${esc(r.name[0].toUpperCase() + r.name.slice(1))}: ${esc(o.worte(K.x[r.b]))}.`; });
    if (o.dazu) t += " " + esc(o.dazu(x));
    return t;
  }
  const knapp = K => { if (K.linien) return true; const q = K.reihen[0]; return K.ist >= 0 && q.y[K.ist] - q.y[q.b] < Math.max(1, Math.abs(q.y[q.b]) * .002); };
  const optTab = (o, K) => K.linien ? linTab(o, K) : `<div class="wt-scr"><table><thead><tr><th>${esc(o.name)}</th>${K.reihen.map(r => `<th>${esc(r.name || (o.jeJahr ? "Kosten je Jahr" : "Gesamtkosten"))}</th>`).join("")}${hatDrei(K) ? "<th>davon Investition</th><th>davon Betrieb</th>" : ""}${o.neben ? o.neben.kopf.map(k => `<th>${esc(k)}</th>`).join("") : ""}</tr></thead><tbody>${K.x.map((x, i) => `<tr${i === K.reihen[0].b ? ' class="wt-s"' : ""}><td>${esc(o.worte(x))}</td>${K.reihen.map(r => `<td class="wt-nb">${eur(r.y[i])}</td>`).join("")}${hatDrei(K) ? `<td class="wt-nb">${eur(K.reihen[0].inv[i])}</td><td class="wt-nb">${eur(K.reihen[0].bet[i])}</td>` : ""}${o.neben ? o.neben.zeile(x).map(z => `<td class="wt-nb">${z}</td>`).join("") : ""}</tr>`).join("")}</tbody></table></div>`;

  const CSS = `:root{--wt1:#4f86a0;--wt2:#d06a1f;--wt3:#5c6e40;--wt4:#7a5c86;--wt5:#a8820f;--wt6:#8c3b2e;--wk1:#4f86a0;--wk2:#5c6e40;--wk3:#d9a62e;--wk4:#c9621c;--wk5:#7a5c86;--wk6:#8a917f;--wk7:#36452a;--wk8:#8c3b2e}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]){--wt1:#79acc4;--wt2:#f09a55;--wt3:#9cb86f;--wt4:#b394c0;--wt5:#f2be4a;--wt6:#dd8877;--wk1:#79acc4;--wk2:#9cb86f;--wk3:#f2be4a;--wk4:#f09a55;--wk5:#b394c0;--wk6:#a5ac97;--wk7:#5f7a45;--wk8:#dd8877}}
.wt-bal{display:grid;gap:12px;margin:6px 0 0}.wt-bz{display:flex;justify-content:space-between;gap:12px;font-size:16px}.wt-bz b{white-space:nowrap;font-variant-numeric:tabular-nums}
.wt-bar{display:flex;height:28px;margin-top:3px}.wt-bar span{display:flex;height:100%;flex:none}.wt-bar .wt-m{flex-direction:row-reverse;border-right:2px solid var(--fg)}.wt-bar i{display:block;flex:none;border-right:2px solid var(--panel)}.wt-bn{overflow:hidden}.wt-bn u{display:flex;align-items:center;justify-content:center;flex:0 1 auto;min-width:0;box-sizing:border-box;height:100%;border:1.5px dashed var(--muted);border-left:0;text-decoration:none;opacity:.75}@media(max-width:620px){.wt-bn em.wt-br{display:none}}.wt-kopf h2{flex:1 1 auto;min-width:0}.wt-kopf .wt-dr{flex:none}.wt-bn em{font:500 14px var(--body);color:var(--fg);white-space:nowrap}.wt-um{display:flex;gap:0;margin:14px 0 10px;max-width:460px}.wt-um button{display:block!important;flex:1 1 0;font:600 16px/1.2 var(--body)!important;min-height:52px;padding:7px 12px!important;border:1px solid var(--hc-gruen)!important;background:var(--field)!important;color:var(--fg)!important;cursor:pointer;border-radius:0;text-align:center;width:auto}.wt-um button:first-child{border-radius:5px 0 0 5px}.wt-um button:last-child{border-radius:0 5px 5px 0;border-left:0!important}.wt-um button small{display:block;font:400 13px/1.3 var(--body);color:inherit;opacity:.85;margin-top:2px}.wt-um button[aria-pressed=true]{background:var(--hc-gruen)!important;color:#fff!important}.wt-umk{margin:0}.wt-zeit{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:4px 0 12px}.wt-zeit span{font-size:14px;color:var(--muted);margin-right:4px}.wt-zeit button{font:500 14px/1.2 var(--body)!important;min-height:38px;padding:5px 11px!important;border:1px solid var(--line)!important;border-radius:4px;background:var(--field)!important;color:var(--fg)!important;cursor:pointer;width:auto}.wt-zeit button[aria-pressed=true]{background:var(--hc-gruen)!important;color:#fff!important}.wt-lz h3{font-size:18px;line-height:1.3;margin:6px 0 4px}.wt-lz p{max-width:74ch;margin:0 0 8px}.wt-lz .wt-n{font-size:14px;color:var(--muted)}.wt-dr{display:flex;gap:8px}
.wt-leg{display:flex;flex-wrap:wrap;gap:4px 18px;margin:10px 0 6px!important;font-size:14px!important;color:var(--muted);max-width:none!important}.wt-leg span{display:inline-flex;align-items:center;gap:6px}.wt-leg span>i{width:12px;height:12px;border-radius:2px;flex:none}.wt-leg svg{flex:none;width:30px;display:block}
.wt-kurve{display:block;width:100%;height:auto}.wt-kurve text{font:400 14px var(--body);fill:var(--muted)}.wt-kurve text.wt-li{font-size:15.5px;paint-order:stroke;stroke:var(--panel);stroke-width:5px;stroke-linejoin:round}@media(max-width:560px){.wt-dr{gap:6px}.wt-dr .wt-zu{padding-left:9px!important;padding-right:9px!important}}.wt-erk{margin:10px 0}.wt-erk>summary{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:6px 14px;border:1px solid var(--line);border-radius:4px;background:var(--field);color:var(--fg);font:600 15px/1.2 var(--body);cursor:pointer;list-style:none}.wt-erk>summary::-webkit-details-marker{display:none}.wt-erk>summary::before{content:"i";display:grid;place-items:center;width:20px;height:20px;border-radius:50%;border:1.5px solid currentColor;font-size:13px}.wt-erk>div{border-left:3px solid var(--line);padding:2px 0 2px 14px;margin:10px 0}.wt-erk .wt-hin{border:1px solid var(--hc-gold);border-radius:6px;padding:10px 12px}.wt-opt h5{margin:12px 0 4px;font-size:15px}
.wt-kurve .wt-ob{font-weight:600;fill:var(--fg)}.wt-obal{display:grid;gap:7px;margin:8px 0 12px}.wt-obal>div{display:grid;grid-template-columns:190px minmax(0,1fr) 92px;gap:12px;align-items:center;font-size:15px}.wt-obal i{display:block;height:20px;border-radius:2px;background:var(--wk1)}.wt-obal .b i{background:var(--wk4)}.wt-obal .b{font-weight:600}.wt-obal b{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.wt-zahl{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:4px 0 18px}.wt-zahl div{padding:12px 14px;border:1px solid var(--line);border-radius:4px;background:var(--field)}.wt-zahl b{display:block;font-size:26px;line-height:1.15;font-variant-numeric:tabular-nums}.wt-zahl span{font-size:14px;color:var(--muted);line-height:1.35;display:block;margin-top:3px}
.wt-o{padding:12px 0;border-top:1px solid var(--line)}.wt-o>p{margin:0 0 8px}.wt-o h4{font:600 16px/1.3 var(--body);margin:0 0 3px;color:var(--fg);text-transform:none;letter-spacing:0}.wt button.wt-k.wt-nimm{background:var(--hc-gruen);color:#fff;border-color:var(--hc-gruen);min-height:44px;padding:6px 16px}.wt-oz{display:flex;flex-wrap:wrap;gap:4px 18px;align-items:center}.wt .wt-o details{margin:0;min-width:0;flex:1 1 100%}.wt .wt-oz[data-warte]{opacity:.5}
.wt details.wt-auf{border-top:1px solid var(--line);margin:0}.wt details.wt-auf:last-of-type{border-bottom:1px solid var(--line)}.wt details.wt-auf>summary{min-height:52px;display:flex;align-items:center;gap:10px;font-size:17px;list-style:none}.wt details.wt-auf>summary::-webkit-details-marker{display:none}.wt details.wt-auf>summary::before{content:"";flex:none;width:9px;height:9px;border:solid var(--fg);border-width:0 2px 2px 0;transform:rotate(-45deg);margin:0 4px 0 3px}.wt details.wt-auf[open]>summary::before{transform:rotate(45deg)}.wt-auf>summary small{color:var(--muted);font-weight:400;font-size:14px;margin-left:auto;text-align:right}.wt-auf>div{padding:2px 0 18px}
.wt-knopf{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;margin:12px 0}
.wt-knopf button,.wt .wt-gross{font:600 17px/1.2 var(--body)!important;min-height:48px;padding:10px 20px!important;border:0!important;border-radius:4px;background:var(--hc-gruen)!important;color:#fff!important;cursor:pointer;width:auto}
.wt-knopf button:hover,.wt .wt-gross:hover{background:var(--hc-oliv)!important}.wt-knopf span{font-size:15px;color:var(--muted)}
.wt{width:min(1040px,calc(100vw - 20px));max-width:none;max-height:calc(100dvh - 20px);padding:0;border:1px solid var(--line);border-radius:6px;background:var(--panel);color:var(--fg);font:16px/1.5 var(--body);overflow:auto}
.wt::backdrop{background:rgb(20 24 15/.55)}.wt *{box-sizing:border-box}
.wt-kopf{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 22px;background:var(--panel);border-bottom:1px solid var(--line)}
.wt h2{font-size:23px;line-height:1.2;margin:0}.wt h3{font-size:18px;line-height:1.3;margin:26px 0 6px}.wt p{margin:0 0 10px;max-width:74ch;font-size:16px}
.wt-in{padding:16px 22px 26px}.wt .wt-faz{font-size:20px;line-height:1.4}.wt .wt-n{font-size:14px;color:var(--muted)}
.wt .wt-zu,.wt .wt-k{font:500 15px/1.2 var(--body);min-height:44px;padding:6px 14px;border:1px solid var(--line);border-radius:4px;background:var(--field);color:var(--fg);cursor:pointer;width:auto}
.wt .wt-k{min-height:34px;padding:4px 10px;font-size:14px}.wt .wt-k[aria-pressed=true]{background:var(--hc-gruen);color:#fff}
.wt-sicht{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}.wt-sicht .wt-k{min-height:44px}
.wt-scr{overflow-x:auto}.wt table{border-collapse:collapse;width:100%;font-size:15px;font-variant-numeric:tabular-nums;margin:0}
.wt th,.wt td{padding:7px 8px;border:0;border-bottom:1px solid var(--line);text-align:right;vertical-align:top;background:none;color:var(--fg);font-size:15px}
.wt th{font-weight:600;text-transform:none!important;letter-spacing:0!important;font-family:var(--body)}.wt th:first-child,.wt td:first-child{text-align:left;padding-left:0}.wt td small{display:block;color:var(--muted);font-size:14px;line-height:1.35}
.wt tr.wt-s td{font-weight:700;border-top:2px solid var(--fg)}.wt td.wt-nb{white-space:nowrap}.wt .wt-wo{background:none;border:0;padding:0;font:inherit;color:inherit;text-align:left;cursor:pointer;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px;min-height:0}.wt .wt-wo::before{content:"";display:inline-block;width:0;height:0;border:5px solid transparent;border-left-color:currentColor;border-right:0;margin-right:7px;transition:transform .15s}.wt .wt-wo[aria-expanded=true]::before{transform:rotate(90deg)}.wt .wt-wz td{text-align:left;padding:10px 12px;background:var(--bg,transparent);white-space:normal;line-height:1.5}.wt .wt-wz ul{margin:0 0 8px;padding-left:18px}.wt .wt-wz p{margin:0 0 6px}
.wt-pr{display:grid;gap:0}.wt-pr>div{display:grid;grid-template-columns:minmax(0,1fr) 215px;gap:4px 16px;align-items:center;padding:9px 0;border-bottom:1px solid var(--line)}
.wt-pr small{display:block;color:var(--muted);font-size:14px;line-height:1.4}.wt-e{display:flex;align-items:center;gap:8px}
.wt input{font:400 16px/1.2 var(--body);width:112px;min-height:44px;padding:6px 8px;text-align:right;border:1px solid var(--line);border-radius:4px;background:var(--field);color:var(--fg);font-variant-numeric:tabular-nums}.wt input:invalid{border-color:var(--bad)}
.wt-an,.wt-en{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 34px}@media(max-width:760px){.wt-an,.wt-en{grid-template-columns:minmax(0,1fr)}}
.wt :focus-visible{outline:3px solid var(--hh);outline-offset:1px}.wt details{border:0;padding:0;margin:12px 0 0;background:none}.wt summary{cursor:pointer;font-weight:600;padding:6px 0;font-size:16px}
@media(max-width:620px){.wt-kopf{padding:10px 14px}.wt-in{padding:14px 14px 22px}.wt h2{font-size:20px}.wt-pr>div{grid-template-columns:minmax(0,1fr)}.wt .wt-faz{font-size:18px}.wt-zahl{gap:6px}.wt-zahl div{padding:9px 8px}.wt-zahl b{font-size:19px}.wt-zahl span{font-size:13px}.wt-obal>div{grid-template-columns:minmax(0,1fr) auto}.wt-obal i{grid-column:1/-1;grid-row:2}.wt-auf>summary small{display:none}}
@media print{.wt-knopf{display:none}}`;

  function an(o) {
    if (!document.getElementById("wt-css")) document.head.insertAdjacentHTML("beforeend", `<style id="wt-css">${CSS}</style>`);
    let sicht = o.sichten ? o.sichten[0][0] : null, D = null, E = [], w = null, nr = 0, vorher = null;
    const d = document.createElement("dialog"); d.className = "wt"; d.setAttribute("aria-label", "Wirtschaftlichkeit nach VDI 4703"); d.dataset.noinfo = "";
    d.innerHTML = `<div class="wt-kopf"><h2>Wirtschaftlichkeit nach VDI 4703</h2><span class="wt-dr"><button type="button" class="wt-zu wt-druck">Drucken</button><button type="button" class="wt-zu">Schließen</button></span></div><div class="wt-in"><div class="wt-sicht"></div><div class="wt-a" aria-live="polite"></div>
<div class="wt-b"><div class="wt-opt" hidden></div>
<h3 data-nosatz>Das kannst du einstellen</h3><div class="wt-en"></div>
<h3 data-nosatz>Mehr Zahlen</h3>
<details class="wt-auf" data-t="tab"><summary>Alle Kosten im Einzelnen<small>Tabelle</small></summary><div class="wt-tab"></div></details>
<details class="wt-auf" data-t="pr"><summary>Preise für die Anschaffung<small>Richtpreise mit Quelle, änderbar</small></summary><div><p>Die Preise trägt der Rechner selbst ein. Überschreib sie, sobald du ein Angebot hast. Sie gelten dann auch im Rechner dahinter.</p><div class="wt-pr"></div></div></details>
<details class="wt-auf" data-t="an"><summary>Zins und Preissteigerung<small>Standardwerte mit Quelle, änderbar</small></summary><div><div class="wt-an"></div><p class="wt-n" style="margin-top:8px"></p></div></details>
<details class="wt-auf" data-t="fa"><summary>Rechenweg und Faktoren<small>Finanz-, Nutzungs- und Preisfaktor</small></summary><div class="wt-c"></div></details></div></div>`;
    document.body.append(d);
    const q = s => d.querySelector(s), jetzt = () => { const x = Wirtschaft.werte(); return D && D.T ? { ...x, T: Math.max(1, Math.round(D.T)) } : x; };
    async function holen() { const n = ++nr; let x; try { x = await o.daten(sicht); } catch (e) { console.error(e); x = { leer: "Die Werte ließen sich nicht berechnen. Prüfe die Eingaben im Rechner." }; } if (n !== nr) return false; D = x; w = jetzt(); return true; }
    function preise() {
      q(".wt-pr").innerHTML = (D.preise || []).map((p, i) => { const r = PREISE[p.von] || {}, richt = p.richt ?? r.wert;
        const quelle = r.q ? `${r.u ? `<a href="${r.u}" target="_blank" rel="noopener">${r.q}</a>` : r.q}${r.stand ? `, Stand ${r.stand}` : ""}` : "";
        return `<div><div><label for="wt_p${i}">${esc(p.name)}</label><small>${[p.text ? esc(p.text) : richt != null ? `Richtpreis ${fmt(richt)} ${p.einheit}` : "", quelle].filter(Boolean).join(". ")}</small></div><div class="wt-e">${p.setze ? `<input id="wt_p${i}" type="number" inputmode="decimal" min="0" step="any" required data-p="${i}" value="${Math.round(p.wert * 100) / 100}">` : `<b id="wt_p${i}">${fmt(p.wert)}</b>`}<span>${p.einheit}</span>${p.setze && richt != null ? `<button type="button" class="wt-k" data-richt="${i}" data-w="${richt}"${Math.abs(richt - p.wert) < .5 ? " hidden" : ""}>Richtpreis</button>` : ""}</div></div>`; }).join("");
    }
    let RG = [];
    const wirken = () => (typeof o.energie === "function" ? o.energie() : o.energie) || [];
    function annahmen() {
      const S = Standard, K = ["T", "zins", "infl", ...wirken()], box = q(".wt-an"), en = q(".wt-en"); box.innerHTML = en.innerHTML = ""; RG = [];
      K.forEach(k => { const g = Wirtschaft.REGLER(k, "wt_" + k); if (k === "T" && D.T) Object.assign(g, { max: 20, gmax: 20, knoepfe: null, wahr: null, hole: () => w.T, setze: x => { D.setzeT(Math.round(x)); neu(); }, text: () => "So lange behältst du das Auto. Dieser Zeitraum gehört nur zu diesem Rechner." });
        const r = S.regler(g); RG.push(r); (k === "T" ? en : box).append(r.el); });
      (D.energie || []).forEach((p, i) => { const E1 = S.ENERGIE[p.art], r = S.regler({ id: "wt_e" + i, name: p.name, einheit: p.einheit || E1.einheit, min: E1.min, max: E1.max, gmin: 0, gmax: 20, schritt: E1.schritt, d: E1.d, wahl: E1.w, hole: () => D.energie[i].wert, setze: x => { D.energie[i].wert = x; D.energie[i].setze(x); neu(); } }); RG.push(r); en.append(r.el); });
      q(".wt-an+p").textContent = `${D.T ? "Zins, Inflation und Preissteigerung gelten für alle Rechner." : "Diese Werte gelten für alle Rechner."} Der Zeitraum steht oben. Der gelbe Bereich zeigt, was üblich ist, der orange Strich den wahrscheinlichsten Wert. Quellen zuletzt geprüft am ${S.STAND}.`;
      if (window.Info && Info.attribute) try { Info.attribute(); } catch (e) {}
    }
    Wirtschaft.hoeren(() => { if (d.open) neu(); });
    let HER = [], um = "l";
    function ergebnis() {
      const leer = D.leer; q(".wt-b").hidden = !!leer; if (leer) { q(".wt-a").innerHTML = `<p class="wt-faz">${esc(leer)}</p>`; return; }
      E = D.varianten.map(v => rechne(v, w));
      const rang = [...E].sort((a, b) => a.summe - b.summe), b = rang[0], z = rang[1], T = w.T, B = [...E].sort((x, y) => x.verlauf[0] - y.verlauf[0])[0], nm = e => `<b>${esc(e.name)}</b>`;
      const herein = E.map(e => { if (e === B) return null;
        const f = t => (B.verlauf[t] + (t === T ? B.rest : 0)) - (e.verlauf[t] + (t === T ? e.rest : 0)); let t = T + 1; while (t > 0 && f(t - 1) >= 0) t--;
        return t > T ? (e.summe < B.summe ? "erst durch den Restwert am Ende" : "nicht in dieser Zeit") : t === 0 ? "sofort" : `nach ${t} ${t === 1 ? "Jahr" : "Jahren"}`; });
      q(".wt-a").innerHTML = `<p class="wt-faz">${!z || Math.round(z.summe) === Math.round(b.summe) ? `Über ${T} Jahre kosten die günstigsten Varianten gleich viel: ${eur(b.summe)}.` : `Über ${T} ${T === 1 ? "Jahr" : "Jahre"} ist ${nm(b)} am günstigsten. Das sind ${eur(z.summe - b.summe)} weniger als bei ${nm(z)}.`}${E.some(e => e.zusatz.length) ? " Das sind reine Kosten, ohne den Nutzen. Er steht unter der Summe." : ""}</p>`
        + zahlen(b, z, B, herein[E.indexOf(b)], T) + `<div class="wt-umb">${knoepfe(um, "wann es bezahlt ist", "was es insgesamt kostet")}<div data-uml${um === "l" ? "" : " hidden"}><h3 data-nosatz>Kosten der Varianten im Lebenszyklus von ${jahren(T)}</h3>${balken(E, T)}</div><div data-uma${um === "a" ? "" : " hidden"}><h3 data-nosatz>Kosten Jahr für Jahr über ${jahre(T)}</h3><div class="wt-ver"></div></div></div>`;
      q(".wt-ver").innerHTML = `${verlauf(E, T, d.clientWidth && d.clientWidth < 620 ? 430 : 940, bezahlt(E, T))}<p class="wt-n">Alles in Euro von heute. Wo sich zwei Linien schneiden, hat die teurere Anschaffung ihren Mehrpreis hereingeholt.${E.some(e => Math.abs(e.rest) > .5) ? " Am Ende fallen die Linien um den Restwert." : ""}</p>`;
      const offen = [...q(".wt-tab").querySelectorAll('[aria-expanded="true"]')].map(k => k.textContent.split(":")[0]); HER = [B, herein];
      q(".wt-tab").innerHTML = `<p class="wt-n">Tippe auf eine Zeile: Dann siehst du, wie sich der Betrag zusammensetzt und woher die Preise kommen.</p>` + kosten(E, w, D, B, herein) + (D.hinweis ? `<p class="wt-n" style="margin-top:10px">${esc(D.hinweis)}</p>` : "");
      q(".wt-tab").querySelectorAll("[data-wo]").forEach(k => offen.includes(k.textContent.split(":")[0]) && k.click());
      faktoren();
    }
    // drei große Zahlen: gegenüber der Variante mit dem kleinsten Kaufpreis, sonst gegenüber der nächstbesten
    function zahlen(b, z, B, h, T) {
      if (!z || E.some(e => e.zusatz.length)) return ""; const g = b === B ? z : B, d = g.summe - b.summe;
      return `<div class="wt-zahl"><div><b>${eur(d)}</b><span>gespart über ${T} ${T === 1 ? "Jahr" : "Jahre"} gegenüber ${esc(g.name)}</span></div><div><b>${eur(g.annuitaet - b.annuitaet)}</b><span>gespart je Jahr, mit Zins gerechnet</span></div><div><b>${b === B ? "sofort" : esc(h.replace("nach ", "").replace(/Jahren$/, "Jahre"))}</b><span>${b === B ? "günstiger, schon beim Kauf" : h.startsWith("nach ") ? "bis der Mehrpreis hereingeholt ist" : "ist der Mehrpreis hereingeholt"}</span></div></div>`;
    }
    // Beste Größe: nacheinander rechnen, damit die Regler nicht stocken; ein neuer Aufruf bricht den alten ab
    let on = 0, OK = [];
    async function beste(gleich) {
      const n = ++on, O = D.optimum || [], el = q(".wt-opt"); el.hidden = !O.length; if (!O.length) { el.innerHTML = ""; return; }
      const kenn = O.map(o => o.name).join("|"); if (el.dataset.k !== kenn) { el.dataset.k = kenn; el.innerHTML = `<h3 data-nosatz>Was ist am besten?</h3>` + O.map((o, i) => `<div class="wt-o"><h4>${esc(o.name)}</h4><p data-os="${i}">Wird gerechnet …</p><div data-ob="${i}"></div><div class="wt-oz" data-warte="1"><button type="button" class="wt-k wt-nimm" data-nimm="${i}" hidden>Übernehmen</button><details><summary>Zahlen ansehen</summary><div data-ok="${i}"></div></details></div></div>`).join(""); }
      if (!gleich) await new Promise(r => setTimeout(r, 300));
      for (let i = 0; i < O.length; i++) { if (n !== on) return; let K; try { K = await optRechne(O[i], w); } catch (e) { console.error(e); continue; } if (n !== on) return; OK[i] = K; const o = O[i], z = el.querySelectorAll(".wt-oz")[i];
        el.querySelector(`[data-os="${i}"]`).innerHTML = o.satz && !K.linien ? o.satz(K, w) : optSatz(o, K, w.T); const k = el.querySelector(`[data-nimm="${i}"]`); k.hidden = !o.setze || knapp(K) || !!o.passt && !o.passt(K); delete z.dataset.warte;
        el.querySelector(`[data-ob="${i}"]`).innerHTML = o.zeichne ? o.zeichne(K, w, d.clientWidth && d.clientWidth < 620 ? 430 : 940) : hatDrei(K) ? optDrei(o, K, d.clientWidth && d.clientWidth < 620 ? 430 : 940) + `${lueckeUnten(o, K)}${o.erklaer ? `<details class="wt-erk"${el.querySelector(`[data-ob="${i}"] .wt-erk[open]`) ? " open" : ""}><summary>${esc(o.erklaer.titel)}</summary><div>${o.erklaer.html}</div></details>` : ""}<p class="wt-n">Alles über ${w.T} Jahre in Euro von heute.</p>` : "";
        el.querySelector(`[data-ok="${i}"]`).innerHTML = optBild(o, K, d.clientWidth && d.clientWidth < 620 ? 430 : 940) + optTab(o, K); await new Promise(r => setTimeout(r)); }
    }
    const optBild = (o, K, W) => K.linien ? `<p class="wt-n">${esc(o.hinweis)}</p>` : o.zeichne ? `<p class="wt-n">${esc(o.hinweis || "")}</p>` : (o.namen ? optBalken(o, K) : optKurve(o, K, W)) + `<p class="wt-n">${o.jeJahr ? "Kosten je Jahr" : `Alle Kosten über ${w.T} Jahre`} in Euro von heute. ${o.namen ? "Die Balken zeigen den Abstand zur günstigsten Lösung und beginnen nicht bei null." : hatDrei(K) ? "Die Gesamtkosten vergrößert: Die Skala beginnt nicht bei null." : "Die Skala beginnt nicht bei null."}${o.hinweis ? " " + esc(o.hinweis) : ""}</p>`;
    const zeilen = () => [...new Set(E.flatMap(e => e.posten.filter(p => p.art === "ende" || Math.abs(p.lzk) >= .5).map(p => p.name)))];
    function faktoren() {
      const P = E.flatMap(e => e.posten).filter(p => p.art !== "ende" && Math.abs(p.lzk) >= .5), T = w.T;
      const Z = [...new Set(P.map(p => p.name))].map(n => { const g = P.filter(p => p.name === n), p = g[0], gl = k => g.every(x => Math.abs(x[k] - p[k]) < 1e-9), tn = gl("tn") || p.art !== "invest";
        const wort = p.art === "invest" ? (!tn ? "Kauf mit Ersatz und Restwert." : p.tn < T ? `1 € Kaufpreis wird mit Ersatz alle ${fmt(p.tn)} Jahre und Restwert zu ${fmt(p.ff, 2)} €.` : p.tn > T ? `Hält ${fmt(p.tn)} Jahre, länger als gerechnet wird. Der Restwert ist abgezogen.` : "Hält genau so lange, wie gerechnet wird: 1 € bleibt 1 €.")
          : p.art === "einmal" ? "Zählt einmal am Anfang." : p.gleich ? "Schwankt von Jahr zu Jahr, hier als gleich hoher Betrag je Jahr." : `1 € im Jahr, der jährlich um ${fmt(p.j, 1)} % steigt, wird über ${T} Jahre zu ${fmt(p.ff, 2)} €.`;
        return `<tr><td>${esc(n)}<small>${wort}</small></td><td>${tn ? fmt(p.ff, 3) : "je Variante"}</td><td>${p.nf === 1 ? "1" : fmt(p.nf)}</td><td class="wt-nb">${!gl("pf") ? "je Variante" : p.pf === 1 ? "1" : fmt(p.pf, 3) + " " + (p.einheit || "€").split("|")[0]}</td><td class="wt-nb"><b>${gl("bf") ? fmt(p.bf, 3) : "je Variante"}</b> ${gl("bf") ? (p.einheit || "").split("|")[1] || (p.art === "jahr" ? "€ je €/a" : "€ je €") : ""}</td></tr>`; }).join("");
      q(".wt-c").innerHTML = `<p>Jede Angabe wird mit ihrem Berechnungsfaktor multipliziert: Bf = Ff × Nf × Pf. Der Finanzfaktor Ff sagt, was aus 1 Euro über ${T} Jahre wird, der Nutzungsfaktor Nf, wie oft er anfällt, der Preisfaktor Pf, was eine Einheit heute kostet.</p>
<div class="wt-scr"><table><thead><tr><th>Produktmerkmal</th><th>Finanz&shy;faktor Ff</th><th>Nutzungs&shy;faktor Nf</th><th>Preis&shy;faktor Pf</th><th>Berechnungs&shy;faktor Bf</th></tr></thead><tbody>${Z}</tbody></table></div>
<p style="margin-top:18px"><button type="button" class="wt-gross wt-lzk">Im Lebenszyklus-Rechner öffnen</button></p><p class="wt-n">Dort siehst du jeden Faktor Schritt für Schritt für 1 Euro und kannst eigene Varianten ergänzen. Was dort kein eigenes Feld hat, steht als gleichwertiger Betrag unter „Weitere Kosten“ oder „Feste Einnahmen“.${D.T && D.T !== Wirtschaft.werte().T ? ` Der gemeinsame Zeitraum wird dabei für alle Rechner auf ${w.T} Jahre gestellt.` : ""}</p>`;
    }
    async function neu(alles) { if (!await holen()) return; ergebnis(); if (D.leer) return; beste(alles); RG.forEach(r => !alles && r.zeige()); if (alles) { preise(); annahmen(); }
      else (D.preise || []).forEach((p, i) => { const el = q("#wt_p" + i), k = q(`[data-richt="${i}"]`); if (!el) return; const r = p.richt ?? PREISE[p.von]?.wert; if (k) { k.hidden = Math.abs(r - p.wert) < .5; k.dataset.w = r; }
        if (el.tagName === "INPUT") { if (document.activeElement !== el) el.value = Math.round(p.wert * 100) / 100; } else el.textContent = fmt(p.wert); }); }
    function sichten() { q(".wt-sicht").hidden = !o.sichten; q(".wt-sicht").innerHTML = (o.sichten || []).map(([k, n]) => `<button type="button" class="wt-k" data-s="${k}" aria-pressed="${k === sicht}">${n}</button>`).join(""); }
    async function auf() { vorher = document.activeElement; sichten(); q(".wt-a").innerHTML = "<p>Wird gerechnet …</p>"; q(".wt-b").hidden = true; q(".wt-opt").dataset.k = ""; if (!d.open) d.showModal(); await neu(true); d.scrollTop = 0; }
    d.addEventListener("click", e => { const t = e.target;
      // Drucken: Bericht nur mit der Wirtschaftlichkeit, danach geht dieses Fenster mit derselben Ansicht wieder auf
      if (t.closest(".wt-druck")) { if (!window.Bericht) return; const s0 = sicht; d.close(); return Bericht.auf({ wirtschaft: true, danach: () => { sicht = s0; auf(); } }); }
      if (t === d || t.closest(".wt-zu")) return d.close();
      const ub = t.closest("[data-um]"); if (ub) { um = ub.dataset.um; const U = ub.closest(".wt-umb"); U.querySelectorAll("[data-um]").forEach(b => b.setAttribute("aria-pressed", String(b === ub))); U.querySelector("[data-uml]").hidden = um !== "l"; U.querySelector("[data-uma]").hidden = um !== "a"; return; }
      if (t.dataset.wo) { const z = t.closest("tr").nextElementSibling; z.hidden = !z.hidden; t.setAttribute("aria-expanded", String(!z.hidden)); return; }
      if (t.dataset.s) { sicht = t.dataset.s; q(".wt-opt").dataset.k = ""; sichten(); neu(true); return; }
      if (t.dataset.nimm) { const i = +t.dataset.nimm, K = OK[i]; if (K) { D.optimum[i].setze(K.x[K.reihen[0].b]); neu(true); } return; }
      if (t.dataset.richt) { D.preise[+t.dataset.richt].setze(+t.dataset.w); neu(); return; }
      if (t.closest(".wt-lzk")) { const L = fuerLzk(E, D, w); if (D.T) Wirtschaft.setze({ T: w.T }); Wirtschaft.uebergeben(o.quelle + (E.length > 4 ? ", die ersten vier Varianten" : ""), L, { ...D.projekt, ...raten(E, w) }); location.href = (o.pfad || "../") + "wirtschaftlichkeit/"; } });
    let warte = 0;
    d.addEventListener("input", e => { const t = e.target; e.stopPropagation(); if (!t.dataset.p || !t.validity.valid) return; const x = zahl(t.value); if (x === null) return; clearTimeout(warte);
      warte = setTimeout(() => { if (t.dataset.p) D.preise[+t.dataset.p].setze(x); neu(); }, 250); });
    d.addEventListener("close", () => { if (vorher && vorher.focus) vorher.focus(); });
    [].concat(o.nach).forEach(s => { const el = typeof s === "string" ? document.querySelector(s) : s; if (!el) return;
      const k = document.createElement("div"); k.className = "wt-knopf"; k.innerHTML = `<button type="button" aria-haspopup="dialog">Wirtschaftlichkeit</button><span>${o.text || "Investition, laufende Kosten und Ersatz nach VDI 4703"}</span>`; k.firstChild.addEventListener("click", auf);
      if (o.finde) { const f = document.createElement("button"); f.type = "button"; f.setAttribute("aria-haspopup", "dialog"); f.textContent = o.finde; k.firstChild.after(f); f.addEventListener("click", async () => { if (o.sichten && o.findeSicht) sicht = o.findeSicht; await auf(); const z = q(".wt-opt"); if (!z.hidden) d.scrollTop = z.offsetTop - q(".wt-kopf").offsetHeight - 8; }); }
      el.after(k); });
    if (location.hash === "#wirtschaftlichkeit") auf();
    const T = { auf, rechne: () => E, d,
      get eigenT() { return !!(D && D.T); },
      async bild(breite) { const s0 = sicht; if (!d.open && o.sichten) sicht = o.sichten[0][0]; if (!await holen()) return null; sicht = s0; if (D.leer) return `<p class="wt-n">${esc(D.leer)}</p>`;
        const O = (D.optimum || []).filter(x => !x.namen && !x.jeJahr), x = O[0], V = D.varianten.map(v => rechne(v, w)); if (!x) return `<h3>Kosten der Varianten im Lebenszyklus von ${jahren(w.T)}</h3>${balken(V, w.T)}`;
        const K = await optRechne(x, w), b = breite < 620 ? 430 : 940; return `<h3>${esc(x.name)}: Kosten im Lebenszyklus von ${jahren(w.T)}</h3><p>${x.satz && !K.linien ? x.satz(K, w) : optSatz(x, K, w.T)}</p>${x.zeichne ? x.zeichne(K, w, b) : hatDrei(K) ? optDrei(x, K, b) : optKurve(x, K, b)}<p class="wt-n">Alles in Euro von heute. Mehr dazu unter „Wirtschaftlichkeit“.</p>`; },
      // für den Ausdruck: rechnen, ohne das Fenster zu öffnen
      async stand(s) { if (s) sicht = s; if (!await holen() || D.leer) return { leer: D.leer || " " }; ergebnis(); const L = q(".wt-c .wt-scr"), f = L ? L.innerHTML : "", O = [];
        for (const o of D.optimum || []) { const K = await optRechne(o, w); O.push({ name: o.name, satz: o.satz && !K.linien ? o.satz(K, w) : optSatz(o, K, w.T), bild: (o.zeichne ? o.zeichne(K, w, 940) : hatDrei(K) ? optDrei(o, K, 940) : "") + lueckeUnten(o, K) + optBild(o, K, 940) }); } return { satz: q(".wt-a .wt-faz").innerHTML, E, w, T: w.T, D, optimum: O, tabelle: kosten(E, w, D, HER[0], HER[1], true).replace(/^<div class="wt-scr">|<\/div>$/g, ""), faktoren: f, balken: `<h3 style="margin:10px 0 6px">Kosten der Varianten im Lebenszyklus von ${jahren(w.T)}</h3>` + balken(E, w.T), verlauf: verlauf(E, w.T, 940, bezahlt(E, w.T)) }; }, sichten: o.sichten || null, get energie() { return wirken(); } };
    window.Tafel.letzte = T; if (o.schalter) umschalter(o.schalter, T); return T;
  }
  /* Umschalter über einer Amortisationskurve der Seite. el: das Element mit der Kurve (Selektor oder Element, bleibt stehen, auch wenn der Inhalt neu gezeichnet wird).
     „Lebenszyklus“ blendet es aus und zeigt an derselben Stelle die Kosten über die Größe mit Bestpunkt, ohne Auswahl die Kostenbalken. T.bild kann ein eigenes Bild liefern: async breite => HTML */
  function umschalter(el, T, mit = []) {
    const K = typeof el === "string" ? document.querySelector(el) : el; if (!K) return null;
    const k = document.createElement("div"), z = document.createElement("div"); k.innerHTML = knoepfe("a", "wann es bezahlt ist", "was es insgesamt kostet"); z.className = "wt-lz"; z.hidden = true; z.dataset.nosatz = ""; K.before(k); K.after(z); k.className = "wt-umk";
    const weg = [K, ...mit.map(s => typeof s === "string" ? document.querySelector(s) : s).filter(Boolean)]; let an = "a", nr = 0, wart = 0;
    const male = async () => { const n = ++nr; if (!z.innerHTML) z.innerHTML = '<p class="wt-n">Wird gerechnet …</p>'; const h = await (T || window.Tafel.letzte).bild(z.clientWidth || 700); if (n !== nr || h === null) return; const X = T || window.Tafel.letzte, W = Wirtschaft.werte().T; z.innerHTML = (/class="zeit/.test(h) || X.eigenT ? "" : `<div class="wt-zeit" role="group" aria-label="Zeitraum"><span>Zeitraum</span>${Standard.ZEIT.map(q => `<button type="button" data-zt="${q.T}" aria-pressed="${q.T === W}">${jahre(q.T)}</button>`).join("")}</div>`) + h; };
    const stell = a => { an = a; k.querySelectorAll("[data-um]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.um === a))); weg.forEach(x => { x.hidden = a === "l"; }); z.hidden = a !== "l"; if (a === "l") male(); else dispatchEvent(new Event("resize")); };
    k.addEventListener("click", e => { const b = e.target.closest("[data-um]"); if (b) stell(b.dataset.um); });
    z.addEventListener("click", e => { const b = e.target.closest("[data-zt]"); if (b) Wirtschaft.setze({ T: +b.dataset.zt }); });
    const spaeter = () => { if (an !== "l") return; clearTimeout(wart); wart = setTimeout(male, 450); };
    ["input", "change", "click"].forEach(a => document.addEventListener(a, e => { if (!k.contains(e.target) && !z.contains(e.target)) spaeter(); })); Wirtschaft.hoeren(spaeter);
    return { stell };
  }
  // Wert in ein Feld des Rechners schreiben, als hätte ihn jemand eingetippt
  const feld = (id, x) => { const el = document.getElementById(id); if (!el) return; el.value = x; el.dispatchEvent(new Event("input", { bubbles: true })); };
  window.Tafel = { an, PREISE, pv, feld, rechne, fuerLzk, balken, verlauf, umschalter };
})();
