/* Was eine Heizung mit Einbau kostet, je nach Heizleistung in kW. Nur hier aktualisieren, gilt für Heizungsrechner, Konzept und „Mein Haus“. Dazu die Förderung und der Brennstoffpreis mit CO₂.
   Alle Preise in € mit 19 % Mehrwertsteuer, vor Förderung.
   Wärmepumpe (Luft/Wasser):
     Gerät          Kostenkurve des KWW-Technikkatalogs Wärmeplanung (Version 1.1, 08/2026, netto je kW, zwischen den Größen gemittelt)
     Einbau         Mittelwerte je Position aus 160 Angeboten, Verbraucherzentrale Rheinland-Pfalz (07/2026), im Mittel rund 10 kW
     Weitere Arbeiten  Rest bis zum mittleren Gesamtpreis dieser Angebote von 36.397 €
     Bis 15 kW bleibt der Einbau gleich (so groß sind fast alle Angebote). Darüber steigt er wie die Umfeldkosten im Technikkatalog.
   Gas und Öl: Preis im Einfamilienhaus bis 12 kW, darüber ein Zuschlag je kW (eigene Ausgleichsgerade durch BKI- und Prognos-Werte).
   Gegenprobe: Prognos 04/2026 nennt für 11,3 kW 41.600 € (Wärmepumpe) und 17.500 € (Gas), für 56,3 kW 126.800 € und 37.500 €, jeweils mit Umfeldmaßnahmen. */
