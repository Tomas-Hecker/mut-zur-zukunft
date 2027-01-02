/* Kostenschätzung, Marktübersicht und Angebotsanfrage für Solaranlage und Speicher.
   Alle Marktdaten stehen hier oben, jeweils mit Quelle und Stand; die Richtpreise der Verbraucherzentrale kommen aus wirtschaft-tafel.js (PREISE).
   Braucht: V, R, SEL, run, fmt, eur, kwpSumme, SEITEN, azimut (Rechner), Tafel, Anfrage. */
(function () {
  const QU = {
    vz: ["Verbraucherzentrale NRW", "https://www.verbraucherzentrale.de/wissen/energie/erneuerbare-energien/was-kostet-eine-photovoltaikanlage-49155", "November 2026"],
    es: ["Echtsolar-Kostenindex", "https://echtsolar.de/photovoltaik-kosten/", "November 2026"],
    px: ["pvXchange bei Solarserver", "https://www.solarserver.de/photovoltaik-preis-pv-modul-preisindex/", "November 2026"],
    gc: ["Shop-Erhebung Green Contracting", "https://contracting.green/energiepreise/pv-preise", "28.12.2026"],
    sr: ["solar.red, Auswertung von Shops", "https://solar.red/hybrid-wechselrichter/", "25.12.2026"],
    nk: ["Reduco, Nebenkosten", "https://reduco.ai/blog/solar/photovoltaik-nebenkosten-versteckte-kosten", "Dezember 2026"],
    ez: ["elektronik-zeit.de", "https://elektronik-zeit.de/photovoltaik-leitfaden-2026/heimspeicher/notstromversorgung/", "November 2026"],
    ve: ["volt-e.de", "https://volt-e.de/notstrom-ersatzstrom", "März 2026"],
    rm: ["Reduco, Modulvergleich", "https://reduco.ai/blog/solar/beste-solarmodule-2026-test-vergleich", "September 2026"],
    rs: ["Reduco, Speichervergleich", "https://reduco.ai/blog/solar/sungrow-huawei-byd-stromspeicher-vergleich", "Juni 2026"],
    rt: ["Reduco, Speichertest", "https://reduco.ai/blog/solar/stromspeicher-test-2026", "November 2026"],
    bs: ["Basic Solar", "https://basic-solar.de/eigenschaft/brand/fox-ess/", "abgerufen 1.1.2027"],
    gh: ["Geizhals", "https://geizhals.de/byd-battery-box-premium-hvs-10-2-a2814466.html", "abgerufen 1.1.2027"],
    gs: ["Geizhals", "https://geizhals.de/sma-home-storage-6-5-2-x-hs-bm-3-28-10-a3064049.html", "2026"],
    w4: ["42watt", "https://42watt.de/magazin/solarmodule-im-vergleich", "Oktober 2026"],
    ht: ["HTW Berlin, Stromspeicher-Inspektion", "https://solar.htw-berlin.de/wp-content/uploads/HTW-aquu-Stromspeicher-Inspektion-2026.pdf", "2026"]
  };
  // Mittlerer Angebotspreis in € je kWp ohne Speicher, zweite Quelle neben der Verbraucherzentrale
  const INDEX = [[5, 2234], [6, 2075], [7, 1950], [8, 1847], [9, 1761], [10, 1688], [12, 1568], [15, 1432]];
  // Produkte: [Hersteller und Typ, Größe, Preis von, Preis bis, Garantie, Quellen]; Gerätepreise in Onlineshops ohne Einbau und Versand, 0 % Umsatzsteuer
  const MODULE = [
    ["Tongwei TWMNH-48HE, schwarz", 460, 73, 73, "–", ["gc"]], ["Trina Vertex S+ NEG9R.28", 465, 76, 85, "25 / 30", ["gc", "w4"]], ["Jinko Tiger Neo 3.0", 475, 77, 77, "25 / 30", ["gc", "w4"]],
    ["JA Solar JAM54D41, schwarz", 460, 79, 79, "12 oder 25 / 30", ["gc", "w4"]], ["Aiko Neostar 2S+", 460, 80, 80, "25 / 30", ["rm"]], ["JA Solar JAM54D40", 470, 80, 80, "–", ["gc"]],
    ["Trina Vertex S+ NEG9R.25, schwarz", 460, 82, 82, "25 / 30", ["gc", "rm"]], ["Trina Vertex S+ G3", 480, 85, 85, "25 / 30", ["gc", "w4"]], ["Bauer Solar", 460, 97, 97, "30 / 30", ["rm"]], ["Winaico WST-BKX54-B3", 495, 139, 153, "30 / 30", ["rm"]]];
  const WR = [["Sungrow SH10RT-20 und SH10T", 10, 927, 1065, ["gc", "sr"]], ["Huawei SUN2000-10K-MAP0", 10, 955, 1085, ["sr", "gc"]], ["GoodWe GW10K-ET-20", 10, 1044, 1222, ["sr", "gc"]], ["Fox ESS H3-10.0-Smart", 10, 1270, 1299, ["sr"]],
    ["Kostal Plenticore G3 M 10, mit Freischaltung für den Speicher", 10, 2098, 2325, ["sr"]], ["SMA Sunny Tripower 10.0 Smart Energy", 10, 2137, 2494, ["gc", "sr"]], ["Fronius Symo GEN24 10.0 Plus", 10, 2190, 2399, ["gc", "sr"]]];
  const SP = [["Fox ESS EQ5000-P-L2", 9.9, 2549, 2549, "–", ["bs"]], ["Fox ESS EQ3300-L3", 9.6, 2749, 2749, "10", ["bs", "ht"]], ["BYD Battery-Box Premium HVS 10.2", 10.2, 3109, 4315, "10", ["gh", "gc", "ht"]], ["Huawei LUNA2000-10-S0", 10, 3175, 3758, "10", ["gc", "rt"]],
    ["Sungrow SBR096", 9.6, 3179, 3254, "10", ["rs", "gc"]], ["SMA Home Storage 6.5", 6.6, 2229, 2229, "10", ["gs", "ht"]], ["Huawei LUNA2000-10-S1", 10, 3877, 3877, "15", ["gc", "rs"]]];
  const KOMPLETT = [["SAX Power Home Plus", 5, 4000, 5500], ["RCT Power DC 10.0 mit Batterie", 10, 7000, 9000], ["Tesla Powerwall 3", 13.5, 9500, 12500], ["sonnen 10 performance", 10, 12000, 15000], ["E3/DC S10 X", 10, 14000, 18000]];
  const WAHL = {
    modul: ["Module", [["std", "Standard"], ["schwarz", "Ganz schwarz"], ["hoch", "Hoher Wirkungsgrad"]], "std"],
    wr: ["Wechselrichter", [["offen", "Keine Vorgabe"], ["unten", "Untere Preislage"], ["oben", "Obere Preislage"]], "offen"],
    sp: ["Speicher", [["auto", "Wie im Rechner"], ["0", "Kein Speicher"], ["5", "5 kWh"], ["8", "8 kWh"], ["10", "10 kWh"], ["12", "12 kWh"], ["15", "15 kWh"]], "auto"],
    dach: ["Dach", [["ziegel", "Ziegeldach"], ["blech", "Blechdach"], ["schiefer", "Schieferdach"], ["flach", "Flachdach"]], "ziegel"],
    zs: ["Zählerschrank", [["offen", "Weiß ich nicht"], ["ok", "Ist in Ordnung"], ["neu", "Muss neu"]], "offen"],
    not: ["Bei Stromausfall", [["nein", "Nichts nötig"], ["dose", "Eine Steckdose"], ["haus", "Ganzes Haus"]], "nein"]
  };
  const Z = Object.fromEntries(Object.entries(WAHL).map(([k, x]) => [k, x[2]]));
  const q = s => document.querySelector(s), r2 = x => Math.round(x / 50) * 50, geld = x => fmt(r2(x)) + " €", quelle = k => `<a href="${QU[k][1]}" target="_blank" rel="noopener">${QU[k][0]}</a>, ${QU[k][2]}`;
  const zwischen = (S, x) => { if (x <= S[0][0]) return S[0][1]; for (let k = 1; k < S.length; k++) if (x <= S[k][0]) return S[k - 1][1] + (S[k][1] - S[k - 1][1]) * (x - S[k - 1][0]) / (S[k][0] - S[k - 1][0]); return S.at(-1)[1]; };
  const kap = () => Z.sp === "auto" ? R.zellen[2][SEL.t].kap : +Z.sp;

  // Posten: [Name, von, wahrscheinlich, bis, Erklärung, Quellen, gehört zu]
  function posten() {
    const k = R.kwp, c = kap(), P = [], vz = Tafel.pv(k) * k, ix = k > 15 ? vz * 1432 / Tafel.pv(15) : zwischen(INDEX, k) * k;   // über 15 kWp gibt es keine zweite Zahl, dort gilt derselbe Abstand
    P.push([`Solaranlage ${fmt(k, 1)} kWp mit Montage`, vz * .85, vz, Math.max(ix, vz * 1.15), `Durchschnitt aus 71 Angeboten, ${fmt(Tafel.pv(k))} € je kWp. Obergrenze: zweite Auswertung von Angeboten`, ["vz", "es"], "pv"]);
    if (Z.modul !== "std") { const d = (Z.modul === "schwarz" ? 30 : 20) * k; P.push([Z.modul === "schwarz" ? "Aufpreis schwarze Module" : "Aufpreis hoher Wirkungsgrad", d * .5, d, d * 2, "Unterschied im Großhandel, Obergrenze mit Handelsaufschlag geschätzt", ["px"], "pv"]); }
    if (Z.wr !== "offen") { const d = 60 * k; P.push(Z.wr === "oben" ? ["Aufpreis Wechselrichter obere Preislage", 0, d, d * 2, "Hälfte des Abstands zwischen beiden Preislagen, geschätzt", ["gc"], "pv"] : ["Abzug Wechselrichter untere Preislage", -d * 2, -d, 0, "Hälfte des Abstands zwischen beiden Preislagen, geschätzt", ["gc"], "pv"]); }
    if (Z.dach === "flach") P.push(["Aufständerung auf dem Flachdach", 100 * k, 150 * k, 200 * k, "1.000 bis 2.000 € bei 10 kWp", ["nk"], "pv"]);
    if (c > 0) { const s = Tafel.PREISE.speicherFest.wert + c * Tafel.PREISE.speicherKwh.wert; P.push([`Speicher ${fmt(c, c % 1 ? 1 : 0)} kWh mit Einbau`, s * .8, s, s * 1.2, `Durchschnitt aus 70 Angeboten, rund ${fmt(s / c)} € je kWh. Spanne ± 20 % geschätzt`, ["vz"], "sp"]); }
    if (Z.zs === "offen") P.push(["Zählerschrank anpassen", 0, 550, 3500, "Erst der Elektriker sieht, ob er reicht. Ein neuer kostet bis rund 3.500 €", ["nk"], "pv"]);
    if (Z.zs === "neu") P.push(["Zählerschrank erneuern", 1500, 2500, 3500, "", ["nk", "ez"], "pv"]);
    if (Z.not === "dose") P.push(["Steckdose für Stromausfall", 0, 100, 200, "Zwei bis drei Kilowatt, von Hand umgesteckt", ["ez"], c > 0 ? "sp" : "pv"]);
    if (Z.not === "haus") P.push(["Umschaltung für das ganze Haus", 300, 900, 1500, c > 0 ? "Beim Neukauf; später nachgerüstet wird es teurer" : "Nur mit Speicher sinnvoll", ["ve", "ez"], c > 0 ? "sp" : "pv"]);
    return P;
  }
  const tab = (kopf, z, c = "") => `<div class="tbl"><table class="${c}"><thead><tr>${kopf.map(x => `<th>${x}</th>`).join("")}</tr></thead><tbody>${z.join("")}</tbody></table></div>`, spanne = (a, b) => a === b ? fmt(a) + " €" : `${fmt(a)} bis ${fmt(b)} €`, td = a => `<tr>${a.map(x => `<td>${x}</td>`).join("")}</tr>`;

  function kosten() {
    const P = posten(), s = i => P.reduce((a, p) => a + p[i], 0), c = kap(), n = Math.round(R.kwp / .46);
    q("#sm_satz").innerHTML = `Rechne mit rund <b>${geld(s(2))}</b>. Je nach Firma und Haus können Angebote zwischen ${geld(s(1))} und ${geld(s(3))} liegen.`;
    q("#sm_tab").innerHTML = tab(["Posten", "von", "wahrscheinlich", "bis"], [...P.map(p => `<tr><td>${p[0]}<small>${[p[4], p[5].map(quelle).join("; ")].filter(Boolean).join(". ")}</small></td><td>${geld(p[1])}</td><td><b>${geld(p[2])}</b></td><td>${geld(p[3])}</td></tr>`), `<tr class="sum"><td>Zusammen</td><td>${geld(s(1))}</td><td>${geld(s(2))}</td><td>${geld(s(3))}</td></tr>`]);
    const ger = [n * 76, n * 85], w = [R.kwp * 100, R.kwp * 220];
    q("#sm_ger").textContent = `Zum Vergleich: Die Module dafür kosten im Onlineshop rund ${geld(ger[0])} bis ${geld(ger[1])} (${fmt(n)} Stück mit 460 Watt), der Wechselrichter je nach Preislage rund ${geld(w[0])} bis ${geld(w[1])}. Der größte Teil des Preises ist Montage, Gerüst, Elektroarbeit und Betrieb der Firma. Deshalb lohnt es sich, mehrere Firmen zu fragen.`;
  }
  function uebernehmen() {
    const P = posten(), c = kap(), t = a => P.filter(p => p[6] === a).reduce((s, p) => s + p[2], 0), pv = t("pv") / R.kwp, sp = t("sp");
    if (c > 0) { V.batMod = "fest"; V.batKwh = c; Tafel.feld("i_batFix", Math.round(sp - c * Tafel.PREISE.speicherKwh.wert)); Tafel.feld("i_batKwhKost", Tafel.PREISE.speicherKwh.wert); }
    Tafel.feld("i_pvKost", Math.round(pv / 10) * 10); run();
    q("#sm_meld").textContent = `Übernommen: ${fmt(Math.round(pv / 10) * 10)} € je kWp${c > 0 ? ` und ${geld(sp)} für den Speicher` : ""}. Ergebnis und Wirtschaftlichkeit oben rechnen jetzt damit.`;
  }
  function markt() {
    const L = a => a.map(quelle).join("; "), k = R.kwp;
    q("#sm_markt").innerHTML = `<p class="note">Gerätepreise aus Onlineshops, ohne Einbau und Versand, nach Preis geordnet. Das ist eine Auswahl und keine Empfehlung. Preise ändern sich oft wöchentlich.</p>
<h3>Solarmodule</h3>${tab(["Hersteller und Typ", "Leistung", "je Modul", "je kWp", "Garantie Produkt / Leistung", "Quelle"], MODULE.map(m => td([m[0], m[1] + " W", spanne(m[2], m[3]), fmt(m[2] / m[1] * 1000) + " €", m[4] === "–" ? "–" : m[4] + " Jahre", L(m[5])])))}
<h3>Wechselrichter für Solaranlage und Speicher, 10 kW</h3>${tab(["Hersteller und Typ", "Preis", "Quelle"], WR.map(m => td([m[0], spanne(m[2], m[3]), L(m[4])])))}
<h3>Speicher ohne Wechselrichter</h3>${tab(["Hersteller und Typ", "Kapazität", "Preis", "je kWh", "Garantie", "Quelle"], [...SP].sort((a, b) => a[2] / a[1] - b[2] / b[1]).map(m => td([m[0], fmt(m[1], 1) + " kWh", spanne(m[2], m[3]), fmt(m[2] / m[1]) + " €", m[4] === "–" ? "–" : m[4] + " Jahre", L(m[5])])))}
<h3>Speichersysteme mit Wechselrichter und Einbau</h3>${tab(["System", "Kapazität", "Preis"], KOMPLETT.map(m => td([m[0], fmt(m[1], m[1] % 1 ? 1 : 0) + " kWh", "rund " + spanne(m[2], m[3])])), "kp")}<p class="note">Grobe, gerundete Spannen aus einer einzigen Quelle: ${quelle("rt")}.</p>
<p class="note"><b>Wie sparsam arbeitet der Speicher?</b> Die HTW Berlin hat zwölf Systeme im Labor verglichen. Effizienzklasse A erreichten in der Klasse 10 kW: Fox ESS PQ-H3-Ultra mit EQ3300 (97,0 %), RCT Power (96,4 %), Energy Depot Centurio (95,4 %), Fronius GEN24 Plus SC mit Reserva (95,3 %) und Kostal Plenticore G3 mit BYD HVS (95,1 %). In der Klasse 5 kW: SAX Power Home Plus (93,2 %), SMA Smart Energy mit Home Storage (92,8 %) und Kostal Plenticore MP G3 mit BYD HVS+ (92,7 %). Die beiden Klassen sind nicht miteinander vergleichbar. Nicht jeder Hersteller war dabei. Quelle: ${quelle("ht")}.</p>`;
  }

  function anfrage() {
    const v = V, k = R.kwp, c = kap(), z = R.zellen[c > 0 ? 2 : 1][SEL.t], a = z.a, wp = v.wpAn === "ja", ev = v.evAn === "ja", dyn = SEL.t > 0, kw = x => fmt(x, x % 1 ? 1 : 0);
    const NA = { ziegel: "Schrägdach mit Ziegeln", blech: "Schrägdach mit Blech", schiefer: "Schrägdach mit Schiefer", flach: "Flachdach" }[Z.dach];
    const seiten = SEITEN.filter(([s]) => v[s] > 0).map(([s, n, d]) => [n, `${fmt(azimut(v, d))}° (180° = Süd)`, Z.dach === "flach" ? "Aufständerung nach Vorschlag" : fmt(v.neig) + "°", `rund ${fmt(v[s] / (0.21 * 0.85))} m²`, kw(v[s]) + " kWp"]);
    const ort = (document.querySelector(".ortname") || {}).textContent || "", last = [["Haushalt", R.vp?.hh?.e || v.hh]]; if (R.vp?.dl?.e > 0) last.push([`Durchlauferhitzer (${v.dlKw} kW)`, R.vp.dl.e]); if (wp) last.push(["Wärmepumpe", R.vp?.wp?.e]); if (ev) last.push(["E-Auto (zu Hause geladen)", R.vp?.ev?.e]);
    const eigen = c > 0 && kap() !== R.zellen[2][SEL.t].kap ? null : a.eig / Math.max(1, a.pvSum);
    const g = { id: "pv", name: c > 0 ? "Solaranlage mit Batteriespeicher" : "Solaranlage",
      kurz: [`Solaranlage mit rund ${kw(k)} kWp, ${NA}`, ...(c > 0 ? [`Batteriespeicher mit rund ${kw(c)} kWh nutzbar`] : [])],
      abschnitte: [
        { titel: "Vorhaben", punkte: [`Lieferung, Montage und Inbetriebnahme einer Solaranlage${c > 0 ? " mit Batteriespeicher" : ""} auf einem Wohnhaus, betriebsbereit angeschlossen.`, "Der Strom soll zuerst im Haus genutzt werden, der Überschuss geht ins Netz."] },
        { titel: "Gebäude und Bestand", punkte: [`Dach: ${NA}.`, { ok: "Zählerschrank: nach meiner Kenntnis in Ordnung, bitte prüfen.", neu: "Zählerschrank: muss erneuert werden.", offen: "Zählerschrank: Zustand unbekannt, bitte vor Ort prüfen." }[Z.zs], "Die Flächen sind grob geschätzt. Bitte messen Sie vor dem Angebot selbst nach."],
          tabelle: { kopf: ["Dachseite", "Richtung", "Neigung", "Dachfläche", "Geplante Leistung"], zeilen: seiten } },
        { titel: "Geforderte Funktion", punkte: [`Leistung der Solaranlage: rund ${kw(k)} kWp. Abweichungen sind willkommen, wenn Sie sie begründen.`, `Stromverbrauch im Jahr: ${last.filter(x => x[1] > 0).map(([n, x]) => `${n} ${fmt(Math.round(x / 50) * 50)} kWh`).join(", ")}.`,
          `Mein Rechenwert für den Ertrag: rund ${fmt(Math.round(a.pvSum / 100) * 100)} kWh im Jahr${eigen != null ? `, davon rund ${fmt(eigen * 100)} % selbst genutzt` : ""}. Bitte nennen Sie Ihre eigene Ertragsprognose für diesen Standort.`,
          ...(c > 0 ? [`Speicher: rund ${kw(c)} kWh nutzbare Kapazität, Laden und Entladen mit mindestens ${fmt(Math.max(c * .5, 2.5), 1)} kW.`] : []),
          ...(dyn ? ["Die Steuerung soll einen Stromtarif mit stündlich wechselnden Preisen nutzen können."] : []),
          ...(wp || ev ? [`Die Steuerung soll ${[wp && "die Wärmepumpe", ev && "die Wallbox"].filter(Boolean).join(" und ")} bei Solarüberschuss einschalten können.`] : []),
          ...({ dose: ["Bei Stromausfall: eine Steckdose mit Strom aus der Anlage."], haus: ["Bei Stromausfall: Umschaltung auf Ersatzstrom für das ganze Haus, mit Nachladen aus der Solaranlage. Bitte Leistung und Umschaltzeit nennen."] }[Z.not] || [])] },
        { titel: "Mindestanforderungen", punkte: [`Module: mindestens 12 Jahre Produktgarantie und 25 Jahre Leistungsgarantie.${Z.modul === "schwarz" ? " Ganz schwarze Optik." : Z.modul === "hoch" ? " Wirkungsgrad über 23,5 %." : ""}`, "Wechselrichter: mindestens 10 Jahre Garantie, Leistung passend zur Modulleistung.",
          ...(c > 0 ? ["Speicher: Zellen aus Lithium-Eisenphosphat (LFP), mindestens 10 Jahre Garantie. Bitte nennen Sie die garantierte Restkapazität und den Verbrauch im Ruhezustand.", "Speicher: Aufstellort und Brandschutz bitte mit mir abstimmen."] : []),
          "Ausführung nach den anerkannten Regeln der Technik, insbesondere VDE-AR-N 4105 und DIN VDE 0100-712, und nach den Anschlussbedingungen des Netzbetreibers.", "Messsystem, Steuerbarkeit und Begrenzung der Einspeisung nach den Regeln, die am Tag der Inbetriebnahme gelten. Bitte beschreiben Sie, wie Sie das umsetzen.", "Messwerte und Steuerung sollen auch ohne kostenpflichtiges Abo nutzbar sein.", "Gleichwertige Produkte aller Hersteller sind zugelassen."] },
        { titel: "Leistungsumfang", punkte: ["Besichtigung, Planung, Belegungsplan und Prüfung, ob das Dach die Anlage trägt.", "Gerüst und Absturzsicherung, Montage, Leitungswege, Überspannungsschutz und Erdung.", "Anmeldung beim Netzbetreiber, Inbetriebnahme und Hilfe beim Eintrag im Marktstammdatenregister.", "Einweisung und Unterlagen: Schaltplan, Belegungsplan, Datenblätter, Messprotokolle nach DIN EN 62446-1, Zugangsdaten."] },
        { titel: "Das soll im Angebot stehen", punkte: ["Hersteller, Typ, Stückzahl und Garantie aller Geräte.", "Festpreis mit Einzelpreisen nach der Tabelle unten. Was nicht enthalten ist, bitte ausdrücklich nennen.", "Liefer- und Montagetermin, Gültigkeit des Angebots.", "Zahlungsplan möglichst ohne Vorkasse, Restzahlung nach Inbetriebnahme.", "Umsatzsteuersatz. Für Solaranlagen auf Wohngebäuden gelten in der Regel 0 % (§ 12 Abs. 3 UStG)."] }],
      preise: [{ pos: "Solarmodule", menge: kw(k), einheit: "kWp" }, { pos: "Wechselrichter", menge: 1, einheit: "Satz" }, ...(c > 0 ? [{ pos: "Batteriespeicher", menge: kw(c), einheit: "kWh nutzbar" }] : []), { pos: Z.dach === "flach" ? "Aufständerung und Befestigung" : "Unterkonstruktion", menge: 1, einheit: "Satz" }, { pos: "Montage auf dem Dach mit Gerüst" }, { pos: "Elektroarbeiten, Kabel, Überspannungsschutz" },
        ...(Z.zs === "ok" ? [] : [{ pos: Z.zs === "neu" ? "Zählerschrank erneuern" : "Zählerschrank, falls nötig" }]), ...(Z.not === "nein" ? [] : [{ pos: Z.not === "haus" ? "Ersatzstrom für das ganze Haus" : "Steckdose für Stromausfall" }]), ...(ev ? [{ pos: "Wallbox mit Anschluss, als Option", menge: 1, einheit: "Stück" }] : []), { pos: "Steuerung und Überwachung" }, { pos: "Planung, Anmeldung, Inbetriebnahme, Unterlagen" }].map(p => ({ menge: "", einheit: "pauschal", ...p })) };
    // Nur ein selbst gewählter Ort kommt in die Anfrage, nicht das Wetter von Idstein, mit dem der Rechner sonst rechnet
    const plz = Ort.vorgabe() ? (q("#i_plz") || {}).value || "" : "", zahl = /^\d{5}$/.test(plz.trim());
    Anfrage.zeige(q("#sm_anf"), { titel: "Angebotsanfrage", projekt: { plz: zahl ? plz.trim() : "", ort: zahl ? "" : plz.trim() }, gewerke: [g],
      hinweis: ["Die Zahlen stammen aus einer vereinfachten Berechnung mit dem Energie-Rechner auf zukunft-leisten.de, ohne Gewähr.", "Der Fachbetrieb prüft Maße, Dach, Elektroanlage und Auslegung in eigener Verantwortung."] });
  }

  const el = document.createElement("section"); el.className = "panel sm"; el.id = "angebot"; el.setAttribute("aria-labelledby", "sm_h");
  el.innerHTML = `<style>.sm{margin-top:20px;grid-template-columns:minmax(0,1fr)}.sm .panel{grid-template-columns:minmax(0,1fr)}.sm>*{min-width:0}.sm h3{margin:16px 0 6px}.sm small{display:block;color:var(--muted);font-size:13.5px;line-height:1.4;white-space:normal;max-width:72ch}.sm-w{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(190px,100%),1fr));gap:10px 14px}.sm-w label{display:grid;gap:4px;font-size:14.5px;color:var(--muted)}
.sm-w select{font:600 16px var(--body);min-height:44px;width:100%;padding:8px 10px;border:1px solid var(--line);border-radius:6px;background:var(--field);color:var(--fg)}.sm-satz{font-size:19px;line-height:1.4}.sm-k{justify-self:start;font:600 15px var(--body);min-height:44px;padding:9px 16px;border:1px solid var(--acc);border-radius:6px;background:var(--acc);color:#fff;cursor:pointer}
.sm>details{border:1px solid var(--line);border-radius:6px;padding:0 14px}.sm>details[open]{padding-bottom:14px}.sm>details>summary{cursor:pointer;font:600 17px var(--body);padding:13px 0}.sm td{vertical-align:top}.sm #sm_markt table:not(.kp) td:last-child{white-space:normal;text-align:left;font-size:13px;min-width:190px}.sm #sm_markt table:not(.kp) th:last-child{text-align:left}.sm #sm_markt>.note{margin:8px 0;max-width:90ch}@media(max-width:640px){#sm_tab thead{display:none}#sm_tab tr{display:grid;grid-template-columns:repeat(3,1fr);border-bottom:1px solid var(--line);padding:8px 0}#sm_tab td{border:0;padding:2px 4px;text-align:left}#sm_tab td:first-child{grid-column:1/-1}#sm_tab td:nth-child(n+2)::before{display:block;font-size:12.5px;font-weight:400;color:var(--muted);content:"von"}#sm_tab td:nth-child(3)::before{content:"wahrscheinlich"}#sm_tab td:nth-child(4)::before{content:"bis"}}.sm-sprung{justify-self:start;font-weight:600;min-height:44px;display:inline-flex;align-items:center}@media print{.sm,.sm-sprung{display:none!important}}</style>
<h2 id="sm_h">Was deine Anlage kostet und wie du Angebote bekommst</h2><p>Beantworte, was du weißt. Größe und Verbrauch kommen aus dem Rechner oben.</p>
<div id="sm_inhalt"><div class="panel" style="padding:0;border:0"><div class="sm-w">${Object.entries(WAHL).map(([k, [n, o]]) => `<label for="sm_${k}">${n}<select id="sm_${k}" data-s="${k}">${o.map(([w, t]) => `<option value="${w}">${t}</option>`).join("")}</select></label>`).join("")}</div>
<p class="sm-satz" id="sm_satz"></p><div id="sm_tab"></div><p class="note" id="sm_ger"></p><button type="button" class="sm-k" id="sm_ueb">Mit diesem Preis rechnen</button><p class="note" id="sm_meld" role="status"></p></div></div>
<details id="sm_dm"><summary>Welche Produkte es gibt und was sie kosten</summary><div id="sm_markt"></div></details>
<details id="sm_da"><summary>Anfrage an Fachbetriebe erstellen</summary><p class="note" style="margin-bottom:12px">Die Anfrage beschreibt, was die Anlage können soll, ohne eine Marke vorzugeben. Schicke sie an mindestens drei Firmen aus deiner Nähe, zum Beispiel Solar- und Elektrobetriebe. Hersteller verkaufen meist über solche Fachbetriebe. Deine Kostenschätzung steht nicht darin. Du verschickst die Anfrage selbst, von hier geht nichts ab.</p><div id="sm_anf"></div></details><p id="sm_leer" hidden>Gib oben eine Dachfläche ein, dann erscheinen hier Kosten und Anfrage.</p>`;
  q(".cockpit").after(el);
  const sp = document.createElement("a"); sp.href = "#angebot"; sp.className = "sm-sprung"; sp.textContent = "Kosten genau schätzen und Angebot anfragen"; q("#verdict").after(sp);
  function neu() {
    const da = R && R.kwp > 0; ["#sm_inhalt", "#sm_dm", "#sm_da"].forEach(s => q(s).hidden = !da); q("#sm_leer").hidden = da; if (!da) return;
    const o = q("#sm_sp").options[0], c = R.zellen[2][SEL.t].kap; o.textContent = c > 0 ? `Wie oben: ${fmt(c, c % 1 ? 1 : 0)} kWh` : "Wie oben: keiner";
    kosten(); anfrage();
  }
  el.querySelectorAll("[data-s]").forEach(s => s.addEventListener("change", () => { Z[s.dataset.s] = s.value; q("#sm_meld").textContent = ""; neu(); }));
  q("#sm_ueb").onclick = uebernehmen;
  const vor = zeigeAuswahl; zeigeAuswahl = function () { const r = vor.apply(this, arguments); neu(); return r; };
  markt(); neu();
  window.Solarmarkt = { posten, neu, wahl: Z, uebernehmen };
})();
