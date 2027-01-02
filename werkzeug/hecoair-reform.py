"""Reform aus dem Buch in die von hecoair.org übernommenen Rechner einsetzen (02.01.2027, freigegeben von Tomas).

Läuft nach werkzeug/hecoair-abgleich.py. Jede Änderung prüft, dass ihr Ausgangstext genau einmal vorkommt;
schlägt eine fehl, hat sich der Code auf hecoair.org geändert und die Stelle muss neu gesucht werden.
- Heizungsrechner: Reform-Sätze, die hecoair.org fest ausschaltet, wieder an; Kreditlaufzeit = Lebensdauer (20/30/40).
- Konzept: Satz zur Reform in der Wirtschaftlichkeit.
- Energie- und Balkon-Rechner: Grundgebühren mit der Reform auch nur 5 % Mehrwertsteuer (Tarifvergleich).
- E-Auto-Rechner: Firmenwagen mit dem Dienstwagen-Abbau (Buch 02.12.2026).
- Mein Haus: Umschalter heute / Reform und Vergleich je Maßnahme.
- Kurzanleitung: ein Absatz zur Reform.
Aufruf aus dem Hauptordner: python3 werkzeug/hecoair-reform.py
"""
import os, re

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))


def aendern(pfad, paare):
    p = os.path.join(ROOT, pfad); t = open(p, encoding='utf-8').read()
    for alt, neu in paare:
        n = t.count(alt)
        assert n == 1, f'{pfad}: {n}× gefunden: {alt[:90]}'
        t = t.replace(alt, neu)
    open(p, 'w', encoding='utf-8').write(t); print('Reform:', pfad, len(paare), 'Stellen')


REFORM_ANL = ('<div><h2>Mit der Reform</h2><p>Der Reiter „{reiter}“{wo} zeigt dasselbe mit den Regeln aus dem Buch '
              '„Wir können uns die Zukunft leisten“. Das ist ein Vorschlag, kein geltendes Recht.</p></div>')

# ---------- Heizungsrechner ----------
aendern('heizungsrechner/index.html', [
    ('const neutral = true, nr =', 'const neutral = /(^|\\.)hecoair\\.org$/.test(location.hostname), nr ='),
    ('mit dem Wetter deines Orts). Grobe Schätzung; ein Energieberater rechnet genauer.`;',
     'mit dem Wetter deines Orts). Grobe Schätzung; ein Energieberater rechnet genauer. Wie Mieter und Vermieter mit der Reform aus dem Buch dabei stehen, zeigt der <a href="../steuerrechner/#sanierung">Steuerrechner</a>.`;'),
    # Reform: Der zinslose Kredit läuft so lange, wie die Wärmepumpe hält (20 Jahre, mit Nachweis 30 oder 40)
    ('function kredit0(T, v) {', 'const kreditJ = v => { const l = lebJ(v.lebWp); return +v.wpLang > RF.lauf ? +v.wpLang : l >= 40 ? 40 : l >= 30 ? 30 : RF.lauf; };   // Buchseite: Kreditlaufzeit nach der Lebensdauer\nfunction kredit0(T, v) {'),
    ('L = +v.wpLang || RF.lauf, a = new Array', 'L = kreditJ(v), a = new Array'),
    ('L = v.reform ? (+v.wpLang || RF.lauf) : lebJ(v.lebWp)', 'L = v.reform ? kreditJ(v) : lebJ(v.lebWp)'),
    ('zinsloser Kredit über 20 Jahre (30 oder 40, wenn die längere Lebensdauer nachgewiesen ist), die ersten 3 ohne Tilgung.',
     'zinsloser Kredit über 20 Jahre (30 oder 40, wenn die längere Lebensdauer nachgewiesen ist; hier nach deiner Angabe „Wärmepumpe hält“: ${kreditJ(V)} Jahre), die ersten 3 ohne Tilgung.'),
    ('$("r_txt").textContent = V.reform ? "Vorschlag aus dem Buch', '$("r_txt").textContent = V.reform ? `Vorschlag aus dem Buch'),
    ('Dafür entfällt die heutige Förderung." : "Heutige Förderung', 'Dafür entfällt die heutige Förderung.` : "Heutige Förderung'),
    ('<div><h2>Das solltest du wissen</h2>', REFORM_ANL.format(reiter='Heute oder Reform', wo='') + '<div><h2>Das solltest du wissen</h2>'),
])
aendern('heizungsrechner/info-texte.js', [('Was die Heizung kostet, Die Förderung', 'Was die Heizung kostet. Die Förderung')])

