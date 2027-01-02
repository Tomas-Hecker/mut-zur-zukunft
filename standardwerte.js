/* Standardwerte für alle Rechner: Zins, Preissteigerung, Energiepreise, CO₂, Nutzungsdauern. Nur hier aktualisieren.
   Vor wirtschaft.js einbinden. Jeder Wert hat Quelle (q), Adresse (u) und Stand.
   Regel für die Preissteigerung: „wahrscheinlich“ ist die Mitte aus Inflation (2 %, Ziel der EZB) und dem Mittel der letzten 20 Jahre, gerundet auf halbe Prozent.
   „wenig“ und „viel“ sind der kleinste und größte Wert aus Inflation und den Mitteln über 10, 15, 20 und 25 Jahre.
   Neu berechnen: quelle/standardwerte_pruefen.py */
(function () {
  const STAND = "29.12.2026", EU = "https://ec.europa.eu/eurostat/databrowser/view/", HV = "Eurostat, Verbraucherpreise Deutschland";
  const TEUER = {   // % im Jahr; r10, r20 = Mittel der letzten 10 und 20 Jahre bis 2025
    infl: { n: "Inflation", wenig: 1.5, wahr: 2, viel: 3, r10: 2.8, r20: 2.2, q: HV, u: EU + "prc_hicp_aind/", wozu: "Alles, was keine eigene Zeile hat. Das Ziel der Europäischen Zentralbank ist 2 %." },
    strom: { n: "Strom", wenig: 2, wahr: 3, viel: 4, r10: 3.2, r20: 4.1, q: HV, u: EU + "prc_hicp_aind/" },
    gas: { n: "Gas", wenig: 2, wahr: 3, viel: 6, r10: 6.0, r20: 4.3, q: HV, u: EU + "prc_hicp_aind/" },
    oel: { n: "Heizöl", wenig: 1, wahr: 2, viel: 3, r10: 2.9, r20: 1.8, q: HV, u: EU + "prc_hicp_aind/" },
    fern: { n: "Fernwärme", wenig: 2, wahr: 3.5, viel: 5.5, r10: 5.5, r20: 4.5, q: HV, u: EU + "prc_hicp_aind/" },
    kraft: { n: "Benzin und Diesel", wenig: 1.5, wahr: 2, viel: 2.5, r10: 2.7, r20: 1.9, q: HV, u: EU + "prc_hicp_aind/" },
    lohn: { n: "Wartung und Löhne", wenig: 2, wahr: 2.5, viel: 3.5, r10: 3.4, r20: 2.7, q: "Eurostat, Arbeitskosten Deutschland", u: EU + "lc_lci_r2_a/" },
    bau: { n: "Bauen und Ersatz", wenig: 2, wahr: 3, viel: 5.5, r10: 5.4, r20: 3.8, q: "Eurostat, Baupreise Wohngebäude Deutschland", u: EU + "sts_copi_a/" }
  };
  const BB = "https://www.bundesbank.de/de/statistiken/geld-und-kapitalmaerkte/zinssaetze-und-renditen";
  const ZINS = [
    { n: "Öffentliche Hand, Vorgabe des Bundes", wert: 1.2, q: "Bundesfinanzministerium, laut WiBe", u: "https://wibe.de/wahl-des-zinssatzes-fur-wirtschaftlichkeitsuntersuchungen-wibe-projekte/", stand: "Juni 2025", wozu: "Pflicht für Wirtschaftlichkeitsuntersuchungen des Bundes. Länder und Städte haben oft eigene Sätze." },
    { n: "Öffentliche Hand, Kredit am Markt", wert: 3.4, q: "Bundesbank, Bundesanleihe 10 Jahre", u: BB, stand: "29.12.2026", wozu: "So viel zahlt der Bund für neues Geld auf zehn Jahre. Städte zahlen etwas mehr." },
    { n: "Unternehmen, Bankkredit", wert: 3.9, q: "EZB, neue Unternehmenskredite im Euroraum", u: "https://www.ecb.europa.eu/press/stats/mfi/html/ecb.mir2612~27f1addf40.en.html", stand: "Oktober 2026", wozu: "Durchschnitt für neue Kredite an Unternehmen. Das ist die Vorgabe." },
    { n: "Unternehmen, mit Gewinnerwartung", wert: 7.9, q: "KPMG, Kapitalkostenstudie", u: "https://kpmg.com/de/en/insights/business-performance-and-resilience/capital-cost-study.html", stand: "2026", wozu: "Durchschnitt aller Branchen aus Kredit und eigenem Geld. Investitionen müssen hier mehr bringen als den Kreditzins." },
    { n: "Privat, Baukredit über 10 Jahre", wert: 4.3, q: "Bundesbank, neue Wohnungsbaukredite", u: BB, stand: "Oktober 2026, vorläufig", wozu: "Wenn du für Heizung, Dämmung oder Solaranlage einen Kredit aufnimmst." },
    { n: "Privat, eigenes Geld", wert: 2.5, q: "EZB, Einlagen privater Haushalte mit Laufzeit", u: "https://www.ecb.europa.eu/press/stats/mfi/html/ecb.mir2612~27f1addf40.en.html", stand: "Oktober 2026", wozu: "Was dein Geld sonst als Festgeld bringt." }
  ];
  const ZEIT = [
    { T: 1, n: "Ein Jahr", t: "Zeigt, was ein einzelnes Jahr kostet. Gekaufte Technik zählt nur mit dem Wert, den sie in diesem Jahr verliert. Diesen Restwert bekommst du bei eingebauter Technik aber selten zurück." },
    { T: 5, n: "Sehr kurze Bindung", t: "Passt, wenn du bald umziehst oder nur überbrückst. Entscheidend ist der Restwert: Was nach fünf Jahren noch gut ist, wird abgezogen. Rechne nur damit, wenn du die Technik mitnehmen oder verkaufen kannst." },
    { T: 10, n: "Kurze Bindung", t: "Passt, wenn du nur zehn Jahre planst: Mietvertrag, Übergangslösung, Pumpen, Beleuchtung, Computertechnik. Lange haltbare Bauteile zählen am Ende mit ihrem Restwert." },
    { T: 20, n: "Anlagentechnik", t: "Der übliche Fall für Heizung, Lüftung, Kühlung und Solaranlagen. So lange hält diese Technik ungefähr, und die Annahmen zu Preisen und Zins sind noch überschaubar." },
    { T: 40, n: "Ganzes Gebäude", t: "Passt für Neubau und Sanierung mit Hülle und Technik. Die Technik wird dabei etwa einmal ersetzt, Dämmung und Fenster halten durch. Der Bund rechnet für seine Gebäude mit 50 Jahren (Bewertungssystem BNB)." },
    { T: 80, n: "Rohbau und Generationen", t: "Nur für Gebäude, die sicher lange bleiben: Schulen, Rathäuser, Brücken, Rohbau. Über 80 Jahre entscheiden fast nur noch Zins und Preissteigerung. Rechne deshalb immer mit zwei verschiedenen Zinssätzen." }
  ];
  const ES = { q: "Eurostat, Deutschland, ohne Mehrwertsteuer", u: EU + "nrg_pc_205/", stand: "1. Halbjahr 2026" }, EG = { ...ES, u: EU + "nrg_pc_203/" }, BD = "https://www.bdew.de/media/documents/BDEW_", OIL = "https://globaloilshock.com/de/laender/deutschland/heizoelpreis-entwicklung/", AG = "https://www.agfw.de/energiewirtschaft-recht-politik/energiewende-politik/aktuelles-aus-dem-bereich/newsdetail/fernwaerme-im-aktuellen-halbjahresbericht-erneut-preisstabil";
  const ENERGIE = {   // Preis von heute; mw = Mehrwertsteuer im Preis. Unternehmen ohne, Haushalte und öffentliche Hand mit Mehrwertsteuer
    strom: { einheit: "€/kWh", min: .05, max: .6, schritt: .001, d: 3, w: [
      { n: "Haushalt, ohne Grundpreis", wert: .324, mw: 1.19, q: "BDEW, umgerechnet", u: BD + "Strompreisanalyse_102026_1.pdf", stand: "Oktober 2026" },
      { n: "Haushalt, Wärmepumpentarif", wert: .27, mw: 1.19, q: "Richtwert, Anbieter nennen 20 bis 27 ct", u: "https://www.enter.de/blog/waermepumpenstrom", stand: "Mai 2026" },
      { n: "Kleines Gewerbe, bis 20.000 kWh im Jahr", wert: .296, mw: 1, ...ES }, { n: "Gewerbe, bis 500.000 kWh", wert: .237, mw: 1, ...ES },
      { n: "Öffentliches Gebäude, bis 500.000 kWh, mit Mehrwertsteuer", wert: .282, mw: 1.19, ...ES, q: "Eurostat, Deutschland, mit 19 % Mehrwertsteuer" },
      { n: "Großes Gewerbe, bis 2 Mio. kWh", wert: .206, mw: 1, ...ES }, { n: "Industrie, bis 20 Mio. kWh", wert: .174, mw: 1, ...ES }, { n: "Große Industrie, bis 70 Mio. kWh", wert: .146, mw: 1, ...ES }] },
    gas: { einheit: "€/kWh", min: .03, max: .25, schritt: .001, d: 3, w: [
      { n: "Einfamilienhaus", wert: .122, mw: 1.19, q: "BDEW", u: BD + "Gaspreisanalyse_102026_1.pdf", stand: "Oktober 2026" }, { n: "Mehrfamilienhaus", wert: .117, mw: 1.19, q: "BDEW", u: BD + "Gaspreisanalyse_102026_1.pdf", stand: "Oktober 2026" },
      { n: "Kleines Gewerbe, bis 280.000 kWh im Jahr", wert: .092, mw: 1, ...EG }, { n: "Gewerbe, bis 2,8 Mio. kWh", wert: .081, mw: 1, ...EG },
      { n: "Öffentliches Gebäude, bis 2,8 Mio. kWh, mit Mehrwertsteuer", wert: .097, mw: 1.19, ...EG, q: "Eurostat, Deutschland, mit 19 % Mehrwertsteuer" }, { n: "Industrie, bis 28 Mio. kWh", wert: .068, mw: 1, ...EG }] },
    oel: { einheit: "€/Liter", min: .6, max: 2.5, schritt: .01, d: 2, w: [{ n: "Haushalt, 3.000 Liter", wert: 1.57, mw: 1.19, q: "Tecson, Tagespreis", u: OIL, stand: "24.12.2026" }, { n: "Unternehmen, ohne Mehrwertsteuer", wert: 1.32, mw: 1, q: "Tecson, umgerechnet", u: OIL, stand: "24.12.2026" }] },
    fern: { einheit: "€/kWh", min: .05, max: .4, schritt: .001, d: 3, w: [{ n: "Wohnhaus", wert: .156, mw: 1.19, q: "AGFW, Mehrfamilienhaus", u: AG, stand: "April 2026" }, { n: "Unternehmen, ohne Mehrwertsteuer", wert: .131, mw: 1, q: "AGFW, umgerechnet", u: AG, stand: "April 2026" }] }
  };
  // Wärmepreise je kWh Nutzwärme aus dem Brennstoffpreis: Kessel mit 90 % Nutzungsgrad, 1 Liter Heizöl = 10 kWh, Wärmepumpe mit Jahresarbeitszahl 3
  const r3 = x => Math.round(x * 1000) / 1000;
  const WAERME = [["gas", "Gas", .9, 1], ["oel", "Heizöl", .9, 10], ["fern", "Fernwärme", 1, 1], ["strom", "Wärmepumpe", 3, 1]].flatMap(([k, n, eta, teiler]) => ENERGIE[k].w.map(x => ({ ...x, n: `${n}: ${x.n}`, art: k, wert: r3(x.wert / teiler / eta), wozu: k === "fern" ? "" : k === "strom" ? `Strompreis ${String(x.wert).replace(".", ",")} € je kWh geteilt durch 3 (Jahresarbeitszahl).` : `${n} ${String(x.wert).replace(".", ",")} ${ENERGIE[k].einheit === "€/kWh" ? "€ je kWh" : "€ je Liter"}, Kessel mit 90 % Nutzungsgrad.` })));
  const CO2 = {   // €/t; Preis 2040 ist der Regler, der Weg dorthin steht in BASIS
    wenig: 65, wahr: 150, viel: 275, min: 0, max: 350, basis: [[2026, 60], [2027, 65], [2028, 60], [2030, 70], [2035, 100], [2040, 150]],
    q: "Umweltbundesamt, Rahmendaten 2026", u: "https://www.umweltbundesamt.de/system/files/medien/11850/publikationen/2026-05/Rahmendatenpapier_3A.pdf",
    // kg CO₂ je kWh: Gas je kWh Brennwert wie abgerechnet, Heizöl, Strommix 2025 (Umweltbundesamt 16/2026, geschätzt)
    kg: { gas: .181, oel: .266, strom: .344 }
  };
  const V = "VDI 2067 Blatt 1, Stand 2011", B = "BNB, Nutzungsdauern von Bauteilen 2017", A = "Annahme der Rechner";
  const NUTZUNG = [   // Rechnerische Nutzungsdauer in Jahren, Auswahl
    ["Heizen", [["Wärmepumpe, Luft/Wasser", 18, V], ["Wärmepumpe, Erdreich oder Grundwasser", 20, V], ["Gas-Brennwertkessel an der Wand", 18, V], ["Gas-Brennwertkessel, bodenstehend", 20, V], ["Blockheizkraftwerk", 15, V], ["Solarthermie", 20, V], ["Erdsonden", 50, V], ["Umwälzpumpe", 10, V], ["Plattenheizkörper", 30, V], ["Fußbodenheizung", 50, V], ["Heizungsrohre, Stahl", 40, V], ["Heizungsrohre, Kupfer", 35, V], ["Heizungsrohre, Kunststoff", 30, V], ["Regelung", 15, V]]],
    ["Lüften", [["Ventilator", 12, V], ["Axialventilator mit Riemenantrieb", 18, V], ["Wärmerückgewinnung, Platten", 20, V], ["Wärmerückgewinnung, Rotor oder Kreislaufverbund", 15, V], ["Heizregister", 20, V], ["Dampfbefeuchter", 10, V], ["Schalldämpfer", 20, V], ["Feinfilter", 1, V], ["Lüftungsanlage im Ganzen", 25, "BNB, Anlage 3 zu 2.1.1"]]],
    ["Kühlen", [["Kältemaschine", 15, V], ["Rückkühlwerk", 20, V], ["Kühldecke", 20, V], ["Kaltwasserrohre", 40, V], ["Kaltwasserpumpe", 10, V]]],
    ["Warmwasser", [["Speicher, zentral", 20, V], ["Durchlauferhitzer, dezentral", 15, V], ["Trinkwasserleitungen, kalt", 40, V], ["Trinkwasserleitungen, warm", 30, V]]],
    ["Strom", [["Solaranlage", 20, A], ["Batteriespeicher", 10, A], ["Elektroinstallation", 25, "BNB, Anlage 3 zu 2.1.1"], ["Aufzug", 25, "BNB, Anlage 3 zu 2.1.1"]]],
    ["Gebäudehülle", [["Wärmedämmverbundsystem", 50, "BBSR, Nutzungsdauern von Bauteilen, September 2025: mindestens 50 Jahre"], ["Dachdämmung", 50, B], ["Fenster, Kunststoff", 40, B], ["Fenster, Holz-Aluminium", 50, B], ["Dreifachverglasung", 30, B], ["Außenliegende Jalousien", 25, B], ["Dachziegel", 50, B], ["Flachdachabdichtung", 30, B]]]
  ];

  const fmt = (x, d = 1) => x.toLocaleString("de-DE", { minimumFractionDigits: 0, maximumFractionDigits: d }).replace("-", "−"), esc = s => String(s).replace(/[&<>"]/g, c => "&#" + c.charCodeAt(0) + ";");
  const quelle = o => o && o.q ? `${o.u ? `<a href="${o.u}" target="_blank" rel="noopener">${o.q}</a>` : o.q}${o.stand ? `, Stand ${o.stand}` : ""}` : "";
  const CSS = `.rgl{padding:10px 0 12px;border-bottom:1px solid var(--line);display:block;min-width:0;text-align:left}.rgl:last-of-type{border-bottom:0}
.rgl .rgl-k{display:flex;justify-content:space-between;align-items:center;gap:8px 12px;margin:0}.rgl .rgl-k label{font:500 16px/1.3 var(--body)!important;color:var(--fg)!important;display:flex;align-items:center;margin:0}
.rgl .rgl-z{display:flex;align-items:center;gap:6px;flex:none;font-size:15px;color:var(--muted)}
.rgl .rgl-z input{font:600 17px/1.2 var(--body)!important;width:88px!important;max-width:none!important;flex:none!important;min-height:40px!important;padding:4px 8px!important;text-align:right!important;border:1px solid var(--line)!important;border-radius:4px!important;background:var(--field)!important;color:var(--fg)!important;font-variant-numeric:tabular-nums}
.rgl .rgl-z input:invalid{border-color:var(--bad)!important}
.rgl .rgl-r{position:relative;padding-top:2px}.rgl .rgl-r i{position:absolute;top:21px;height:6px;border-radius:3px;background:var(--hc-gold);opacity:.75;pointer-events:none}.rgl .rgl-r i.p{width:4px;height:16px;top:16px;margin-left:-2px;background:var(--hc-orange);opacity:1}
.rgl input[type=range]{-webkit-appearance:none;appearance:none;position:relative;display:block;width:100%!important;max-width:none!important;height:44px;min-height:44px!important;margin:0!important;padding:0!important;border:0!important;background:none!important;cursor:pointer}
.rgl input[type=range]::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:color-mix(in srgb,var(--muted) 32%,transparent)}.rgl input[type=range]::-moz-range-track{height:6px;border-radius:3px;background:color-mix(in srgb,var(--muted) 32%,transparent)}
.rgl input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:24px;margin-top:-9px;border-radius:50%;background:var(--hc-gruen);border:3px solid var(--panel);box-shadow:0 0 0 1px var(--acc)}.rgl input[type=range]::-moz-range-thumb{width:20px;height:20px;border-radius:50%;background:var(--hc-gruen);border:3px solid var(--panel);box-shadow:0 0 0 1px var(--acc)}
.rgl .rgl-m{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 6px}.rgl .rgl-m button{font:400 14px/1.2 var(--body)!important;min-height:36px!important;width:auto!important;padding:5px 10px!important;border:1px solid var(--line)!important;border-radius:4px!important;background:var(--field)!important;color:var(--fg)!important;cursor:pointer}
.rgl .rgl-m button[aria-pressed=true]{background:var(--hc-gruen)!important;color:#fff!important;border-color:var(--hc-gruen)!important}
.rgl select,.nz-wahl{font:400 15px/1.3 var(--body)!important;width:100%!important;max-width:100%;min-height:42px!important;padding:6px 8px!important;margin:0 0 6px;border:1px solid var(--line)!important;border-radius:4px!important;background:var(--field)!important;color:var(--fg)!important;text-overflow:ellipsis}
.rgl p.rgl-t{margin:0!important;font-size:14px!important;line-height:1.4!important;color:var(--muted)!important;max-width:64ch}
.rgl :focus-visible,.nz-wahl:focus-visible{outline:3px solid var(--hh)!important;outline-offset:1px}`;
  /* Schieberegler mit Zahlenfeld. o: { id, name, info, einheit, min, max, schritt, d (Nachkommastellen), hole(), setze(x),
     band: [von, bis], wahr (markierter Wert), knoepfe: [[Wert, Text]], wahl: [{ n, wert, q, u, stand, wozu }], text(x) → HTML } */
  function regler(o) {
    if (!document.getElementById("rgl-css")) document.head.insertAdjacentHTML("beforeend", `<style id="rgl-css">${CSS}</style>`);
    const e = document.createElement("div"), P = x => Math.max(0, Math.min(100, (x - o.min) / (o.max - o.min) * 100)), lage = x => `calc(${P(x)}% + ${(12 - P(x) * .24).toFixed(2)}px)`; e.className = "rgl";
    const gr = o.wahl ? [...new Set(o.wahl.map(w => w.art || ""))] : [], opt = i => { const w = o.wahl[i]; return `<option value="${i}">${esc(w.n)}: ${fmt(w.wert, o.d ?? 1)} ${o.einheit}</option>`; };
    e.innerHTML = `<div class="rgl-k"><label for="${o.id}"${o.info ? ` data-info="${esc(o.info)}"` : ""}>${o.name}</label><span class="rgl-z"><input id="${o.id}" type="number" inputmode="decimal" step="any" min="${o.gmin ?? o.min}" max="${o.gmax ?? o.max}" required>${o.einheit}</span></div>
<div class="rgl-r">${o.band ? `<i style="left:${lage(o.band[0])};width:calc(${P(o.band[1]) - P(o.band[0])}% - ${((P(o.band[1]) - P(o.band[0])) * .24).toFixed(2)}px)"></i>` : ""}${o.wahr != null ? `<i class="p" style="left:${lage(o.wahr)}"></i>` : ""}<input type="range" min="${o.min}" max="${o.max}" step="${o.schritt}" aria-label="${esc(o.name)}, Schieberegler"></div>
${o.knoepfe ? `<div class="rgl-m">${o.knoepfe.map(([x, t]) => `<button type="button" data-x="${x}">${t}</button>`).join("")}</div>` : ""}${o.wahl ? `<select aria-label="${esc(o.name)}, Standardwert wählen"><option value="">Eigener Wert</option>${gr.length > 1 ? gr.map(g => `<optgroup label="${esc(({ gas: "Gas", oel: "Heizöl", fern: "Fernwärme", strom: "Wärmepumpe" })[g] || g)}">${o.wahl.map((w, i) => w.art === g ? opt(i) : "").join("")}</optgroup>`).join("") : o.wahl.map((w, i) => opt(i)).join("")}</select>` : ""}<p class="rgl-t"></p>`;
    const z = e.querySelector(".rgl-z input"), r = e.querySelector("[type=range]"), s = e.querySelector("select"), t = e.querySelector(".rgl-t"); let gew = null;
    const zeige = () => { const x = o.hole(), rund = Math.round(x * 1e4) / 1e4; if (document.activeElement !== z) z.value = rund; r.value = x; r.setAttribute("aria-valuetext", `${fmt(x, o.d ?? 1)} ${o.einheit}`);
      e.querySelectorAll(".rgl-m button").forEach(b => b.setAttribute("aria-pressed", Math.abs(b.dataset.x - x) < 1e-6));
      let w = null; if (s) { const p = i => o.wahl[i] && Math.abs(o.wahl[i].wert - x) < 1e-6; if (gew === null || !p(gew)) { gew = o.wahl.findIndex((q, i) => p(i) && (!o.art || !q.art || q.art === o.art())); } w = o.wahl[gew]; s.value = w ? gew : ""; if (!w) gew = null; }
      const h = [w && w.wozu, w ? quelle(w) + "." : "", o.text ? o.text(x) : ""].filter(Boolean).join(" "); if (t.innerHTML !== h) t.innerHTML = h; t.hidden = !h; };
    const neu = (x, w) => { o.setze(x, w); zeige(); };
    z.addEventListener("input", ev => { ev.stopPropagation(); if (z.validity.valid) neu(parseFloat(z.value)); }); z.addEventListener("blur", () => setTimeout(zeige));
    r.addEventListener("input", ev => { ev.stopPropagation(); neu(parseFloat(r.value)); });
    e.addEventListener("click", ev => { const b = ev.target.closest("[data-x]"); if (b) neu(+b.dataset.x); });
    if (s) s.addEventListener("change", ev => { ev.stopPropagation(); if (s.value === "") return zeige(); gew = +s.value; neu(o.wahl[gew].wert, o.wahl[gew]); });
    zeige(); return { el: e, zeige };
  }
  const zeitwahl = T => ZEIT.reduce((a, z) => Math.abs(Math.log(z.T / T)) < Math.abs(Math.log(a.T / T)) ? z : a);
  // Auswahlliste der Produktgruppen; fn(Jahre, Name, Quelle)
  function nutzungsliste(id, name, wert, leer = "Produktgruppe wählen") {
    let gefunden = false; return `<select class="nz-wahl" id="${id}" aria-label="${esc(name)}"><option value="">${leer}</option>${NUTZUNG.map(([g, L]) => `<optgroup label="${g}">${L.map(([n, j]) => { const s = wert === n; gefunden ||= s; return `<option value="${esc(n)}"${s ? " selected" : ""}>${esc(n)}: ${j} ${j === 1 ? "Jahr" : "Jahre"}</option>`; }).join("")}</optgroup>`).join("")}</select>`;
  }
  const nutzung = n => { for (const [g, L] of NUTZUNG) { const x = L.find(x => x[0] === n); if (x) return { gruppe: g, n: x[0], jahre: x[1], q: x[2] }; } return null; };
  window.Standard = { STAND, TEUER, ZINS, ZEIT, ENERGIE, WAERME, CO2, NUTZUNG, regler, quelle, zeitwahl, nutzungsliste, nutzung, fmt };
})();
