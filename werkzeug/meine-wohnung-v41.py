"""Tomas 28.11.2026: freiwilliges Feld „Meine Wohnung, m²“; die Mieterwerte gelten dann für diese Wohnung, die Rechnung fürs Haus bleibt gleich"""
p = 'steuerrechner/index.html'; s = open(p, encoding='utf-8').read()
if 's_meine' in s: raise SystemExit('schon eingespielt')
R = [
 ('<div class="field"><label for="s_fl">Wohnfläche aller Wohnungen, m²</label><input id="s_fl" type="number" min="20" step="10"></div>',
  '<div class="field"><label for="s_fl">Wohnfläche aller Wohnungen, m²</label><input id="s_fl" type="number" min="20" step="10"></div>\n'
  '          <div class="field"><label for="s_meine">Meine Wohnung, m²</label><input id="s_meine" type="number" min="10" step="1" placeholder="Durchschnitt"><span class="hint">freiwillig: dann gelten die Werte für Mieter für deine Wohnung</span></div>'),
 ('  const qm = Math.round(r.fl / N), r1 = r.rows[0]',
  '  const meine = parseFloat($("s_meine").value), eigen = N > 1 && isFinite(meine) && meine >= 10 && meine < r.fl;\n'
  '  const qm = eigen ? Math.round(meine) : Math.round(r.fl / N), r1 = r.rows[0]'),
 ('const v = sanLese(), r = sanRechne(v), N = r.n, M = 12 * N, J = SAN.Jahre;',
  'const v = sanLese(), r = sanRechne(v), N = r.n, J = SAN.Jahre;'),
 ('  const mean = k => r.sum(k) / J;\n',
  '  const M = eigen ? 12 * r.fl / meine : 12 * N;   // Mieterwerte je Wohnung: Anteil nach Fläche, wie bei Kaltmiete und Heizkosten\n  const mean = k => r.sum(k) / J;\n'),
 ('  const id = (e.target.id || "").replace(/^s_/, "");\n',
  '  const id = (e.target.id || "").replace(/^s_/, "");\n  if (id === "meine") { updateSan(); return; }   // eigene Wohnung ändert nur die Sicht des Mieters\n'),
]
for a, b in R:
    assert s.count(a) == 1, a[:60]
    s = s.replace(a, b)
open(p, 'w', encoding='utf-8').write(s); print('ok')
