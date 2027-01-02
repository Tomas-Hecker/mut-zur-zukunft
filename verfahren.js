/* Verfahren der Wirtschaftlichkeitsrechnung neben den Lebenszykluskosten nach VDI 4703. Nach wirtschaft.js einbinden.
   Alle rechnen mit denselben Zahlungen: Zahlungsreihe aus denselben Posten wie Wirtschaft.lzk, Zahlungen am Jahresende, Anschaffung heute, Raten in %.
     Verfahren.zahlungen(posten, w)   // [[Jahr, €], …], Kosten positiv; Restwert als letzte Zahlung mit Kennung "rest"
     Verfahren.barwert(z, i)          // Barwert bei i %
     Verfahren.zinsfuss(d)            // alle internen Zinsfüße in % der Differenzreihe d (Ersparnis positiv), leer = keiner
     Verfahren.vergleich(a, b, w)     // Variante b gegen Vergleichsvariante a: { mehr, kw, ann, end, izf, mizf, rate, dyn, stat } */
(function () {
  function zahlungen(posten, w) {
    const T = w.T, Z = [];
    posten.forEach(p => {
      const a = p.mf * (p.nf ?? 1) * (p.pf ?? 1), j = p.j ?? w.infl; if (!a) return;
      if (p.art === "invest") { const n = Math.max(0, Math.ceil(T / p.tn - 1e-9) - 1);
        for (let k = 0; k <= n; k++) Z.push([k * p.tn, a * (1 + j / 100) ** (k * p.tn)]);
        const r = ((n + 1) * p.tn - T) / p.tn; if (r > 1e-9) Z.push([T, -a * (1 + j / 100) ** (n * p.tn) * r, "rest"]); }
      else if (p.art === "jahr") for (let t = 1; t <= T; t++) Z.push([t, a * (1 + j / 100) ** (t - 1)]);
      else if (p.art === "reihe") for (let t = 1; t <= T; t++) Z.push([t, a * p.reihe(t)]);
      else Z.push([0, a]);
    });
    return Z;
  }
  const barwert = (z, i) => z.reduce((s, [t, x]) => s + x * (1 + i / 100) ** -t, 0);
  function buendeln(z) { const m = new Map(); z.forEach(([t, x]) => { const k = Math.round(t * 1e6) / 1e6; m.set(k, (m.get(k) || 0) + x); }); return [...m].filter(q => Math.abs(q[1]) > 1e-7).sort((a, b) => a[0] - b[0]); }
  function zinsfuss(d) {
    const N = [], f = i => barwert(d, i); let a = -95, fa = f(a);
    const G = []; for (let i = -90; i < 100; i += .5) G.push(i); for (let i = 100; i <= 10000; i *= 1.1) G.push(i);
    for (const b of G) { const fb = f(b); if (fa === 0) N.push(a); else if (fa * fb < 0) { let l = a, r = b, fl = fa; for (let n = 0; n < 80; n++) { const m = (l + r) / 2, fm = f(m); if (fl * fm <= 0) r = m; else { l = m; fl = fm; } } N.push((l + r) / 2); } a = b; fa = fb; }
    return N;
  }
  function vergleich(za, zb, w) {
    const T = w.T, i = w.zins, d = buendeln([...za, ...zb.map(([t, x, k]) => [t, -x, k])]), null_ = z => z.filter(q => q[0] === 0).reduce((s, q) => s + q[1], 0);
    const mehr = null_(zb) - null_(za), kw = barwert(d, i), o = { mehr, kw, ann: kw * Wirtschaft.annuitaet(i, T), end: kw * (1 + i / 100) ** T, izf: [], mizf: null, rate: null, dyn: null, stat: null };
    if (mehr <= .005) return o;   // kein Mehrpreis: Verzinsung und Amortisation haben keinen Sinn
    o.izf = zinsfuss(d); o.rate = kw / mehr;
    if (kw / mehr > -1) o.mizf = ((1 + i / 100) * (1 + kw / mehr) ** (1 / T) - 1) * 100;   // VDI 6025, modifiziert-interne Zinsfußmethode
    // Amortisation ohne Restwert: der Zeitpunkt, ab dem die Summe der Ersparnisse nicht mehr unter null fällt
    const e = buendeln([...za, ...zb.map(([t, x, k]) => [t, -x, k])].filter(q => q[2] !== "rest")), kum = []; let s = 0;
    for (let t = 0; t <= T; t++) { e.forEach(([y, x]) => { if (Math.ceil(y - 1e-9) === t) s += x * (1 + i / 100) ** -y; }); kum.push(s); }
    if (kum[T] >= -1e-6) { let t = T; while (t > 0 && kum[t - 1] >= 0) t--; o.dyn = t === 0 ? 0 : t - kum[t] / (kum[t] - kum[t - 1]); }
    const j1 = e.filter(q => q[0] > 0 && q[0] <= 1).reduce((q, x) => q + x[1], 0); if (j1 > 0) o.stat = mehr / j1;
    return o;
  }
  window.Verfahren = { zahlungen, barwert, zinsfuss, vergleich };
})();
