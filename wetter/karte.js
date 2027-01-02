/* Lagekarte ohne fremden Dienst: Ländergrenzen von Natural Earth (gemeinfrei) aus karte-welt.json und karte-region.json.
   Karte.zeichne(svg, { lat, lon, n, stufe, breite, hoehe, orte, klick })
   stufe 0 = Welt, 1 = Kontinent, 2 = Land, 3 = Region. orte = [[Name, Breite, Länge, Einwohner], …]. klick(lat, lon) macht die Karte wählbar. */
(function () {
  const BASIS = new URL(".", document.currentScript.src).href, HALB = [90, 24, 9, 3], daten = {};
  const esc = s => String(s).replace(/[&<>"]/g, c => "&#" + c.charCodeAt(0) + ";");
  function lade(name) {
    return daten[name] || (daten[name] = (async () => {
      const t = window.KARTENDATEN ? window.KARTENDATEN[name] : await (await fetch(`${BASIS}karte-${name}.json`)).json(), { scale: s, translate: v } = t.transform;
      const A = t.arcs.map(a => { let x = 0, y = 0; return a.map(p => [(x += p[0]) * s[0] + v[0], (y += p[1]) * s[1] + v[1]]); });
      const ring = r => { const o = []; for (const i of r) { const a = i < 0 ? A[~i].slice().reverse() : A[i]; for (let k = o.length ? 1 : 0; k < a.length; k++) o.push(a[k]); }
        // Datumsgrenze: Längen fortlaufend zählen, damit kein Strich quer über die Karte entsteht; um den Pol unten schließen
        let d = 0; const u = o.map(([x, y], i) => { if (i) { const j = x - o[i - 1][0]; if (j > 180) d -= 360; else if (j < -180) d += 360; } return [x + d, y]; });
        if (d) u.push([u[u.length - 1][0], -90], [u[0][0], -90]); return u; };
      return t.l.flat().map(p => { const R = p.map(ring); let w = 999, e = -999, n = -99, u = 99; for (const [x, y] of R[0]) { if (x < w) w = x; if (x > e) e = x; if (y > n) n = y; if (y < u) u = y; } return { R, w, e, n, u }; });
    })().catch(e => { delete daten[name]; throw e; }));
  }
  function flaechen(L, px, py, B) {   // SVG-Pfade der Länder im Ausschnitt B
    let o = "";
    for (const p of L) for (const d of [-360, 0, 360]) {
      if (p.e + d < B.w || p.w + d > B.e || p.n < B.u || p.u > B.n) continue;
      let s = "";
      for (const r of p.R) { let lx = 1e9, ly = 1e9, a = ""; r.forEach(([x, y], i) => { const X = px(x + d), Y = py(y); if (i && i < r.length - 1 && Math.abs(X - lx) + Math.abs(Y - ly) < .8) return; lx = X; ly = Y; a += (a ? "L" : "M") + X.toFixed(1) + " " + Y.toFixed(1); }); s += a + "Z"; }
      o += s;
    }
    return o;
  }
  async function zeichne(svg, o) {
    const W = o.breite || svg.clientWidth || 600, H = o.hoehe || Math.round(W * .5), st = Math.max(0, Math.min(3, o.stufe ?? 2));
    const nr = svg._nr = (svg._nr || 0) + 1, L = await lade(st < 2 ? "welt" : "region"), WL = st ? await lade("welt") : null; if (nr !== svg._nr) return;
    const welt = !st, c = welt ? 1 : Math.max(.2, Math.cos(o.lat * Math.PI / 180)), k = welt ? Math.min(W / 360, H / 146) : H / 2 / HALB[st];
    const la = welt ? 11 : Math.max(-88, Math.min(88, o.lat)), lo = welt ? 0 : o.lon, px = x => W / 2 + (x - lo) * c * k, py = y => H / 2 - (y - la) * k;
    const B = { w: lo - W / 2 / c / k, e: lo + W / 2 / c / k, n: la + H / 2 / k, u: la - H / 2 / k };
    const land = 'style="fill:var(--hl,#eef1e4);stroke:var(--muted,#5d6552);stroke-width:.7;stroke-linejoin:round" fill-rule="evenodd"', see = "color-mix(in srgb,var(--hh,#4f86a0) 24%,var(--panel,#fff))";
    const X = px(o.lon), Y = py(o.lat), id = "k" + Math.random().toString(36).slice(2, 8);
    let h = `<defs><clipPath id="${id}"><rect width="${W}" height="${H}" rx="5"/></clipPath></defs><g clip-path="url(#${id})"><rect width="${W}" height="${H}" style="fill:${see}"/><path d="${flaechen(L, px, py, B)}" ${land}/>`;
    // Beschriftung: gewählter Ort zuerst, dann große Orte, solange Platz ist
    const belegt = [], iw = Math.min(150, W * .3), ih = iw * .42;
    if (st) belegt.push([W - iw - 8, 0, W, ih + 12]);
    const txt = (t, x, y, f, fett) => { const b = t.length * f * (fett ? .6 : .55), hin = [[9, 4], [-9 - b, 4], [-b / 2, -10], [-b / 2, f + 10]];
      for (const [dx, dy] of hin) { const r = [x + dx - 2, y + dy - f, x + dx + b + 2, y + dy + 4]; if (r[0] < 3 || r[2] > W - 3 || r[1] < 3 || r[3] > H - 3 || belegt.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) continue;
        belegt.push(r); return `<text x="${(x + dx).toFixed(1)}" y="${(y + dy).toFixed(1)}" style="font:${fett ? 600 : 400} ${f}px var(--body,system-ui);fill:var(--fg,#1f2419);stroke:var(--panel,#fff);stroke-width:3.5px;paint-order:stroke;stroke-linejoin:round">${esc(t)}</text>`; } return ""; };
    belegt.push([X - 9, Y - 24, X + 9, Y + 4]);
    const name = String(o.n || "").split(",")[0]; let bes = name ? txt(name, X, Y, W < 420 ? 13 : 15, true) : "", zahl = 0;
    for (const [n, a, b] of o.orte || []) { if (zahl >= (W < 480 ? 7 : 14)) break; const x = px(lo + ((b - lo + 540) % 360 - 180)), y = py(a); if (n === name || x < 6 || y < 6 || x > W - 6 || y > H - 6 || Math.hypot(x - X, y - Y) < 14) continue;
      const t = txt(n, x, y, 12.5); if (t) { bes += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" style="fill:var(--fg,#1f2419)"/>` + t; belegt.push([x - 4, y - 4, x + 4, y + 4]); zahl++; } }
    h += bes + `<g transform="translate(${X.toFixed(1)} ${Y.toFixed(1)})"><path d="M0 0C-2.5-7-8-10-8-16a8 8 0 1 1 16 0C8-10 2.5-7 0 0Z" style="fill:#d2332b;stroke:#fff;stroke-width:1.5"/><circle cy="-16" r="2.8" fill="#fff"/></g>`;
    if (st) {   // Maßstab unten links und kleine Weltkarte oben rechts
      const km = [2000, 1000, 500, 200, 100, 50].find(v => v / 111.2 * k < W * .28) || 50, b = km / 111.2 * k;
      h += `<path d="M12 ${H - 17}v5h${b.toFixed(1)}v-5" style="fill:none;stroke:var(--fg,#1f2419);stroke-width:1.5"/><text x="${12 + b / 2}" y="${H - 18}" text-anchor="middle" style="font:12px var(--body,system-ui);fill:var(--fg,#1f2419);stroke:var(--panel,#fff);stroke-width:3px;paint-order:stroke">${km.toLocaleString("de-DE")} km</text>`;
      const q = iw / 360, wx = x => (x + 180) * q, wy = y => ih / 2 - (y - 11) * q;
      h += `<g transform="translate(${W - iw - 6} 6)"><rect width="${iw}" height="${ih}" rx="3" style="fill:${see};stroke:var(--muted,#5d6552)"/><svg width="${iw}" height="${ih}"><path d="${flaechen(WL, wx, wy, { w: -180, e: 180, n: 90, u: -62 })}" style="fill:var(--panel,#fff);stroke:none" fill-rule="evenodd"/><circle cx="${wx(o.lon)}" cy="${wy(o.lat)}" r="3.6" style="fill:#d2332b;stroke:#fff;stroke-width:1"/></svg></g>`;
    }
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.innerHTML = h + "</g>";
    svg.setAttribute("role", "img"); svg.setAttribute("aria-label", `Karte: ${o.n || "gewählter Punkt"}, ${window.Ort ? Ort.grad({ lat: o.lat, lon: o.lon }) : ""}`);
    svg.style.cursor = o.klick ? "crosshair" : "";
    svg.onclick = o.klick ? e => { const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height; o.klick(Math.max(-90, Math.min(90, la - (y - H / 2) / k)), (((x - W / 2) / c / k + lo + 540) % 360 + 360) % 360 - 180); } : null;
  }
  window.Karte = { zeichne, HALB };
})();
