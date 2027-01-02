/* Gemeinsame Annahmen zur Wirtschaftlichkeit für alle Rechner: Betrachtungszeitraum, Zins, Preissteigerung je Kostenart, CO₂-Preis,
   dazu die Finanz- und Berechnungsfaktoren für Kosten im Lebenszyklus (VDI 4703, VDI 2067 Blatt 1).
   Vorgaben, Spannen und Quellen stehen in standardwerte.js; diese Datei vorher einbinden.
   Geändert gelten die Werte für alle Rechner: im Tab (sessionStorage) und, wenn „Angaben merken“ an ist, auch auf dem Gerät (mzz-profil).
   Einbinden:  <script src="../wirtschaft.js"></script>, dann
     Wirtschaft.an(document.querySelector(".col-more"), w => { V.zins = w.zins; V.steig = w.strom; run(); }, { energie: ["strom"] });
     // w = { T, zins, infl, strom, gas, oel, fern, kraft, lohn, bau, co2, steig } in % im Jahr; steig = Mittel aus Strom und Gas; co2 = €/t im Jahr 2040
     Wirtschaft.werte()   // aktuelle Werte
   Neu (abwärtskompatibel):
     w.T                                         // Betrachtungszeitraum in Jahren, Vorgabe 20
     Wirtschaft.an(spalte, fn, { zeit: true })   // zeigt auch den Regler „Betrachtungszeitraum“; nur dort, wo er das Ergebnis ändert
     Wirtschaft.co2(2035)                        // erwarteter CO₂-Preis in €/t in diesem Jahr, folgt dem Regler
     Wirtschaft.REGLER(k, id)                    // Einstellungen eines Reglers für Standard.regler
     Wirtschaft.setze({ T: 30 })                 // gemeinsamen Wert aus einem eigenen Feld des Rechners setzen
     Wirtschaft.ffBetrieb(i, j, T)               // Finanzfaktor für jährliche Kosten, i und j in %
     Wirtschaft.ffInvest(i, j, T, TN)            // { ff, af: [1, …], rf, n } für Anschaffung, Ersatz und Restwert
     Wirtschaft.annuitaet(i, T)                  // Kapitalwert → gleich hoher Betrag je Jahr
     Wirtschaft.lzk(posten, w)                   // Kosten im Lebenszyklus, siehe unten
     Wirtschaft.uebergeben("h,x-Diagramm", [{ name, … }])   // Varianten an den Wirtschaftlichkeitsrechner schicken, dann dorthin verlinken */
