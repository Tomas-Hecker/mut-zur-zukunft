"""Rechner von hecoair.org übernehmen, Reform und Buchseite behalten (Abgleich 02.01.2027).

Die Rechner auf hecoair.org und auf dieser Seite haben denselben Code. hecoair.org blendet die Reform
nur aus (ci/neutral.js). Dieses Werkzeug holt den aktuellen Stand von hecoair.org und setzt ihn hier ein:
- Rechenkern, Stil und Erklärtexte unverändert von hecoair.org,
- statt HeCoAir-Kopf, -Fuß, -Logo und -Gestaltung die Menüleiste und der Hinweis dieser Seite (rechner-menue.py),
- ohne neutral.js (Reform bleibt sichtbar), ohne rueckmeldung.js (schickt an HeCoAir), ohne beitrag.js (Stripe),
- bericht.js mit dem Zeichen dieser Seite statt dem HeCoAir-Logo.
Teile, die einen Server brauchen (PHP), laufen auf GitHub Pages nicht; die Rechner fallen dann selbst zurück
(gespeicherte Börsenjahre, Wetter nach Postleitzahl).

Aufruf aus dem Hauptordner:  python3 werkzeug/hecoair-abgleich.py [Spiegelordner]
Ohne Spiegelordner wird hecoair.org nach /tmp/hecoair-spiegel geladen.
Danach: python3 werkzeug/hecoair-reform.py (Reform in „Mein Haus“ und den neuen Teilen).
"""
import importlib.util, os, re, shutil, subprocess, sys

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
spec = importlib.util.spec_from_file_location('menue', os.path.join(ROOT, 'werkzeug', 'rechner-menue.py'))
M = importlib.util.module_from_spec(spec); spec.loader.exec_module(M)

SEITEN = {   # Ordner: Name im Menü (None = ohne Menüleiste, eigene Kopfzeile)
    'haus': 'Mein Haus', 'energie-rechner': 'Energie-Rechner', 'heizungsrechner': 'Heizung und Dämmung',
    'eauto-rechner': 'E-Auto-Rechner', 'balkon-rechner': 'Balkon-Rechner',
    'heizungsrechner/konzept': None, 'wirtschaftlichkeit': 'Wirtschaftlichkeit', 'wetterdaten': 'Wetterdaten',
}
GEMEINSAM = ['anfrage.js', 'bericht.js', 'cockpit.css', 'haus-daten.js', 'heizkosten.js', 'methode.js', 'profil.js', 'satz.js',
             'standardwerte.js', 'tarife.js', 'tarife/boersenjahre.js', 'verfahren.js', 'wirtschaft.js', 'wirtschaft-tafel.js',
             'wetter/ort.js', 'wetter/karte.js', 'wetter/klima.json', 'wetter/jahre-de.json', 'wetter/karte-welt.json', 'wetter/karte-region.json']
# info.js bleibt die Fassung dieser Seite (Verweise ins Buch auf dieser Seite, „Mehr im Buch“)
WEG = ['ci/neutral.js', 'rueckmeldung.js', 'beitrag.js']
BLEIBT = ['info.js']


def spiegeln(ziel):
    os.makedirs(ziel, exist_ok=True)
    hol = lambda p: subprocess.run(['curl', '-sSf', '-m', '60', '-o', os.path.join(ziel, p), 'https://hecoair.org/' + p], check=True)
    dateien = set(GEMEINSAM)
    for s in SEITEN:
        os.makedirs(os.path.join(ziel, s), exist_ok=True); hol(s + '/index.html')
        t = open(os.path.join(ziel, s, 'index.html'), encoding='utf-8').read()
        for m in re.findall(r'src="([^"]+\.js)(?:\?[^"]*)?"', t):
            p = os.path.normpath(os.path.join(s, m))
            if not p.startswith('..'): dateien.add(p)
    for p in sorted(dateien):
        if p in WEG: continue
        os.makedirs(os.path.dirname(os.path.join(ziel, p)) or ziel, exist_ok=True); hol(p)
    return ziel


