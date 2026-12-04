#!/usr/bin/env python3
"""Buch 02.12.2026 19:00 UTC: Dienstwagen in fünf Jahren abbauen (Zeile DienstwE neu, Anhang C10).
Pfad aus rechenmodell-mikrosim/dienstwagen-spitzensatz-2026-12-02/dienstwagen-zeile.json; ersetzt die bisherigen 2 Mrd. € (A.DienstwE).
Läuft nach fhkredit-v41.py."""
import json, sys
P = 'steuerrechner/index.html'
s = open(P, encoding='utf-8').read()
if 'DW_PFAD' in s:
    print('schon drin'); sys.exit()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:80], s.count(a)); s = s.replace(a, b)
d = json.load(open('/mnt/project-files/rechenmodell-mikrosim/dienstwagen-spitzensatz-2026-12-02/dienstwagen-zeile.json'))
dw = {sz: {y: round(v, 4) for y, v in d[sz].items() if 2028 <= int(y) <= 2110} for sz in ('vorsichtig', 'mittel', 'zuversichtlich')}
rep('function verkehrJ(k) {',
    '// Buch 02.12.2026: Dienstwagen in fünf Jahren abbauen (DienstwE neu, Anhang C10), Mehreinnahmen statt der bisherigen 2 Mrd. €\n'
    'const DW_PFAD = ' + json.dumps(dw, separators=(',', ':')) + ';\n'
    'function dwJ(k, sz = "mittel") { const p = DW_PFAD[sz] || DW_PFAD.mittel, j = Math.min(2110, Math.max(2028, A.Prognose.ReformStart - 1 + k)); return (p[j] ?? p[2070]) - A.DienstwE; }\n'
    'function verkehrJ(k) {')
