/* Haus in 3D aus den Räumen aller Geschosse, dazu Dachform und Schnitt. Nutzt S, R, $, fmt, num, esc, FELD, INP, SEL aus index.html.
   Alles läuft im Browser (WebGL, ohne fremde Bibliothek). Ein Schnitt geht nur nach Zustimmung über erkennen.php an den KI-Dienst. */
"use strict";
const DACH = { sattel: "Satteldach", walm: "Walmdach", pult: "Pultdach", flach: "Flachdach" };

/* Gewählte Dachwerte; was fehlt, wird angenommen */
function dachWerte() {
  const d = S.dach || {}, t = [...S.geschosse].reverse().find(g => S.raeume.some(r => r.g === g.id)), K = t ? kasten(t.id) : null;
  const form = d.form || (S.oben === "flach" ? "flach" : "sattel");
  return { form, neig: Math.max(3, Math.min(70, num(d.neig, form === "pult" ? 10 : 30))), knie: Math.max(0, num(d.knie, 0)), first: form === "walm" && K ? (K.w >= K.l ? "x" : "y") : d.first || (K && K.l > K.w ? "y" : "x"), top: t, K };
}
function kasten(gid) {
  const rs = S.raeume.filter(r => r.g === gid); if (!rs.length) return null;
  const x = Math.min(...rs.map(r => r.x)) - D_AW, y = Math.min(...rs.map(r => r.y)) - D_AW;
  return { x, y, w: Math.max(...rs.map(r => r.x + r.w)) + D_AW - x, l: Math.max(...rs.map(r => r.y + r.l)) + D_AW - y };
}

/* ---------- Geschosse zueinander verschieben ---------- */
function geschossSchieben(g, dx, dy) {
  const um = (h, a, b) => { for (const r of S.raeume) if (r.g === h.id) { r.x = r2(r.x + a); r.y = r2(r.y + b); } if (h.img) { h.img.x = (h.img.x || 0) + a; h.img.y = (h.img.y || 0) + b; } };
  um(g, dx, dy);
  const mx = Math.min(0, ...S.raeume.map(r => r.x)), my = Math.min(0, ...S.raeume.map(r => r.y));   // nichts links oder oberhalb des Rasters
  if (mx < 0 || my < 0) for (const h of S.geschosse) um(h, -mx, -my);
}
function geschossAusrichten(g) {   // linke obere Hausecke auf die des Nachbargeschosses legen
  const i = lvl(g.id), da = h => h && S.raeume.some(r => r.g === h.id), b = [...S.geschosse.slice(0, i).reverse(), ...S.geschosse.slice(i + 1)].find(da);
  const A = kasten(g.id), B = b && kasten(b.id); if (!A || !B) return false;
  geschossSchieben(g, B.x - A.x, B.y - A.y); return true;
}

