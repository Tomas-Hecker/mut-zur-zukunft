"""Rechtsprüfung 28.11.2026 (Abschnitt 10) im Sanierungsrechner:
1. keine doppelte Gutschrift: A = min(gleich, S, Deckel), negatives A ist die Gutschrift
2. Erhaltung: in der Reform 15 % der Raten für Wärmepumpe und Heizkörper nicht umlegbar (§ 559 Abs. 2, § 559e Abs. 2)
3. Ablösen mit dem ursprünglichen Betrag (1/50, 1/40), nicht mit dem Hauswert"""
p = 'steuerrechner/index.html'; s = open(p, encoding='utf-8').read()
if 'ErhReform' in s: raise SystemExit('schon eingespielt')
R = [
 ("DeckelAb: 2027, DeckelJahre: 8,", "DeckelAb: 2027, DeckelJahre: 8, ErhReform: 0.15, ErhAbl: 0.3,"),
 ("abl = v.abl ? ablJ * Math.pow(1 + w, t) : 0;", "abl = v.abl ? ablJ : 0;   // ursprünglicher Betrag, in heutigem Geld gleich"),
 ("const spart = w0R - (km + eT + bkR(bk1)), vOhne = -tT - tH - abl + (c0 - cS) * fG + q * (ue0 - ue1);\n    basis.push({ t, q, tT, tH, eT, w0R, abl, spart, vOhne });",
  "const spart = w0R - (km + eT + bkR(bk1)), vOhne = -tT - tH - abl + (c0 - cS) * fG + q * (ue0 - ue1);\n    const vTeil = vOhne + SAN.ErhReform * (tT + tH) + SAN.ErhAbl * abl;   // Erhaltung: 15 % der Raten und 30 % beim Ablösen wären ohnehin angefallen (§ 559e, § 559c)\n    basis.push({ t, q, tT, tH, eT, w0R, abl, spart, vOhne, vTeil });"),
 ("const gut = Math.max(0, -S), gleich = (mw(\"spart\") - mw(\"vOhne\")) / 2;", "const gleich = (mw(\"spart\") - mw(\"vTeil\")) / 2;"),
 ("const U = Math.min(gleich, Math.max(0, S), deckel);", "const A0 = Math.min(gleich, S, deckel), U = Math.max(0, A0), gut = Math.max(0, -A0);"),
 ("(dann darf die Miete um ein Fünfzigstel, bei Fenstern ein Vierzigstel des Betrags im Jahr steigen)", "(jedes Jahr ein Fünfzigstel, bei Fenstern ein Vierzigstel des ursprünglichen Betrags ohne 30 % für Erhaltung; es zählt bei der Aufteilung mit)"),
  ("(${sPlus(r.S)} im Jahr); ist er negativ, schreibt der Vermieter ihn gut${", "(${sPlus(r.S)} im Jahr); 15 % der Raten und 30 % beim Ablösen zählen als Erhaltung, die ohnehin angefallen wäre; fehlt dem Mieter etwas, schreibt der Vermieter es gut${"),
 ('<span class="hint">was ohnehin fällig war, darf nicht auf die Miete</span>', '<span class="hint">heutiges Recht: was ohnehin fällig war, darf nicht auf die Miete; 0 % heißt: der höchste erlaubte Aufschlag; in der Reform pauschal 15 % der Raten und 30 % beim Ablösen</span>'),
  ("vR: umlR - gut + b.vOhne, abl: b.abl };", "vR: umlR - gut + b.vTeil, abl: b.abl };   // die Erhaltung hätte er bei der alten Heizung auch bezahlt"),
  ("Von der Ersparnis, die danach übrig bleibt, darf der Vermieter 30 Jahre lang die Hälfte aufschlagen, die Warmmiete steigt also nicht, solange der Staat seinen Anteil hält.",
   "Nach dem Umbau auf die Wärmepumpe schlägt der Vermieter einen festen Betrag auf die Miete, so hoch, dass er und der Mieter im Schnitt der ersten 20 Jahre gleich viel gewinnen, höchstens die Ersparnis des Mieters bei der Umstellung; gewinnt er schon ohne Aufschlag mehr, schreibt er ihm die Hälfte des Unterschieds gut. Der Aufschlag steigt höchstens wie die Verbraucherpreise und läuft, solange die zinslosen Kredite laufen, höchstens 50 Jahre; alle 20 Jahre wird er nach derselben Regel neu berechnet."),
  ('r1.umlR > 0 ? `Aufschlag bleibt gleich, solange die zinslosen Kredite laufen${r.Hn > 0 ? " (bis Jahr " + SAN.LaufH + ")" : r.Tn > 0 ? " (bis Jahr " + r.LT + ")" : ""}` : "kein Aufschlag")',
   '(r1.umlR > 0 || r1.gut > 0) ? `${r1.umlR > 0 ? "Aufschlag" : "Gutschrift"} wird nach derselben Regel für die nächsten 20 Jahre neu berechnet, solange die zinslosen Kredite laufen${r.Hn > 0 ? " (bis Jahr " + SAN.LaufH + ")" : r.Tn > 0 ? " (bis Jahr " + r.LT + ")" : ""}` : "kein Aufschlag")'),
  ("Nach dem Umbau auf die Wärmepumpe schlägt der Vermieter einen festen Betrag auf die Miete,", "Nach dem Umbau, ob Wärmepumpe, Dämmung oder beides, schlägt der Vermieter einen festen Betrag auf die Miete,"),
]
for a, b in R:
    assert s.count(a) == 1, a[:60]
    s = s.replace(a, b)
open(p, 'w', encoding='utf-8').write(s); print('ok')