def bericht(t):
    """Ausdruck: Zeichen und Adresse dieser Seite, Reform-Reiter im ausführlichen Bericht."""
    alt = t
    t = t.replace('mit HeCoAir-Logo.', 'mit dem Zeichen von „Mut zur Zukunft“ (Abgleich mit der HeCoAir-Seite: werkzeug/hecoair-abgleich.py).')
    t = re.sub(r'<img src="\$\{pfad\}ci/hecoair-logo-klein\.png" alt="HeCoAir"><span>Heizen · Kühlen · Lüften<br>',
               '<b style="display:flex;align-items:center;gap:10px;font:800 15px/1 system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#12372a">'
               + M.LOGO.replace('#fbf8f1', '#12372a').replace('"34"', '"40"') + 'Mut zur Zukunft</b><span>Rechner zum Buch „Wir können uns die Zukunft leisten“<br>', t)
    t = t.replace('HeCoAir GmbH<br>${esc(("hecoair.org"', 'Mut zur Zukunft<br>${esc(("zukunft-leisten.de"')
    # Reform-Reiter in den ausführlichen Bericht
    t, n = re.subn(r'(\n  \}\[seite\];\n)', lambda m: m.group(1) + '  // Buchseite: Reiter zur Reform auch im ausführlichen Bericht\n'
        '  { const R = { "energie-rechner": ["[data-tab=t_ref]", "Mit der Reform", "#t_ref"], "balkon-rechner": ["[data-tab=t_ref]", "Mit der Reform", "#t_ref"], '
        '"eauto-rechner": ["[data-tab=t_reform]", "Mit der Reform", "#t_reform"], "heizungsrechner": ["[data-tab=t_hr]", "Heute oder Reform", "#t_hr"], '
        '"haus": ["", "Mit der Reform", "#reform"] }[seite]; if (PLAN && R) PLAN.tabs.push(R); }\n', t, count=1)
    assert n == 1, 'bericht.js: PLAN'
    assert 'hecoair.org' not in t, 'bericht.js: Adresse'
    assert 'hecoair-logo' not in t, 'bericht.js: Logo'
    return t


def seite(spiegel, s, name):
    t = open(os.path.join(spiegel, s, 'index.html'), encoding='utf-8').read()
    up = '../' * (s.count('/') + 1)
    t = re.sub(r'<link rel="icon" href="(?:\.\./)+ci/favicon\.png" type="image/png">',
               f'<link rel="icon" href="{up}favicon.svg" type="image/svg+xml">\n<link rel="stylesheet" href="{up}schriften/schriften.css">', t, count=1)
    css = (M.CSS + '\n' if name else '') + f'<link rel="stylesheet" href="{up}rechner-zusatz.css">'
    t, n = re.subn(r'<link rel="stylesheet" href="(?:\.\./)+ci/hecoair\.css">', lambda m: css, t, count=1); assert n == 1, s
    if name:
        t, n = re.subn(r'<header class="hc-kopf.*?</header>', lambda m: M.nav(name, True), t, count=1, flags=re.S); assert n == 1, s
    hin = M.HINWEIS.replace('href="../', f'href="{up}')
    if '<div class="sitehinweis"' in t:
        t = re.sub(r'<div class="sitehinweis".*?</p></div>', lambda m: hin, t, count=1, flags=re.S)
        hin = ''
    fuss = (hin + '\n' if hin else '') + (f'<footer style="max-width:1180px;margin:24px auto 0;font-size:14px;color:var(--muted)"><p>Der Rechner läuft im Browser. '
            'Deine Angaben bleiben auf deinem Gerät und werden nur gemerkt, wenn du das einschaltest. '
            f'<a href="{up}impressum.html">Impressum</a> · <a href="{up}datenschutz.html">Datenschutz</a></p></footer>')
    t, n = re.subn(r'<footer class="hc-fuss">.*?</footer>', lambda m: fuss, t, count=1, flags=re.S)
    if not n and hin: t = t.replace('</body>', hin + '\n</body>', 1)
    for w in WEG:
        t = re.sub(r'<script src="(?:\.\./)*%s[^"]*"[^>]*></script>\n?' % re.escape(w), '', t)
    # Verweis auf den Steuerrechner vor dem Rechenkern, Buchverweise und Druck am Ende
    t, n = re.subn(r'(<script src="(?:\.\./)+wirtschaft\.js[^"]*"></script>\n)', lambda m: m.group(1) + f'<script src="{up}energie-link.js"></script>\n', t, count=1)
    if name:
        t = t.replace('</body>', f'<script src="{up}tools-buchlinks.js"></script>\n' + M.DRUCK + '\n</body>', 1)
    # Seiten, die es hier nicht gibt, auf hecoair.org verlinken
    for p in ['hx-diagramm/', 'wetterdaten/', 'kontakt.html', 'rechner.html']:
        t = re.sub(r'href="(?:\.\./)+%s' % re.escape(p), f'href="https://hecoair.org/{p}', t)
    t = re.sub(r' · HeCoAir(?: GmbH)?</title>', '</title>', t)
    t = t.replace('<a href="../../">HeCoAir</a>', '<a href="../../">Mut zur Zukunft</a>').replace('auf hecoair.org.', 'auf zukunft-leisten.de.')
    assert 'hecoair.css' not in t and 'hc-kopf sitenav' not in t and 'neutral.js' not in t, s
    return t