/* ---------- 3D-Ansicht ---------- */
const Haus3D = {
  gl: null, yaw: -0.7, tilt: 0.55, zoom: 1, abstand: 0, dach: true, nur: "", wahl: null, kaesten: [], bild: "",
  an() {
    const c = $("d3"); this.c = c; this.t = $("d3t");
    try { this.gl = c.getContext("webgl", { antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (e) {}
    if (!this.gl) { $("d3box").innerHTML = `<p class="hinweis">Dein Browser kann die 3D-Ansicht nicht zeigen. Der Rechner arbeitet trotzdem.</p>`; $("d3leiste").hidden = true; }
    else {
      this.bauen();
      c.addEventListener("webglcontextlost", e => e.preventDefault()); c.addEventListener("webglcontextrestored", () => { this.bauen(); this.zeichnen(); });
      let p = null;
      c.addEventListener("pointerdown", e => { p = { x: e.clientX, y: e.clientY, weg: 0 }; c.setPointerCapture(e.pointerId); });
      c.addEventListener("pointermove", e => { if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.weg += Math.abs(dx) + Math.abs(dy); p.x = e.clientX; p.y = e.clientY; this.drehen(-dx * 0.009, dy * 0.007); });
      c.addEventListener("pointerup", e => { if (p && p.weg < 6) this.tippen(e); p = null; }); c.addEventListener("pointercancel", () => p = null);
      c.addEventListener("keydown", e => { const k = { ArrowLeft: [0.15, 0], ArrowRight: [-0.15, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key]; if (k) { e.preventDefault(); this.drehen(...k); } });
      new ResizeObserver(() => this.zeichnen()).observe(c);
      matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => this.zeichnen());
      $("d3leiste").addEventListener("click", e => { const b = e.target.closest("[data-d3]"); if (!b) return; const a = b.dataset.d3;
        if (a === "plus") this.zoom = Math.min(3, this.zoom * 1.2); if (a === "minus") this.zoom = Math.max(0.5, this.zoom / 1.2); if (a === "links") this.yaw += 0.4; if (a === "rechts") this.yaw -= 0.4;
        if (a === "oben") this.tilt = 1.5; if (a === "schraeg") { this.tilt = 0.55; this.yaw = -0.7; this.zoom = 1; } this.zeichnen(); });
      $("d3_dach").onchange = e => { this.dach = e.target.checked; this.zeichnen(); };
      $("d3_ab").oninput = e => { this.abstand = +e.target.value; this.zeichnen(); };
      $("d3_nur").onchange = e => { this.nur = e.target.value; this.zeichnen(); };
    }
    $("dachf").addEventListener("input", e => { const k = { da_form: "form", da_neig: "neig", da_knie: "knie", da_first: "first" }[e.target.id]; if (!k) return; S.dach = { ...S.dach, [k]: e.target.value === "" ? null : k === "form" || k === "first" ? e.target.value : +e.target.value }; if (k === "form") this.felder(true); aktualisieren(); });
    $("schieb").addEventListener("click", e => { const b = e.target.closest("[data-s]"); if (!b) return; const g = G(), s = b.dataset.s.split(","); if (s[0] === "auto") { if (!geschossAusrichten(g)) return hinweisKurz("Dafür braucht es Räume in mindestens zwei Geschossen."); } else geschossSchieben(g, +s[0], +s[1]); alles(); });
  },
  drehen(a, b) { this.yaw += a; this.tilt = Math.max(0.05, Math.min(1.5, this.tilt + b)); this.zeichnen(); },
  felder(neu) {
    const d = dachWerte(), box = $("dachf"); if (!neu && box.contains(document.activeElement)) return;
    box.innerHTML = FELD("da_form", "Dachform", SEL("da_form", Object.entries(DACH), d.form))
      + (d.form === "flach" ? "" : FELD("da_neig", "Dachneigung", INP("da_neig", d.neig, "1"), `Grad${S.dach && num(S.dach.neig, 0) ? "" : ", angenommen"}`) + FELD("da_knie", "Kniestock", INP("da_knie", d.knie, "0.05"), "m; Wandhöhe vom Boden bis zum Dachansatz")
        + (d.form === "walm" ? "" : FELD("da_first", d.form === "pult" ? "Das Dach steigt im Plan" : "Der First läuft im Plan", SEL("da_first", d.form === "pult" ? [["x", "von oben nach unten"], ["y", "von links nach rechts"]] : [["x", "waagerecht"], ["y", "senkrecht"]], d.first))));
    if (neu && box.querySelector("#da_form")) $("da_form").focus();
    const w = $("d3_nur"), v = this.nur; w.innerHTML = `<option value="">alle Geschosse</option>` + [...S.geschosse].reverse().map(g => `<option value="${g.id}">nur ${esc(g.name)}</option>`).join(""); w.value = S.geschosse.some(g => g.id === v) ? v : (this.nur = "");
    $("schieb_g").textContent = G().name; $("schieb").hidden = S.geschosse.filter(g => S.raeume.some(r => r.g === g.id)).length < 2;
  },
  bauen() {
    const g = this.gl, s = (t, q) => { const o = g.createShader(t); g.shaderSource(o, q); g.compileShader(o); return o; }, p = this.p = g.createProgram();
    g.attachShader(p, s(g.VERTEX_SHADER, "attribute vec3 p;attribute vec3 n;attribute vec4 c;uniform mat4 m;varying vec4 f;void main(){gl_Position=m*vec4(p,1.);float l=n==vec3(0.)?1.:.62+.38*abs(dot(n,normalize(vec3(.35,.55,.76))));f=vec4(c.rgb*l,c.a);}"));
    g.attachShader(p, s(g.FRAGMENT_SHADER, "precision mediump float;varying vec4 f;void main(){gl_FragColor=vec4(f.rgb*f.a,f.a);}"));
    g.linkProgram(p); g.useProgram(p); this.buf = g.createBuffer(); this.m = g.getUniformLocation(p, "m");
    g.bindBuffer(g.ARRAY_BUFFER, this.buf); ["p", "n", "c"].forEach((a, i) => { const l = g.getAttribLocation(p, a); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, i === 2 ? 4 : 3, g.FLOAT, false, 40, i * 12); });
    g.enable(g.DEPTH_TEST); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(1, 1);
  },
  /* Flächen und Linien. z zeigt nach oben, x nach rechts, y wie im Plan nach unten */
  modell(alle) {
    const F = [], L = [], D = [], K = [], d = dachWerte(), dunkel = !alle && getComputedStyle(document.documentElement).getPropertyValue("color-scheme").includes("dark") || (!alle && getComputedStyle($("s-plan")).colorScheme.includes("dark"));
    const ab = alle ? 0 : this.abstand, nur = alle ? "" : this.nur, strich = dunkel ? [0.9, 0.93, 0.9, 1] : [0.13, 0.18, 0.16, 1];
    const flaeche = (Z, P, c) => { const a = P[0], u = P[1].map((v, i) => v - a[i]), v = P[2].map((w, i) => w - a[i]); let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const q = Math.hypot(...n) || 1; n = n.map(w => w / q); for (let i = 1; i < P.length - 1; i++) for (const e of [a, P[i], P[i + 1]]) Z.push(...e, ...n, ...c); };
    const linie = (a, b, c = strich) => L.push(...a, 0, 0, 0, ...c, ...b, 0, 0, 0, ...c);
    const werte = R ? [...R.HL.L.values()].filter(x => !x.unb && x.A > 0).map(x => x.phi / x.A) : [], lo = Math.min(...werte), hi = Math.max(...werte);
    this.skala = werte.length ? [lo, hi] : null;
    const farbe = r => { const x = R && R.HL.L.get(r.id); if (!x || x.unb) return [0.72, 0.74, 0.73, 1]; const t = hi > lo ? (x.phi / x.A - lo) / (hi - lo) : 0, a = [0.99, 0.9, 0.78], b = [0.76, 0.28, 0.1]; return [...a.map((v, i) => v + (b[i] - v) * t), 1]; };
    let z = 0; const B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], dehn = (x, y, h) => { B[0] = Math.min(B[0], x); B[1] = Math.min(B[1], y); B[2] = Math.min(B[2], h); B[3] = Math.max(B[3], x); B[4] = Math.max(B[4], y); B[5] = Math.max(B[5], h); };
    const tan = d.form === "flach" ? 0 : Math.tan(d.neig * Math.PI / 180), schraeg = S.oben === "schraege" && d.form !== "flach", KA = d.K;
    const hoehe = (x, y) => { const a = x - KA.x, b = y - KA.y, ax = Math.min(a, KA.w - a), by = Math.min(b, KA.l - b); return Math.max(0, d.knie + tan * (d.form === "walm" ? Math.min(ax, by) : d.form === "pult" ? (d.first === "x" ? b : a) : d.first === "x" ? by : ax)); };
    let dachZ = 0;
    S.geschosse.forEach((g, i) => {
      const gh = num(g.h, 2.5), z0 = z + i * ab; z += gh + ZUSCHLAG_DECKE;
      const rs = S.raeume.filter(r => r.g === g.id), top = d.top && g === d.top; if (top) dachZ = z0 + (schraeg ? 0 : gh + ZUSCHLAG_DECKE) + ab;
      if (nur && nur !== g.id) return;
      for (const r of rs) {
        const e = 0.03, x0 = r.x + e, x1 = r.x + r.w - e, y0 = r.y + e, y1 = r.y + r.l - e, h = num(r.h, gh), c = farbe(r), an = this.wahl === r.id && !alle;
        const oben = top && schraeg ? (x, y) => z0 + Math.max(0.05, Math.min(h, hoehe(x, y) - 0.08)) : () => z0 + h, N = top && schraeg ? 12 : 1, pt = (a, b) => { const x = x0 + (x1 - x0) * a / N, y = y0 + (y1 - y0) * b / N; return [x, y, oben(x, y)]; }, un = p => [p[0], p[1], z0];
        flaeche(F, [[r.x - 0.1, r.y - 0.1, z0 - 0.04], [r.x + r.w + 0.1, r.y - 0.1, z0 - 0.04], [r.x + r.w + 0.1, r.y + r.l + 0.1, z0 - 0.04], [r.x - 0.1, r.y + r.l + 0.1, z0 - 0.04]], [0.6, 0.62, 0.6, 1]);
        for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { flaeche(F, [pt(a, b), pt(a + 1, b), pt(a + 1, b + 1)], c); flaeche(F, [pt(a, b), pt(a + 1, b + 1), pt(a, b + 1)], c); }
        for (let a = 0; a < N; a++) for (const [p, q] of [[pt(a, 0), pt(a + 1, 0)], [pt(a, N), pt(a + 1, N)], [pt(0, a), pt(0, a + 1)], [pt(N, a), pt(N, a + 1)]]) { flaeche(F, [un(p), un(q), q, p], c); linie(p, q, an ? [0.1, 0.5, 0.45, 1] : strich); linie(un(p), un(q), strich); }
        for (const [a, b] of [[0, 0], [N, 0], [N, N], [0, N]]) { const p = pt(a, b); linie(un(p), p, strich); }
        if (an) for (const k of [0.02, 0.05]) for (const [a, b, c2, d2] of [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]]) linie([a, b, oben(a, b) + k], [c2, d2, oben(c2, d2) + k], [0.05, 0.5, 0.42, 1]);
        for (const f of fenster3d(r, rs)) {
          const hz = f.art === "fenster" ? [0.9, 2.2] : [0.02, 2.15], a0 = f.a, a1 = f.b, w = f.seite === "o" || f.seite === "u", fix = f.seite === "o" ? y0 - 0.02 : f.seite === "u" ? y1 + 0.02 : f.seite === "l" ? x0 - 0.02 : x1 + 0.02;
          const q = (t, hh) => { const u = w ? r.x + r.w * t : r.y + r.l * t, X = w ? u : fix, Y = w ? fix : u; return [X, Y, Math.min(z0 + Math.min(hh, h - 0.1), oben(Math.max(x0, Math.min(x1, X)), Math.max(y0, Math.min(y1, Y))) - 0.05)]; }, P = [q(a0, hz[0]), q(a1, hz[0]), q(a1, hz[1]), q(a0, hz[1])];
          if (P[2][2] - P[0][2] < 0.15) continue; flaeche(F, P, f.art === "aussentuer" ? [0.42, 0.3, 0.2, 1] : [0.45, 0.68, 0.86, 1]); P.forEach((p, k) => linie(p, P[(k + 1) % 4]));
        }
        dehn(x0, y0, z0); dehn(x1, y1, z0 + h); K.push({ r, b: [x0, y0, z0, x1, y1, top && schraeg ? z0 + Math.min(h, hoehe((x0 + x1) / 2, (y0 + y1) / 2)) : z0 + h], g, i });
      }
    });
    if (KA && (!nur || nur === d.top.id)) {
      const q = d.first === "x", len = q ? KA.w : KA.l, br = q ? KA.l : KA.w, u = 0.4, zb = dachZ + d.knie, c = [0.55, 0.27, 0.2, alle ? 0.38 : 0.42], wand = [0.8, 0.78, 0.72, 0.4];
      const P = (a, b, h) => q ? [KA.x + a, KA.y + b, zb + h] : [KA.x + b, KA.y + a, zb + h], fl = [], wa = [], m = br / 2;
      if (d.form === "flach") fl.push([P(-0.1, -0.1, 0.15), P(len + 0.1, -0.1, 0.15), P(len + 0.1, br + 0.1, 0.15), P(-0.1, br + 0.1, 0.15)]);
      else if (d.form === "pult") { fl.push([P(-u, -u, -u * tan), P(len + u, -u, -u * tan), P(len + u, br + u, (br + u) * tan), P(-u, br + u, (br + u) * tan)]); for (const a of [0, len]) wa.push([P(a, 0, 0), P(a, br, 0), P(a, br, br * tan)]); wa.push([P(0, br, 0), P(len, br, 0), P(len, br, br * tan), P(0, br, br * tan)]); }
      else if (d.form === "sattel") { for (const s of [0, 1]) { const b = s ? br + u : -u; fl.push([P(-u, b, -u * tan), P(len + u, b, -u * tan), P(len + u, m, m * tan), P(-u, m, m * tan)]); } for (const a of [0, len]) wa.push([P(a, 0, 0), P(a, br, 0), P(a, m, m * tan)]); }
      else { const e = [P(-u, -u, -u * tan), P(len + u, -u, -u * tan), P(len + u, br + u, -u * tan), P(-u, br + u, -u * tan)], f = [P(Math.min(m, len / 2), m, m * tan), P(Math.max(len - m, len / 2), m, m * tan)]; fl.push([e[0], e[1], f[1], f[0]], [e[3], e[2], f[1], f[0]], [e[0], e[3], f[0]], [e[1], e[2], f[1]]); }
      if (d.knie > 0) { const k = -d.knie, E = [[0, 0], [len, 0], [len, br], [0, br]]; E.forEach((p, i) => { const n = E[(i + 1) % 4]; wa.push([P(...p, k), P(...n, k), P(...n, 0), P(...p, 0)]); }); }
      if (alle || this.dach) { for (const p of wa) flaeche(D, p, wand); for (const p of fl) { flaeche(D, p, c); p.forEach((e, i) => linie(e, p[(i + 1) % p.length])); } for (const p of [...fl, ...wa]) for (const e of p) dehn(...e); }
    }
    return { F, L, D, K, B };
  },
  sicht(B, w, h, yaw, tilt, zoom) {
    const m = [(B[0] + B[3]) / 2, (B[1] + B[4]) / 2, (B[2] + B[5]) / 2], rad = Math.hypot(B[3] - B[0], B[4] - B[1], B[5] - B[2]) / 2 || 5, fov = 0.5, as = w / h, di = rad / Math.sin(fov / 2) / Math.min(1, as) / zoom * 1.06;
    const ct = Math.cos(tilt), r = [Math.cos(yaw), -Math.sin(yaw), 0], vor = [Math.sin(yaw) * ct, Math.cos(yaw) * ct, Math.sin(tilt)], auge = m.map((v, i) => v + vor[i] * di);   // y im Plan zeigt zum Betrachter
    const hoch = [-Math.sin(yaw) * Math.sin(tilt), -Math.cos(yaw) * Math.sin(tilt), ct], pkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], f = 1 / Math.tan(fov / 2), n = Math.max(0.1, di - rad * 2), fa = di + rad * 2, A = (fa + n) / (n - fa), C = 2 * fa * n / (n - fa);
    const e = [pkt(r, auge), pkt(hoch, auge), pkt(vor, auge)], M = []; for (let i = 0; i < 3; i++) M.push(r[i] * f / as, hoch[i] * f, vor[i] * A, -vor[i]); M.push(-e[0] * f / as, -e[1] * f, -e[2] * A + C, e[2]);
    return { M, auge, r, hoch, vor, f, as };
  },
  malen(Mo, V) {
    const g = this.gl; g.viewport(0, 0, this.c.width, this.c.height); g.clearColor(0, 0, 0, 0); g.depthMask(true); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.uniformMatrix4fv(this.m, false, new Float32Array(V.M));
    const zeig = (a, art) => { if (!a.length) return; g.bufferData(g.ARRAY_BUFFER, new Float32Array(a), g.DYNAMIC_DRAW); g.drawArrays(art, 0, a.length / 10); };
    zeig(Mo.F, g.TRIANGLES); zeig(Mo.L, g.LINES); g.depthMask(false); zeig(Mo.D, g.TRIANGLES); g.depthMask(true);
  },
  zeichnen() {
    if (!this.gl || !R) return; const c = this.c, dpr = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w || !h) return;
    const Mo = this.modell(false), leer = !Mo.K.length; $("d3leer").hidden = !leer;
    for (const e of [c, this.t]) { e.width = Math.round(w * dpr); e.height = Math.round(h * dpr); }
    const V = this.V = this.sicht(leer ? [0, 0, 0, 10, 8, 3] : Mo.B, w, h, this.yaw, this.tilt, this.zoom); this.kaesten = Mo.K; this.malen(leer ? { F: [], L: [], D: [] } : Mo, V);
    // Namen am obersten sichtbaren Geschoss, wenn kein Dach davor liegt, sonst am gewählten Raum
    const x = this.t.getContext("2d"), st = getComputedStyle(c), ob = Math.max(-1, ...Mo.K.map(k => k.i)); x.scale(dpr, dpr); x.font = "600 13px " + st.fontFamily; x.textAlign = "center"; x.lineJoin = "round";
    for (const k of Mo.K) {
      if (k.r.id !== this.wahl && !(k.i === ob && !this.dach) && !(this.abstand > 1.5)) continue;
      const p = this.auf([(k.b[0] + k.b[3]) / 2, (k.b[1] + k.b[4]) / 2, k.b[5]], w, h); x.lineWidth = 4; x.strokeStyle = "rgba(255,255,255,.9)"; x.fillStyle = "#17201e"; x.strokeText(k.r.name, ...p); x.fillText(k.r.name, ...p);
    }
    const s = this.skala; $("d3skala").innerHTML = s ? `<span>${fmt(s[0])} W/m²</span><i></i><span>${fmt(s[1])} W/m²</span><span class="muted">Heizlast je Quadratmeter, grau ist unbeheizt</span>` : "";
    const a = this.wahl && Mo.K.find(k => k.r.id === this.wahl), q = a && R.HL.L.get(a.r.id); $("d3info").textContent = a ? `${a.g.name}, ${a.r.name}: ${fmt(a.r.w, 2)} × ${fmt(a.r.l, 2)} m, ${q && !q.unb ? `${fmt(q.phi)} W Heizlast` : "unbeheizt"}` : "Tippe auf einen Raum, um seine Werte zu sehen. Ziehen dreht das Haus.";
  },
  auf(p, w, h) { const M = this.V.M, q = [0, 1, 3].map(i => M[i] * p[0] + M[4 + i] * p[1] + M[8 + i] * p[2] + M[12 + i]); return [(q[0] / q[2] + 1) / 2 * w, (1 - q[1] / q[2]) / 2 * h]; },
  tippen(e) {
    const b = this.c.getBoundingClientRect(), V = this.V, nx = ((e.clientX - b.left) / b.width * 2 - 1) * V.as / V.f, ny = (1 - (e.clientY - b.top) / b.height * 2) / V.f, ri = [0, 1, 2].map(i => V.r[i] * nx + V.hoch[i] * ny - V.vor[i]);
    let best = null, d = 1e9; for (const k of this.kaesten) { let t0 = 0, t1 = 1e9; for (let i = 0; i < 3; i++) { const a = (k.b[i] - V.auge[i]) / ri[i], c = (k.b[i + 3] - V.auge[i]) / ri[i]; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); } if (t0 <= t1 && t0 < d) { d = t0; best = k; } }
    this.wahl = best && best.r.id !== this.wahl ? best.r.id : null; this.zeichnen();
  },
  foto() {   // festes Bild für den Bericht
    if (!this.gl || !R || !S.raeume.length) return this.bild = ""; const c = this.c, a = [c.width, c.height]; c.width = 1000; c.height = 640;
    const sk = this.skala, Mo = this.modell(true); this.malen(Mo, this.sicht(Mo.B, 1000, 640, -0.7, 0.5, 1)); this.bild = c.toDataURL("image/png"); this.skala = sk; [c.width, c.height] = a; this.zeichnen(); return this.bild;
  },
  neu() { if (!this.c) return; this.felder(); this.zeichnen(); clearTimeout(this.uhr); this.uhr = setTimeout(() => { const b = this.foto(), i = $("b3d"); if (i) { i.hidden = !b; if (b) i.src = b; } }, 350); },
};