rep('+ ketteJ(y) + fhJ(y);', '+ ketteJ(y) + fhJ(y) + dwJ(y);')
# Texte nach saldo-verlauf-v41.json 02.12. 18:32 UTC und Satzdatei 02.12. (2029 -67,7, 2030 -55,7, ab 2036 Überschuss, 2070 36,9 Mrd. €;
# Kredit 283 Mrd. € 2035, getilgt 2046, Hälfte ab 2037, schuldenfrei 2092, zuversichtlich 2055, vorsichtig 8,4 Punkte und 2091)
for a, b, n in [
 ('fehlen im ersten Jahr rund 61 Mrd.', 'fehlen im ersten Jahr rund 60 Mrd.', 4),
 ('im zweiten rund 69 Mrd.', 'im zweiten rund 68 Mrd.', 3),
 ('im dritten rund 58 Mrd.', 'im dritten rund 56 Mrd.', 2),
 ('ab 2039 bleibt ein Überschuss', 'ab 2036 bleibt ein Überschuss', 4),
 ('2070 rund 24 Mrd. € (VhAn)', '2070 rund 37 Mrd. € (VhAn)', 1),
 ('2070 von rund 24 Mrd. € (VhAn)', '2070 von rund 37 Mrd. € (VhAn)', 1),
 ('im zuversichtlichen Fall ab 2033, im mittleren Fall ab 2038.', 'im zuversichtlichen Fall ab 2033, im mittleren Fall ab 2037.', 1),
 ('rund 9,1 Punkte', 'rund 8,4 Punkte', 2),
 ('im zuversichtlichen Fall 2056 und im mittleren Fall 2100', 'im zuversichtlichen Fall 2055 und im mittleren Fall 2092', 1),
 ('schuldenfrei wird der Staat dann 2092 (Anhang C9)', 'schuldenfrei wird der Staat dann 2091 (Anhang C9)', 1),
 ('So wächst der Kredit im mittleren Fall bis 2036 auf rund 324 Mrd. € und ist 2049 getilgt; die Hälfte des Überschusses geht ab 2038 an alle zurück',
  'So wächst der Kredit im mittleren Fall bis 2035 auf rund 283 Mrd. € und ist 2046 getilgt; die Hälfte des Überschusses geht ab 2037 an alle zurück', 1),
 # Zeile DienstwE wie im Buch-Anhang
 ('["DienstwE","Dienstwagen: private Nutzung an der Quelle besteuert","Schätzung","2 Mrd. €","Private Nutzung der Dienstwagen wird an der Quelle besteuert: bei Verbrennern 2 % des Listenpreises im Monat statt heute 1 %, bei Elektroautos wie heute. Grobe Schätzung.",[["§ 6 Abs. 1 Nr. 4 EStG","https://www.gesetze-im-internet.de/estg/__6.html"]],[["Anhang C2","Die Gesamtrechnung","https://tomas-hecker.github.io/mut-zur-zukunft/buch/stelle.html#anh-C2"],["Anhang B1","Was die Bausteine kosten und einbringen","https://tomas-hecker.github.io/mut-zur-zukunft/buch/stelle.html#anh-B1"]]',
  '["DienstwE","Dienstwagen: private Nutzung mit ihrem echten Wert","Schätzung","2,5 Mrd. € (2028) bis 14,4 Mrd. € (ab 2040)","Satz für die private Nutzung im Monat, in % des Listenpreises: Verbrenner und Plug-in-Hybride 2027 1,2 %, dann jedes Jahr 0,2 Punkte mehr, ab 2031 2 % (heute 1 %, Hybride 0,5 %); Elektroautos bis 2030 0,25 % wie heute, 2031 0,6 %, 2032 0,95 %, 2033 1,3 %, 2034 1,65 %, ab 2035 2 %. Kostendeckel und Fahrtenbuch bleiben, der Zuschlag für den Weg zur Arbeit (0,03 % je km) wird nie erhöht. Mehreinnahmen nach der eigenen Mikrosimulation vom 2.12.2026, mittlerer Fall, Mrd. € im Jahr: 2028 2,5; 2031 5,3 (Spanne 3,5 bis 6,5); 2035 12,2; ab 2040 14,4; bis 2035 zusammen rund 35 bis 65. Die Rechenkette rechnet den mittleren Pfad in allen drei Fällen, statt vorher 2 Mrd. € im Jahr. Grundlage: rund 4,7 Mio. privat genutzte Dienstwagen, Ausgabensteuer im Mittel 55 % auf den Mehrwert, Ausweichen 30 % (vorsichtig 50 %).",[["§ 6 Abs. 1 Nr. 4 EStG","https://www.gesetze-im-internet.de/estg/__6.html"]],[["Kap. 6","Dienstwagen mit ihrem echten Wert","https://tomas-hecker.github.io/mut-zur-zukunft/buch/stelle.html#dienstwagen-mit-ihrem-echten-wert"],["Anhang C2","Die Gesamtrechnung","https://tomas-hecker.github.io/mut-zur-zukunft/buch/stelle.html#anh-C2"]]', 1),
 ('Wer betroffen ist, weicht zum Teil aus (AuswStart).",[],[["Kap. 4","So hoch ist die Steuer"',
  'Wer betroffen ist, weicht zum Teil aus (AuswStart). Prüfregel: Liegt der Ertrag der Stufe 4 nach drei vollen Jahren (2028 bis 2030) mehr als 20 % unter der Schätzung, sinkt der Satz ab dem übernächsten Jahr per Gesetz auf 70 %; die Prüfung wiederholt sich alle drei Jahre. Nachrechnung vom 2.12.2026 (eigene Mikrosimulation): 70 % kosteten bei der Elastizität 0,25 wie bei AuswStart rund 23 Mrd. € im Jahr; erst bei 0,4 bringt ein niedrigerer Satz mehr, 72 % dann rund 9 Mrd. € mehr als 75 %.",[],[["Kap. 4","So hoch ist die Steuer"', 1),
]:
    rep(a, b, n)
open(P, 'w', encoding='utf-8').write(s); print('ok')
