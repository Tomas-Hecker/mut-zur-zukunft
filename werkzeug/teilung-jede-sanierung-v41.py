"""Tomas 28.11.2026: Teilung bei jeder Sanierung im Mietshaus; Texte der Rechtsprüfung (Änderungen 8 n bis q)"""
p = 'steuerrechner/index.html'; s = open(p, encoding='utf-8').read()
if 'beim Umbau und bei jeder Neuberechnung' in s: raise SystemExit('schon eingespielt')
# q) EnAn: Text aus dem Buch-Anhang mit h)
a = s.index('Vermieter legen die ganze Tilgung der Technik auf die Miete um'); b = s.index('Die Größe bestätigt ein Energieberater', a)
s = s[:a] + ('Im vermieteten Haus bekommen Heizkörper, Rohre und Einbau beim Umstieg auf eine Wärmepumpe statt des Anteils einen zinslosen Kredit über 50 Jahre. '
  'Nach dem Umbau, ob Wärmepumpe, Dämmung oder beides, schlägt der Vermieter einen festen Betrag auf die Miete, so hoch, dass er und der Mieter im Schnitt der ersten 20 Jahre gleich viel gewinnen, '
  'verglichen mit dem Haus, wie es mit der Reform ohne den Umbau bliebe; eingerechnet sind die Tilgung der zinslosen Kredite und was er ablöst, beides ohne den Teil für die Erhaltung, '
  'sein Anteil am CO₂-Preis und der Teil über dem Heizkostendeckel, den er nicht mehr trägt. Höchstens schlägt er auf, was der Mieter beim Umbau an Heizkosten spart, die Warmmiete steigt also nie; '
  'was zur gleichen Warmmiete fehlt, schreibt er gut. Aufschlag und Gutschrift steigen wie die Rate um 2 % im Jahr, höchstens wie die Verbraucherpreise, laufen, solange die zinslosen Kredite laufen, '
  'mit Dämmung 50 Jahre und mit neuen Fenstern mindestens 40, höchstens 50 Jahre, und werden alle 20 Jahre nach derselben Regel neu berechnet. '
  'Löst der Vermieter den Anteil für Dämmung oder Fenster ab, zählt das mit, höchstens der ursprüngliche Betrag, Dämmung verteilt auf 50 Jahre, Fenster auf 40; '
  'bis dahin zählt das Geld des Staats bei der Vergleichsmiete als Fremdmittel (§ 558 Abs. 5 BGB), danach zählt der Umbau dort nicht, solange der Aufschlag läuft. Alle zinslosen Kredite haben eine Rate, die jedes Jahr um 2 % steigt (Anhang B19). ') + s[b:]
R = [
 # q) FHGebKurz wie i)
 ("Bei Mietwohnungen legt der Vermieter die ganze Tilgung der Technik um, die Umlage endet mit ihr, und von der Ersparnis, die danach übrig bleibt, darf er die Hälfte aufschlagen; für die Bauteile steigt die Miete sonst nicht, solange der Staat seinen Anteil hält.",
  "Bei Mietwohnungen schlägt der Vermieter nach dem Umbau einen festen Betrag auf, so dass er und der Mieter gleich viel gewinnen, und die Warmmiete steigt nie (Anhang B19)."),
 # p)
 ("höchstens die Ersparnis der Mieter bei der Umstellung (", "höchstens die Ersparnis der Mieter beim Umbau ("),
]
for x, y in R:
    assert s.count(x) == 1, x[:60]
    s = s.replace(x, y)
n = s.count('inmal bei der Umstellung')
s = s.replace('Verglichen wird einmal bei der Umstellung', 'Verglichen wird beim Umbau und bei jeder Neuberechnung').replace('verglichen einmal bei der Umstellung ${r.jahr}', 'verglichen beim Umbau ${r.jahr} und bei jeder Neuberechnung').replace('// Vergleich einmal bei der Umstellung', '// Vergleich beim Umbau und bei jeder Neuberechnung')
assert 'inmal bei der Umstellung' not in s, n
# o) Ende des Betrags: spätestes von Kreditende, Jahr 50 mit Dämmung, Jahr 40 mit Fenstern, höchstens 50
x = 'r.Tn + r.Hn > 0 ? `Die zinslosen Kredite laufen weiter, ${r.Tn > 0 ? "für die Wärmepumpe bis Jahr " + r.LT : ""}${r.Tn > 0 && r.Hn > 0 ? ", " : ""}${r.Hn > 0 ? "für Heizkörper und Rohre bis Jahr " + SAN.LaufH : ""}; der Betrag wird alle 20 Jahre nach derselben Regel neu berechnet und endet mit der Tilgung` : "–"'
y = '(r1.umlR > 0 || r1.gut > 0) ? `${r.Tn + r.Hn > 0 ? `Die zinslosen Kredite laufen weiter, ${r.Tn > 0 ? "für die Wärmepumpe bis Jahr " + r.LT : ""}${r.Tn > 0 && r.Hn > 0 ? ", " : ""}${r.Hn > 0 ? "für Heizkörper und Rohre bis Jahr " + SAN.LaufH : ""}; d` : "D"}er Betrag läuft bis Jahr ${r.ende} und wird alle 20 Jahre nach derselben Regel neu berechnet` : "–"'
assert s.count(x) == 1; s = s.replace(x, y)
x = 'solange die zinslosen Kredite laufen${r.Hn > 0 ? " (bis Jahr " + SAN.LaufH + ")" : r.Tn > 0 ? " (bis Jahr " + r.LT + ")" : ""}`'
y = 'bis Jahr ${r.ende}`'
assert s.count(x) == 1; s = s.replace(x, y)
x = 'wird nach derselben Regel für die nächsten 20 Jahre neu berechnet, bis Jahr ${r.ende}`'
y = 'wird nach derselben Regel neu berechnet und läuft bis Jahr ${r.ende}`'
assert s.count(x) == 1; s = s.replace(x, y)
x = '    jahr, S, U, gleich, q0, ue0, mE0, bk0, bk1, bkR,'
y = '    jahr, S, U, gleich, q0, ue0, mE0, bk0, bk1, bkR, ende: Math.min(SAN.LaufH, Math.max(Tn > 0 ? LT : 0, Hn > 0 ? SAN.LaufH : 0, bau > 0 ? SAN.LaufB : 0, fen > 0 ? SAN.LaufF : 0)),'
assert s.count(x) == 1; s = s.replace(x, y)
open(p, 'w', encoding='utf-8').write(s); print('ok', n)