# ---------- Wärmepumpen-Konzept ----------
aendern('heizungsrechner/konzept/index.html', [
    ('mit Förderung ${eur(h.foe.betrag)}).${h.wp.inv > h.fo.inv', 'mit Förderung ${eur(h.foe.betrag)}). Mit der Reform aus dem Buch: ${satz(rf.diff)}.${h.wp.inv > h.fo.inv'),
    ('async start() { const a = await fetch("erkennen.php?start=1"', 'async start() { if (!/(^|\\.)hecoair\\.org$/.test(location.hostname)) throw new Error("KI-Erkennung nur auf hecoair.org");   // Buchseite: kein Server\n    const a = await fetch("erkennen.php?start=1"'),
    ('<div><h2>Das solltest du wissen</h2>', '<div><h2>Mit der Reform</h2><p>In der Wirtschaftlichkeit stehen neben heute auch Spalten mit der Reform aus dem Buch „Wir können uns die Zukunft leisten“. Das ist ein Vorschlag, kein geltendes Recht.</p></div><div><h2>Das solltest du wissen</h2>'),
])

# ---------- Energie-Rechner: Tarif „8 Stunden ohne Netzentgelt“ aus dem Buch (auf hecoair.org entfernt) ----------
aendern('energie-rechner/index.html', [
    ('  { k: "m3", n: "Dynamisch + § 14a Modul 3", s: "+ § 14a Modul 3" },\n];',
     '  { k: "m3", n: "Dynamisch + § 14a Modul 3", s: "+ § 14a Modul 3" },\n  { k: "h8", n: "Vorschlag aus dem Buch: 8 h ohne Netzentgelt (kein geltendes Recht)", s: "Vorschlag: 8 h frei", vorschlag: true },   // Buchseite\n];'),
    ('F("dynGrund", "Grundgebühr des Anbieters (dynamisch)"', 'F("h8", "Stunden ohne Netzentgelt (Vorschlag)", "h/Tag", 1), F("dynGrund", "Grundgebühr des Anbieters (dynamisch)"'),
])

# ---------- Energie- und Balkon-Rechner: Grundgebühren mit 5 % ----------
for s, wo in [('energie-rechner', ''), ('balkon-rechner', ' unter „Genauer rechnen“')]:
    aendern(f'{s}/index.html', [
        ('return { ...v, mw: 1.05, fest:', 'const g = 1.05 / 1.19, gr = k => typeof v[k] === "number" ? { [k]: v[k] * g } : {};   // Buchseite: Grundgebühren mit 5 %\n  return { ...v, ...gr("festGrund"), ...gr("dynGrund"), ...gr("netzGrund"), mw: 1.05, fest:'),
        ('<div><h2>Das solltest du wissen</h2>', REFORM_ANL.format(reiter='Mit der Reform', wo=wo) + '<div><h2>Das solltest du wissen</h2>'),
    ])

