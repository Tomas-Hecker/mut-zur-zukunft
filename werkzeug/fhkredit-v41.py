#!/usr/bin/env python3
"""Buch 28.11.2026 19:40 UTC: Förderprogramme für Firmen als Kredit statt Zuschuss (Zeile FHKredit, Anhang C10),
1,85 Mrd. € im Jahr ab 2031 nach Abzug des Ausfalls beim Nachrang, 2029 ein Drittel, 2030 zwei Drittel.
Pfad 'mittel' aus rechenmodell-mikrosim/foerderkredit-firmen-2026-11-28/fhkredit-zeile.json, wie im Buch für alle drei Fälle.
Läuft nach kette-final-v41.py."""
import json, sys
P = 'steuerrechner/index.html'
s = open(P, encoding='utf-8').read()
if 'FH_PFAD' in s:
    print('schon drin'); sys.exit()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:80], s.count(a)); s = s.replace(a, b)
d = json.load(open('/mnt/project-files/rechenmodell-mikrosim/foerderkredit-firmen-2026-11-28/fhkredit-zeile.json'))['mittel']
fh = {y: round(v, 4) for y, v in d.items() if int(y) <= 2110}
rep('function verkehrJ(k) {',
    '// Buch 28.11.2026 19:40: Förderprogramme für Firmen als Kredit statt Zuschuss (FHKredit, Anhang C10)\n'
    'const FH_PFAD = ' + json.dumps(fh, separators=(',', ':')) + ';\n'
    'function fhJ(k) { const j = A.Prognose.ReformStart - 1 + k; return FH_PFAD[j] ?? FH_PFAD[Math.min(2110, Math.max(2028, j))]; }\n'
    'function verkehrJ(k) {')
rep('+ verkehrJ(y) + erdJ(y) + eautoJ(y) + ketteJ(y);', '+ verkehrJ(y) + erdJ(y) + eautoJ(y) + ketteJ(y) + fhJ(y);')
# Texte nach saldo-verlauf-v41.json und Satzdatei 19:40 UTC (2029 -69,0, 2030 -57,5, 2070 24,5 Mrd. €; Hälfte ab 2038; schuldenfrei 2100; vorsichtig 9,111)
for a, b, n in [
 ('im zweiten rund 70 Mrd.', 'im zweiten rund 69 Mrd.', 3),
 ('im dritten rund 59 Mrd.', 'im dritten rund 58 Mrd.', 2),
 ('2070 rund 23 Mrd. € (VhAn)', '2070 rund 24 Mrd. € (VhAn)', 1),
 ('2070 von rund 23 Mrd. € (VhAn)', '2070 von rund 24 Mrd. € (VhAn)', 1),
 ('im zuversichtlichen Fall ab 2033, im mittleren Fall ab 2039.', 'im zuversichtlichen Fall ab 2033, im mittleren Fall ab 2038.', 1),
 ('rund 9,2 Punkte', 'rund 9,1 Punkte', 2),
 ('im zuversichtlichen Fall 2056 und im mittleren Fall 2101', 'im zuversichtlichen Fall 2056 und im mittleren Fall 2100', 1),
 ('Den Kredit der Übergangsphase, höchstens rund 391 Mrd. €, tilgen die folgenden Überschüsse bis 2057 (Blatt Kredit, die Reform allein). Im mittleren Fall des Buchs hat der ganze Staat ab 2039 einen Überschuss. Die Hälfte geht dann an alle zurück, der Rest tilgt den Kredit mit, auch aus dem Wachstum; so ist er schon 2048 getilgt (Kapitel 6).',
  'Mit dem Saldo der Reform allein wüchse der Kredit für den Übergang in der Arbeitsmappe auf höchstens rund 332 Mrd. € und wäre 2051 getilgt (Blatt Kredit). Im Buch hilft 2028 und 2029 ein Zuschlag für den Start auf die Ausgabensteuer, er bringt rund 33 und 24 Mrd. €, darin je 2,5 Mrd. € für den Zuschuss für Forschung in Firmen, und der Überschuss des übrigen Staates deckt zuerst einen Teil der Lücke und die Zinsen. So wächst der Kredit im mittleren Fall bis 2036 auf rund 324 Mrd. € und ist 2049 getilgt; die Hälfte des Überschusses geht ab 2038 an alle zurück, sobald der Kredit dabei nicht mehr wächst (Kapitel 6).', 1),
]:
    rep(a, b, n)
# Zeile im Register der Werte wie im Buch-Anhang (ann-FHKredit)
B = 'https://tomas-hecker.github.io/mut-zur-zukunft/buch/stelle.html#'
zeile = ["FHKredit", "Förderprogramme für Firmen als Kredit statt Zuschuss", "Schätzung", "1,85 Mrd. €",
 "Wärmenetze (Bau 80 % von 1,9 Mrd. €) 0,8, Effizienz in Betrieben (0,9 Mrd. €) 0,5, Wasserstoff (Anlagen 50 % von 2,9 Mrd. €) 0,3, E-Busse, Nutzfahrzeuge und kommunale Einrichtungen 0,2 und § 35c EStG 0,15 Mrd. €, abzüglich 0,15 Mrd. € erwartetem Ausfall beim Nachrangdarlehen für Stadtwerke; im Buch gerundet rund 1,8 Mrd. €, vorsichtig 1,0, zuversichtlich 2,55. Mit der Regel zur Lücke kostet die Förderung je Programm 30 bis 70 % weniger, bei Wasserstoff 10 bis 35 %. Ab 2029 in den Schritten der übrigen Kürzungen (2029 ein Drittel, 2030 zwei Drittel, ab 2031 ganz), danach real gleich; die Ersparnis geht in die Tilgung. Nicht doppelt gezählt mit der Kürzung bei den Gebäuden. Die neuen Kredite zum Zins des Bundes, rund 9 Mrd. € im Jahr, sind eine Forderung des Staates ohne Zinsverzicht; eigene Schätzung nach den Ansätzen 2027.",
 [["heute im bundestag 646/2026: Klima- und Transformationsfonds, Entwurf 2027", "https://www.bundestag.de/presse/hib/kurzmeldungen-1205230"],
  ["Wissenschaftliche Dienste, WD 4-3000-043/26", "https://www.bundestag.de/resource/blob/1201078/WD-4-043-26.pdf"],
  ["ZfK: Wärmenetzförderung BEW 2027", "https://www.zfk.de/politik/deutschland/waermenetz-foerderung-bew-2027-spuerbar-aufstocken"]],
 [["Kap. 5", "Was wird aus den Förderprogrammen von heute?", B + "was-wird-aus-den-foerderprogrammen-von-heute"],
  ["Anhang B20", "Förderung: Kredit oder Zuschuss", B + "anh-B20"]], 1, "", ""]
rep('["FHEnVerk",', json.dumps(zeile, ensure_ascii=False, separators=(',', ':')) + ',["FHEnVerk",')
open(P, 'w', encoding='utf-8').write(s); print('ok')
