/* Wetterdaten-Seite: Ort wählen, Karte, Stundenwerte aufbereiten, Excel, CSV und EPW schreiben */
"use strict";
(() => {
  const $ = id => document.getElementById(id), f = (v, d = 1) => (Math.abs(v) < .5 * 10 ** -d ? 0 : v).toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d }).replace("-", "−");
  const esc = s => String(s).replace(/[&<>"]/g, c => "&#" + c.charCodeAt(0) + ";"), zahl = s => { const v = parseFloat(String(s).replace(/\s/g, "").replace(",", ".").replace("−", "-")); return isFinite(v) ? v : NaN; };
  const MON = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"], TAGE = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  // Magnus-Formel über Wasser (WMO-Leitfaden Nr. 8), wie im Excel-Werkzeug „Wetterdaten weltweit“
  const A = 17.62, B = 243.12, E0 = 6.112, ps = t => E0 * Math.exp(A * t / (B + t));
  const tau = (t, r) => { if (!(r > 0)) return null; const g = Math.log(r / 100) + A * t / (B + t); return B * g / (A - g); }, xAus = (t, r, p) => { const e = r / 100 * ps(t); return 622 * e / (p - e); };
  let O = null, D = null, stufe = 2, nahe = [], nr = 0;
  const zr = () => document.querySelector("[name=zr]:checked").value;

  /* ---------- Ort und Karte ---------- */
  function zeichne() {
    if (!O) return;
    Karte.zeichne($("karte"), { lat: O.lat, lon: O.lon, n: O.n, stufe, orte: nahe, breite: Math.round($("karte").parentElement.clientWidth - 38), hoehe: innerWidth < 700 ? 300 : 420, klick: (a, b) => punkt(a, b) })
      .catch(() => { $("karte").innerHTML = ""; });
    document.querySelectorAll("[data-st]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.st === stufe));
  }
  document.querySelectorAll("[data-st]").forEach(b => b.onclick = () => { stufe = +b.dataset.st; zeichne(); umgebung(); });
  let uk = "";
  async function umgebung() {   // Orte für die Beschriftung
    if (!O || !stufe) { nahe = []; return; }
    const r = Karte.HALB[stufe], k = [O.lat, O.lon, r].join(); if (k === uk) return; uk = k;
    try { const x = await Ort.nahe(O.lat, O.lon, r); if (k !== uk) return; nahe = x.nahe; if (!O.zone && x.ort) { O.zone = x.ort.tz; } zeichne(); } catch (e) { if (k === uk) uk = ""; }
  }
  function ortText() {
    $("lage").innerHTML = `<b>${esc(O.n)}</b>${O.plz ? ` (Wetter für den Bereich ${O.plz.slice(0, 3)}..)` : ""} · ${Ort.grad(O)}${O.z != null ? ` · ${f(O.z, 0)} m über dem Meer` : ""} · Uhrzeit UTC${O.tz < 0 ? "−" : "+"}${f(Math.abs(O.tz), O.tz % 1 ? 2 : 0)}`;
    $("h_lat").value = f(O.lat, 2); $("h_lon").value = f(O.lon, 2); $("h_tz").value = f(O.tz, O.tz % 1 ? 2 : 0);
  }
  function nimm(o) { O = o; nahe = []; uk = ""; ortText(); zeichne(); link(); umgebung(); }
  async function gewaehlt(p) {   // aus der Ortssuche: Postleitzahl oder Marke
    const m = Ort.lies(p);
    if (m) { if (m.q === "nasa") { waehle("real"); jahre(m.j, m.j); } nimm({ ...m }); return lade(); }
    const i = await Ort.info(p).catch(() => null); if (!i) { melde("Diese Postleitzahl kenne ich nicht.", true); return; }
    nimm({ lat: i.lat, lon: i.lon, tz: 1, zone: "Europe/Berlin", n: i.n + ", Deutschland", z: i.z, plz: p }); lade();
  }
  async function punkt(a, b, tz) {
    a = Math.round(a * 100) / 100; b = Math.round(b * 100) / 100; melde("Suche den nächsten Ort …"); const n = ++nr;
    let o = null; try { o = (await Ort.nahe(a, b, 5)).ort; } catch (e) {} if (n !== nr) return;
    const weit = !o || o.km > 60, name = weit ? "Punkt " + Ort.grad({ lat: a, lon: b }) : (o.km > 5 ? "Bei " : "") + o.n + (o.land && o.land !== o.n ? ", " + o.land : "");
    if (weit) $("ort").value = ""; else $("ort").value = name;
    nimm({ lat: a, lon: b, tz: tz ?? (o && o.km < 300 ? Ort.zonenVersatz(o.tz, b) : Math.round(b / 15)), zone: o ? o.tz : "", n: name.replace(/[<>&"]/g, "") }); lade();
  }
  $("hand").onsubmit = e => { e.preventDefault(); const a = zahl($("h_lat").value), b = zahl($("h_lon").value), t = zahl($("h_tz").value);
    if (!(Math.abs(a) <= 90 && Math.abs(b) <= 180 && t >= -12 && t <= 14 && Number.isInteger(t * 4))) return melde("Bitte prüfen: Breite −90 bis 90, Länge −180 bis 180, Uhrzeit −12 bis 14 in Schritten von 0,25.", true); punkt(a, b, t); };

  /* ---------- Zeitraum ---------- */
  const letztes = (d => d.getUTCFullYear() - 1)(new Date(Date.now() - 10 * 864e5));
  for (const id of ["j0", "j1"]) $(id).innerHTML = Array.from({ length: letztes - 2001 }, (_, i) => `<option>${letztes - i}</option>`).join("");
  function jahre(a, b) { $("j0").value = a; $("j1").value = b; }
  function waehle(v) { document.querySelector(`[name=zr][value=${v}]`).checked = true; $("jahre").hidden = v !== "real"; if (v === "real") $("tief_z").open = true; if (v !== "real") Ort.setzeArt(v); }
  document.querySelectorAll("[name=zr]").forEach(r => r.onchange = () => { waehle(r.value); link(); lade(); });
  $("los").onclick = () => { link(); lade(); };
  function melde(t, schlecht) { $("stand").textContent = t; $("stand").className = schlecht ? "schlecht" : ""; }
  /* Marke für die Rechner */
  function marke() {
    const v = zr(); if (v !== "real" && O.plz) return O.plz;
    return Ort.marke({ ...O, q: v === "real" ? "nasa" : "pvgis", j: +$("j1").value });
  }
  function link() { if (!O) return; const u = new URL(location.href), p = marke(); u.searchParams.delete("ort"); u.searchParams.delete("plz"); u.searchParams.set(p[0] === "@" ? "ort" : "plz", p); u.searchParams.set("wetter", Ort.art()); try { history.replaceState(null, "", u); } catch (e) {} if ($("alle").checked) Ort.fuerAlle(p); linkliste(); }
  function linkliste() { const q = Ort.anLink(new URLSearchParams(), marke()); $("links").hidden = !$("alle").checked; $("links").innerHTML = [["energie-rechner", "Energie-Rechner"], ["heizungsrechner", "Heizung und Dämmung"], ["heizungsrechner/konzept", "Wärmepumpen-Konzept"], ["balkon-rechner", "Balkon-Rechner"], ["hx-diagramm", "h,x-Diagramm und Raum"]].map(([a, t]) => `<a class="knopf" href="../${a}/?${esc(q)}">${t} öffnen</a>`).join(""); }
  $("alle").checked = !!Ort.gemerkt();
  $("alle").onchange = () => { const an = $("alle").checked, ok = Ort.fuerAlle(an ? marke() : null); if (an && !ok) $("alle_s").textContent = "Dein Browser erlaubt das Merken nicht. Nimm die Links unten, sie enthalten den Ort."; linkliste(); };

  /* ---------- Abruf ---------- */
  function zeilen(r, jahr, m12) {   // Antwort in UTC → Zeilen in Ortszeit; m12 = Aufschlag auf die Temperatur je Monat
    const n = r.t.length, tz = O.tz, nasa = r.quelle === "nasa", L = nasa ? n - 48 : 8760, k0 = nasa ? Math.ceil(24 - tz) : Math.ceil(-tz), start = nasa ? Date.UTC(jahr - 1, 11, 31) : Date.UTC(2001, 0, 1), aus = [], plus = m12 ? Ort.zuschlag(m12) : null;
    const p0 = 1013.25 * (1 - 2.25577e-5 * (r.z || 0)) ** 5.2559;
    for (let i = 0; i < L; i++) {
      const k = nasa ? k0 + i : ((k0 + i) % n + n) % n, utc = start + (k0 + i) * 36e5, rh = r.rh[k], p = r.p ? r.p[k] : null, d = new Date(utc + tz * 36e5), t = r.t[k] === null ? null : r.t[k] + (plus ? plus(Math.min(8759.5, Math.max(0, (Date.UTC(2001, d.getUTCMonth(), Math.min(d.getUTCDate(), d.getUTCMonth() === 1 ? 28 : 31), d.getUTCHours()) - Date.UTC(2001, 0, 1)) / 36e5 + .5))) : 0), da = t !== null && rh !== null;
      aus.push({ utc, d, m: d.getUTCMonth(), t, rh, td: da ? tau(t, rh) : null, x: da ? xAus(t, rh, p ?? p0) : null, p, ws: r.ws ? r.ws[k] : null, wd: r.wd ? r.wd[k] : null, g: r.g[k], dn: r.dn ? r.dn[k] : null, di: r.d[k] });
    }
    return aus;
  }
  async function lade() {
    if (!O) return; const n = ++nr, v = zr(), o = { ...O }; $("erg").setAttribute("aria-busy", "true"); knoepfe(false);
    try {
      let R = [], Z = [], ersatz = false, P = null, H = null, V = null; const mk = marke();
      if (v === "real") {
        let a = +$("j0").value, b = +$("j1").value; if (a > b) [a, b] = [b, a]; if (b - a > 9) { knoepfe(!!D); return melde("Bitte höchstens zehn Jahre auf einmal abrufen.", true); }
        for (let j = a; j <= b; j++) { melde(`Rufe ${j} ab${b > a ? ` (${j - a + 1} von ${b - a + 1})` : ""}. Das dauert je Jahr bis zu einer Minute.`); const r = await Ort.roh({ ...o, q: "nasa", j }); if (n !== nr) return; R.push(r); Z = Z.concat(zeilen(r, j)); }
        jahre(a, b);
      } else if (v === "heiss") {
        melde("Suche den heißesten Sommer der letzten 20 Jahre. Das kann bis zu einer Minute dauern.");
        H = await Ort.heisser(mk); P = H.P; const r = await Ort.roh({ ...o, q: "nasa", j: H.j }); if (n !== nr) return; R = [r]; Z = zeilen(r, H.j, H.m);
      } else {
        melde("Wetter wird geladen. Beim ersten Mal dauert das einige Sekunden.");
        let r; try { r = await Ort.roh({ ...o, q: "pvgis" }); ersatz = !!r.ersatz; }
        catch (e) {   // Deutschland: das gespeicherte typische Jahr des Postleitzahlbereichs, ohne Wind und Luftdruck
          if (!O.plz) throw e; const w = await Ort.wetter(O.plz, "bisher"), dreh = a => Array.from(a.slice(1)).concat(a[0]); ersatz = true;
          r = { quelle: "pvgis", z: w.z, t: dreh(w.t), rh: dreh(w.rh), g: dreh(w.g), d: dreh(w.d), von: 2005, bis: 2023, strahlung: "SARAH-3", wetter: "ERA5", monate: [] };
        }
        if (v === "zehn") P = await Ort.prognose(mk); if (n !== nr) return; R = [r]; Z = zeilen(r, 0, P && P.m);
      }
      O.z = R[0].z; ortText();
      D = { o: { ...O }, v, R, Z, ersatz, P, H, mk, a: +$("j0").value, b: +$("j1").value };
      D.name = v === "real" ? (D.a === D.b ? "Jahr " + D.a : `Jahre ${D.a} bis ${D.b}`) : v === "zehn" ? `Nächste 10 Jahre, ${P.von} bis ${P.bis}` : v === "heiss" ? `Heißer Sommer wie ${H.j}, mit Erwärmung` : "Bisheriges Wetter, typisches Jahr aus 2005 bis 2023";
      D.quelle = v === "real" || v === "heiss" ? "NASA POWER, NASA Langley Research Center (MERRA-2, CERES), CC BY 4.0" : `PVGIS 5.3, Europäische Kommission, Gemeinsame Forschungsstelle (${[R[0].strahlung, R[0].wetter].filter(Boolean).join(", ")}), © Europäische Union, CC BY 4.0`;
      const leer = Z.filter(z => z.t === null || z.rh === null || z.g === null).length;
      melde(`${f(Z.length, 0)} Stunden geladen.` + (ersatz ? ` Der Wetterdienst PVGIS antwortet gerade nicht, deshalb kommen die Daten aus unserem Speicher${R[0].ersatz && !o.n.startsWith(R[0].ersatz) ? ` für ${R[0].ersatz}` : ""}. Wind und Luftdruck fehlen, Temperatur, Feuchte und Sonne sind vollständig.` : "") + (leer ? ` Fehlende Werte beim Anbieter: ${f(leer, 0)} ${leer === 1 ? "Stunde" : "Stunden"}, die Zellen bleiben leer.` : ""), ersatz);
      zeige(); link(); knoepfe(true); vergleich(n);
    } catch (e) {
      if (n !== nr) return; D = null; $("erg").hidden = true;
      melde(e.message + (v === "real" ? " Bitte später noch einmal versuchen oder ein anderes Wetter wählen." : " Versuche es später noch einmal, oder nimm unter „Mehr Auswahl“ wirkliche Jahre. Die gibt es weltweit."), true);
    } finally { $("erg").removeAttribute("aria-busy"); }
  }
  function knoepfe(an) { for (const k of ["xl", "csv", "epw"]) $(k).disabled = !an; }

  /* ---------- Kennwerte ---------- */
  function monate(Z) {
    const jz = new Set(Z.map(z => z.d.getUTCFullYear())).size, M = MON.map((n, i) => ({ n, i, h: 0 })), sum = {};
    const add = (s, z) => { s.h = (s.h || 0) + 1; for (const k of ["t", "rh", "x", "p", "ws", "g"]) if (z[k] !== null) { const q = s[k] ||= { s: 0, n: 0, lo: 1e9, hi: -1e9 }; q.s += z[k]; q.n++; q.lo = Math.min(q.lo, z[k]); q.hi = Math.max(q.hi, z[k]); } };
    for (const z of Z) { add(M[z.m], z); add(sum, z); }
    const w = s => { const m = k => s[k] ? s[k].s / s[k].n : null; return { h: s.h, t: m("t"), tlo: s.t?.lo ?? null, thi: s.t?.hi ?? null, rh: m("rh"), x: m("x"), xhi: s.x?.hi ?? null, p: m("p"), ws: m("ws"), whi: s.ws?.hi ?? null, gs: s.g ? s.g.s / s.g.n * s.h / jz / 1000 : null }; };
    return { M: M.map(s => ({ n: s.n, ...w(s) })), J: { n: jz > 1 ? "Mittel der Jahre" : "Jahr", ...w(sum) }, jz };
  }
  const SPALTEN = [["Temperatur Mittel", "°C", "t", 1], ["Temperatur Minimum", "°C", "tlo", 1], ["Temperatur Maximum", "°C", "thi", 1], ["Relative Feuchte Mittel", "%", "rh", 0], ["Absolute Feuchte Mittel", "g/kg", "x", 1], ["Absolute Feuchte Maximum", "g/kg", "xhi", 1], ["Luftdruck Mittel", "hPa", "p", 0], ["Wind Mittel", "m/s", "ws", 1], ["Wind Maximum", "m/s", "whi", 1], ["Globalstrahlung", "kWh/m²", "gs", 0]];
  function zeige() {
    const K = D.K = monate(D.Z), J = K.J, Z = D.Z; $("erg").hidden = false; $("et").textContent = `${D.o.n}: ${D.name}`;
    let gt = 0, h26 = 0; for (let i = 0; i + 23 < Z.length; i += 24) { let s = 0, n = 0; for (let h = 0; h < 24; h++) { const t = Z[i + h].t; if (t !== null) { s += t; n++; } } if (n && s / n < 15) gt += 20 - s / n; } for (const z of Z) if (z.t > 26) h26++;
    D.gt = gt / K.jz; D.h26 = h26 / K.jz;
    const KZ = [["Mittlere Temperatur", f(J.t) + " °C"], ["Kälteste Stunde", f(J.tlo) + " °C"], ["Wärmste Stunde", f(J.thi) + " °C"], ["Stunden über 26 °C im Jahr", f(D.h26, 0)], ["Gradtagzahl", f(Math.round(D.gt / 10) * 10, 0) + " Kd", "Maß für den Heizbedarf: an jedem Tag mit weniger als 15 °C im Mittel der Abstand zu 20 °C, über das Jahr addiert. Idstein im Taunus hat rund 3.530."], ["Feuchteste Stunde", f(J.xhi) + " g/kg", "Wassergehalt je Kilogramm trockener Luft. Wichtig für Kühlung und Entfeuchtung."], ["Sonne im Jahr", f(J.gs, 0) + " kWh/m²"]];
    const karte = ([a, b, i]) => `<div><span${i ? ` data-info="${i}"` : ""}>${a}</span><b>${b}</b></div>`;
    $("kz").innerHTML = [0, 2, 3, 6].map(i => karte(KZ[i])).join(""); $("kz2").innerHTML = [1, 4, 5].map(i => karte(KZ[i])).join("");
    $("satz").textContent = `${(n => /^Punkt/.test(n) ? "An diesem Punkt" : /^Bei /.test(n) ? n : "In " + n)(D.o.n.split(",")[0])} ${D.v === "real" ? "war" : "ist"} es ${D.v === "zehn" ? `von ${D.P.von} bis ${D.P.bis} ` : D.v === "heiss" ? "in so einem Jahr " : ""}im Mittel ${f(J.t)} °C warm${D.v === "zehn" ? `, das sind ${f(Math.abs(D.P.dT))} °C ${D.P.dT < 0 ? "weniger" : "mehr"} als bisher` : ""}. ${f(D.h26, 0)} Stunden im Jahr ${D.v === "real" ? "war" : "ist"} es draußen wärmer als 26 °C.`;
    const sp = SPALTEN.filter(s => J[s[2]] !== null);
    $("mt").innerHTML = `<thead><tr><th>Monat</th>${sp.map(s => `<th>${s[0]}<br><small>${s[1]}</small></th>`).join("")}</tr></thead><tbody>${[...K.M, J].map((m, i) => `<tr${i === 12 ? ' class="sum"' : ""}><td>${m.n}</td>${sp.map(s => `<td>${m[s[2]] === null ? "" : f(m[s[2]], s[3])}</td>`).join("")}</tr>`).join("")}</tbody>`;
    $("qu").textContent = `Quelle: ${D.quelle}.` + (D.v === "zehn" ? ` Dazu ${f(D.P.dT)} °C Erwärmung im Jahresmittel (Spanne ${f(D.P.lo)} bis ${f(D.P.hi)} °C), je Monat verschieden, aus 34 Klimamodellen des IPCC-Atlas für die Region ${D.P.region} und den letzten zehn Jahren am Ort (NASA POWER).` : D.v === "heiss" ? ` Die Temperatur ist je Monat auf den Ort abgeglichen und um ${f(D.H.warm)} °C Erwärmung seit ${D.H.j} erhöht.` : "") + ` Taupunkt und absolute Feuchte sind daraus berechnet${D.ersatz ? ", der Luftdruck dafür nach der Höhe geschätzt" : ""}.`;
    $("epw").hidden = J.p === null; bilder();
  }
  function bilder() {
    if (!D) return; const M = D.K.M;
    const male = (box, lo, hi, ein, inhalt, tipp) => {
      const W = Math.max(260, $(box).clientWidth), H = 230, l = 34, u = 24, o = 10, st = [5, 10, 20, 25, 50, 100].find(s => (hi - lo) / s <= 6) || 200, a = Math.floor(lo / st) * st, b = Math.ceil(hi / st) * st, y = v => o + (b - v) / (b - a) * (H - o - u), bw = (W - l) / 12, x = i => l + bw * (i + .5);
      let s = ""; for (let v = a; v <= b; v += st) s += `<path d="M${l} ${y(v).toFixed(1)}H${W}" style="stroke:${v === 0 ? "var(--muted)" : "var(--grid)"}"/><text x="${l - 6}" y="${y(v) + 4}" text-anchor="end">${f(v, 0)}</text>`;
      M.forEach((m, i) => s += `<text x="${x(i)}" y="${H - 5}" text-anchor="middle">${W < 420 ? m.n[0] : m.n.slice(0, 3)}</text>`);
      s += inhalt(x, y, bw) + `<path class="z" d="" style="stroke:var(--fg);opacity:.5"/>`;
      $(box).innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${ein}, Werte in der Tabelle darunter">${s}</svg><div class="tip" hidden></div>`;
      const sv = $(box).firstChild, t = $(box).lastChild, zu = () => { t.hidden = true; sv.querySelector(".z").setAttribute("d", ""); };
      sv.onpointermove = sv.onpointerdown = e => { const r = sv.getBoundingClientRect(), i = Math.max(0, Math.min(11, Math.floor(((e.clientX - r.left) * W / r.width - l) / bw))); t.innerHTML = `<b>${M[i].n}</b><br>${tipp(M[i])}`; t.hidden = false; sv.querySelector(".z").setAttribute("d", `M${x(i)} ${o}V${H - u}`); t.style.left = Math.max(0, Math.min($(box).clientWidth - t.offsetWidth, x(i) + (i > 6 ? -t.offsetWidth - 10 : 10))) + "px"; t.style.top = "8px"; };
      sv.onpointerleave = zu;
    };
    const P = (k, x, y) => M.map((m, i) => `${x(i).toFixed(1)} ${y(m[k]).toFixed(1)}`);
    male("b_t", Math.min(0, ...M.map(m => m.tlo)), Math.max(...M.map(m => m.thi)), "Temperatur je Monat", (x, y) => `<path d="M${P("thi", x, y).join("L")}L${P("tlo", x, y).reverse().join("L")}Z" style="fill:var(--ev);opacity:.22"/><path d="M${P("t", x, y).join("L")}" style="fill:none;stroke:var(--ev);stroke-width:2.5;stroke-linejoin:round"/>` + M.map((m, i) => `<circle cx="${x(i)}" cy="${y(m.t)}" r="4" style="fill:var(--ev);stroke:var(--panel);stroke-width:2"/>`).join(""), m => `Mittel ${f(m.t)} °C<br>wärmste Stunde ${f(m.thi)} °C<br>kälteste Stunde ${f(m.tlo)} °C`);
    male("b_g", 0, Math.max(...M.map(m => m.gs)), "Globalstrahlung je Monat", (x, y, bw) => M.map((m, i) => { const w = Math.min(24, bw - 4), a = y(m.gs), b = y(0), r = Math.min(4, Math.max(0, b - a)); return `<path d="M${x(i) - w / 2} ${b}V${a + r}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${b}Z" style="fill:var(--pv)"/>`; }).join(""), m => `${f(m.gs, 0)} kWh/m²`);
  }

  /* ---------- Jedes Jahr ist anders: Jahresmittel, letzte 5 und 10 Jahre, Prognose ---------- */
  let VG = null;
  async function vergleich(n) {
    const box = $("b_j"); $("jv").hidden = true;
    try { const mk = Ort.marke({ ...D.o, q: "pvgis" }), p = D.o.plz || mk, P = D.P || await Ort.prognose(p), w = await Ort.wetter(p, "bisher"); if (n !== nr) return; VG = { P, tm: w.t.reduce((a, b) => a + b, 0) / w.t.length }; $("jv").hidden = false; jahresbild(); } catch (e) { VG = null; }
  }
  function jahresbild() {
    if (!VG || $("jv").hidden) return; const { P, tm } = VG, bm = P.basis.reduce((s, v, i) => s + v * TAGE[i], 0) / 365, J = P.reihe.map((m, i) => [P.jv + i, tm - bm + m.reduce((s, v, k) => s + v * TAGE[k], 0) / 365]);
    const W = Math.max(280, $("b_j").clientWidth), H = 270, l = 34, u = 24, o = 26, e1 = P.bis + 1, x = j => l + (j - P.jv + .5) / (e1 - P.jv + .5) * (W - l - 6), alle = [...J.map(z => z[1]), tm + P.lo, tm + P.hi], st = 1, a = Math.floor(Math.min(...alle) - .2), b = Math.ceil(Math.max(...alle) + .2), y = v => o + (b - v) / (b - a) * (H - o - u);
    let s = ""; for (let v = a; v <= b; v += st) s += `<path d="M${l} ${y(v).toFixed(1)}H${W}" style="stroke:var(--grid)"/><text x="${l - 6}" y="${y(v) + 4}" text-anchor="end">${f(v, 0)}</text>`;
    for (let j = Math.ceil(P.jv / 5) * 5; j <= P.bis; j += 5) s += `<text x="${x(j)}" y="${H - 5}" text-anchor="middle">${j}</text>`;
    const strich = (j0, j1, v, farbe, t, oben) => `<path d="M${x(j0 - .4)} ${y(v).toFixed(1)}H${x(j1 + .4)}" style="stroke:${farbe};stroke-width:3"/>` + (t ? `<text x="${x((j0 + j1) / 2)}" y="${y(v) + (oben ? -8 : 17)}" text-anchor="middle" style="fill:var(--fg);font-weight:600;stroke:var(--panel);stroke-width:4px;paint-order:stroke">${t}</text>` : "");
    s += `<rect x="${x(P.von - .4)}" y="${y(tm + P.hi)}" width="${x(P.bis + .4) - x(P.von - .4)}" height="${y(tm + P.lo) - y(tm + P.hi)}" rx="3" style="fill:var(--ev);opacity:.2"/>`;
    s += `<path d="M${J.map(z => x(z[0]).toFixed(1) + " " + y(z[1]).toFixed(1)).join("L")}" style="fill:none;stroke:var(--muted);stroke-width:1;opacity:.6"/>` + J.map(z => `<circle cx="${x(z[0]).toFixed(1)}" cy="${y(z[1]).toFixed(1)}" r="4" style="fill:var(--muted);stroke:var(--panel);stroke-width:2"/>`).join("");
    s += strich(2005, 2023, tm, "var(--fg)", W < 420 ? f(tm) + " °C" : `Bisheriges Wetter ${f(tm)} °C`) + strich(P.von, P.bis, tm + P.dT, "var(--ev)", W < 420 ? f(tm + P.dT) + " °C" : `Prognose ${f(tm + P.dT)} °C`, true) + `<path class="z" d="" style="stroke:var(--fg);opacity:.5"/>`;
    $("b_j").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Jahresmittel der Temperatur von ${P.jv} bis ${P.ende} und Prognose, Werte in der Tabelle darunter">${s}</svg><div class="tip" hidden></div>`;
    const sv = $("b_j").firstChild, t = $("b_j").lastChild; sv.onpointermove = sv.onpointerdown = e => { const r = sv.getBoundingClientRect(), j = Math.round(((e.clientX - r.left) * W / r.width - l) / (W - l - 6) * (e1 - P.jv + .5) - .5 + P.jv), z = J.find(q => q[0] === j); if (!z && j < P.von || j > P.bis || j < P.jv) return sv.onpointerleave(); t.innerHTML = z ? `<b>${j}</b><br>${f(z[1])} °C im Jahresmittel` : `<b>${P.von} bis ${P.bis}</b><br>im Mittel ${f(tm + P.dT)} °C<br>Spanne ${f(tm + P.lo)} bis ${f(tm + P.hi)} °C`; t.hidden = false; t.style.top = "8px"; t.style.left = Math.max(0, Math.min(W - t.offsetWidth, x(j) + (x(j) > W / 2 ? -t.offsetWidth - 10 : 10))) + "px"; sv.querySelector(".z").setAttribute("d", z ? `M${x(j)} ${o}V${H - u}` : ""); };
    sv.onpointerleave = () => { t.hidden = true; sv.querySelector(".z").setAttribute("d", ""); };
    const lo = J.reduce((q, z) => z[1] < q[1] ? z : q), hi = J.reduce((q, z) => z[1] > q[1] ? z : q);
    $("jt").innerHTML = `<tbody>${[[`Kältestes Jahr (${lo[0]})`, lo[1]], [`Wärmstes Jahr (${hi[0]})`, hi[1]], [`Letztes Jahr (${P.ende})`, J.at(-1)[1]], [`Mittel der letzten 5 Jahre (${P.ende - 4} bis ${P.ende})`, tm + P.l5], [`Mittel der letzten 10 Jahre (${P.ende - 9} bis ${P.ende})`, tm + P.l10], ["Bisheriges Wetter, typisches Jahr", tm]].map(([a, v]) => `<tr><td>${a}</td><td>${f(v)} °C</td></tr>`).join("")}<tr class="sum"><td>Prognose ${P.von} bis ${P.bis}</td><td>${f(tm + P.dT)} °C<br><small>Spanne ${f(tm + P.lo)} bis ${f(tm + P.hi)}</small></td></tr></tbody>`;
    $("jx").textContent = `Alle Jahre: ` + J.map(z => `${z[0]}: ${f(z[1])}`).join(" · ") + " °C";
  }

  /* ---------- Dateien ---------- */
  const dname = e => "Wetterdaten_" + D.o.n.split(",")[0].normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") + "_" + (D.v === "real" ? (D.a === D.b ? D.a : D.a + "-" + D.b) : D.v === "zehn" ? D.P.von + "-" + D.P.bis : D.v === "heiss" ? "heisser-Sommer" : "bisher") + "." + e;
  function speichern(blob, name) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }
  const r = (v, d) => v === null ? null : Math.round(v * 10 ** d) / 10 ** d, serie = ms => Math.round((ms / 864e5 + 25569) * 1e8) / 1e8;
  const KOPF = [["Zeit (Ortszeit)", ""], ["Zeit (UTC)", ""], ["Monat", ""], ["Tag", ""], ["Stunde", ""], ["Temperatur", "°C"], ["Relative Feuchte", "%"], ["Taupunkt", "°C"], ["Absolute Feuchte", "g/kg tr. Luft"], ["Luftdruck", "hPa"], ["Windgeschwindigkeit", "m/s"], ["Windrichtung", "° (0 = Nord)"], ["Globalstrahlung horizontal", "W/m²"], ["Direktstrahlung normal", "W/m²"], ["Diffusstrahlung horizontal", "W/m²"]];
  const werte = z => [z.m + 1, z.d.getUTCDate(), z.d.getUTCHours(), r(z.t, 2), r(z.rh, 1), r(z.td, 2), r(z.x, 2), r(z.p, 1), r(z.ws, 2), r(z.wd, 0), r(z.g, 1), r(z.dn, 1), r(z.di, 1)];
  function hinweise() {
    const h = [];
    if (D.v === "bisher" || D.v === "zehn") h.push("Das typische Jahr setzt sich aus zwölf typischen Monaten verschiedener Jahre zusammen. Die Datumsangaben tragen deshalb das Bezugsjahr 2001.");
    if (D.R[0].monate && D.R[0].monate.length === 12) h.push("Gewählte Jahre von Januar bis Dezember: " + D.R[0].monate.join(", ") + ".");
const mz = m => MON.map((n, i) => `${n.slice(0, 3)} ${f(m[i], 2)}`).join(", ");
    if (D.v === "zehn") h.push(`Zur Temperatur ist die erwartete Erwärmung für ${D.P.von} bis ${D.P.bis} addiert, in °C je Monat: ${mz(D.P.m)}. Dazwischen geradlinig.`,
      `So entsteht sie: Klimamodelle (CMIP6, SSP2-4.5, Median aus 34 Modellen, Region ${D.P.region}) ${f(D.P.modell, 2)} °C, dazu ${f(D.P.rest, 2)} °C, weil die letzten zehn Jahre am Ort von den Modellen abweichen. Spanne der Modelle: ${f(D.P.lo, 1)} bis ${f(D.P.hi, 1)} °C.`,
      "Relative Feuchte, Wind und Strahlung sind unverändert. Das ist eine Abschätzung des mittleren Wetters, keine Vorhersage einzelner Tage oder Jahre.", "Klimamodelle: IPCC AR6 WGI Atlas, Iturbide u. a. 2022, CC BY 4.0, eigene Auswertung. Jahreswerte: NASA POWER, CC BY 4.0.");
    if (D.v === "heiss") h.push(`Stundenwerte des Jahres ${D.H.j}. Es hatte am Ort die wärmsten drei Sommermonate der letzten 20 Jahre.`, `Auf die Temperatur sind je Monat addiert, in °C: ${mz(D.H.m)}. Das gleicht das grobe Raster auf den Ort ab (PVGIS 5.3, © Europäische Union) und enthält ${f(D.H.warm, 2)} °C Erwärmung seither.`);
    if (D.v === "real" || D.v === "heiss") h.push("Die Zeit bezeichnet den Beginn der Stunde, über die gemittelt wird.");
    else h.push("Die Strahlung gilt für einen Zeitpunkt innerhalb der Stunde, die übrigen Werte zur vollen Stunde.");
    h.push("Taupunkt und absolute Feuchte berechnet mit der Magnus-Formel über Wasser (6,112 hPa; 17,62; 243,12 °C).");
    if (D.ersatz) h.push("Wind, Luftdruck und Direktstrahlung fehlen, weil PVGIS beim Abruf nicht erreichbar war. Der Luftdruck für die absolute Feuchte ist nach der Höhe geschätzt.");
    h.push("Ortszeit ist die Normalzeit ohne Sommerzeit. Leere Zellen: Der Anbieter hat keinen Wert geliefert."); return h;
  }
  $("xl").onclick = async () => {
    const b = $("xl"), alt = b.textContent; b.disabled = true; b.textContent = "Datei wird geschrieben …"; await new Promise(q => setTimeout(q, 30));
    try {
      const o = D.o, K = D.K, st = d => "n" + Math.min(d, 1), U = [[{ v: "Wetterdaten " + o.n, s: "titel" }], [],
        ["Zeitraum", D.name], ["Breite", { v: o.lat, s: "n2" }, "° (Nord positiv)"], ["Länge", { v: o.lon, s: "n2" }, "° (Ost positiv)"], ["Höhe", { v: o.z, s: "n0" }, "m"], ["Ortszeit", { v: o.tz, s: "n2" }, "h gegen UTC"], ["Stundenwerte", { v: D.Z.length, s: "n0" }], ["Quelle", D.quelle], ["Ortsname", "GeoNames, CC BY 4.0"], ["Erstellt", new Date().toLocaleDateString("de-DE") + " auf hecoair.org/wetterdaten"], [],
        [{ v: "Kennwerte", s: "fett" }], ["Stunden über 26 °C im Jahr", { v: Math.round(D.h26), s: "n0" }], ["Gradtagzahl 20/15", { v: Math.round(D.gt), s: "n0" }, "Kd"], [],
        [{ v: "Monat", s: "kopf" }, ...SPALTEN.map(s => ({ v: `${s[0]} in ${s[1]}`, s: "kopf" }))],
        ...K.M.map(m => [m.n, ...SPALTEN.map(s => ({ v: r(m[s[2]], 2), s: st(s[3]) }))]), [{ v: K.J.n, s: "fett" }, ...SPALTEN.map(s => ({ v: r(K.J[s[2]], 2), s: "fett" }))], [],
        [{ v: "Hinweise", s: "fett" }], ...hinweise().map(t => [{ v: t, s: "grau" }])];
      const S = [KOPF.map(([a, e]) => ({ v: e ? `${a} in ${e}` : a, s: "kopf" })), ...D.Z.map(z => [{ v: serie(z.d.getTime()), s: "datum" }, { v: serie(z.utc), s: "datum" }, ...werte(z)])];
      speichern(await Excel.datei([{ name: "Übersicht", breiten: [28, ...SPALTEN.map(() => 14)], zeilen: U }, { name: "Stundenwerte", breiten: [17, 17, 8, 6, 8, 12, 12, 12, 13, 11, 18, 14, 18, 18, 18], fest: 1, filter: `A1:O${S.length}`, zeilen: S }]), dname("xlsx"));
    } catch (e) { melde("Die Excel-Datei ließ sich nicht schreiben. Versuche es mit „Als CSV laden“.", true); }
    b.textContent = alt; b.disabled = false;
  };
  const zs = d => `${String(d.getUTCDate()).padStart(2, "0")}.${String(d.getUTCMonth() + 1).padStart(2, "0")}.${d.getUTCFullYear()} ${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
  $("csv").onclick = () => speichern(new Blob(["\ufeff" + [`# ${D.o.n}; ${D.name}; Quelle: ${D.quelle}`, KOPF.map(([a, e]) => e ? `${a} in ${e}` : a).join(";"), ...D.Z.map(z => [zs(z.d), zs(new Date(z.utc)), ...werte(z).map(v => v === null ? "" : String(v).replace(".", ","))].join(";"))].join("\r\n")], { type: "text/csv;charset=utf-8" }), dname("csv"));
  $("epw").onclick = () => {   // EnergyPlus-Format, ein Jahr mit 8.760 Stunden; bei mehreren Jahren das letzte
    const J = D.Z.at(-1).d.getUTCFullYear(), Z = D.Z.filter(z => z.d.getUTCFullYear() === J && !(z.m === 1 && z.d.getUTCDate() === 29)), o = D.o, q = s => s.replace(/,/g, " "), n = (v, d, x) => v === null ? x : v.toFixed(d), hw = hinweise().map(q).join(" ");
    const L = [`LOCATION,${q(o.n.split(",")[0])},-,${q(o.n.split(",").slice(1).join(" ").trim() || "-")},${D.v === "real" || D.v === "heiss" ? "NASA POWER" : "PVGIS"},999999,${o.lat.toFixed(2)},${o.lon.toFixed(2)},${o.tz.toFixed(2)},${(o.z || 0).toFixed(1)}`, "DESIGN CONDITIONS,0", "TYPICAL/EXTREME PERIODS,0", "GROUND TEMPERATURES,0", "HOLIDAYS/DAYLIGHT SAVINGS,No,0,0,0", `COMMENTS 1,${q(D.quelle)}`, `COMMENTS 2,${hw} Langwellige Himmelsstrahlung und Bewölkung fehlen.`, `DATA PERIODS,1,1,Data,${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][new Date(Date.UTC(J, 0, 1)).getUTCDay()]},1/1,12/31`];
    for (const z of Z) L.push([J, z.m + 1, z.d.getUTCDate(), z.d.getUTCHours() + 1, 0, "?9?9?9?9E0?9?9?9?9?9?9?9?9?9?9?9?9?9?9?9*9*9?9?9?9", n(z.t, 1, "99.9"), n(z.td, 1, "99.9"), n(z.rh, 0, "999"), z.p === null ? "999999" : (z.p * 100).toFixed(0), 9999, 9999, 9999, n(z.g, 0, "9999"), n(z.dn, 0, "9999"), n(z.di, 0, "9999"), 999999, 999999, 999999, 9999, n(z.wd, 0, "999"), n(z.ws, 1, "999"), 99, 99, 9999, 99999, 9, 999999999, 999, ".999", 999, 99, 999, 999, 99].join(","));
    speichern(new Blob([L.join("\r\n") + "\r\n"], { type: "text/plain" }), dname("epw"));
  };

  /* ---------- Start ---------- */
  $("zt").setAttribute("data-info", Ort.ARTINFO);
  for (const a in Ort.ARTEN) { $("a_" + a).textContent = Ort.ARTEN[a][0]; $("s_" + a).textContent = Ort.ARTEN[a][1]; }
  Ort.suchfeld($("ort"), gewaehlt);
  document.querySelectorAll("details.tief").forEach(d => d.addEventListener("toggle", () => { if (d.open) { bilder(); jahresbild(); } }));
  let br = 0; new ResizeObserver(() => { const w = $("karte").parentElement.clientWidth; if (Math.abs(w - br) > 2) { br = w; zeichne(); bilder(); jahresbild(); } }).observe($("karte").parentElement);
  waehle(Ort.art()); Ort.setze($("ort"), Ort.vorgabe() || "65510");
})();