# ---------- E-Auto-Rechner: Firmenwagen mit dem Dienstwagen-Abbau ----------
DW = r'''// Buch 02.12.2026 (Anhang C10): Dienstwagen in fünf Jahren abbauen. Verbrenner und Plug-in-Hybride 1,2 % 2027 bis 2 % 2031;
// E-Autos wie heute bis Ende 2030, dann 0,6 / 0,95 / 1,3 / 1,65 %, ab 2035 2 %. Arbeitsweg (0,03 % je km) bleibt wie heute. Buchseite: werkzeug/hecoair-reform.py
const DW_I = { 2027: 1.2, 2028: 1.4, 2029: 1.6, 2030: 1.8 }, DW_E = { 2031: 0.6, 2032: 0.95, 2033: 1.3, 2034: 1.65 };
const dwSatz = (j, art, heuteE) => art === "i" ? (j >= 2031 ? 2 : DW_I[j] ?? 1) : (j <= 2030 ? heuteE : j >= 2035 ? 2 : DW_E[j]);
function dwReform(v) {
  const g = gv(v), Bi = g.basis.i, Be = g.evFaktor ? g.basis.e / g.evFaktor : 0, hE = g.evFaktor, n = Math.max(1, Math.round(v.dJahre)), s = v.satz / 100;
  const J = [...Array(n).keys()].map(k => v.kaufjahr + k), zeile = j => { const mi = (dwSatz(j, "i") - 1) / 100 * Bi * s, me = (dwSatz(j, "e", hE) - hE) / 100 * Be * s; return { j, si: dwSatz(j, "i"), se: dwSatz(j, "e", hE), mi, me }; };
  const Z = J.map(zeile), sI = Z.reduce((a, z) => a + z.mi * 12, 0), sE = Z.reduce((a, z) => a + z.me * 12, 0), pct = x => fmt(x, x % 1 ? 2 : 0).replace(/(,\d)0$/, "$1") + " %";
  const heute = (g.stI - g.stE - g.stromE) * n * 12, mit = heute + sI - sE;
  return `<h3 data-info="Vorschlag aus dem Buch: Der Vorteil aus dem Dienstwagen wird in fünf Jahren abgebaut. Beim Verbrenner und beim Plug-in-Hybrid steigt der Satz von 1 % des Listenpreises im Monat um 0,2 Punkte im Jahr auf 2 % ab 2031. Beim E-Auto bleibt es bis Ende 2030 wie heute, dann steigt der Satz bis 2035 auf 2 %. Der Teil für den Arbeitsweg bleibt wie heute. Das Geld geht in die Schuldentilgung.">Firmenwagen mit der Reform: mehr Steuer für den Fahrer</h3>`
    + `<div class="tbl"><table><thead><tr><th>Jahr</th><th>Verbrenner: Satz</th><th>mehr im Monat</th><th>E-Auto: Satz</th><th>mehr im Monat</th></tr></thead><tbody>`
    + Z.map(z => `<tr><td>${z.j}</td><td>${pct(z.si)}</td><td>${eur(z.mi)}</td><td>${pct(z.se)}</td><td>${eur(z.me)}</td></tr>`).join("")
    + `<tr class="sum"><td>${fmt(n)} Jahre zusammen</td><td></td><td>${eur(sI)}</td><td></td><td>${eur(sE)}</td></tr></tbody></table></div>`
    + `<p>Heute hast du mit dem E-Auto über ${fmt(n)} Jahre <b>${eur(Math.abs(heute))} ${heute >= 0 ? "mehr" : "weniger"} netto</b> als mit dem Verbrenner, mit der Reform <b>${eur(Math.abs(mit))} ${mit >= 0 ? "mehr" : "weniger"}</b>.</p>`
    + `<p class="note">Satz vom Listenpreis im Monat, heute 1 % beim Verbrenner und ${pct(hE)} beim E-Auto. Gerechnet mit deinem Satz auf den letzten Euro (${fmt(v.satz)} %) unter „Firmenwagen: Steuer des Fahrers“. Im Buch wird die private Nutzung an der Quelle besteuert; wie hoch der Satz dann ist, hängt vom Einkommen ab. Vorschlag aus dem Buch, kein geltendes Recht.</p>`;
}
'''
aendern('eauto-rechner/index.html', [
    ('function gv(v) {', DW + 'function gv(v) {'),
    (' || (tab === "t_reform" && V.modus === "dienst")', ''),
    ('$("tabReform").hidden = dienst;', '$("tabReform").hidden = false;'),
    ('} else if ($("kmaBox")) $("kmaBox").innerHTML = "";', '} else if ($("kmaBox")) $("kmaBox").innerHTML = dwReform(V);'),
    ('<div><h2>Das solltest du wissen</h2>', REFORM_ANL.format(reiter='Mit der Reform', wo='') + '<div><h2>Das solltest du wissen</h2>'),
])

