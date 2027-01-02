/* Echten Speicher wählen: Geräte mit öffentlichen Shop-Preisen, sortiert nach dem, was sie im eingestellten Zeitraum sparen.
   Braucht: V, V0, R, run, fmt, eur (Rechner), Tafel, Wirtschaft, GROESSE, Tarife (Fensterstil). Preise nur hier pflegen, vierteljährlich prüfen.
   Die Wahl steht in den normalen Feldern: batKwh, batKwhKost (Gerätepreis geteilt durch kWh) und batFix (Einbau). Ändert jemand eines davon, gilt die Wahl nicht mehr. */
(function () {
  const BS = ["Basic Solar", "https://basic-solar.de/speicher/batteriespeicher-10-kwh/", "1.1.2027"], SR = ["solar.red, Auswertung von Shops", "https://solar.red/byd-speicher/", "25.12.2026"],
    MG = ["MG Solar Shop", "https://www.mg-solar-shop.de/batteriespeichersysteme/", "1.1.2027"], GC = ["Shop-Erhebung Green Contracting", "https://contracting.green/energiepreise/pv-preise", "28.12.2026"], RT = ["Reduco, Speichertest", "https://reduco.ai/blog/solar/stromspeicher-test-2026", "November 2026"];
  // Hersteller, Modell, kWh, Preis in € ohne Einbau und Versand (0 % Umsatzsteuer), Quelle
  const G = [
    ["BYD", "Battery-Box HVS+ 5.1", 5.1, 1745, SR], ["BYD", "Battery-Box HVS+ 7.7", 7.7, 2417, SR], ["BYD", "Battery-Box HVS+ 10.2", 10.2, 3089, SR], ["BYD", "Battery-Box HVS+ 12.8", 12.8, 3761, SR],
    ["BYD", "Battery-Box HVM+ 8.3", 8.3, 2578, SR], ["BYD", "Battery-Box HVM+ 11.0", 11, 3303, SR], ["BYD", "Battery-Box HVM+ 13.8", 13.8, 4029, SR], ["BYD", "Battery-Box HVM+ 16.6", 16.6, 4754, SR], ["BYD", "Battery-Box HVM+ 19.3", 19.3, 5479, SR],
    ["Dyness", "Tower Pro TP7", 7.68, 1779, BS], ["Dyness", "Tower Pro TP11", 11.52, 2349, BS],
    ["Fox ESS", "ECS2900 H3", 8.64, 2399, BS], ["Fox ESS", "ECS2900 H4", 11.52, 3199, BS], ["Fox ESS", "ECS2900 H5", 14.4, 3999, BS], ["Fox ESS", "EQ3300-L3", 9.6, 2749, BS], ["Fox ESS", "EQ5000-P-L2", 9.94, 2549, BS],
    ["Fronius", "Reserva 9.5", 9.47, 3699, BS], ["Fronius", "Reserva Pro 12.0", 11.9, 4999, BS],
    ["GoodWe", "Lynx Home D 5", 5, 1184, MG], ["GoodWe", "Lynx Home D 10", 10, 2369, MG], ["GoodWe", "Lynx Home D 15", 15, 3553, MG], ["GoodWe", "Lynx Home D 20", 20, 4737, MG],
    ["Growatt", "APX 10.0P", 10, 2760, BS],
    ["Huawei", "LUNA2000-5-S0", 5, 2177.5, MG], ["Huawei", "LUNA2000-10-S0", 10, 3649, BS], ["Huawei", "LUNA2000-10-S1", 10, 3877, GC],
    ["Kostal", "HELIVOR HV 6.4", 6.4, 2602, MG], ["Kostal", "HELIVOR HV 9.6", 9.6, 3518, MG], ["Kostal", "HELIVOR HV 12.8", 12.8, 4434, MG], ["Kostal", "HELIVOR HV 16", 16, 5351, MG],
    ["Pylontech", "Force-H3", 10.2, 2299, BS], ["SAX Power", "Home Plus 7.7", 7.7, 3599, BS, null, "Wechselrichter ist eingebaut"],
    ["SMA", "Home Storage 3.2", 3.2, 1375, MG], ["SMA", "Home Storage 6.5", 6.5, 2709, MG], ["SMA", "Home Storage 9.8", 9.8, 3597, BS],
    ["SolaX", "T-BAT HS10.8", 9.9, 3209.9, BS], ["SolaX", "T-BAT HS12.5", 11.5, 4269.9, BS], ["SolaX", "T-BAT HS14.4", 13.2, 4109.9, BS], ["SolaX", "T-BAT HS15.0", 13.8, 5019.9, BS],
    ["Sungrow", "SBH100", 10, 3099, BS], ["Sungrow", "SBH150", 15, 4222.72, MG], ["Sungrow", "SBH200", 20, 5465, MG],
    // Komplette Systeme: Mitte einer groben Spanne, mit Wechselrichter und Einbau
    ["E3/DC", "S10 X", 10, 16000, RT, "14.000 bis 18.000 €"], ["RCT Power", "DC 10.0 mit Batterie", 10, 8000, RT, "7.000 bis 9.000 €"], ["sonnen", "10 performance", 10, 13500, RT, "12.000 bis 15.000 €"], ["Tesla", "Powerwall 3", 13.5, 11000, RT, "9.500 bis 12.500 €"]
  ].map(([h, m, k, p, q, kp, wort]) => ({ h, m, k, p, q, kp, wort, je: Math.round(p / k * 100) / 100 }));
  const EINBAU = 1200;
  const $ = id => document.getElementById(id), zk = k => fmt(k, k % 1 ? (k * 10 % 1 ? 2 : 1) : 0) + " kWh", esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const ist = () => V.batMod === "fest" ? G.find(g => Math.abs(g.k - V.batKwh) < .001 && Math.abs(g.je - V.batKwhKost) < .006 && (!g.kp || V.batFix === 0)) : null;
  const box = $("speicherbox"), d = document.createElement("dialog"); d.className = "wt td"; d.dataset.noinfo = ""; d.setAttribute("aria-label", "Echten Speicher wählen"); let her = "", einbau = EINBAU, L = [];
  d.innerHTML = `<div class="wt-kopf"><h2>Echten Speicher wählen</h2><button type="button" class="wt-zu">Schließen</button></div><div class="wt-in"><p class="wt-faz" data-e aria-live="polite"></p>
<div class="td-eigen"><div><label>Hersteller<span><select data-h><option value="">Alle</option>${[...new Set(G.map(g => g.h))].sort((a, b) => a.localeCompare(b, "de")).map(h => `<option>${h}</option>`).join("")}</select></span></label><label>Einbau<span><input type="number" data-i inputmode="decimal" min="0" max="20000" step="any"> €</span></label></div></div>
<p class="wt-n">Die Preise stammen aus Onlineshops und gelten nur für das Gerät, ohne Versand und ohne Umsatzsteuer (auf Speicher für Solaranlagen 0 %). Der Einbau kommt dazu, bei jedem Gerät gleich viel. Trag hier dein Angebot ein, wenn du eines hast.</p><div class="wt-scr" data-t></div>
<h3>Gut zu wissen</h3><p class="wt-n">Der Speicher muss zum Wechselrichter passen. Nicht jede Marke arbeitet mit jeder zusammen, frag deinen Fachbetrieb. Die Liste zeigt Hochvolt-Speicher, wie sie zu den üblichen Wechselrichtern für Hausdächer gehören.</p><p class="wt-n">Die vorgegebenen ${fmt(EINBAU)} € für den Einbau sind geschätzt: So viel bleibt ungefähr übrig, wenn man vom mittleren Angebotspreis für 10 kWh mit Einbau (3.950 €, <a href="${Tafel.PREISE.speicherFest.u}" target="_blank" rel="noopener">Verbraucherzentrale NRW</a>) den Preis eines typischen Geräts aus dieser Liste abzieht.</p><p class="wt-n">Systeme mit Wechselrichter und Einbau stehen mit ihrem ganzen Preis in der Liste. Hast du noch keine Solaranlage, sparst du bei ihnen den eigenen Wechselrichter. Das ist hier nicht abgezogen.</p><p class="wt-n">Alterung und Lebensdauer sind bei allen Geräten gleich angenommen (${fmt(V.batJahre)} Jahre). Die Liste ist eine Auswahl und keine Empfehlung. Wir verdienen daran nichts.</p></div>`;
  document.body.append(d);
  const t_ = d.querySelector("[data-t]"), iE = d.querySelector("[data-i]");
  // Ersparnis gegenüber keinem Speicher; zwischen den gerechneten Größen wird gemittelt
  function rechnen() {
    const w = Wirtschaft.werte(), O = GROESSE.daten().optimum.find(o => o.name === "Speicher"), K = R.zellen[2][SEL.t].kurve.map(x => x.c), M = {};
    const E = c => M[c] ??= Tafel.rechne({ posten: O.reihen(c)[0].posten.filter(p => p.name !== "Speicher") }, w).summe;
    const bei = k => { let i = K.findIndex(c => c >= k); if (i < 0) return E(K.at(-1)); if (!i || K[i] === k) return E(K[i]); const a = K[i - 1], b = K[i]; return E(a) + (E(b) - E(a)) * (k - a) / (b - a); };
    L = G.map(g => { const kauf = g.kp ? g.p : g.p + einbau; return { ...g, kauf, s: E(0) - bei(g.k) - Tafel.rechne({ posten: [{ name: "Speicher", art: "invest", mf: kauf, tn: V.batJahre, j: w.infl }] }, w).summe }; }).sort((a, b) => b.s - a.s);
    return w.T;
  }
  const spart = s => (s < 0 ? "−" : "") + fmt(Math.round(Math.abs(s) / 10) * 10) + " €";
  function zeige() {
    const T = rechnen(), S = L.filter(g => !her || g.h === her), b = L[0], w = ist(), nu = w && L.find(g => g.h === w.h && g.m === w.m), J = `${fmt(T)} ${T === 1 ? "Jahr" : "Jahren"}`;
    d.querySelector("[data-e]").innerHTML = (b.s > 0 ? `Für dich spart am meisten: <b>${esc(b.h)} ${esc(b.m)}</b> mit ${zk(b.k)}. In ${J} sind es ${spart(b.s)} gegenüber keinem Speicher.` : `Mit deinen Angaben spart in ${J} keiner dieser Speicher Geld.`) + (nu && nu.m !== b.m ? ` Dein gewählter Speicher: ${spart(nu.s)}.` : "");
    t_.innerHTML = `<table><thead><tr><th>Speicher</th><th>Größe</th><th>Gerätepreis</th><th>Spart in ${J}</th><th></th></tr></thead><tbody>${S.map(g => { const a = w && g.h === w.h && g.m === w.m; return `<tr${a ? ' class="td-ist"' : ""}><td><b>${esc(g.h)}</b> ${esc(g.m)}<small>${g.kp ? `Preis mit Wechselrichter und Einbau, Mitte von ${g.kp}. ` : g.wort ? g.wort + ". " : ""}Quelle: <a href="${g.q[1]}" target="_blank" rel="noopener">${g.q[0]}</a>, ${g.q[2]}</small></td><td class="wt-nb" data-l="Größe">${zk(g.k)}</td><td class="wt-nb" data-l="${g.kp ? "Preis mit Einbau" : "Gerätepreis"}">${fmt(g.p)} €<small>${g.kp ? "mit Einbau" : fmt(g.p / g.k) + " € je kWh"}</small></td><td class="wt-nb" data-l="Spart in ${J}"><b>${spart(g.s)}</b></td><td><button type="button" class="wt-k" data-a="${L.indexOf(g)}" aria-pressed="${!!a}">${a ? "Gewählt" : "Wählen"}</button></td></tr>`; }).join("")}</tbody></table><p class="wt-n">Gegenüber keinem Speicher, mit deiner Solaranlage und dem Tarif „${esc(TARIFE[SEL.t].n)}“. Kauf, Einbau und Ersatz nach ${fmt(V.batJahre)} Jahren sind abgezogen.</p>`;
  }
  function kopf() {
    box.hidden = !R || R.kwp <= 0; if (box.hidden) return; const w = ist();
    box.querySelector("span").innerHTML = w ? `Gerechnet mit <b>${esc(w.h)} ${esc(w.m)}</b>, ${zk(w.k)}, ${w.kp ? `rund ${fmt(w.p)} € mit Wechselrichter und Einbau` : `Gerät ${fmt(w.p)} € und Einbau ${fmt(V.batFix)} €`}. <button type="button" class="td-weg">Zurück zum mittleren Marktpreis</button>` : V.batMod === "auto" ? "Gerechnet mit dem mittleren Marktpreis und der günstigsten Größe." : `Gerechnet mit ${zk(V.batKwh)} und dem eingestellten Preis.`;
    box.querySelector(".td-druck").textContent = w ? "Speicher: " + box.querySelector("span").firstChild.textContent.toLowerCase() + `${w.h} ${w.m}, ${zk(w.k)}, ${w.kp ? `rund ${fmt(w.p)} € mit Wechselrichter und Einbau` : `Gerät ${fmt(w.p)} € (${w.q[0]}, ${w.q[2]}) und Einbau ${fmt(V.batFix)} €`}.` : "";
    const b = box.querySelector(".td-weg"); if (b) b.onclick = () => { V.batMod = V0.batMod; V.batKwh = V0.batKwh; V.batFix = V0.batFix; V.batKwhKost = V0.batKwhKost; run(); };
  }
  box.innerHTML = `<div class="wt-knopf"><button type="button" aria-haspopup="dialog">Echten Speicher wählen</button><span></span></div><p class="td-druck"></p>`;
  box.querySelector("button").addEventListener("click", () => { const w = ist(); einbau = w && !w.kp ? V.batFix : EINBAU; iE.value = einbau; zeige(); d.showModal(); d.scrollTop = 0; });
  d.addEventListener("click", e => { const t = e.target; if (t === d || t.closest(".wt-zu")) return d.close();
    if (t.dataset.a) { const g = L[+t.dataset.a]; V.batMod = "fest"; V.batKwh = g.k; V.batKwhKost = g.je; V.batFix = g.kp ? 0 : einbau; SEL = { ...SEL, pv: 2 }; run(); zeige(); } });
  d.querySelector("[data-h]").addEventListener("change", e => { her = e.target.value; zeige(); });
  iE.addEventListener("input", () => { einbau = Math.max(0, +iE.value || 0); const w = ist(); if (w && !w.kp) { V.batFix = einbau; run(); } zeige(); });
  // Zeilen für die Preisliste im Fenster Wirtschaftlichkeit
  const text = () => { const w = ist(); return w && { name: `${w.h} ${w.m}`, text: `${w.kp ? `Mitte von ${w.kp} mit Wechselrichter und Einbau` : `Gerät ${fmt(w.p)} €`}, ${w.q[0]}, Stand ${w.q[2]}` }; };
  window.Speicherwahl = { kopf, ist, text, rechnen, G, liste: () => L };
  kopf();
})();
