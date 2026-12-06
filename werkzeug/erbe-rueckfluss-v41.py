#!/usr/bin/env python3
"""Buch 06.12.2026: Rückfluss beim Erbe aus dem Ausweichen an der obersten Stufe (ErbRueck, Anhang C10/C14).
Zeile 0,5 aus rechenmodell-mikrosim/erbe-rueckfluss-ausweichen-2026-12-05/rueckfluss-zeile.json, in allen drei Fällen wie im Buch.
Läuft nach dienstwagen-v41.py. Freigabe Tomas 06.12.2026 15:30 Berlin."""
import json, sys
P = 'steuerrechner/index.html'
s = open(P, encoding='utf-8').read()
if 'RF_PFAD' in s:
    print('schon drin'); sys.exit()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:80], s.count(a)); s = s.replace(a, b)
d = json.load(open('/mnt/project-files/rechenmodell-mikrosim/erbe-rueckfluss-ausweichen-2026-12-05/rueckfluss-zeile.json'))['0.5']
rf = {y: round(v, 4) for y, v in d.items() if 2028 <= int(y) <= 2110}
rep('function verkehrJ(k) {',
    '// Buch 06.12.2026: Rückfluss beim Erbe aus dem Geld, das die Ausweichenden an Stufe 4 angelegt lassen (ErbRueck 50 %, Anhang C14), Mrd. € im Jahr\n'
    'const RF_PFAD = ' + json.dumps(rf, separators=(',', ':')) + ';\n'
    'function rfJ(k) { const j = Math.min(2110, Math.max(2028, A.Prognose.ReformStart - 1 + k)); return RF_PFAD[j] ?? 0; }\n'
    'function verkehrJ(k) {')
rep('+ ketteJ(y) + fhJ(y) + dwJ(y);', '+ ketteJ(y) + fhJ(y) + dwJ(y) + rfJ(y);')
for a, b, n in [
 ('im zuversichtlichen Fall 2055 und im mittleren Fall 2092 schuldenfrei', 'im zuversichtlichen Fall 2055 und im mittleren Fall 2084 schuldenfrei', 1),
 ('rund 8,4 Punkte', 'rund 8,2 Punkte', 2),
 ('schuldenfrei wird der Staat dann 2091 (Anhang C9)', 'schuldenfrei wird der Staat dann 2082 (Anhang C9)', 1),
 ('bis 2035 auf rund 283 Mrd. € und ist 2046 getilgt', 'bis 2035 auf rund 281 Mrd. € und ist 2046 getilgt', 1),
]:
    rep(a, b, n)
# Zeile ErbRueck wie im Buch-Anhang C10, nach AuswStart
row = ('["ErbRueck","Rückfluss beim Erbe aus dem Ausweichen an der obersten Stufe: Anteil, der angelegt bleibt","Schätzung","50 %",'
       '"Wer über 5.000 € im Monat weniger ausgibt, lässt das Geld angelegt, bei 75 % rund 178 Mrd. € im ersten Jahr. Gerechnet ist, dass die Hälfte davon bis zum Lebensende angelegt bleibt (Spanne 25 bis 75 %, gerechnet in allen drei Fällen mit 50 %), mit 2 % Rendite über der Inflation und 2,5 % Sterberate im Jahr. Die Erben geben ein Dreißigstel im Jahr aus, darauf fallen im Mittel 60 % Steuer an. So kommen 2035 rund 0,9, 2050 rund 9,4 und 2070 rund 31,6 Mrd. € im Jahr zurück, in der eigenen Mikrosimulation. Nicht gerechnet ist, dass Erben wieder ausweichen und dass Sparer noch zu Lebzeiten ausgeben.",'
       '[],[["Anhang C14","Was Ausweichen kosten kann","https://tomas-hecker.github.io/mut-zur-zukunft/buch/stelle.html#anh-C14"]],1,"",""],')
i = s.index('["AuswStart",'); j = s.index('["ErgAn",', i)
s = s[:j] + row + s[j:]
open(P, 'w', encoding='utf-8').write(s); print('ok')