# ---------- Mein Haus ----------
KMA_SATZ = re.search(r'const KMA = \{ start: 2030, satz: (\[[^\]]+\])', open(os.path.join(ROOT, 'eauto-rechner/index.html'), encoding='utf-8').read()).group(1).replace(' ', '')
HELFER = (' let mH=new Map(),mS=new Map();\n'
 ' // Buchseite: Reform aus dem Buch (Vorschlag, kein geltendes Recht), an mit O.reform. Werkzeug: werkzeug/hecoair-reform.py\n'
 ' // Strom 5 % ohne Stromsteuer und Umlagen, Grundgebühren 5 %, dynamisch mit 8 Stunden ohne Netzentgelt; Gas über den Heizungsrechner (50 %, CO₂-Pfad des Buchs);\n'
 ' // Solaranlage und Batterie zinsloser Kredit über die Lebensdauer; Benzin 50 % und CO₂-Preis des Buchs; Kilometerabgabe ab 2030 wie im E-Auto-Rechner.\n'
 ' const RFS={ab:.0205+.0295,g:1.05/1.19},rP=p=>Math.max(0,(p/1.19-RFS.ab)*1.05),J0=Math.max(2027,new Date().getFullYear());\n'
 ' const C2R=[[2026,60],[2027,65],[2028,100],[2030,150],[2035,200],[2040,300]],co2R=j=>{if(j<=C2R[0][0])return C2R[0][1];for(let i=1;i<C2R.length;i++)if(j<=C2R[i][0]){const[a,x]=C2R[i-1],[b,y]=C2R[i];return x+(y-x)*(j-a)/(b-a);}return C2R.at(-1)[1];};\n'
 f' const KMA={{start:2030,satz:{KMA_SATZ},aufschlag:4,kwhL:8.86,est:.6545,ue0:.25,ueSchritt:.1}},kmaS=j=>j<KMA.start?0:KMA.satz[Math.min(j-KMA.start,KMA.satz.length-1)]/100;\n'
 ' const bw=(f,T)=>{let s=0;for(let t=1;t<=T;t++)s+=f(J0+t-1)/(1+w.zins/100)**t;return s;};   // Summe über T Jahre in Euro von heute\n'
 ' const kz=n=>{const i=w.zins/100;return i>0?(1-(1+i)**-n)/(i*n):1;};   // zinsloser Kredit über n Jahre: Barwert der Raten je Euro\n'
 ' // Kilometerabgabe im Jahr j; beide Autos vor 2028 zugelassen, also mit Übergang (2030 25 %, je Jahr 10 Punkte mehr), Verkehrsaufschlag 4 ct voll\n'
 ' const kma=(j,ev)=>{const s=kmaS(j);if(!s)return 0;const f=Math.min(1,KMA.ue0+KMA.ueSchritt*(j-KMA.start)),kwh=ev?O.evV/100:O.benz/100*KMA.kwhL,est=ev?0:O.benz/100*KMA.est;return O.km*(Math.max(0,s*kwh-est)*f+KMA.aufschlag/100*kwh);};\n'
 ' const auto=(z,T)=>{if(!O.reform)return z.ev?O.km*O.evV/100*1.1*.2*O.eOff*ffB(w.strom,T):O.km*O.benz/100*O.sprit*ffB(w.kraft,T);const l=O.km*O.benz/100,c0=Wirtschaft.co2(J0);\n'
 '  return (z.ev?O.km*O.evV/100*1.1*.2*rP(O.eOff)*ffB(w.strom,T):l*O.sprit/1.19*1.5*ffB(w.kraft,T)+bw(j=>l*2.37*Math.max(0,co2R(j)-c0)*1.5/1000,T))+bw(j=>kma(j,z.ev),T);};')