/* Fenster eines Raums an seinen Wänden: erkannte Lage, sonst mittig an der längsten freien Wand mit der eingetragenen Fläche */
function fenster3d(r, gleiche) {
  if (r.fs && r.fs.length && num(r.fen, 0) > 0) return r.fs;
  const x = R && R.HL.L.get(r.id), A = x ? x.Afen : num(r.fen, 0); if (!(A > 0.2) || (x && x.Lext < 0.3)) return [];
  const frei = { o: [r.x + r.w / 2, r.y - 0.4], u: [r.x + r.w / 2, r.y + r.l + 0.4], l: [r.x - 0.4, r.y + r.l / 2], r: [r.x + r.w + 0.4, r.y + r.l / 2] };
  const s = Object.keys(frei).filter(k => !gleiche.some(o => o !== r && frei[k][0] > o.x && frei[k][0] < o.x + o.w && frei[k][1] > o.y && frei[k][1] < o.y + o.l)).sort((a, b) => (b === "o" || b === "u" ? r.w : r.l) - (a === "o" || a === "u" ? r.w : r.l));
  if (!s.length) return []; const l = s[0] === "o" || s[0] === "u" ? r.w : r.l, t = Math.min(0.9, A / 1.35 / l);
  return [{ seite: s[0], a: 0.5 - t / 2, b: 0.5 + t / 2, art: "fenster" }];
}
/* Öffnung in Metern → Wandseite und Anteil der Wandlänge, damit sie beim Ändern der Raumgröße an der Wand bleibt */
function wandlage(o, r) {
  const mx = (o.x0 + o.x1) / 2, my = (o.y0 + o.y1) / 2, D = { o: Math.abs(my - r.y), u: Math.abs(my - r.y - r.l), l: Math.abs(mx - r.x), r: Math.abs(mx - r.x - r.w) }, quer = Math.abs(o.x1 - o.x0) >= Math.abs(o.y1 - o.y0), seite = (quer ? ["o", "u"] : ["l", "r"]).sort((a, b) => D[a] - D[b])[0];
  const t = v => Math.max(0.02, Math.min(0.98, v)), a = quer ? [(o.x0 - r.x) / r.w, (o.x1 - r.x) / r.w] : [(o.y0 - r.y) / r.l, (o.y1 - r.y) / r.l]; return { seite, a: t(Math.min(...a)), b: t(Math.max(...a)), art: o.art };
}