(function (g) {
  const KW = [5, 10, 20, 30, 40, 50, 60, 80, 100], GERAET = [1900, 1530, 1230, 1090, 1000, 930, 880, 800, 750], UMFELD = [1160, 980, 830, 760, 710, 680, 660, 630, 600], MW = 1.19, FREI = 15;
  const RLP = { q: "160 Angebote, VZ Rheinland-Pfalz, Stand Juli 2026", u: "https://www.verbraucherzentrale-rlp.de/media/34390/download" }, KWW = { q: "KWW-Technikkatalog Wärmeplanung, Stand August 2026", u: "https://www.kww-halle.de/angebote/infothek/detail/kww-technikkatalog-waermeplanung-begleitdokument" };
  const RLP25 = { q: "18 Angebote mit Heizkörpertausch, VZ Rheinland-Pfalz, Stand Juni 2025: 326 bis 1.207 € je Heizkörper, im Mittel 679 €", u: "https://www.verbraucherzentrale-rlp.de/node/107975" };
  const VZ = { q: "Energieberatung der Verbraucherzentrale, Stand Juni 2026", u: "https://verbraucherzentrale-energieberatung.de/heizen/neue-heiztechnik/entwicklung-heiztechnikpreise/" }, AH = { q: "Mitte der Spanne bei Aroundhome, Stand Oktober 2026", u: "https://www.aroundhome.de/heizung/oelheizung/kosten-preise/" };
  const BKI = { q: "BKI bei Schwäbisch Hall, Stand 3. Quartal 2026", u: "https://www.schwaebisch-hall.de/kosten-bauen-sanieren/kosten-haustechnik/neue-heizung-kosten.html" }, PRO = { q: "Prognos für den Bundesverband Wärmepumpe, Stand April 2026", u: "https://www.prognos.com/sites/default/files/2026-04/BWP_Geothermie_2026.pdf" };
  const EINBAU = [["Montage und Lohn", 6634], ["Elektroinstallation", 2767, 1], ["Warmwasserspeicher", 2190], ["Fundament", 1607, 1], ["Pufferspeicher", 1498], ["Hydraulischer Abgleich", 1172]], GESAMT = 36397;
  // Kosten in € netto für kw; unter 5 kW kostet das kleinste Gerät, über 100 kW gilt der letzte Preis je kW
  const netto = (T, kw) => { kw = Math.max(5, kw); if (kw >= 100) return T[8] * kw; let i = 1; while (kw > KW[i]) i++; return (T[i - 1] + (T[i] - T[i - 1]) * (kw - KW[i - 1]) / (KW[i] - KW[i - 1])) * kw; };
  const geraet = kw => netto(GERAET, kw) * MW, REST = GESAMT - geraet(10) - EINBAU.reduce((s, e) => s + e[1], 0), BASIS = GESAMT - geraet(10);
  const faktor = kw => kw <= FREI ? 1 : 1 + (netto(UMFELD, kw) - netto(UMFELD, FREI)) * MW / BASIS;
  const wp = kw => geraet(kw) + BASIS * faktor(kw), rund = x => Math.round(x / 100) * 100;
  const fossil = (fest, jeKw) => kw => fest + jeKw * Math.max(0, kw - 12), gas = fossil(16000, 300), oel = fossil(17500, 350);
  // Posten der Wärmepumpe: [Name, €, Quelle, hält 50 Jahre]
  const teile = kw => { const f = faktor(kw); return [["Wärmepumpe, Gerät mit Regelung", geraet(kw), KWW], ...EINBAU.map(([n, x, l]) => [n, x * f, RLP, !!l]), ["Abbau der alten Heizung, Leitungen, Inbetriebnahme", REST * f, { ...RLP, q: "Rest bis zum mittleren Gesamtpreis, " + RLP.q }]]; };
  // Elektroanschluss und Fundament halten rund 50 Jahre. P: Kaufpreis, daraus die Größe
  const LANG = EINBAU.reduce((s, e) => s + (e[2] ? e[1] : 0), 0);
  const lang = P => { if (P <= wp(FREI)) return LANG; let a = FREI, b = 1000; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; wp(m) < P ? a = m : b = m; } return LANG * faktor(a); };
  // Größere Heizkörper, je Stück mit Montage: im Mittel 679 € (18 Angebote, VZ Rheinland-Pfalz, Juni 2025). Das Mittel gilt hier für 1,35 kW Normleistung, so groß sind sie im Beispielhaus im Schnitt.
  // Wie der Preis mit der Größe wächst (143 € je kW), der Anschluss an einer neuen Stelle (357 €) und Heizkörper mit Gebläse stammen aus einer sehr kleinen Zahl realer Angebote; eine breitere Quelle gibt es nicht
  const HK = { mittel: 679, typisch: 1.35, kw: 143, neu: 357, geb: [1400, 775] }; HK.fest = HK.mittel - HK.kw * HK.typisch;
  const hk = (kw, neu) => HK.fest + HK.kw * kw + (neu ? HK.neu : 0), KLEIN = "aus einer sehr kleinen Zahl realer Angebote, Stand Oktober 2026";
  const eur = x => rund(x).toLocaleString("de-DE") + " €", zahl = (x, d = 1) => x.toLocaleString("de-DE", { maximumFractionDigits: d }), a = o => `<a href="${o.u}" target="_blank" rel="noopener">${o.q}</a>`;
  /* Aufstellung als HTML. o: { kw, wp (Preis in der Rechnung), wpEigen, gas, gasEigen, oel, oelEigen, hk (€ für Heizkörper), hkN (Zahl), hkEigen } */
  function aufstellung(o) {
    const T = teile(o.kw), reihe = (n, x, q, c = "") => `<tr${c}><td style="white-space:normal;text-align:left">${n}<small style="display:block;font-weight:400;white-space:normal;overflow-wrap:anywhere">${q}</small></td><td style="white-space:nowrap;text-align:right;vertical-align:top">${eur(x)}</td></tr>`, eigen = "dein eigener Preis", groesser = o.kw > FREI ? ` Über ${FREI} kW steigen die Einbaukosten wie im Technikkatalog, hier auf das ${zahl(faktor(o.kw), 2)}-fache.` : "";
    return `<div class="hk-rahmen" style="max-width:760px"><table class="hk-auf" style="width:100%"><thead><tr><th style="text-align:left;white-space:normal">Wärmepumpe für ${zahl(o.kw)} kW Heizlast</th><th style="text-align:right;white-space:normal">mit Mehrwertsteuer</th></tr></thead><tbody>`
      + T.map(([n, x, q]) => reihe(n, x, a(q))).join("") + reihe("<b>Wärmepumpe mit Einbau</b>", T.reduce((s, t) => s + t[1], 0), o.wpEigen ? `gerechnet wird mit ${eur(o.wp)}, ${eigen}` : "Summe, vor Förderung", ' class="sum"')
      + (o.hk > 0 ? reihe(`Größere Heizkörper${o.hkN ? `, ${zahl(o.hkN, 0)} Stück` : ""}, damit 55 °C Vorlauf reichen`, o.hk, o.hkEigen ? eigen : `${a(RLP25)}. Kleinere kosten weniger, größere mehr: 143 € je kW, ${KLEIN}`) : "")
      + (o.gas ? reihe("Zum Vergleich: Gasheizung mit Einbau", o.gas, o.gasEigen ? eigen : `${a(VZ)}; ab 12 kW 300 € je kW mehr, geschätzt nach ${a(BKI)} und ${a(PRO)}`) : "")
      + (o.oel ? reihe("Zum Vergleich: Ölheizung mit Einbau", o.oel, o.oelEigen ? eigen : `${a(AH)}; ab 12 kW 350 € je kW mehr, geschätzt nach ${a(BKI)}`) : "")
      + `</tbody></table></div><p class="note mu" style="white-space:normal">Mittelwerte für Deutschland, keine Angebote.${groesser} In den 160 Angeboten lagen die Gesamtpreise zwischen 21.100 und 54.200 €. Hol dir mindestens drei Angebote und trag deinen Preis ein.</p>`;
  }
  /* Förderung der Wärmepumpe (KfW 458). Richtlinie vom 21.7.2026, geprüft am 1.1.2027; ab Februar 2027 geplant: alle sechs Monate 750 € weniger Höchstkosten und 4 Punkte weniger Bonus, 15 % nur für Geräte aus der EU.
     STUFE: [Grundförderung, EU, Bonus für den Tausch, Höchstkosten der 1. Wohnung]; 2. bis 6. Wohnung je 15.000 €, ab der 7. je 8.000 €.
     Bonus und Einkommensbonus gelten nur für die selbst bewohnte Wohnung, also für ihren gleichen Anteil an den Kosten (KfW-Beispiel: 2 Wohnungen, 41.000 € → 12.300 + 3.280 €). */
  const STUFE = { jetzt: [.30, 0, .16, 28000], f27: [.15, .15, .12, 27250], a27: [.15, .15, .08, 26500], f28: [.15, .15, .04, 25750], a28: [.15, .15, 0, 25000], f29: [.15, .15, 0, 24250], a29: [.15, .15, 0, 23500], f30: [.15, .15, 0, 22750], a30: [.15, .15, 0, 22000] }, STUFEN = Object.keys(STUFE);
  const antrag = (d = new Date()) => { const m = (d.getFullYear() - 2027) * 12 + d.getMonth(); return m < 1 ? "jetzt" : STUFEN[Math.min(STUFEN.length - 1, 1 + Math.floor((m - 1) / 6))]; };
  const wohn = we => Math.max(1, Math.round(+we || 1)), mehrWe = we => 15000 * (Math.min(wohn(we), 6) - 1) + 8000 * Math.max(0, wohn(we) - 6);
  function foerderung(o) {   // { preis, we, antrag, selbst, bonus, eu, eink (0, 10, 30, 40) }
    const R = STUFE[o.antrag] || STUFE.jetzt, n = wohn(o.we), max = R[3] + mehrWe(n), K = Math.max(0, Math.min(o.preis, max)), g = R[0] + (o.eu === false ? 0 : R[1]), e = o.selbst ? (+o.eink || 0) / 100 : 0;
    const b = Math.min((o.selbst && o.bonus ? R[2] : 0) + e, (e >= .4 ? .8 : .7) - g), betrag = K * g + K / n * b;
    return { satz: K > 0 ? betrag / K : 0, betrag, max, grund: g, bonus: b, we: n };
  }
  // Förderung von Dämmung und Fenstern (BAFA, seit 21.7.2026): 15 % bis 30.000 € (weitere Wohnungen wie oben); mit Sanierungsfahrplan (satz 20) doppelte Höchstkosten und 5 % mehr, aber nur für den Teil über der einfachen Grenze
  const daemmFoe = (kosten, satz, we) => { const g = 30000 + mehrWe(we), K = Math.max(0, kosten); return satz >= 20 ? .15 * Math.min(K, 2 * g) + .05 * Math.max(0, Math.min(K, 2 * g) - g) : satz / 100 * Math.min(K, g); };
  // Brennstoffpreis im Jahr t = 1 … N (€/kWh): heutiger Preis ohne CO₂-Anteil steigt mit g %, der CO₂-Preis kommt dazu, neue Heizungen brauchen ab 2029 steigende Anteile Biogas oder Bioöl. Gleiche Rechnung wie im Heizungsrechner
  const EF = { gas: .181, oel: .266 }, bio = j => j >= 2040 ? .6 : j >= 2035 ? .3 : j >= 2030 ? .15 : j >= 2029 ? .1 : 0;
  const brennstoff = (art, preis, g, jahr, co2, mw = 1.19, mehr = .06) => t => { const j = jahr + t - 1, f = Math.pow(1 + g, t - 1), b = bio(j), c = x => EF[art] * co2(x) / 1000 * mw, basis = preis - c(jahr); return (1 - b) * (basis * f + c(j)) + b * (basis + mehr) * f; };
  /* Strom für die Wärmepumpe: eigener Zähler (günstigerer Preis, zweiter Grundpreis) oder Zähler des Haushalts (kein zweiter Grundpreis, Gutschrift nach § 14a EnWG, Modul 1). Gleiche Regel in allen Rechnern.
     kwh im Jahr; o: { ap, grund (eigener Zähler), haus (€/kWh), art: "wp" | "gem" | sonst der günstigere, fE, fG (Finanzfaktoren für Arbeitspreis und Grundpreis) } */
  const ZAEHLER = { ap: .27, grund: 120, haus: .324, gut: 160.42 };   // Gutschrift: Syna 2027, brutto, wie mod1 im Energie-Rechner
  const zaehler = (kwh, o) => { const e = { art: "eigen", preis: o.ap, grund: o.grund }, h = { art: "haus", preis: o.haus, grund: -ZAEHLER.gut }, k = z => kwh * z.preis * (o.fE || 1) + z.grund * (o.fG || 1); return o.art === "wp" ? e : o.art === "gem" ? h : k(e) < k(h) ? e : h; };
  const zaehlerSatz = (z, art) => `Gerechnet mit ${zahl(z.preis * 100)} ct je kWh ${z.art === "haus" ? `über den Zähler des Haushalts, ohne zweiten Grundpreis und mit ${zahl(ZAEHLER.gut, 0)} € Gutschrift im Jahr (§ 14a)` : "mit eigenem Zähler für die Wärmepumpe"}${art === "wp" || art === "gem" ? "" : ". Das ist bei deinem Verbrauch der günstigere Weg"}.`;
  const Q = { RLP, KWW, RLP25, VZ, AH, BKI, PRO };
  g.Heizkosten = { ZAEHLER, zaehler, zaehlerSatz, HK, hk, KLEIN, wp: kw => rund(wp(kw)), gas: kw => rund(gas(kw)), oel: kw => rund(oel(kw)), wpGenau: wp, teile, lang, faktor, aufstellung, foerderung, daemmFoe, antrag, STUFE, STUFEN, brennstoff, bio, EF, Q };
  if (g.Tafel && g.Tafel.PREISE) { Object.assign(g.Tafel.PREISE.wp, { q: "160 Angebote der VZ Rheinland-Pfalz und KWW-Technikkatalog", u: RLP.u, stand: "August 2026" }); Object.assign(g.Tafel.PREISE.gas, { q: "Energieberatung der Verbraucherzentrale, ab 12 kW Mehrpreis nach BKI und Prognos", stand: "Juni 2026" }); Object.assign(g.Tafel.PREISE.oel, { q: "Mitte der Spanne bei Aroundhome, ab 12 kW Mehrpreis nach BKI" }); }
})(typeof window !== "undefined" ? window : globalThis);
