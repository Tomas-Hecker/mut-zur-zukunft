"""„Das Buch auf einer Seite“ einbauen (Baustein vom 05.12.2026).
Aufruf: python3 werkzeug/buch-auf-einer-seite.py <einbau-ordner>
Nach jedem buch-bauen.py erneut ausführen (das Inhaltsverzeichnis wird dort neu geschrieben).
Zahlen werden nicht verändert: die Seite kommt fertig aus dem Baustein, hier kommen nur
Kopf und Fuß der Internetseite dazu, und Links auf das Buch werden relativ."""
import os, re, shutil, sys
E = sys.argv[1]
SEITE = 'buch/das-buch-auf-einer-seite.html'
PDF = 'Wir-koennen-uns-die-Zukunft-leisten-auf-einer-Seite.pdf'

s = open(os.path.join(E, 'internetseite/das-buch-auf-einer-seite.html'), encoding='utf-8').read()
s = s.replace('https://tomas-hecker.github.io/mut-zur-zukunft/buch/', '')
s = re.sub(r'href=""', 'href="./"', s)
v = open('buch/vorwort.html', encoding='utf-8').read()
kopf = re.search(r'<header class="top" id="top">.*?</header>', v, re.S).group(0)
kopf = kopf.replace('<header class="top" id="top">', '<header class="site-top">').replace('<div class="wrap">', '<div class="site-wrap">', 1)
fuss = ('<footer class="site-foot"><div class="site-wrap"><span>© 2026 Tomas Hecker · Mut zur Zukunft · Alle Angaben ohne Gewähr</span>'
        '<nav aria-label="Rechtliches"><a href="Wir-koennen-uns-die-Zukunft-leisten.pdf" download>Buch als PDF</a>'
        f'<a href="{PDF}" download>Diese Seite als Blatt A4</a>'
        '<a href="../impressum.html#haftung">Haftungsausschluss</a><a href="../impressum.html">Impressum</a><a href="../datenschutz.html">Datenschutz</a></nav></div></footer>')
css = ('<style>/* Kopf und Fuß der Internetseite */'
       '.site-top,.site-foot{padding-left:max(5vw,16px);padding-right:max(5vw,16px)}.site-top{background:#12372a;color:#fbf8f1}'
       '.site-wrap{max-width:1240px;margin:0 auto}'
       '.site-top .site-wrap{display:flex;align-items:center;justify-content:space-between;gap:16px;padding-top:12px;padding-bottom:12px;flex-wrap:wrap;border-bottom:1px solid rgba(251,248,241,.15)}'
       '.site-top .logo{height:48px;width:auto;display:block}'
       '.site-top nav{display:flex;gap:4px 18px;flex-wrap:wrap}'
       '.site-top nav a{color:#fbf8f1;text-decoration:none;font-weight:600;font-size:.95rem;padding:6px 0;border-bottom:2px solid transparent;font-family:system-ui,sans-serif}'
       '.site-top nav a:hover,.site-top nav a[aria-current]{border-color:#f2b33d}'
       '.site-foot{padding:32px 0 48px;color:var(--mut);font-size:.9rem}'
       '.site-foot .site-wrap{display:flex;gap:12px 24px;flex-wrap:wrap;justify-content:space-between}'
       '.site-foot nav{display:flex;gap:18px;flex-wrap:wrap}.site-foot a{color:inherit}'
       '@media (max-width:760px){.site-top .logo{height:40px}}</style>')
assert s.count('</head>') == 1 and s.count('<body>') == 1 and s.count('</body>') == 1
s = s.replace('</head>', css + '\n</head>', 1).replace('<body>', '<body>\n' + kopf, 1)
s = s.replace("</body>", fuss + "\n</body>", 1)
open(SEITE, 'w', encoding='utf-8').write(s)
shutil.copyfile(os.path.join(E, 'blatt/buch-auf-einer-seite-a4-quer.pdf'), 'buch/' + PDF)