/* ---------- Schnitt: Geschosshöhen und Dach ---------- */
const Schnitt = {
  src: "", w: null, laeuft: null,
  an() {
    $("f_schnitt").onchange = async e => {
      const f = e.target.files[0]; e.target.value = ""; if (!f) return;
      try {
        const cv = await Erkennung.laden(f); if (!cv) return; if (S.bsp) { laden(leer()); hinweisKurz("Beispielhaus entfernt, jetzt geht es um dein Haus."); }
        const k = Math.min(1, 1100 / Math.max(cv.width, cv.height)), c = document.createElement("canvas"); c.width = Math.round(cv.width * k); c.height = Math.round(cv.height * k); c.getContext("2d").drawImage(cv, 0, 0, c.width, c.height);
        this.src = c.toDataURL("image/jpeg", 0.8); Erkennung.bild.set("schnitt", cv); this.stand(); this.zeigen();
        if (Erkennung.bereit) { Erkennung.fuer = "schnitt"; Erkennung.fragen(); }
      } catch (er) { hinweisKurz("Diese Datei lässt sich nicht lesen. Nimm ein Foto (JPG, PNG) oder ein PDF."); }
    };
    $("schnitt").addEventListener("click", e => { const t = e.target.closest("button"); if (!t) return; if (t.id === "b_sok") this.uebernehmen(); if (t.id === "b_sweg") this.zu(); if (t.id === "b_sstop" && this.laeuft) this.laeuft.abort(); });
    $("schnitt").addEventListener("input", e => { const t = e.target, w = this.w; if (!w) return; if (t.dataset.h) w.h[t.dataset.h] = num(t.value, w.h[t.dataset.h]); else if (t.id.startsWith("sd_")) { const k = t.id.slice(3); w[k] = t.type === "number" ? num(t.value, w[k]) : t.value; if (k === "form") { w.oben = w.form === "flach" ? "flach" : w.oben === "flach" ? "dachraum" : w.oben; this.zeigen(); $("sd_form").focus(); } } });
  },
  stand() { const d = dachWerte(); this.w = { h: Object.fromEntries(S.geschosse.map(g => [g.id, num(g.h, 2.5)])), gelesen: {}, warn: [], text: "Trag die Werte aus dem Schnitt ein.", form: d.form, neig: d.neig, knie: d.knie, oben: S.oben }; },
  zu() { if (this.laeuft) this.laeuft.abort(); this.w = null; this.src = ""; Erkennung.bild.delete("schnitt"); const b = $("schnitt"); b.hidden = true; b.innerHTML = ""; },
  zeigen() {
    const w = this.w, b = $("schnitt"), nl = k => w.ki ? (w.gelesen[k] ? "im Schnitt gelesen" : "nicht gelesen, bitte prüfen") : ""; b.hidden = false;
    b.innerHTML = `<p><b>Schnitt: Höhen und Dach.</b> ${esc(w.text)}</p>${w.warn.map(t => `<p class="hinweis">${esc(t)}</p>`).join("")}<div class="zwei"><img src="${this.src}" alt="Geladener Schnitt" style="width:100%;max-height:420px;object-fit:contain;background:#fff;border-radius:8px"><div class="grid" style="align-content:start">`
      + [...S.geschosse].reverse().map(g => FELD("sh_" + g.id, `Lichte Höhe ${esc(g.name)}`, INP("sh_" + g.id, w.h[g.id], "0.01").replace("<input", `<input data-h="${g.id}"`), ["m", nl(g.id)].filter(Boolean).join("; "))).join("")
      + FELD("sd_form", "Dachform", SEL("sd_form", Object.entries(DACH), w.form), nl("form")) + (w.form === "flach" ? "" : FELD("sd_neig", "Dachneigung", INP("sd_neig", w.neig, "1"), ["Grad", nl("neig")].filter(Boolean).join("; ")) + FELD("sd_knie", "Kniestock", INP("sd_knie", w.knie, "0.05"), ["m", nl("knie")].filter(Boolean).join("; ")))
      + FELD("sd_oben", "Nach oben", SEL("sd_oben", Object.entries(OBEN).map(([k, v]) => [k, v[0]]), w.oben), nl("oben")) + `</div></div><div class="leiste"><button type="button" class="prim" id="b_sok">Geprüft, übernehmen</button><button type="button" id="b_sweg">Verwerfen</button></div>`;
  },
  async senden() {
    const b = $("schnitt"); if (this.laeuft || !this.w) return; this.laeuft = new AbortController(); const t0 = Date.now();
    b.innerHTML = `<p><b>Der Schnitt wird gelesen …</b><br><span class="muted">Das kann ein bis zwei Minuten dauern.</span></p><div class="leiste"><button type="button" id="b_sstop">Abbrechen</button></div>`;
    const uhr = setInterval(() => { const s = b.querySelector("b"); if (s) s.textContent = `Der Schnitt wird gelesen … ${Math.round((Date.now() - t0) / 1000)} s`; }, 1000), ende = setTimeout(() => this.laeuft && this.laeuft.abort(), 180000);
    try {
      const marke = await Erkennung.start(), j = await Erkennung.jpeg({ id: "schnitt" });
      const a = await fetch("erkennen.php", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ marke, einwilligung: true, art: "schnitt", breite: j.w, hoehe: j.h, bild: j.b }), signal: this.laeuft.signal }).then(x => x.json());
      if (!a.ok) throw { text: a.text }; if (this.w) { this.auswerten(a.plan); document.dispatchEvent(new CustomEvent("erkennung-fertig", { detail: { art: "schnitt" } })); }
    } catch (e) { if (this.w) this.w.text = (e && e.name === "AbortError" ? "Abgebrochen. " : String(e && e.text || "Der Server ist gerade nicht erreichbar.").replace(/ ?Du kannst die Räume von Hand zeichnen\.| oder zeichne die Räume von Hand/g, "") + " ") + "Trag die Werte selbst ein."; }
    finally { clearInterval(uhr); clearTimeout(ende); this.laeuft = null; if (this.w) this.zeigen(); }
  },
  auswerten(p) {
    const w = this.w; if (!p.ist_schnitt) throw { text: "Auf dem Bild wurde kein Schnitt gefunden." }; w.ki = true; w.text = "Die Werte sind automatisch gelesen. Vergleiche sie mit dem Bild und ändere, was nicht stimmt.";
    const art = n => /kell|unterg|\bkg\b|\bug\b/i.test(n) ? "K" : /erdg|\beg\b|parterre/i.test(n) ? "E" : /dach|\bdg\b|spitz/i.test(n) ? "D" : /oberg|\bog\b|stock/i.test(n) ? "O" : "", mitte = l => { l = [...l].sort((a, b) => a - b); return l[l.length >> 1]; };
    const mk = (p.masse || []).filter(m => m.meter > 0.3 && m.meter < 60).map(m => Math.hypot(m.x1 - m.x0, m.y1 - m.y0) / m.meter).filter(v => v > 3), k = mk.length ? mitte(mk) : 0;
    const G0 = (p.geschosse || []).map(g => ({ ...g, a: art(g.name || ""), lh: g.hoehe_m > 1.5 && g.hoehe_m < 7 ? g.hoehe_m : k && g.y_boden > g.y_decke ? r2((g.y_boden - g.y_decke) / k) : null, roh: !(g.hoehe_m > 1.5) })), frei = new Set(G0);
    const paare = []; for (const g of S.geschosse) { const a = art(g.name), t = a && [...frei].find(x => x.a === a && S.geschosse.filter(y => art(y.name) === a).length === 1); if (t) { frei.delete(t); paare.push([g, t]); } }
    if (!paare.length) S.geschosse.forEach((g, i) => G0[i] && (frei.delete(G0[i]), paare.push([g, G0[i]])));   // ohne passende Namen von unten nach oben
    for (const [g, t] of paare) if (t.lh > 1.5 && t.lh < 7) { w.h[g.id] = r2(t.lh); w.gelesen[g.id] = true; }
    if (paare.some(([, t]) => t.roh && t.lh)) w.warn.push("Nicht jede Höhe steht als Zahl im Schnitt. Diese Höhen sind aus dem Bild gemessen und ungenauer.");
    if (frei.size) w.warn.push(`Im Schnitt gibt es Geschosse, die hier noch fehlen: ${[...frei].map(t => t.name || "ohne Namen").join(", ")}. Lege sie an, wenn sie beheizt sind, und lade ihren Grundriss.`);
    const d = p.dach || {}, li = (d.linie || []).filter(q => Number.isFinite(q.x) && Number.isFinite(q.y)); let mess = null, lang = 0;
    for (let i = 1; i < li.length; i++) { const dx = Math.abs(li[i].x - li[i - 1].x), dy = Math.abs(li[i].y - li[i - 1].y), l = Math.hypot(dx, dy), g = Math.atan2(dy, dx) * 180 / Math.PI; if (g > 3 && g < 75 && l > lang) { lang = l; mess = g; } }
    if (DACH[d.form]) { w.form = d.form; w.gelesen.form = true; }
    const n = d.neigung_grad > 2 && d.neigung_grad < 75 ? d.neigung_grad : mess; if (n) { w.neig = Math.round(n); w.gelesen.neig = true; }
    if (d.neigung_grad > 2 && mess && Math.abs(d.neigung_grad - mess) > 6) w.warn.push(`Die Neigung im Plan (${fmt(d.neigung_grad)}°) passt nicht zur gezeichneten Linie (${fmt(mess)}°). Bitte prüfen.`);
    if (d.kniestock_m != null && d.kniestock_m >= 0 && d.kniestock_m < 3) { w.knie = r2(d.kniestock_m); w.gelesen.knie = true; }
    if (w.form === "flach") { w.oben = "flach"; w.gelesen.oben = true; } else if (d.ausgebaut != null) { w.oben = d.ausgebaut ? "schraege" : "dachraum"; w.gelesen.oben = true; } else if (w.oben === "flach") w.oben = "dachraum";
    if (p.hinweise) w.warn.push(String(p.hinweise).slice(0, 300));
  },
  uebernehmen() {
    const w = this.w; if (!w) return; for (const g of S.geschosse) if (w.h[g.id]) g.h = Math.max(1.8, Math.min(7, w.h[g.id]));
    S.dach = { ...S.dach, form: w.form, neig: w.neig, knie: w.knie }; S.oben = w.oben; this.zu(); hausAufbauen(); ortLaden(); alles(); hinweisKurz("Höhen und Dach übernommen.");
  },
};
