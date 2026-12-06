#!/usr/bin/env python3
"""Rechtsprüfung Meldepflichten, Wahl Tomas 06.12.2026 15:30 Berlin: Altvermögenskonto zeigt den Stand beim Start (S1, S2 nach N6, N7).
Nur Text, keine Zahl. Läuft nach erbe-rueckfluss-v41.py."""
import sys
P = 'steuerrechner/index.html'
s = open(P, encoding='utf-8').read()
if 'Davon ist jedes Jahr der höhere von zwei Beträgen steuerfrei: 1.715 €' in s:
    print('schon drin'); sys.exit()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:80], s.count(a)); s = s.replace(a, b)
# S1
rep('Deshalb gibt es das Altvermögenskonto: Zum Stichtag melden die Banken Guthaben und Wertpapiere jedes Erwachsenen',
    'Deshalb gibt es das Altvermögenskonto: Zum Start melden die Banken Guthaben und Wertpapiere jedes Erwachsenen')
rep('Bis zu diesem Betrag gibt er ohne Frist und ohne Grenze im Jahr steuerfrei aus, gedeckelt mit einem Lebensbetrag. Der Rechner zeigt diesen Fall gesondert an, wenn du „Verbrauch aus vorhandenem Vermögen“ einträgst.',
    'Davon ist jedes Jahr der höhere von zwei Beträgen steuerfrei: 1.715 € oder das Konto geteilt durch die restliche Lebenserwartung; wer einmal mehr braucht, zieht bis zu fünf Jahresbeträge vor. Der Rechner zeigt diesen Fall gesondert an, wenn du „Verbrauch aus vorhandenem Vermögen“ einträgst, und nimmt an, dass dein Konto dafür reicht.')
# S2: AltUeb wie Anhang C10 nach N7
rep('"Altvermögenskonto: Zum Stichtag melden die Banken für jeden Erwachsenen Guthaben und Wertpapiere, vermietete Immobilien stellt das Finanzamt fest, jeweils zu dem Wert, zu dem er sie nach altem Recht steuerfrei hätte verkaufen können: Guthaben voll, Wertpapiere zu den Anschaffungskosten, Aktien von vor 2009 und Immobilien nach zehn Jahren zum Verkehrswert. Bis zu diesem Betrag gibt jeder ohne Frist steuerfrei aus, jedes Jahr bis zur Rate nach der Restlebenszeit, mindestens 1.715 € (AVKRate), gedeckelt mit einem Lebensbetrag je Erwachsenem für sehr große Vermögen.',
    '"Altvermögenskonto: Zum Start melden die Banken für jeden Erwachsenen Guthaben und Wertpapiere, vermietete Immobilien stellt das Finanzamt fest, jeweils zu dem Wert, zu dem er sie nach altem Recht steuerfrei hätte verkaufen können: Guthaben voll, Wertpapiere zu den Anschaffungskosten, Aktien von vor 2009 und Immobilien nach zehn Jahren zum Verkehrswert am Tag der Verkündung. Bis zu diesem Betrag gibt jeder ohne Frist steuerfrei aus, jedes Jahr bis zur Rate nach der Restlebenszeit, mindestens 1.715 € (AVKRate). Über 1 Mio. € je Erwachsenem prüft das Finanzamt mit seinen Daten, ob das Konto zu den versteuerten Einkünften passt.')
# S2: AVKRate wie Anhang C10 nach N6
rep('Vom Konto ab gehen die Schulden am Stichtag, außer dem Kredit fürs eigene Haus, betrieblichen Schulden und Krediten für die eigene Bildung; stirbt ein Ehegatte',
    'Vom Konto ab gehen die Schulden beim Start, außer dem Kredit fürs eigene Haus, betrieblichen Schulden und Krediten für die eigene Bildung; stirbt ein Ehegatte')
rep('sind nicht eigens gerechnet, der Lebensbetrag für sehr große Vermögen auch nicht.',
    'sind nicht eigens gerechnet, die Prüfung über 1 Mio. € auch nicht.')
open(P, 'w', encoding='utf-8').write(s); print('ok')