def ersetze(f, alt, neu, schon):
    t = open(f, encoding='utf-8').read()
    if schon in t: return
    assert t.count(alt) == 1, (f, alt[:60], t.count(alt))
    open(f, 'w', encoding='utf-8').write(t.replace(alt, neu))

# Startseite: Liste des Inhalts und Kasten „Das ganze Buch kostenlos lesen“
A = '<li><b>·</b><a href="buch/auf-einen-blick.html">Die Reform auf einen Blick</a></li>'
ersetze('index.html', A, A + '\n<li><b>·</b><a href="buch/das-buch-auf-einer-seite.html">Das Buch auf einer Seite</a></li>', 'buch/das-buch-auf-einer-seite.html">Das Buch auf')
ersetze('index.html', 'Zum Weitergeben gibt es einen Flyer: ein Blatt A4, beidseitig bedruckt.',
        'Zum Weitergeben gibt es einen Flyer: ein Blatt A4, beidseitig bedruckt. Und das <a href="buch/das-buch-auf-einer-seite.html">ganze Buch auf einer Seite</a>, auch als Blatt A4 quer.',
        'ganze Buch auf einer Seite</a>')
ersetze('index.html', '<a class="btn ghost" href="lesen/flyer.html">Flyer lesen</a>',
        f'<a class="btn ghost" href="lesen/flyer.html">Flyer lesen</a><a class="btn ghost" href="buch/{PDF}" download>Blatt auf einer Seite</a>', f'buch/{PDF}')

# Inhaltsverzeichnis des Buchs: direkt nach dem Vorwort
t = open('buch/index.html', encoding='utf-8').read()
if 'das-buch-auf-einer-seite.html' not in t:
    m = re.search(r'<li class="kap"><details><summary><a href="vorwort.html">.*?</details></li>', t, re.S)
    eintrag = '<li class="kap"><details><summary><a href="das-buch-auf-einer-seite.html"><span class="no"></span><span class="tt">Das Buch auf einer Seite</span></a></summary></details></li>'
    t = t[:m.end()] + eintrag + t[m.end():]
    open('buch/index.html', 'w', encoding='utf-8').write(t)

# „Wer die Reform bezahlt“: ein Satz, weil dort nach Höhe sortiert ist und auf der neuen Seite nach der Quelle
ersetze('steuerlast/index.html', '<div class="methode">',
        '<p>Hier ist nach der Höhe von Einkommen und Vermögen sortiert. Wer wissen will, was Arbeit, Vermögen und Gesellschafter großer Betriebe heute und mit der Reform tragen, findet das auf der Seite <a href="../buch/das-buch-auf-einer-seite.html">Das Buch auf einer Seite</a>.</p>\n<div class="methode">',
        'das-buch-auf-einer-seite.html')
print('eingebaut:', SEITE, 'buch/' + PDF)

# Doppelseite im Vorwort (aus dem Buchbau): am Bildschirm fließend statt fester A5-Seite, Druck bleibt
WEB = ('<style id="bas-bildschirm">@media screen{.bas-wrap .seite{width:auto;max-width:148mm;height:auto;overflow:visible;margin:0 auto 6mm;padding:16px max(16px,4vw)!important}'
       '.bas-wrap .pn{display:none}.bas-wrap .fuss{position:static;margin-top:3mm}}'
       '@media screen and (max-width:600px){.bas-wrap .kpis{grid-template-columns:1fr 1fr}.bas-wrap .weg ol{columns:1}}</style>')
t = open('buch/vorwort.html', encoding='utf-8').read()
if 'id="bas-bildschirm"' not in t and '<section class="bas-wrap"' in t:
    i = t.index('<section class="bas-wrap"'); j = t.index('</style>', i) + len('</style>')
    open('buch/vorwort.html', 'w', encoding='utf-8').write(t[:j] + WEB + t[j:])
