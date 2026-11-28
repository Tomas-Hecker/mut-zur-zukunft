"""Tomas 28.11.2026: Betrag im Mietshaus alle 20 Jahre nach derselben Regel neu berechnet (Wortlaut der Rechtsprüfung)"""
p = 'steuerrechner/index.html'; s = open(p, encoding='utf-8').read()
if 'Aufschlag und Gutschrift steigen wie die Rate' in s: raise SystemExit('schon eingespielt')
R = [("Der Aufschlag steigt höchstens wie die Verbraucherpreise und läuft, solange die zinslosen Kredite laufen, höchstens 50 Jahre; alle 20 Jahre wird er nach derselben Regel neu berechnet.",
      "Aufschlag und Gutschrift steigen wie die Rate um 2 % im Jahr, höchstens wie die Verbraucherpreise, laufen, solange die zinslosen Kredite laufen, höchstens 50 Jahre, und werden alle 20 Jahre nach derselben Regel neu berechnet."),
     ("; der Aufschlag endet mit der Tilgung`", "; der Betrag wird alle 20 Jahre nach derselben Regel neu berechnet und endet mit der Tilgung`")]
for a, b in R:
    assert s.count(a) == 1, a[:60]
    s = s.replace(a, b)
open(p, 'w', encoding='utf-8').write(s); print('ok')
