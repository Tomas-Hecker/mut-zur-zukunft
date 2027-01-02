/* Ort und Wetter für alle Rechner: Postleitzahl (Deutschland) oder Ort weltweit.
   Deutschland nach Postleitzahl: typisches Jahr je Postleitzahlbereich, <PLZ3>.json und bereiche.json (werkzeug/wetter-laden.py).
   Weltweit: welt.php holt das Wetter bei PVGIS oder NASA POWER, orte.php sucht im eigenen Ortsverzeichnis, karte.js zeichnet die Lage.
   Ein Ort wird als Text weitergegeben: "65510" oder die Marke "@Breite,Länge,UTC-Versatz,Name", mit realem Jahr "@n2025:…".
   Dazu gehört eine von drei Wetterarten, die in allen Rechnern gleich heißen: "zehn", "bisher", "heiss" (siehe ARTEN).
   Daten: PVGIS 5.3 der Europäischen Kommission (JRC), © Europäische Union, CC BY 4.0; NASA POWER, CC BY 4.0; Orte GeoNames, CC BY 4.0. */
(function () {
  const BASIS = new URL(".", document.currentScript.src).href, KEY = "hc-ort", KART = "hc-wetter";
  const N = 8760, de = (v, d) => v.toLocaleString("de-DE", { maximumFractionDigits: d });
  let bereiche = null;
  async function ladeBereiche() {
    if (!bereiche) bereiche = await (await fetch(BASIS + "bereiche.json")).json();
    return bereiche;
  }
  // Bereiche ohne eigene Datei rechnen mit dem Wetter des nächsten Bereichs: Saarbrücken, Sulzbach, Völklingen, Bundestag in Berlin, Sonderbereich in Nürnberg
  const NACHBAR = { 661: "665", 662: "665", 663: "668", 110: "101", 903: "904" }, dateiVon = p => { const b = String(p).slice(0, 3); return NACHBAR[b] || b; };
  const istPlz = p => /^\d{5}$/.test(p);
  /* ---------- Marke für einen Ort weltweit ---------- */
  function marke(o) { return `@${o.q === "nasa" ? "n" + o.j + ":" : ""}${(+o.lat).toFixed(2)},${(+o.lon).toFixed(2)},${o.tz},${o.n}`; }
  function lies(p) {
    const m = /^@(?:n(\d{4}):)?(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),(.{1,120})$/.exec(String(p)); if (!m) return null;
    const o = { q: m[1] ? "nasa" : "pvgis", j: m[1] ? +m[1] : null, lat: +m[2], lon: +m[3], tz: +m[4], n: m[5].replace(/[<>&"]/g, "") };
    return Math.abs(o.lat) <= 90 && Math.abs(o.lon) <= 180 && o.tz >= -12 && o.tz <= 14 ? o : null;
  }
  /* Normalzeit einer Zeitzone als Abstand zu UTC in Stunden (ohne Sommerzeit) */
  function zonenVersatz(zone, lon) {
    try {
      const v = m => { const d = new Date(Date.UTC(2025, m, 1, 12)), t = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(d).map(x => [x.type, +x.value])); return (Date.UTC(t.year, t.month - 1, t.day, t.hour, t.minute) - d) / 36e5; };
      return Math.min(v(0), v(6));
    } catch (e) { return Math.round((lon || 0) / 15); }
  }
  /* ---------- Weltweites Wetter ---------- */
  const hol = async (url) => {
    let r, j = null; try { r = await fetch(BASIS + url); j = await r.json(); } catch (e) {}
    if (!j || !j.ok) { const e = new Error((j && j.text) || "Die Wetterdaten sind gerade nicht erreichbar."); e.grund = (j && j.grund) || "dienst"; throw e; }
    return j;
  };
  const speicher = {};
  /* PVGIS antwortet nicht: für Orte in Deutschland das gespeicherte typische Jahr des nächsten Postleitzahlbereichs (höchstens 70 km, für Helgoland und Fehmarn), ohne Wind und Luftdruck */
  async function ersatz(o, e) {
    if (e.grund !== "dienst") throw e;
    if (/, Deutschland$/.test(o.n || "")) {
      const B = await ladeBereiche(), x = Object.entries(B).filter(b => /^\d{3}$/.test(b[0])).map(([k, b]) => [Math.hypot((b.lat - o.lat) * 111.2, (b.lon - o.lon) * 111.2 * Math.cos(o.lat * Math.PI / 180)), k, b]).sort((a, b) => a[0] - b[0])[0];
      if (x && x[0] < 70) {
        const r = await fetch(BASIS + x[1] + ".json"); if (!r.ok) throw e; const w = await r.json(), utc = a => a.slice(1).concat(a[0]);   // gespeichert ist MEZ
        return { ok: true, quelle: "pvgis", ersatz: x[2].n, z: x[2].z, t: utc(w.t.map(v => v / 10)), rh: utc(w.rh), g: utc(w.g), d: utc(w.d), von: 2005, bis: 2023, strahlung: "SARAH-3", wetter: "ERA5", monate: [] };
      }
    }
    const n = new Error("Für Orte außerhalb Deutschlands ist das Wetter gerade nicht verfügbar, weil der europäische Wetterdienst PVGIS nicht antwortet. Orte in Deutschland gehen."); n.grund = "dienst"; throw n;
  }
  function roh(o) {   // Stundenwerte in UTC, wie welt.php sie liefert
    const u = `welt.php?lat=${(+o.lat).toFixed(2)}&lon=${(+o.lon).toFixed(2)}` + (o.q === "nasa" ? `&quelle=nasa&jahr=${o.j}` : "");
    if (!speicher[u]) { speicher[u] = o.q === "nasa" ? hol(u) : hol(u).catch(e => ersatz(o, e)); speicher[u].catch(() => delete speicher[u]); }
    return speicher[u];
  }
  function lueckenlos(a) {   // fehlende Stunden zwischen den Nachbarn verbinden
    const b = a.slice(); let vor = -1;
    for (let i = 0; i < b.length; i++) if (b[i] !== null) { for (let k = vor + 1; k < i; k++) b[k] = vor < 0 ? b[i] : b[vor] + (b[i] - b[vor]) * (k - vor) / (i - vor); vor = i; }
    for (let k = vor + 1; k < b.length; k++) b[k] = vor < 0 ? 0 : b[vor];
    return b;
  }
  /* Auf 8.760 Stunden Ortszeit bringen. Die Rechner rechnen den Sonnenstand mit der Uhr der MEZ (15° Ost);
     lon ist deshalb die Länge, die mit dieser Rechnung den richtigen Sonnenstand ergibt. lonOrt ist die wirkliche Länge. */
  function fuerRechner(r, o) {
    const off = Math.round(o.tz), aus = { n: o.n, lat: o.lat, lon: o.lon - 15 * (off - 1), lonOrt: o.lon, z: r.z, welt: true, q: r.quelle, j: r.jahr || null, wetterDb: r };
    for (const k of ["t", "rh", "g", "d"]) {
      let a = lueckenlos(r[k]);
      if (r.quelle === "nasa") { const schalt = a.length - 48 === 8784; a = a.slice(24 - off, a.length - 24 - off); if (schalt) a.splice(59 * 24, 24); }
      else a = a.map((_, i) => a[(i - off + N) % N]);
      aus[k] = a;
    }
    return aus;
  }
  // Jahresarbeitszahl einer Luft-Wasser-Wärmepumpe (45 °C Vorlauf, 12.500 kWh Heizung, 2.500 kWh Warmwasser) mit den Formeln des Energie-Rechners.
  // Bezug Idstein mit demselben Verfahren: 2,978; Gradtagzahl 20/15 Idstein: 3.528 Kd
  const JAZ_BEZUG = 2.978, GT_BEZUG = 3528, WW = [0, 0, 0, 0, 0, .5, 1.5, 1.5, 1, .6, .4, .4, .6, .4, .3, .3, .4, .7, 1.2, 1.4, 1.2, .8, .4, .1];
  function klima(w, th0) {
    let tm = w.t[0], sg = 0, gt = 0, e = 0, s = 0; const q = [], sw = WW.reduce((a, b) => a + b) * 365;
    for (let i = 0; i < N; i++) { tm += (w.t[i] - tm) / 18; q[i] = Math.max(0, 15 - .7 * tm - .3 * w.t[i]); sg += q[i]; s += w.t[i]; }
    for (let i = 0; i < N; i++) {
      const ta = w.t[i], ab = ta > -3 && ta < 5 ? .92 : 1, c = T => Math.min(7, Math.max(1.4, .45 * (T + 278.15) / (T + 11 - ta) * ab)), vl = ta >= 15 ? 28 : Math.min(45, 28 + 17 * (15 - ta) / 27);
      if (sg > 0) e += q[i] / sg * 12500 / c(vl); e += WW[i % 24] / sw * 2500 / c(52);
    }
    for (let d = 0; d < 365; d++) { let m = 0; for (let h = 0; h < 24; h++) m += w.t[d * 24 + h] / 24; if (m < 15) gt += 20 - m; }
    return { tm: s / N, gs: Math.round(w.g.reduce((a, b) => a + b, 0) / 1000), gt, th: 20 - (20 - th0) * gt / GT_BEZUG, jf: Math.round(((sg > 0 ? 15000 : 2500) / e) / JAZ_BEZUG * 100) / 100 };
  }
  /* ---------- Für die Rechner ---------- */
  // Infos zum Ort (ohne Stundenwerte): n Ort, lat, lon, z Höhe, tm Jahresmittel, gs Globalstrahlung, th Mittel der Heizzeit, jf Faktor Jahresarbeitszahl
  async function info(p, nurOrt) {
    if (!nurOrt) return wetter(p);
    const b = String(p).slice(0, 3), f = dateiVon(p), B = await ladeBereiche();
    return /^\d{3}$/.test(b) && B[f] ? { bereich: b, datei: f, art: "bisher", ...B[f] } : null;
  }
  async function bezug() { return (await ladeBereiche())._bezug; }   // Idstein: das Wetter, mit dem die Rechner ohne Ort rechnen
  /* ---------- Wetterart ---------- */
  const heute = new Date(), VON = heute.getFullYear() + (heute.getMonth() > 5 ? 1 : 0), BIS = VON + 9;
  const ARTEN = {
    zehn: ["Nächste 10 Jahre", `Durchschnittliches Wetter, wie es von ${VON} bis ${BIS} zu erwarten ist. Für Energie und Kosten.`],
    bisher: ["Bisheriges Wetter", "Typisches Jahr aus 2005 bis 2023. Zum Vergleich mit früher."],
    heiss: ["Heißer Sommer", "Der heißeste Sommer der letzten 20 Jahre, mit Erwärmung. Zum Prüfen von Hitzeschutz und Kühlung."] };
  const ARTINFO = `<b>Nächste 10 Jahre</b><br>Grundlage ist das typische Jahr. Dazu kommt für jeden Monat die Erwärmung bis zur Mitte der Jahre ${VON} bis ${BIS}, aus 34 Klimamodellen und den Werten der letzten zehn Jahre am Ort. Niemand kann einzelne Tage oder Jahre so weit vorhersagen, wohl aber das mittlere Wetter abschätzen.<br><br><b>Bisheriges Wetter</b><br>Das typische Jahr nach dem Verfahren der ISO 15927-4: Aus 19 Jahren wird für jeden Monat der genommen, der dem langjährigen Verlauf am nächsten kommt.<br><br><b>Heißer Sommer</b><br>Ein wirkliches Jahr, Stunde für Stunde, mit dem heißesten Sommer der letzten 20 Jahre. Es ist auf den Ort abgeglichen und um die Erwärmung seither erhöht.<br><br><b>Warum nicht einfach der Durchschnitt der letzten 5 oder 10 Jahre?</b><br>Mittelt man Stunden über mehrere Jahre, verschwinden Hitzewellen und Kälteeinbrüche. Deshalb bleiben echte Stunden erhalten. Der Durchschnitt der letzten zehn Jahre bestimmt mit, wie warm das Jahr im Mittel ist.`;
  let artJetzt = (() => { const q = new URLSearchParams(location.search).get("wetter"); if (ARTEN[q]) return q; try { const a = sessionStorage.getItem(KART); if (ARTEN[a]) return a; } catch (e) {} return "zehn"; })();
  const art = () => artJetzt;
  function setzeArt(a) { if (!ARTEN[a]) return; artJetzt = a; try { const u = new URL(location.href); u.searchParams.set("wetter", a); history.replaceState(null, "", u); } catch (e) {} if (gemerkt()) try { sessionStorage.setItem(KART, a); } catch (e) {} }
  const schluessel = p => artJetzt + "|" + (String(p)[0] === "@" ? p : String(p).slice(0, 3));
  /* ---------- Prognose ---------- */
  const TAGE = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], MITTE = []; TAGE.reduce((s, t) => { MITTE.push((s + t / 2) * 24); return s + t; }, 0);
  const mittel = a => a.reduce((x, y) => x + y, 0) / a.length, jahrMittel = m => m.reduce((s, v, i) => s + v * TAGE[i], 0) / 365;
  // Monatswerte ohne Sprung am Monatswechsel: zwischen den Monatsmitten geradlinig. h = Stunde des Jahres (365 Tage)
  function zuschlag(m) { return h => { let i = 0; while (i < 12 && MITTE[i] <= h) i++; const a = (i + 11) % 12, b = i % 12, x0 = i ? MITTE[a] : MITTE[11] - N, x1 = i < 12 ? MITTE[b] : MITTE[0] + N; return m[a] + (m[b] - m[a]) * (h - x0) / (x1 - x0); }; }
  const dazu = (t, m) => { const z = zuschlag(m); return Array.from(t, (v, i) => v + z(i + .5)); };
  function monatsmittel(t) { let i = 0; return TAGE.map(d => { let s = 0; for (let k = 0; k < d * 24; k++) s += t[i++]; return s / d / 24; }); }
  const datei = {}, ladeDatei = n => datei[n] || (datei[n] = fetch(BASIS + n).then(r => { if (!r.ok) throw 0; return r.json(); }).catch(() => { delete datei[n]; throw new Error("Die Klimadaten ließen sich nicht laden."); }));
  const drin = (r, x, y) => { let q = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) q = !q; return q; };
  // Monatsmittel der einzelnen Jahre: Deutschland aus der eigenen Datei, sonst über unseren Server
  async function jahre(p) {
    const o = lies(p); if (o) return hol(`welt.php?lat=${o.lat.toFixed(2)}&lon=${o.lon.toFixed(2)}&quelle=jahre`);
    const d = await ladeDatei("jahre-de.json"), i = d.plz[dateiVon(p)]; if (i === undefined) throw new Error("Für diese Postleitzahl fehlen die Klimadaten."); return { von: d.von, t: d.t[i] };
  }
  /* Erwartete Temperatur der nächsten zehn Jahre gegen das typische Jahr (2005 bis 2023, Mitte 2014):
     m[Monat] = Muster der Klimamodelle (°C je °C weltweiter Erwärmung) · 0,27 °C je Jahrzehnt · Abstand der Jahre
              + halbe Abweichung, um die die letzten zehn Jahre am Ort wärmer oder kälter waren als nach den Modellen.
     Geprüft im Rückblick auf 1991 bis 2007: prognose_pruefen.py */
  async function prognose(p) {
    const o = lies(p) || await info(p, true), [K, J] = await Promise.all([ladeDatei("klima.json"), jahre(p)]), lon = o.lonOrt ?? o.lon;
    const R = K.r.find(r => r.p.some(q => drin(q, lon, o.lat) || drin(q, lon + (lon < 0 ? 360 : -360), o.lat))) || K.r.find(r => r.k === (o.lat > 0 ? "ARO" : "SOO"));
    const ende = J.von + J.t.length - 1, ab = (a, b) => J.t.slice(a - J.von, b - J.von + 1), M = (a, b) => TAGE.map((_, i) => mittel(ab(a, b).map(z => z[i])));
    const g = K.erde / 10, muster = jahrMittel(R.m), ziel = VON + 4.5, basis = M(2005, 2023), l10 = jahrMittel(M(ende - 9, ende)) - jahrMittel(basis);
    const rest = (l10 - muster * g * (ende - 4.5 - 2014)) / 2, m = R.m.map(x => x * g * (ziel - 2014) + rest), dT = jahrMittel(m), w = (ziel - 2014) / 10;
    return { von: VON, bis: BIS, m, dT, lo: dT + (R.s[0] - R.s[1]) * w, hi: dT + (R.s[2] - R.s[1]) * w, region: R.n, muster: R.m, modell: muster * g * (ziel - 2014), rest, g, ziel, basis, l10, l5: jahrMittel(M(ende - 4, ende)) - jahrMittel(basis), ende, jv: J.von, reihe: J.t };
  }
  /* Das Jahr mit dem heißesten Sommer (drei wärmste Monate) der letzten 20 Jahre und der Aufschlag je Monat:
     Abgleich des groben Rasters auf den Ort + Erwärmung von damals bis zur Mitte der nächsten zehn Jahre */
  async function heisser(p) {
    const [P, w] = await Promise.all([prognose(p), wetter(p, "bisher")]), o = lies(p), so = P.basis.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]);
    let j = 0, mx = -99; for (let y = Math.max(P.jv, P.ende - 19); y <= P.ende; y++) { const v = mittel(so.map(i => P.reihe[y - P.jv][i])); if (v > mx) { mx = v; j = y; } }
    const tm = monatsmittel(w.t), warm = P.muster.map(x => x * P.g * (P.ziel - j)); return { j, P, warm: jahrMittel(warm), m: P.basis.map((b, i) => tm[i] - b + warm[i]), ort: o || { lat: w.lat, lon: w.lon, tz: 1, n: w.n } };
  }
  async function wetter(p, a = artJetzt) {
    const o = lies(p);
    if (o && o.q === "nasa") { const w = fuerRechner(await roh(o), o); return { ...w, ...klima(w, (await bezug()).th) }; }
    if (a === "bisher") {
      if (o) { const w = fuerRechner(await roh(o), o); return { ...w, art: a, ...klima(w, (await bezug()).th) }; }
      const i = await info(p, true); if (!i) return null;
      const w = await (await fetch(BASIS + i.datei + ".json")).json();
      const s = { t: w.t.map(v => v / 10), rh: w.rh, g: w.g, d: w.d }; return { ...i, art: a, ...s, jf: klima(s, i.th).jf };   // Jahresarbeitszahl aus den Stundenwerten, gleich wie im Energie-Rechner
    }
    const b = await wetter(p, "bisher"); if (!b) return null; let w;
    if (a === "zehn") { const P = await prognose(p); w = { ...b, art: a, P, t: dazu(b.t, P.m) }; }
    else { const H = await heisser(p), x = fuerRechner(await roh({ ...H.ort, q: "nasa", j: H.j }), H.ort); w = { ...b, art: a, H, t: dazu(x.t, H.m), rh: x.rh, g: x.g, d: x.d }; }
    const th0 = (await bezug()).th, k = klima(w, th0); if (o) return { ...w, ...k };
    const k0 = klima(b, th0); return { ...w, tm: b.tm + k.tm - k0.tm, gs: k.gs, th: 20 - (20 - b.th) * k.gt / k0.gt, jf: Math.round(b.jf * k.jf / k0.jf * 100) / 100 };
  }
  // Womit gerechnet wird, in Kurzform
  const kurz = w => kurzArt(w) + (w.wetterDb && w.wetterDb.ersatz && !w.n.startsWith(w.wetterDb.ersatz) ? `, Wetterdaten aus ${w.wetterDb.ersatz}` : "");
  const kurzArt = w => !w.art ? `wirkliches Wetter des Jahres ${w.j}` : w.art === "zehn" ? `nächste 10 Jahre (${w.P.von} bis ${w.P.bis}), im Mittel ${de(Math.abs(w.P.dT), 1)} °C ${w.P.dT < 0 ? "kälter" : "wärmer"} als 2005 bis 2023` : w.art === "heiss" ? `heißer Sommer wie ${w.H.j}, dazu ${de(w.H.warm, 1)} °C Erwärmung seither` : "bisheriges Wetter, typisches Jahr aus 2005 bis 2023";
  const artQuelle = i => i.art === "zehn" ? ` Dazu die erwartete Erwärmung für ${i.P.von} bis ${i.P.bis}: im Jahresmittel ${de(i.P.dT, 1)} °C (Spanne ${de(i.P.lo, 1)} bis ${de(i.P.hi, 1)} °C, Region ${i.P.region}), je Monat verschieden. Klimamodelle CMIP6 aus dem IPCC-Atlas (Iturbide u. a. 2022, CC BY 4.0), Jahreswerte NASA POWER (CC BY 4.0).` : "";
  const grad = i => { const lo = i.lonOrt ?? i.lon; return `${de(Math.abs(i.lat), 2)}° ${i.lat < 0 ? "S" : "N"}, ${de(Math.abs(lo), 2)}° ${lo < 0 ? "W" : "O"}`; };
  const quelle = i => i.art === "heiss" ? `Wetter für ${i.n} (${grad(i)}, ${i.z} m): Stundenwerte des Jahres ${i.H.j} von NASA POWER (CC BY 4.0), dem Jahr mit dem heißesten Sommer der letzten 20 Jahre. Die Temperatur ist je Monat auf das typische Jahr aus PVGIS 5.3 (© Europäische Union, CC BY 4.0) abgeglichen und um ${de(i.H.warm, 1)} °C Erwärmung seither erhöht.`
    : i.welt
    ? `Wetter für ${i.n} (${grad(i)}, ${i.z} m): ` + (i.q === "nasa" ? `Stundenwerte des Jahres ${i.j} von NASA POWER (NASA Langley Research Center, CC BY 4.0), grobes Raster von rund 50 km. `
      : `typisches meteorologisches Jahr aus PVGIS 5.3 der Europäischen Kommission${i.wetterDb.strahlung ? `, Strahlung ${i.wetterDb.strahlung}, Wetter ${i.wetterDb.wetter}` : ""}${i.wetterDb.von ? `, ${i.wetterDb.von} bis ${i.wetterDb.bis}` : ""}, © Europäische Union, CC BY 4.0. ` + (i.dT ? `Dazu ${de(i.dT, 2)} °C Erwärmung bis zur Mitte der nächsten zehn Jahre, aus dem Trend 1996 bis 2025 nach Copernicus fortgeschrieben. ` : "")) + `Ortsname von GeoNames (CC BY 4.0). Zeit auf die Normalzeit des Orts umgerechnet.` + artQuelle(i)
    : `Wetter für den Postleitzahlbereich ${i.bereich}.. (${i.n}, ${String(i.lat).replace(".", ",")}° N, ${String(i.lon).replace(".", ",")}° O, ${i.z} m): `
    + `typisches meteorologisches Jahr aus PVGIS 5.3 der Europäischen Kommission, Strahlung SARAH-3 und Wetter ERA5 2005 bis 2023, © Europäische Union, CC BY 4.0. `
    + `Gerechnet für ${i.datei === i.bereich ? "den größten Ort des Bereichs" : "den nächsten Ort mit gespeicherten Daten"}, Koordinaten von GeoNames (CC BY 4.0). Zeit von UTC auf MEZ umgerechnet.` + artQuelle(i);
  /* ---------- Ortssuche ---------- */
  const norm = s => s.toLowerCase().replace(/ß/g, "ss").replace(/ø/g, "o").replace(/ł/g, "l").replace(/đ/g, "d").replace(/æ/g, "ae").replace(/œ/g, "oe").replace(/ı/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9,]+/g, " ").trim();
  async function suche(q) { return (await hol("orte.php?q=" + encodeURIComponent(norm(q)))).orte; }
  async function nahe(lat, lon, r) { return hol(`orte.php?lat=${(+lat).toFixed(2)}&lon=${(+lon).toFixed(2)}&r=${r || 5}`); }
  const alsOrt = o => ({ q: "pvgis", lat: o.lat, lon: o.lon, tz: zonenVersatz(o.tz, o.lon), n: (o.n + (o.land && o.land !== o.n ? ", " + o.land : "")).replace(/[<>&"]/g, "") });
  /* Ein Ort für alle Rechner, für die Dauer der Sitzung. Nur, wenn der Besucher es auf der Wetterseite einschaltet. */
  const gemerkt = () => { try { const p = sessionStorage.getItem(KEY); return p && (istPlz(p) || lies(p)) ? p : null; } catch (e) { return null; } };
  function fuerAlle(p) { try { if (p) { sessionStorage.setItem(KEY, p); sessionStorage.setItem(KART, artJetzt); } else { sessionStorage.removeItem(KEY); sessionStorage.removeItem(KART); } return true; } catch (e) { return false; } }
  function vorgabe() { const q = new URLSearchParams(location.search), o = q.get("ort"), p = q.get("plz"); return o && lies(o) ? o : p && istPlz(p) ? p : gemerkt(); }
  function anLink(q, p) { p = p || vorgabe(); if (p) { q.set(p[0] === "@" ? "ort" : "plz", p); q.set("wetter", artJetzt); } return q; }

  const CSS = `.ort-l{position:absolute;z-index:1200;margin:2px 0 0;padding:4px;list-style:none;background:var(--panel,#fff);color:var(--fg,#1f2419);border:1px solid var(--line,#ccc);border-radius:6px;box-shadow:0 8px 24px rgb(0 0 0/.18);max-height:340px;overflow:auto;font:400 15px/1.3 var(--body,system-ui)}
.ort-l li{padding:9px 10px;border-radius:4px;cursor:pointer;min-height:44px;margin:0}.ort-l li[aria-selected=true],.ort-l li:hover{background:var(--hl,#eef1e4)}.ort-l small{display:block;color:var(--muted,#667);font-size:13px}
.ort-l li.leer{cursor:default;background:none}.ort-k{margin-top:8px}.ort-k svg{display:block;width:100%;max-width:460px;height:auto;border:1px solid var(--line,#ccc);border-radius:6px}.ort-k a{font-size:13.5px}
.ort-a{border:0;padding:0;margin:12px 0 0;min-width:0}.ort-a details>div{padding-top:6px;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,215px),1fr));gap:6px}.row.plz{display:block!important}.row.plz input{width:100%!important;text-align:left!important;margin-top:4px}.ort-a legend{padding:0;margin:0 0 6px;font-size:inherit}.ort-a label{display:flex!important;gap:10px;align-items:flex-start;padding:9px 11px;margin:0;border:1px solid var(--line,#ccc);border-radius:6px;background:var(--panel,#fff);cursor:pointer;min-height:44px;box-sizing:border-box}
.ort-a label:has(:checked){border-color:var(--ev,#3f5b2c);box-shadow:inset 0 0 0 1px var(--ev,#3f5b2c);background:var(--hl,#eef1e4)}.ort-a label:has(:focus-visible){outline:2px solid var(--ev,#3f5b2c);outline-offset:2px}.ort-a input{flex:none;width:18px!important;height:18px!important;min-height:0!important;margin:2px 0 0!important;padding:0;accent-color:var(--ev,#3f5b2c)}
*:has(>.ort-a){grid-column:1/-1}#c_ort:has(>#g_ort:only-child){grid-template-columns:minmax(0,1fr)}.ort-a summary{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:44px;box-sizing:border-box;padding:8px 11px;border:1px solid var(--line,#ccc);border-radius:6px;background:var(--panel,#fff);cursor:pointer;list-style:none}.ort-a summary::-webkit-details-marker{display:none}.ort-a summary span{font-size:14px;text-decoration:underline;color:var(--ev,#3f5b2c)}.ort-a summary:focus-visible{outline:2px solid var(--ev,#3f5b2c);outline-offset:2px}.ort-a b{display:block;font-weight:600;color:var(--fg,#1f2419);font-size:15px;line-height:1.3}.ort-a small{display:block!important;white-space:normal!important;overflow:visible!important;font-size:13px;line-height:1.35;color:var(--muted,#667);margin:1px 0 0}
#h_art{grid-column:1/-1;order:9}.ort-e{margin:8px 0;padding:8px 12px;border-left:4px solid var(--ev,#3f5b2c);background:var(--hl,#eef1e4);font-size:14px;line-height:1.4;max-width:none}`;
  const esc = s => String(s).replace(/[&<>"]/g, c => "&#" + c.charCodeAt(0) + ";");
  const stil = () => { if (!document.getElementById("ort-stil")) document.head.insertAdjacentHTML("beforeend", `<style id="ort-stil">${CSS}</style>`); };
  /* „Welches Wetter?“, in allen Rechnern gleich: sichtbar ist die Wahl, die drei Knöpfe klappen auf. neu(art) wird nach dem Umschalten aufgerufen.
     knopf: eigener Info-Knopf als HTML, sonst übernimmt info.js */
  function arten(box, neu, knopf) {
    stil(); const n = "ortart" + document.querySelectorAll(".ort-a").length, f = document.createElement("fieldset"); f.className = "ort-a";
    f.innerHTML = `<legend>${knopf ? "Welches Wetter? " + knopf : `<span data-info="${ARTINFO.replace(/"/g, "&quot;")}">Welches Wetter?</span>`}</legend><details><summary><b></b><span>Ändern</span></summary><div>` + Object.entries(ARTEN).map(([k, [t, u]]) => `<label><input type="radio" name="${n}" value="${k}"${k === artJetzt ? " checked" : ""}><span><b>${t}</b><small>${u}</small></span></label>`).join("") + "</div></details>";
    const kopf = f.querySelector("summary b"), nenne = () => { const a = f.querySelector(":checked").value; kopf.textContent = ARTEN[a][0] + (a === "zehn" ? ` (${VON} bis ${BIS})` : ""); }; nenne(); f.querySelector("details").addEventListener("toggle", e => { f.querySelector("summary span").textContent = e.target.open ? "Schließen" : "Ändern"; });
    f.addEventListener("change", e => { e.stopPropagation(); setzeArt(e.target.value); nenne(); neu(artJetzt); }); f.addEventListener("input", e => e.stopPropagation());
    f.zeige = a => { const i = f.querySelector(`[value=${a}]`); if (i) { i.checked = true; nenne(); } }; box.append(f); return f;
  }
  // Zeile beim Ergebnis: mit welchem Wetter gerechnet wurde
  function zeile(w) {
    const v = document.querySelector("#verdict.verdict,#r_hs"); if (!v) return; stil(); let z = document.getElementById("ort_e");
    if (!z) { z = document.createElement("p"); z.id = "ort_e"; z.className = "ort-e"; v.after(z); } z.textContent = `Gerechnet mit dem Wetter von ${w.n}: ${kurz(w)}.`;
  }
  /* Macht aus einem Eingabefeld eine Suche nach Postleitzahl oder Ort. waehle(p) bekommt die Postleitzahl oder die Marke. */
  function suchfeld(el, waehle) {
    stil();
    el.type = "text"; el.removeAttribute("maxlength"); el.removeAttribute("pattern"); el.removeAttribute("inputmode"); el.maxLength = 80;
    const id = "ortliste-" + (el.id || "x"), ul = document.createElement("ul"); ul.id = id; ul.className = "ort-l"; ul.hidden = true; ul.setAttribute("role", "listbox"); ul.setAttribute("aria-label", "Gefundene Orte"); document.body.append(ul);
    for (const [k, v] of Object.entries({ role: "combobox", "aria-autocomplete": "list", "aria-expanded": "false", "aria-controls": id, autocomplete: "off", spellcheck: "false" })) el.setAttribute(k, v);
    let L = [], i = -1, tm = 0, nr = 0, letzte = null, gesucht = "";
    const zu = () => { ul.hidden = true; el.setAttribute("aria-expanded", "false"); el.removeAttribute("aria-activedescendant"); i = -1; };
    const platz = () => { const r = el.getBoundingClientRect(), b = Math.min(Math.max(r.width, 280), innerWidth - 16); ul.style.width = b + "px"; ul.style.left = Math.max(8, Math.min(r.left, innerWidth - b - 8)) + scrollX + "px"; ul.style.top = r.bottom + scrollY + "px"; };
    const mark = k => { i = k; [...ul.children].forEach((x, n) => x.setAttribute("aria-selected", n === k)); if (k >= 0) { el.setAttribute("aria-activedescendant", id + k); ul.children[k].scrollIntoView({ block: "nearest" }); } };
    const zeig = html => { ul.innerHTML = html; platz(); ul.hidden = false; el.setAttribute("aria-expanded", "true"); };
    const nimm = p => { if (p === letzte) return; letzte = p; waehle(p); };
    const setze = p => { const o = lies(p); if (!o && !istPlz(p)) return; clearTimeout(tm); nr++; zu(); el.value = o ? o.n : p; gesucht = el.value; letzte = null; nimm(p); };
    const pick = k => { if (L[k]) setze(marke(alsOrt(L[k]))); };
    const los = async () => {
      const v = el.value.trim(), n = ++nr; if (v === gesucht && L.length) return;
      if (/^\d*$/.test(v)) { zu(); L = []; gesucht = v; if (istPlz(v)) nimm(v); return; }
      if (norm(v).length < 2) { zu(); return; }
      try {
        const x = await suche(v); if (n !== nr) return; L = x; gesucht = v;
        zeig(L.map((o, k) => `<li role="option" id="${id}${k}" data-k="${k}" aria-selected="false">${esc(o.n)}${o.a && norm(o.a) !== norm(o.n) ? ` (${esc(o.a)})` : ""}<small>${esc([o.reg, o.land].filter(Boolean).join(", "))}</small></li>`).join("") || `<li class="leer">Kein Ort gefunden. Prüfe die Schreibweise oder nimm den nächsten größeren Ort.</li>`);
        if (L.length) mark(0);
      } catch (e) { if (n === nr) { L = []; zeig(`<li class="leer">Die Ortssuche ist gerade nicht erreichbar. Postleitzahlen in Deutschland gehen trotzdem.</li>`); } }
    };
    el.addEventListener("input", () => { letzte = null; clearTimeout(tm); tm = setTimeout(los, /^\d{5}$/.test(el.value.trim()) ? 0 : 250); });
    el.addEventListener("keydown", e => {
      if (e.key === "Escape") return zu();
      if (e.key === "Enter") { e.preventDefault(); if (!ul.hidden && i >= 0) pick(i); else { clearTimeout(tm); gesucht = ""; los(); } return; }
      if (ul.hidden || !L.length) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); mark((i + (e.key === "ArrowDown" ? 1 : -1) + L.length) % L.length); }
    });
    ul.addEventListener("pointerdown", e => e.preventDefault());
    ul.addEventListener("click", e => { const li = e.target.closest("li[data-k]"); if (li) pick(+li.dataset.k); });
    el.addEventListener("blur", zu); el.addEventListener("focus", () => el.select()); addEventListener("resize", zu);
    el.ortSetze = setze; el.ortNeu = () => { letzte = null; };
    return el;
  }
  const setze = (el, p) => el && el.ortSetze && el.ortSetze(String(p));
  let kl = null;
  const karte = () => kl || (kl = new Promise((ok, no) => { if (window.Karte) return ok(window.Karte); const s = document.createElement("script"); s.src = BASIS + "karte.js?v=3"; s.onload = () => ok(window.Karte); s.onerror = no; document.head.append(s); }));
  const seite = () => { const q = new URLSearchParams(location.search), u = new URLSearchParams(); for (const k of ["ort", "plz", "wetter"]) if (q.get(k)) u.set(k, q.get(k)); return new URL("../wetterdaten/", BASIS).href + (String(u) ? "?" + u : ""); };
  // Kleine Lagekarte mit Link zur Wetterseite
  async function lage(box, o) { try { const K = await karte(); box.innerHTML = `<svg role="img"></svg><a href="${esc(seite())}">Wetterdaten ansehen und als Excel-Datei laden</a>`; await K.zeichne(box.firstChild, { lat: o.lat, lon: o.lonOrt ?? o.lon, n: o.n, stufe: 1, breite: 340, hoehe: 190 }); } catch (e) { box.innerHTML = ""; } }
  function imLink(p) { try { const u = new URL(location.href); u.searchParams.delete("plz"); u.searchParams.delete("ort"); u.searchParams.set(p[0] === "@" ? "ort" : "plz", p); u.searchParams.set("wetter", artJetzt); history.replaceState(null, "", u); } catch (e) {} if (gemerkt()) fuerAlle(p); }
  const melde = p => document.dispatchEvent(new CustomEvent("ortgewaehlt", { detail: p }));
  /* Bindet ein vorhandenes Eingabefeld an: st zeigt den Stand, box die Lagekarte. beimLaden(p) lädt und gibt den Ort zurück. */
  const OHNE = "65510";   // Idstein, solange kein Ort gewählt ist
  let aktuell = null;   // zuletzt geladener Ort, für „So wird gerechnet“
  const stand = () => aktuell && (aktuell.welt || aktuell.art && aktuell.art !== "bisher") ? quelle(aktuell) : "";
  function anbinden(el, st, beimLaden, opt = {}) {
    let nr = 0, geladen = null, gutArt = artJetzt, leise = opt.leise || null, letzte = null;
    const box = opt.karte || null, wahl = opt.arten ? arten(opt.arten, () => { const p = letzte; if (!p) return; const o = lies(p); el.ortNeu(); setze(el, o && o.q === "nasa" ? marke({ ...o, q: "pvgis" }) : p); }) : null;
    suchfeld(el, async p => {
      const n = ++nr; letzte = p; if (p !== leise) leise = null; st.textContent = "Wetter wird geladen …" + (p[0] === "@" || artJetzt === "heiss" ? " Beim ersten Mal dauert das einige Sekunden." : "");
      try {
        const r = await beimLaden(p); if (n !== nr) return;
        if (!r) { st.textContent = "Diese Postleitzahl kenne ich nicht."; if (box) box.innerHTML = ""; return; }
        aktuell = r; geladen = p; gutArt = artJetzt; const o = lies(p); st.textContent = o ? `Wetter von ${r.n} (${r.z} m), ${kurz(r)}.`
          + (opt.preise && !/, Deutschland$/.test(r.n) ? " Preise, Förderung und Steuern gelten für Deutschland, trage deine eigenen ein." : "") + (r.lat < 0 ? " Auf der Südhalbkugel steht die Mittagssonne im Norden." : "")
          : `Wetter von ${r.n} (${r.z} m) für die Postleitzahlen ${r.bereich}.., ${kurz(r)}.` + (leise === p ? " Gib oben deinen Ort ein." : "");
        zeile(r); if (leise !== p) { imLink(p); melde(p); } if (box) lage(box, r);
      } catch (e) { if (n !== nr) return; el.ortNeu(); if (artJetzt !== gutArt && geladen) { setzeArt(gutArt); if (wahl) wahl.zeige(gutArt); } st.textContent = (p[0] === "@" && e.message ? e.message : "Das Wetter ließ sich nicht laden.") + ` Der Rechner nimmt solange das Wetter von ${aktuell ? aktuell.n : "Idstein"}.`; }
    });
    return el;
  }
  // Eingabefeld: ruft beimLaden(p) auf, sobald ein Ort gewählt ist; merkt sich ihn im Link (?plz= oder ?ort=)
  // info: Erklärung hinter dem Info-Knopf am Feld (braucht info.js)
  function feld(box, beimLaden, text, info) {
    if (!document.getElementById("plzstil")) document.head.insertAdjacentHTML("beforeend", '<style id="plzstil">.plzfeld{grid-column:1/-1}.plzfeld .in{max-width:22em}.plzfeld small{white-space:normal!important;overflow:visible!important}</style>');
    const d = document.createElement("div"); d.className = "f plzfeld";
    d.innerHTML = `<label for="i_plz"${info ? ` data-info="${info.replace(/"/g, "&quot;")}"` : ""}>Ort oder Postleitzahl</label><div class="in"><input id="i_plz" type="text" placeholder="z. B. 80331 oder Mailand" style="text-align:left"></div><small id="plz_status" role="status">${text || "Lädt das Wetter für deinen Ort."}</small><div class="ort-w"></div><div class="ort-k"></div>`;
    box.prepend(d);
    const p = vorgabe(), el = d.querySelector("input"); anbinden(el, d.querySelector("small"), beimLaden, { karte: d.querySelector(".ort-k"), arten: d.querySelector(".ort-w"), preise: true, leise: p ? null : OHNE });
    setze(el, p || OHNE);
    return el;
  }
  window.Ort = { stand, info, bezug, wetter, quelle, feld, anbinden, suchfeld, setze, suche, nahe, roh, lies, marke, alsOrt, istPlz, zonenVersatz, prognose, heisser, zuschlag, monatsmittel, art, setzeArt, arten, zeile, kurz, schluessel, ARTEN, ARTINFO, VON, BIS, vorgabe, gemerkt, fuerAlle, anLink, karte, grad, basis: BASIS };
})();