(function () {
  const T_ = Standard.TEUER, ARTEN = ["strom", "gas", "oel", "fern", "kraft", "lohn", "bau"];
  // Preissteigerungen sind als Abstand zur Inflation gespeichert: Ändert sich die Inflation, steigen alle mit
  const BUCH = { T: 20, zins: 3.9, infl: T_.infl.wahr, co2: Standard.CO2.wahr }; ARTEN.forEach(k => { BUCH[k] = T_[k].wahr - T_.infl.wahr; });
  const FELDER = Object.keys(BUCH), SK = "mzz-wirtschaft", PK = "mzz-profil", rund = x => Math.round(x * 1e4) / 1e4;
  const ok = w => w && ["zins", "infl"].every(k => typeof w[k] === "number" && isFinite(w[k]));
  // Grenzen, damit kein Rechner mit unsinnigen Werten läuft
  const GR = { zins: [-5, 30], infl: [-5, 30], T: [1, 80], co2: [0, 1000] }, gr = k => GR[k] || [-20, 30];
  const klemm = (k, x) => { const v = Math.min(gr(k)[1], Math.max(gr(k)[0], x)); return k === "T" ? Math.round(v) : rund(v); };
  const voll = w => { const o = { ...BUCH };
    if (typeof w.strom !== "number") { w = { ...w }; if (w.zins === 3.8) delete w.zins; if (w.real) ["strom", "gas", "oel", "fern", "kraft"].forEach(k => { w[k] = w.real; }); }   // Werte aus der Fassung mit nur einem Energiepreisanstieg
    FELDER.forEach(k => { if (typeof w[k] === "number" && isFinite(w[k])) o[k] = klemm(k, w[k]); }); return o; };
  function lies() {
    try { const p = JSON.parse(localStorage.getItem(PK)); if (p && p.an && p.gemeinsam && ok(p.gemeinsam.wirtschaft)) return voll(p.gemeinsam.wirtschaft); } catch (e) {}
    try { const s = JSON.parse(sessionStorage.getItem(SK)); if (ok(s)) return voll(s); } catch (e) {}
    return { ...BUCH };
  }
  function schreib(w) {
    try { sessionStorage.setItem(SK, JSON.stringify(w)); } catch (e) {}
    try { const p = JSON.parse(localStorage.getItem(PK)); if (p && p.an) { p.gemeinsam = p.gemeinsam || {}; p.gemeinsam.wirtschaft = w; localStorage.setItem(PK, JSON.stringify(p)); } } catch (e) {}
  }
  let W = lies();
  const werte = () => { const o = { T: W.T, zins: W.zins, infl: W.infl, co2: W.co2, real: 0 }; ARTEN.forEach(k => { o[k] = rund(W.infl + W[k]); }); o.steig = rund((o.strom + o.gas) / 2); return o; };
  const istBuch = () => FELDER.every(k => W[k] === BUCH[k]);
  const hoerer = [];
  function setze(neu) {   // Preissteigerungen wie in werte(): Prozent im Jahr, nicht der Abstand
    const alt = JSON.stringify(W), n = { ...neu }; ARTEN.forEach(k => { if (k in n) n[k] = rund(n[k] - (n.infl ?? W.infl)); });
    W = { ...W }; FELDER.forEach(k => { if (typeof n[k] === "number" && isFinite(n[k])) W[k] = klemm(k, n[k]); });
    if (JSON.stringify(W) !== alt) { schreib(W); hoerer.forEach(f => f()); }
    return werte();
  }
  // Erwarteter CO₂-Preis: Weg aus standardwerte.js, oberhalb von heute gestreckt auf den eingestellten Preis für 2040
  function co2(j) {
    const p = Standard.CO2.basis, h = Standard.CO2.wenig, k = (W.co2 - h) / (Standard.CO2.wahr - h); let c = p.at(-1)[1];
    if (j <= p[0][0]) c = p[0][1]; else for (let i = 1; i < p.length; i++) if (j <= p[i][0]) { const [a, pa] = p[i - 1], [b, pb] = p[i]; c = pa + (pb - pa) * (j - a) / (b - a); break; }
    return c > h ? h + (c - h) * k : c;
  }
  const F1 = Standard.fmt;
  function REGLER(k, id) {
    const g = { id, hole: () => werte()[k], setze: x => setze({ [k]: x }) }, t = T_[k];
    if (k === "T") return { ...g, name: "Betrachtungszeitraum", einheit: "Jahre", min: 1, max: 80, schritt: 1, d: 0, knoepfe: Standard.ZEIT.map(z => [z.T, z.T === 1 ? "1 Jahr" : `${z.T} Jahre`]), wahr: 20,
      info: "Über wie viele Jahre alle Kosten zusammengezählt werden. Er gilt für alle Varianten gleich, auch wenn sie unterschiedlich lange halten: Ersatz und Restwert werden eingerechnet.",
      text: x => { const z = Standard.zeitwahl(x); return `<b>${z.n}:</b> ${z.t} 1 €, der erst nach ${x} ${x === 1 ? "Jahr" : "Jahren"} anfällt, zählt heute nur ${F1((1 + W.zins / 100) ** -x, 2)} €.`; } };
    if (k === "zins") return { ...g, name: "Zins", einheit: "%", min: 0, max: 10, gmin: -5, gmax: 30, schritt: .1, wahl: Standard.ZINS, wahr: BUCH.zins,
      info: "Was Geld kostet, das in der Anlage, im Auto oder im Gebäude steckt. Künftige Kosten und Ersparnisse werden damit auf ihren heutigen Wert abgezinst. Wähle, wer bezahlt: Dann passt der Wert." };
    if (k === "co2") { const c = Standard.CO2; return { ...g, name: "CO₂-Preis im Jahr 2040", einheit: "€/t", min: c.min, max: c.max, gmax: 1000, schritt: 5, d: 0, band: [c.wenig, c.viel], wahr: c.wahr, knoepfe: [[c.wenig, "bleibt wie heute"], [c.wahr, "wahrscheinlich"], [c.viel, "steigt stark"]],
      info: "Heute kostet eine Tonne CO₂ aus Gas, Öl und Sprit 55 bis 65 €. Das gilt auch 2027. Ab 2028 bestimmt der Europäische Emissionshandel den Preis. Der heutige Preis steckt schon im Gaspreis. Der Rechner zählt nur dazu, was es mehr wird.",
      text: x => `2030 wären das ${F1(co2(2030), 0)} €, 2035 ${F1(co2(2035), 0)} €. Der wahrscheinliche Wert ist unsere Annahme, der hohe stammt vom ${Standard.quelle(c)}.` }; }
    const ab = Math.max(6, t.viel + 1);
    return { ...g, name: k === "infl" ? "Inflation" : `${t.n} wird teurer`, einheit: "%", min: k === "infl" ? 0 : -1, max: ab, gmin: -10, gmax: 30, schritt: .1, band: [t.wenig, t.viel], wahr: t.wahr, knoepfe: [[t.wenig, `wenig ${F1(t.wenig)} %`], [t.wahr, `wahrscheinlich ${F1(t.wahr)} %`], [t.viel, `viel ${F1(t.viel)} %`]],
      info: `Um wie viel Prozent im Jahr. ${t.wozu || "Wahrscheinlich ist die Mitte: halb wie die Inflation, halb wie in den letzten 20 Jahren."}`,
      text: x => `${k === "infl" ? "" : (d => Math.abs(d) < .05 ? "So viel wie die Inflation. " : `Das ${Math.abs(Math.abs(d) - 1) < .05 ? "ist 1 Punkt" : `sind ${F1(Math.abs(d))} Punkte`} ${d < 0 ? "weniger" : "mehr"} als die Inflation. `)(x - W.infl)}Letzte 20 Jahre: ${F1(t.r20)} % im Jahr, letzte 10: ${F1(t.r10)} %. ${Standard.quelle(t)}.` };
  }
  function an(spalte, beiAenderung, opt = {}) {
    if (!spalte) return werte();
    const d = document.createElement("details"); d.className = "wirt"; d.dataset.k = "wirt";
    const K = [...(opt.zeit ? ["T"] : []), "zins", "infl", ...(opt.energie || ["strom", "gas", "oel"])];
    d.innerHTML = `<summary>${opt.zeit ? "Zeitraum, Zins, Preise" : "Zins, Inflation, Energiepreise"}</summary><div class="wirt-r"></div>
      <p class="note" id="w_note"></p><button type="button" class="link" id="w_buch" style="font:inherit;font-size:14px;border:0;background:none;color:inherit;text-decoration:underline;cursor:pointer;padding:0">Zurück auf die wahrscheinlichsten Werte</button>`;
    const R = K.map(k => { const r = Standard.regler(REGLER(k, "w_" + k)); d.querySelector(".wirt-r").append(r.el); return r; });
    const h = spalte.querySelector("h2, .colT, .blkT");
    if (h) h.after(d); else spalte.prepend(d);
    try { if (sessionStorage.getItem("wi-open") === "1") d.open = true; } catch (e) {}
    d.addEventListener("toggle", () => { try { sessionStorage.setItem("wi-open", d.open ? "1" : "0"); } catch (e) {} });
    const zeige = () => {
      R.forEach(r => r.zeige());
      d.querySelector("#w_note").textContent = `Gilt für alle Rechner. ${istBuch() ? "Das sind die wahrscheinlichsten Werte." : "Du hast eigene Werte eingestellt."} Quellen zuletzt geprüft am ${Standard.STAND}.`;
      d.querySelector("#w_buch").hidden = istBuch();
    };
    d.querySelector("#w_buch").onclick = () => zurueck();
    hoerer.push(() => { zeige(); beiAenderung(werte()); });
    addEventListener("storage", e => { if (e.key === PK) { W = lies(); zeige(); beiAenderung(werte()); } });
    zeige();
    if (window.Info && Info.attribute) Info.attribute();
    return werte();
  }
  const zurueck = () => { const alt = JSON.stringify(W); W = { ...BUCH }; if (JSON.stringify(W) !== alt) { schreib(W); hoerer.forEach(f => f()); } };

  /* ---- Rechenkern: Kosten im Lebenszyklus. Alle Raten in %, Zahlungen jeweils am Jahresende, Anschaffung heute. ---- */
  const q = (i, j) => (1 + j / 100) / (1 + i / 100);
  // Finanzfaktor für jährliche Kosten: Summe von (1+j)^(t−1) / (1+i)^t über T Jahre. Bei i = j gilt der Grenzwert T / (1+i).
  function ffBetrieb(i, j, T) {
    const d = (i - j) / 100;
    return Math.abs(d) < 1e-9 ? T / (1 + i / 100) : (1 - q(i, j) ** T) / d;
  }
  // Finanzfaktor für Anschaffung mit Ersatz und Restwert. Ersatz genau am Ende des Zeitraums entfällt (hebt sich mit seinem Restwert auf).
  function ffInvest(i, j, T, TN) {
    const n = Math.max(0, Math.ceil(T / TN - 1e-9) - 1), af = [];
    for (let k = 0; k <= n; k++) af.push(q(i, j) ** (k * TN));
    const rf = (1 + j / 100) ** (n * TN) * ((n + 1) * TN - T) / TN / (1 + i / 100) ** T;
    return { ff: af.reduce((s, x) => s + x, 0) - rf, af, rf, n };
  }
  const annuitaet = (i, T) => Math.abs(i) < 1e-9 ? 1 / T : (i / 100) / (1 - (1 + i / 100) ** -T);
  /* posten: [{ name, art, mf, nf, pf, j, tn }]
       art "invest"   Anschaffung mit Ersatz nach tn Jahren und Restwert; Preis des Ersatzes steigt mit j (Vorgabe: Inflation)
       art "einmal"   nur einmal am Anfang, Finanzfaktor 1
       art "jahr"     jedes Jahr, Preis steigt mit j (Vorgabe: Inflation; für Energie w.strom, w.gas … übergeben); mf negativ = Nutzen
       art "reihe"    jedes Jahr ein eigener Betrag je Einheit: p.reihe(t) in € für Jahr t = 1 … T
     mf Produktmerkmal (kW, m³, €), nf Nutzungsfaktor (z. B. Stunden im Jahr), pf Preisfaktor (z. B. €/kWh)
     Ergebnis: { summe, annuitaet, posten: [{ …, ff, bf, lzk }], verlauf: [Kosten bis Jahr 0 … T in Euro von heute, Restwert am Ende] } */
  function lzk(posten, w = werte()) {
    const T = w.T, i = w.zins, verlauf = new Array(T + 1).fill(0);
    const erg = posten.map(p => {
      const nf = p.nf ?? 1, pf = p.pf ?? 1, j = p.j ?? w.infl, a = p.mf * nf * pf;
      let ff = 1, extra = {};
      if (p.art === "invest") {
        extra = ffInvest(i, j, T, p.tn); ff = extra.ff;
        extra.af.forEach((x, k) => { verlauf[Math.min(T, Math.ceil(k * p.tn - 1e-9))] += a * x; });
        verlauf[T] -= a * extra.rf;
      } else if (p.art === "jahr") {
        ff = ffBetrieb(i, j, T);
        for (let t = 1; t <= T; t++) verlauf[t] += a * (1 + j / 100) ** (t - 1) / (1 + i / 100) ** t;
      } else if (p.art === "reihe") {
        ff = 0; for (let t = 1; t <= T; t++) { const x = p.reihe(t) / (1 + i / 100) ** t; ff += x; verlauf[t] += a * x; }
      } else verlauf[0] += a;
      return { ...p, ...extra, nf, pf, j, ff, bf: ff * nf * pf, lzk: a * ff };
    });
    for (let t = 1; t <= T; t++) verlauf[t] += verlauf[t - 1];
    const summe = erg.reduce((s, p) => s + p.lzk, 0);
    return { summe, annuitaet: summe * annuitaet(i, T), posten: erg, verlauf };
  }

  /* ---- Übergabe von Varianten an den Wirtschaftlichkeitsrechner (nur in diesem Tab, nichts geht an einen Server) ----
     variante: { name, preis €, tn Jahre, kw, waerme kWh/a, wartung €/a, raum m³, sonst €/a, nutzen €/a, freiwillig strom kWh/a, preis2 €, tn2 Jahre, fest €/a (feste Einnahmen) }; projekt (freiwillig): { h, pStrom, pWaerme, pRaum, jStrom, jWaerme, jDienst, jInvest (Preissteigerung in %, gilt dann nur dort), tr (Wärmeträger) } */
  const UK = "mzz-lzk-uebergabe";
  const uebergeben = (quelle, varianten, projekt = {}) => { try { sessionStorage.setItem(UK, JSON.stringify({ quelle, varianten, projekt })); return true; } catch (e) { return false; } };
  const uebergabe = () => { try { const u = JSON.parse(sessionStorage.getItem(UK)); sessionStorage.removeItem(UK); return u && Array.isArray(u.varianten) && u.varianten.length ? u : null; } catch (e) { return null; } };

  window.Wirtschaft = { an, werte, setze, zurueck, co2, REGLER, ARTEN, hoeren: f => hoerer.push(f), eigene: () => !istBuch(), BUCH, ffBetrieb, ffInvest, annuitaet, lzk, uebergeben, uebergabe };
})();