ZUSATZ = '''/* Teile der HeCoAir-Gestaltung, die die Rechner brauchen (Kurzanleitung, große Bildschirme), in den Farben dieser Seite. Erzeugt von werkzeug/hecoair-abgleich.py */
.anleitung { background: var(--panel); border: 1px solid var(--line); border-left: 4px solid #e0a52b; border-radius: 6px; font: 400 15.5px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; color: var(--fg); margin: 0 0 14px }
.anleitung > summary { cursor: pointer; padding: 12px 16px; font-weight: 600; list-style: none }
.anleitung > summary::-webkit-details-marker { display: none }
.anleitung > summary::before { content: "\\25B8"; display: inline-block; width: 1.2em; color: var(--muted) }
.anleitung[open] > summary::before { content: "\\25BE" }
.anleitung .al-in { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr)); gap: 18px 32px; padding: 4px 18px 18px }
.anleitung h2 { font-size: 16px !important; line-height: 1.3; margin: 0 0 4px !important }
.anleitung p, .anleitung li { margin: 0 0 6px; max-width: 62ch; font-size: 15.5px; color: var(--fg) }
.anleitung ul, .anleitung ol { margin: 0; padding-left: 1.25em }
@media print { .anleitung { display: none } }
@media screen and (min-width: 1400px) {
  .cockpit { grid-template-columns: clamp(320px, 22vw, 440px) minmax(0, 1fr) clamp(320px, 21vw, 430px) !important; gap: 20px }
  :is(#c_ort, #g_ort).row2 { grid-template-columns: minmax(0, 1fr) } #c_ort .f, #c_ort .f > * { max-width: none }
}
'''


def main():
    spiegel = sys.argv[1] if len(sys.argv) > 1 else spiegeln('/tmp/hecoair-spiegel')
    for p in sorted(os.path.relpath(os.path.join(dp, f), spiegel) for dp, _, fs in os.walk(spiegel) for f in fs):
        if p.endswith('.html') or p in WEG or p in BLEIBT: continue
        q = os.path.join(spiegel, p)
        z = os.path.join(ROOT, p); os.makedirs(os.path.dirname(z), exist_ok=True)
        t = open(q, encoding='utf-8').read()
        if p == 'bericht.js': t = bericht(t)
        if p == 'energie-rechner/solarmarkt.js': t = t.replace('Energie-Rechner auf hecoair.org', 'Energie-Rechner auf zukunft-leisten.de')
        open(z, 'w', encoding='utf-8').write(t); print('übernommen:', p)
    open(os.path.join(ROOT, 'rechner-zusatz.css'), 'w', encoding='utf-8').write(ZUSATZ)
    for s, name in SEITEN.items():
        z = os.path.join(ROOT, s, 'index.html'); os.makedirs(os.path.dirname(z), exist_ok=True)
        open(z, 'w', encoding='utf-8').write(seite(spiegel, s, name)); print('Seite:', s)


if __name__ == '__main__':
    main()