ALT_AUTO = 'z.ev?O.km*O.evV/100*1.1*.2*O.eOff*ffB(w.strom,T):O.km*O.benz/100*O.sprit*ffB(w.kraft,T)'
p = os.path.join(ROOT, 'haus/modell.js'); t = open(p, encoding='utf-8').read()
assert t.count(ALT_AUTO) == 2, 'modell.js: Auto'
t = t.replace(ALT_AUTO, 'auto(z,T)'); open(p, 'w', encoding='utf-8').write(t)
aendern('haus/modell.js', [
    (' let mH=new Map(),mS=new Map();', HELFER),
    ('const key=[z.wand,z.dach,z.fen,z.kel,T].join();', 'const key=[z.wand,z.dach,z.fen,z.kel,T,!!O.reform].join();'),
    ('f=HZ.dFall(d,false);', 'f=HZ.dFall(d,!!O.reform);'),
    ('r={d,r1:f.r1,hkZ1:f.hkZ1};', 'r={d,r1:f.r1,hkZ1:f.hkZ1,f};'),
    ('O.fest,O.wpT].join();', 'O.fest,O.wpT,!!O.reform].join();'),
    ('vl:wp?h.vlE1:45,pvS:z.pv};', 'vl:wp?h.vlE1:45,pvS:z.pv};\n  if(O.reform)Object.assign(v,{mw:1.05,fest:rP(v.fest),abg:Math.max(0,v.abg-RFS.ab),aOff:rP(v.aOff),festGrund:v.festGrund*RFS.g,dynGrund:v.dynGrund*RFS.g,netzGrund:v.netzGrund*RFS.g});\n  const wpT=O.reform?rP(O.wpT):O.wpT,tR=O.reform&&tarif==="dyn"?"h8":tarif;   // Reform: dynamisch mit 8 Stunden ohne Netzentgelt'),
    ('EN.preise(v,tarif==="wp"?"fest":tarif)', 'EN.preise(v,tarif==="wp"?"fest":tR)'),
    ('el*O.wpT:0)', 'el*wpT:0)'),
    ('fix:extra?120+12*O.festGrund-(z.ev?v.mod1:0)', 'fix:extra?(120+12*O.festGrund)*(O.reform?RFS.g:1)-(z.ev?v.mod1:0)'),
    ('ct:el>1?(extra?O.wpT:', 'ct:el>1?(extra?wpT:'),
    ('const {d,r1,hkZ1}=huelle(z,T)', 'const {d,r1,hkZ1,f}=huelle(z,T)'),
    ('hInv=H.preis;', 'hInv=H.preis,dmI=O.reform?(d.irgend?f.Bn-oh*f.Bn/Math.max(1,d.kosten):0):dm,dmZ=O.reform?f.zahl-oh*f.zahl/Math.max(1,d.kosten):dm;   // Reform: Anteil am Hauswert statt Förderung'),
    ('t.push(["Dämmung",(d.irgend?dm+d.ers', 't.push(["Dämmung",(d.irgend?dmZ+d.ers'),
    ('P*ffI(T,20)+P*.01*ffB(w.infl,T)+B*ffI(T,15)]', 'P*ffI(T,20)*(O.reform?kz(20):1)+P*.01*ffB(w.infl,T)+B*ffI(T,15)*(O.reform?kz(15):1)]'),
    ('inv:dm+hInv+P+B,teile:{daemm:dm,', 'inv:dmI+hInv+P+B,teile:{daemm:dmI,'),
])

VERGLEICH = r'''// Buchseite: dasselbe Paket heute und mit der Reform, je Maßnahme, im Jahr (Mittel über den Zeitraum)
function vergleich(){const alt=S.O.reform,W=S.W,an={...S.an,bat:S.an.bat&&!S.ohneBat},H=HAUS.HEUTE,P=HAUS.bau(W,an),Z={},pb=HAUS.M.bat.an(HAUS.M.pv.an(H,W),W);
 try{for(const r of [false,true]){HAUS.setze({reform:r});const h=c(H);Z[r]={paket:h-c(P),daemm:h-c(HAUS.M.daemm.an(H,W)),wp:h-c(HAUS.M.wp.an(H,W)),pv:h-c(HAUS.M.pv.an(H,W)),pvbat:h-c(pb),ev:h-c(HAUS.M.ev.an(H,W))};}}finally{HAUS.setze({reform:alt});}
 const T=S.O.T,j=x=>geld(x/T),zl=(n,k,klein)=>`<tr><td><div><b>${n}</b>${klein?`<small>${klein}</small>`:""}</div></td><td data-l="heute">${j(Z[false][k])}</td><td data-l="Reform">${j(Z[true][k])}</td></tr>`;
 return `<table class="stack"><thead><tr><th>allein im Haus von heute</th><th>spart heute, im Jahr</th><th>spart mit der Reform, im Jahr</th></tr></thead><tbody>`
  +zl("Dämmung und Fenster","daemm",TEILE.filter(([q])=>W[q]).map(q=>q[1]).join(", ")||"nichts gewählt")+zl("Wärmepumpe","wp")+zl("Solaranlage, "+kwp(W.pv),"pv")+zl(`Solaranlage mit ${W.bat} kWh Batterie`,"pvbat")+zl("E-Auto statt Benziner","ev","ohne Kaufpreis")
  +`<tr class="sum"><td><div><b>Dein Paket</b><small>${K.filter(k=>an[k]).map(k=>HAUS.M[k].n).join(", ")||"nichts eingeschaltet"}</small></div></td><td data-l="heute">${j(Z[false].paket)}</td><td data-l="Reform">${j(Z[true].paket)}</td></tr></tbody></table>`;}
'''
REF_TEXT = ('<p class="mu">Reform: Vorschlag aus dem Buch „Wir können uns die Zukunft leisten“, kein geltendes Recht. Strom 5 % Mehrwertsteuer ohne Stromsteuer und Umlagen, '
            'rund 28 statt 37 Cent je kWh mit Grundpreis; dynamischer Tarif mit 8 Stunden am Tag ohne Netzentgelt. Gas und Benzin 50 % Mehrwertsteuer, CO₂-Preis 100 € je Tonne 2028, '
            '150 € 2030 und 300 € 2040 (das Geld kommt als Klimageld an alle zurück, hier nicht eingerechnet). Wärmepumpe ohne Mehrwertsteuer mit zinslosem Kredit, '
            'Heizkörper, Dämmung und Fenster als Anteil am Hauswert statt Förderung, Solaranlage und Batterie mit zinslosem Kredit. Ab 2030 zahlen beide Autos die Kilometerabgabe, '
            'Autos von vor 2028 mit Übergang; die Gutschrift für den Arbeitsweg ist nicht eingerechnet. Die Erstattung der Mehrwertsteuer beim Kauf eines E-Autos zeigt der '
            '<a href="../eauto-rechner/">E-Auto-Rechner</a>.</p>')
