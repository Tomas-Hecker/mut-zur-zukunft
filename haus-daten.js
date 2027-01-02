/* Ein Haus für alle Rechner: Angaben, die in einem Rechner gemacht werden, gelten auch in den anderen.
   Nichts geht an einen Server. Gilt für die laufende Sitzung in diesem Tab (sessionStorage „mzz-haus“);
   dauerhaft auf dem Gerät nur, wenn „Angaben merken“ eingeschaltet ist (profil.js).
   Schlüssel: pers, hh (kWh), km, evVerb (kWh/100 km), benz (l/100 km), sprit (€/l), waerme (kWh), bj, fl (m²), g,
              plan { … } aus dem hochgeladenen Grundriss, tarif { art, anbieter, tarif, ap, grund, ct, quelle, stand },
              wpStrom (€/kWh, eigener Zähler der Wärmepumpe), wSch (kWh: waerme ist nur geschätzt, solange beide gleich sind), we (Wohnungen im Haus),
              geb (Jahre, die das sanierte Haus noch steht), lebWp und lebK (Jahre, die Wärmepumpe und Gas- oder Ölheizung halten), lebD und lebF (Jahre, die neue Dämmung und neue Fenster halten, 0 = wie das Haus), glN und glA (% neuer und alter Scheiben, die in 25 Jahren blind werden), glP (€ je m² getauschter Scheibe)
   HausDaten.hol("tarif")            lesen (undefined, wenn nichts angegeben ist)
   HausDaten.setze({ tarif: {…} })   schreiben, null löscht den Wert
   HausDaten.nurHier({ hh: … })      hol() liefert auf dieser Seite diese Werte, ohne sie zu speichern (Verbrauch des gewählten Pakets für den Tarifvergleich)
   HausDaten.ab(fn)                  fn(geänderte Schlüssel) bei jeder Änderung, Rückgabe meldet wieder ab
   HausDaten.koppeln(V, { eigenesFeld: "schluessel" }) übernimmt beim Laden gemeinsame Werte in V (ein Wert im Link hat Vorrang)
     und gibt eine Funktion zurück, die nach jeder Rechnung nur das weitergibt, was der Nutzer geändert hat. */
(function () {
  const KEY = "mzz-haus", HOER = new Set();
  const aus = s => { try { const x = JSON.parse(s.getItem(KEY)); return x && typeof x === "object" && !Array.isArray(x) ? x : {}; } catch (e) { return {}; } };
  const dauer = () => { try { return !!(JSON.parse(localStorage.getItem("mzz-profil")) || {}).an; } catch (e) { return false; } };
  const ZAHL = { pers: [1, 20], hh: [100, 50000], km: [0, 200000], evVerb: [5, 60], benz: [1, 30], sprit: [.5, 5], waerme: [500, 500000], bj: [1800, 2100], fl: [20, 5000], g: [1, 10], wpStrom: [.03, 1.5], wSch: [500, 500000], we: [1, 100], geb: [10, 150], lebWp: [5, 60], lebK: [5, 60], lebD: [0, 150], lebF: [0, 150], glN: [0, 100], glA: [0, 100], glP: [0, 2000] };
  const gut = (k, x) => ZAHL[k] ? typeof x === "number" && x >= ZAHL[k][0] && x <= ZAHL[k][1] : ["plan", "tarif"].includes(k) && !!x && typeof x === "object";
  function alle() {
    let d = {}; try { if (dauer()) d = aus(localStorage); else localStorage.removeItem(KEY); } catch (e) {}
    try { d = { ...d, ...aus(sessionStorage) }; } catch (e) {}
    return Object.fromEntries(Object.entries(d).filter(([k, x]) => x === null || gut(k, x)));
  }
  let hier = {};   // nur auf dieser Seite, wird nicht gespeichert
  const hol = k => { if (k in hier) return hier[k]; const x = alle()[k]; return x === null ? undefined : x; };
  function setze(neu) {
    const d = alle(), ge = Object.keys(neu).filter(k => (neu[k] === null || gut(k, neu[k])) && JSON.stringify(d[k] ?? null) !== JSON.stringify(neu[k])); if (!ge.length) return;
    ge.forEach(k => d[k] = neu[k]); const s = JSON.stringify(d);
    try { sessionStorage.setItem(KEY, s); } catch (e) {} try { if (dauer()) localStorage.setItem(KEY, s); } catch (e) {}
    HOER.forEach(f => f(ge));
  }
  const ab = f => { HOER.add(f); return () => HOER.delete(f); };
  function koppeln(V, feld) {
    const q = new URLSearchParams(location.search), M = Object.entries(feld), alt = {};
    M.forEach(([f, k]) => { alt[f] = V[f]; const x = hol(k); if (x !== undefined && !q.has(f)) alt[f] = V[f] = typeof V[f] === "string" ? String(x) : x; });
    return () => { const n = {}; M.forEach(([f, k]) => { if (V[f] !== alt[f]) { alt[f] = V[f]; const x = Number(V[f]); if (Number.isFinite(x)) n[k] = x; } }); setze(n); };
  }
  window.HausDaten = { nurHier: x => { hier = x; }, hol, setze, ab, koppeln, alle };
})();