aendern('haus/index.html', [
    ('<div class="ch" id="zeit" role="group" aria-label="Zeitraum"></div>',
     '<div class="ch" id="zeit" role="group" aria-label="Zeitraum"></div><div class="ch" id="recht" role="group" aria-label="Rechtsstand"><button type="button" id="r_heute">Recht heute</button><button type="button" id="r_reform">Mit der Reform aus dem Buch</button></div>'),
    ('ohnehin:false},wAuto:true}', 'ohnehin:false,reform:false},wAuto:true}'),
    ('<section><h2>Was die Dämmung noch an Energie spart</h2>',
     '<section id="reformS"><h2>Heute oder mit der Reform</h2><p class="mu">Jede Maßnahme allein im Haus von heute und dein ganzes Paket, einmal nach heutigem Recht und einmal mit der Reform aus dem Buch. Im Jahr, gemittelt über <span class="jz"></span>, in Euro von heute.</p><div id="reform"></div>'
     + REF_TEXT + '</section>\n<section><h2>Was die Dämmung noch an Energie spart</h2>'),
    ('$("zeit").onclick=', '["heute","reform"].forEach(k=>$("r_"+k).onclick=()=>{S.O.reform=k==="reform";neu();});\n$("zeit").onclick='),
    ('document.querySelectorAll("#zeit button").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.t===S.O.T));',
     'document.querySelectorAll("#zeit button").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.t===S.O.T));$("r_heute").setAttribute("aria-pressed",!S.O.reform);$("r_reform").setAttribute("aria-pressed",!!S.O.reform);'),
    ('verglichen mit dem Haus von heute und einer neuen Gasheizung.`;', 'verglichen mit dem Haus von heute und einer neuen Gasheizung.${S.O.reform?" Beides mit der Reform aus dem Buch.":""}`;'),
    ('<th>kostet nach Förderung</th>', '<th>${S.O.reform?"kostet mit der Reform":"kostet nach Förderung"}</th>'),
    ('const w=wert();$("wert").innerHTML=w.h;', '$("reform").innerHTML=vergleich();const w=wert();$("wert").innerHTML=w.h;'),
    ('const neu=()=>{', VERGLEICH + 'const neu=()=>{'),
    ('<div><h2>Gut zu wissen</h2>', '<div><h2>Mit der Reform</h2><p>Oben schaltest du zwischen dem Recht von heute und der Reform aus dem Buch „Wir können uns die Zukunft leisten“ um. Der Abschnitt „Heute oder mit der Reform“ zeigt beides nebeneinander. Die Reform ist ein Vorschlag, kein geltendes Recht.</p></div><div><h2>Gut zu wissen</h2>'),
])
