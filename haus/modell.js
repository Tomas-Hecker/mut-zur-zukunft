/* Ein Haus für alle Rechner. Rechenkerne unverändert aus dem Energie-Rechner (EN, 8.760 Stunden) und dem Heizungsrechner (HZ, Dämmung, Kosten, Förderung).
   Z = { wand, dach, fen, kel, heiz: "gas"|"wp", pv: kWp, bat: kWh, ev: true|false }   Zustand des Hauses
   O = { bj, fl, g, waerme, T, tarif: "fest" (Festpreis, für die Wärmepumpe der günstigere von gemeinsamem und eigenem Zähler)|"gem"|"wp"|"dyn"|"m3", effizienz: %, wpPreis und gasPreis (0 = nach der Heizlast, heizkosten.js), hh }          gilt für alle Zustände gleich */
const HAUS=(()=>{
 const N=8760,w=Wirtschaft.werte(),RB={zins:w.zins,infl:w.infl,strom:w.strom,gas:w.gas,kraft:w.kraft,fest:.324,wpT:.27,gasKwh:.115,gasPreis:0,eOff:.495},O={...RB,bj:1968,fl:140,g:2,we:1,waerme:18000,T:20,tarif:"fest",effizienz:0,wpPreis:0,hh:3500,km:13500,evV:15.5,benz:5.6,sprit:2,plan:null,ohnehin:false,lebWp:20,lebK:20,lebD:0,geb:60,lebF:0,glN:4,glA:9,glP:180,aufs:EN.V.aufs,dynGrund:EN.V.dynGrund,festGrund:14.3,ort:""};
 const ST=[[5,2090],[7,1820],[8.5,1520],[9.5,1410],[11,1290],[13,1240],[15,1220],[18,1010]];   // Verbraucherzentrale NRW, November 2026; Ausgleichsgerade wie in groesse.js
 const pvInv=(()=>{const n=ST.length,mx=ST.reduce((s,q)=>s+q[0],0)/n,my=ST.reduce((s,q)=>s+q[0]*q[1],0)/n,m=ST.reduce((s,q)=>s+(q[0]-mx)*(q[0]*q[1]-my),0)/ST.reduce((s,q)=>s+(q[0]-mx)**2,0);return k=>k?Math.max(my-m*mx+m*k,1010*k):0;})();
 const ffB=(j,T)=>Wirtschaft.ffBetrieb(w.zins,j,T),ffI=(T,n)=>Wirtschaft.ffInvest(w.zins,w.infl,T,n).ff;
 let mH=new Map(),mS=new Map();
 // Buchseite: Reform aus dem Buch (Vorschlag, kein geltendes Recht), an mit O.reform. Werkzeug: werkzeug/hecoair-reform.py
 // Strom 5 % ohne Stromsteuer und Umlagen, Grundgebühren 5 %, dynamisch mit 8 Stunden ohne Netzentgelt; Gas über den Heizungsrechner (50 %, CO₂-Pfad des Buchs);
 // Solaranlage und Batterie zinsloser Kredit über die Lebensdauer; Benzin 50 % und CO₂-Preis des Buchs; Kilometerabgabe ab 2030 wie im E-Auto-Rechner.
 const RFS={ab:.0205+.0295,g:1.05/1.19},rP=p=>Math.max(0,(p/1.19-RFS.ab)*1.05),J0=Math.max(2027,new Date().getFullYear());
 const C2R=[[2026,60],[2027,65],[2028,100],[2030,150],[2035,200],[2040,300]],co2R=j=>{if(j<=C2R[0][0])return C2R[0][1];for(let i=1;i<C2R.length;i++)if(j<=C2R[i][0]){const[a,x]=C2R[i-1],[b,y]=C2R[i];return x+(y-x)*(j-a)/(b-a);}return C2R.at(-1)[1];};
 const KMA={start:2030,satz:[21.62,19.59,18.70,18.19,18.37,18.70,19.16,19.69,20.49,21.59,22.73,24.39,26.06,27.87,29.65,31.22,32.38,33.26,33.95,34.47,34.86],aufschlag:4,kwhL:8.86,est:.6545,ue0:.25,ueSchritt:.1},kmaS=j=>j<KMA.start?0:KMA.satz[Math.min(j-KMA.start,KMA.satz.length-1)]/100;
 const bw=(f,T)=>{let s=0;for(let t=1;t<=T;t++)s+=f(J0+t-1)/(1+w.zins/100)**t;return s;};   // Summe über T Jahre in Euro von heute
 const kz=n=>{const i=w.zins/100;return i>0?(1-(1+i)**-n)/(i*n):1;};   // zinsloser Kredit über n Jahre: Barwert der Raten je Euro
 // Kilometerabgabe im Jahr j; beide Autos vor 2028 zugelassen, also mit Übergang (2030 25 %, je Jahr 10 Punkte mehr), Verkehrsaufschlag 4 ct voll
 const kma=(j,ev)=>{const s=kmaS(j);if(!s)return 0;const f=Math.min(1,KMA.ue0+KMA.ueSchritt*(j-KMA.start)),kwh=ev?O.evV/100:O.benz/100*KMA.kwhL,est=ev?0:O.benz/100*KMA.est;return O.km*(Math.max(0,s*kwh-est)*f+KMA.aufschlag/100*kwh);};
 const auto=(z,T)=>{if(!O.reform)return z.ev?O.km*O.evV/100*1.1*.2*O.eOff*ffB(w.strom,T):O.km*O.benz/100*O.sprit*ffB(w.kraft,T);const l=O.km*O.benz/100,c0=Wirtschaft.co2(J0);
  return (z.ev?O.km*O.evV/100*1.1*.2*rP(O.eOff)*ffB(w.strom,T):l*O.sprit/1.19*1.5*ffB(w.kraft,T)+bw(j=>l*2.37*Math.max(0,co2R(j)-c0)*1.5/1000,T))+bw(j=>kma(j,z.ev),T);};
 function setze(x){const alt=JSON.stringify([O.bj,O.fl,O.g,O.we,O.waerme,O.wpPreis,O.T,O.effizienz,O.zins,O.infl,O.strom,O.gas,O.gasKwh,O.gasPreis,O.plan,O.ohnehin,O.lebWp,O.lebK,O.lebD,O.geb,O.lebF,O.glN,O.glA,O.glP]);Object.assign(O,x);["zins","infl","strom","gas","kraft"].forEach(k=>w[k]=O[k]);HZ.V.gasKwh=O.gasKwh;HZ.V.lebWp=O.lebWp;HZ.V.lebK=O.lebK;["geb","lebD","lebF","glN","glA","glP"].forEach(k=>HZ.DV[k]=O[k]);EN.V.fest=O.fest;if(EN.V.aufs!==O.aufs||EN.V.dynGrund!==O.dynGrund||EN.V.festGrund!==O.festGrund)mS.clear();EN.V.festGrund=O.festGrund;EN.V.aufs=O.aufs;EN.V.dynGrund=O.dynGrund;
  hz(O.T);HZ.haus(O.bj,O.fl,O.g,O.plan);
  if(JSON.stringify([O.bj,O.fl,O.g,O.we,O.waerme,O.wpPreis,O.T,O.effizienz,O.zins,O.infl,O.strom,O.gas,O.gasKwh,O.gasPreis,O.plan,O.ohnehin,O.lebWp,O.lebK,O.lebD,O.geb,O.lebF,O.glN,O.glA,O.glP])!==alt)mH.clear();}
 // Wetter des Orts: w von Ort.wetter, b von Ort.bezug
 function ort(w,b){EN.ort(w);HZ.ort(w,b);mH.clear();mS.clear();}
 const hz=T=>{Object.assign(HZ.V,{zinsK:w.zins,infl:w.infl,steig:w.strom,steigG:w.gas,steigO:w.oel,dauer:T,waerme:O.waerme,we:O.we,wpPreis:O.wpPreis,wpEigen:O.wpPreis>0,gasPreis:O.gasPreis,gasEigen:O.gasPreis>0});return HZ.preise();};
 // Hülle und Heizung: Wärme, Vorlauf, Heizlast, Investitionen
 function huelle(z,T=O.T){const key=[z.wand,z.dach,z.fen,z.kel,T,!!O.reform].join();let r=mH.get(key);if(r)return r;hz(T);
  const d=HZ.dRechne(HZ.V,{...HZ.DV,mWand:z.wand,mDach:z.dach,mFen:z.fen,mKel:z.kel}),f=HZ.dFall(d,!!O.reform);
  r={d,r1:f.r1,hkZ1:f.hkZ1,f};mH.set(key,r);return r;}
 // Heizung im Zustand z: Heizlast, Preise vor Förderung, Heizkörper
 const heizung=z=>{const d=huelle(z).d,p=hz(O.T);return{kw:z.wand||z.dach||z.fen||z.kel?d.kw1:d.kw0,kw0:d.kw0,wp:HZ.V.wpPreis-d.wpKleiner,gas:HZ.V.gasPreis-d.gasKleiner,hk:d.hk1,richt:p};};
 // Strom des ganzen Hauses, Stunde für Stunde, im ersten Jahr
 function strom(z){if(O.tarif!=="fest"||z.heiz!=="wp")return stromMit(z,O.tarif);const a=stromMit(z,"gem"),b=stromMit(z,"wp"),s=x=>x.netz*ffB(w.strom,O.T)+x.fix*ffB(w.infl,O.T)-x.verg*ffB(0,O.T);return s(b)<s(a)?b:a;}
 function stromMit(z,t0){const tarif=t0==="gem"?"fest":t0;const h=huelle(z).d,wp=z.heiz==="wp",bat=z.pv?z.bat:0,key=[wp?Math.round(h.w1):0,wp?h.vlE1.toFixed(1):0,z.pv,bat,z.ev,tarif,wp?O.effizienz:0,O.hh,O.km,O.evV,O.fest,O.wpT,!!O.reform].join();let r=mS.get(key);if(r)return r;
  const extra=wp&&tarif==="wp";   // Wärmepumpentarif: eigener Zähler, die Wärmepumpe bekommt keinen Solarstrom
  const v={...EN.V,hh:O.hh,km:O.km,evVerb:O.evV,wpAn:wp?"ja":"nein",evAn:z.ev?"ja":"nein",waerme:wp?h.w1:5000,ww:wp?Math.min(15*O.fl,.4*O.waerme):2100,vl:wp?h.vlE1:45,pvS:z.pv};
  if(O.reform)Object.assign(v,{mw:1.05,fest:rP(v.fest),abg:Math.max(0,v.abg-RFS.ab),aOff:rP(v.aOff),festGrund:v.festGrund*RFS.g,dynGrund:v.dynGrund*RFS.g,netzGrund:v.netzGrund*RFS.g});
  const wpT=O.reform?rP(O.wpT):O.wpT,tR=O.reform&&tarif==="dyn"?"h8":tarif;   // Reform: dynamisch mit 8 Stunden ohne Netzentgelt
  const L=EN.lasten(v),k=HZ.kfK(v.vl),e=1/(1-O.effizienz/100);for(let i=0;i<N;i++){L.cop[i]*=k*e;L.copWW[i]*=e;}
  const P=EN.preise(v,tarif==="wp"?"fest":tR),p=EN.pvProfil(180,30,EN.pvV(v)),g=Float64Array.from(p,x=>x*z.pv),lz=EN.plane(v,L,P,extra?new Float64Array(N):g,true),wpS=lz.wp;if(extra)lz.wp=new Float64Array(N);const a=EN.abrechnen(v,lz,P,g,bat,true),sum=x=>x.reduce((s,y)=>s+y,0),el=sum(wpS);
  r={netz:a.kosten+(extra?el*wpT:0),verg:a.verg,imp:a.imp+(extra?el:0),exp:a.exp,pv:a.pvSum,last:a.last+(extra?el:0),eig:a.eig,eigen:extra,fix:extra?(120+12*O.festGrund)*(O.reform?RFS.g:1)-(z.ev?v.mod1:0):EN.grund(v,{fest:0,wp:0,dyn:1,m3:2}[tarif]),wp:el,jaz:el>1?v.waerme/el:0,ct:el>1?(extra?wpT:a.kH.wp/el):0,ev:sum(lz.ev),evCt:z.ev&&sum(lz.ev)>1?a.kH.ev/sum(lz.ev):0};
  mS.set(key,r);return r;}
 // Kosten im Lebenszyklus in Posten, in Euro von heute
 function kosten(z,T=O.T){const {d,r1,hkZ1,f}=huelle(z,T),s=strom(z),wp=z.heiz==="wp",H=r1.S[wp?"wp":"gas"],P=pvInv(z.pv),B=z.pv&&z.bat?1200+275*z.bat:0,t=[];
  const oh=O.ohnehin&&z.wand?HZ.ohnehin():0,dm=(d.irgend?d.kosten-d.foe:0)-oh,oR=oh*(HZ.restTeil(HZ.V,HZ.hLeb("lebD"))-HZ.ersatzBis(HZ.V,HZ.hLeb("lebD"),T)),hInv=H.preis,dmI=O.reform?(d.irgend?f.Bn-oh*f.Bn/Math.max(1,d.kosten):0):dm,dmZ=O.reform?f.zahl-oh*f.zahl/Math.max(1,d.kosten):dm;   // Reform: Anteil am Hauswert statt Förderung
  t.push(["Dämmung",(d.irgend?dmZ+d.ers-d.rest+oR:0)+d.glas1]);
  t.push(["Heizung",H.kauf+H.ers+(wp?hkZ1:0)+H.fix]);
  t.push(["Gas",wp?0:H.energie+H.co2+H.bio]);
  t.push(["Solaranlage und Batterie",P*ffI(T,20)*(O.reform?kz(20):1)+P*.01*ffB(w.infl,T)+B*ffI(T,15)*(O.reform?kz(15):1)]);
  t.push(["Strom",s.netz*ffB(w.strom,T)+s.fix*ffB(w.infl,T)]);   // Grundpreise steigen mit der Inflation, wie in den anderen Rechnern
  t.push(["Benzin und Laden unterwegs",auto(z,T)]);
  t.push(["Einspeisung",s.verg?-s.verg*ffB(0,T):0]);
  return {posten:t,summe:t.reduce((a,x)=>a+x[1],0),inv:dmI+hInv+P+B,teile:{daemm:dmI,heiz:hInv,pv:P,bat:B},d,s};}
 const laufend=(z,T)=>{const H=huelle(z,T).r1.S[z.heiz==="wp"?"wp":"gas"],s=strom(z);return huelle(z,T).d.glas1+H.fix+(z.heiz==="wp"?0:H.energie+H.co2+H.bio)+s.netz*ffB(w.strom,T)+s.fix*ffB(w.infl,T)-s.verg*ffB(0,T)+pvInv(z.pv)*.01*ffB(w.infl,T)+(auto(z,T));};
 const erst=z=>laufend(z,1)*(1+w.zins/100);
 // Jahre, bis die Mehrkosten beim Kauf durch kleinere laufende Kosten ausgeglichen sind (mit Zins); null = nicht in 60 Jahren
 function bezahlt(ohne,mit){const I=kosten(mit).inv-kosten(ohne).inv;if(I<=0)return 0;let lo=0,hi=60;const g=T=>laufend(ohne,T)-laufend(mit,T);if(g(60)<I)return null;while(hi-lo>1){const m=(lo+hi)>>1;g(m)>=I?hi=m:lo=m;}return hi;}
 const HEUTE={wand:false,dach:false,fen:false,kel:false,heiz:"gas",pv:0,bat:0,ev:false};
 // Maßnahmen: an(z, Wunsch) schaltet sie ein, aus(z) schaltet sie aus
 const M={daemm:{n:"Dämmung und Fenster",an:(z,p)=>{const q={...z};["wand","dach","fen","kel"].forEach(k=>q[k]=p[k]);return q;},aus:z=>({...z,wand:false,dach:false,fen:false,kel:false})},
  wp:{n:"Wärmepumpe",an:z=>({...z,heiz:"wp"}),aus:z=>({...z,heiz:"gas"})},
  pv:{n:"Solaranlage",an:(z,p)=>({...z,pv:p.pv}),aus:z=>({...z,pv:0})},
  bat:{n:"Batterie",an:(z,p)=>({...z,bat:p.bat}),aus:z=>({...z,bat:0})},
  ev:{n:"E-Auto",an:z=>({...z,ev:true}),aus:z=>({...z,ev:false})}};
 // W = Wunschgrößen { wand, dach, fen, kel, pv, bat }, an = { daemm, wp, pv, bat, ev }
 const bau=(W,an)=>Object.keys(M).reduce((z,k)=>an[k]?M[k].an(z,W):z,{...HEUTE});
 const c=(z,T)=>kosten(z,T).summe;
 // Reihenfolge: immer zuerst, was als Nächstes am meisten spart. Die Schritte ergeben zusammen genau die Ersparnis des Pakets
 function reihe(W,an){let z={...HEUTE},rest=Object.keys(M).filter(k=>an[k]&&(k!=="bat"||an.pv)),r=[];while(rest.length){const k=rest.filter(k=>k!=="bat"||z.pv).map(k=>[k,c(z)-c(M[k].an(z,W))]).sort((a,b)=>b[1]-a[1])[0];z=M[k[0]].an(z,W);r.push(k);rest=rest.filter(x=>x!==k[0]);}return r;}
 // Günstigste Kombination: abwechselnd Hülle mit Heizung und Solaranlage mit Batterie durchprobieren, bis sich nichts mehr ändert
 const BATL=[0,5,6,7,8,9,10,12,15,18],PVL=mx=>[...new Set([...[4,6,8,10,12,15,18,19.5].filter(x=>x<mx),mx])];
 // Günstigste Größe von Solaranlage und Batterie für das Haus z. auto = { pv, bat }: was gesucht wird; mitBat: Batterie gehört zum Paket. Ergebnis bat 0 heißt: rechnet sich nicht
 function groessen(z,auto,platz,mitBat){let pv=auto.pv?platz:z.pv,bat=auto.bat?0:z.bat;const best=(L,g)=>L.reduce((a,x)=>{const k=c(g(x));return k<a[1]-.5?[x,k]:a;},[L[0],Infinity])[0];
  for(let n=0;n<4;n++){const a=pv+"|"+bat;if(auto.bat)bat=best(BATL,x=>({...z,pv,bat:x}));if(auto.pv)pv=best(PVL(platz),x=>({...z,pv:x,bat:mitBat?bat:0}));if(a===pv+"|"+bat)break;}return{pv,bat};}
 function beste(ev,pvMax){let z={...HEUTE,ev,heiz:"wp",pv:pvMax,bat:10},b=c(z);const nimm=q=>{const x=c(q);if(x<b-.5){b=x;z=q;return true;}return false;};
  for(let n=0;n<4;n++){let neu=false;const a=z;for(let i=0;i<16;i++)for(const heiz of ["gas","wp"])neu=nimm({...a,wand:!!(i&1),dach:!!(i&2),fen:!!(i&4),kel:!!(i&8),heiz})||neu;const a2=z;
   for(const pv of [0,...PVL(pvMax)])for(const bat of BATL)neu=nimm({...a2,pv,bat:pv?bat:0})||neu;if(!neu)break;}return z;}
 return {ort,reihe,beste,groessen,O,setze,kosten,strom,huelle,bezahlt,erst,M,HEUTE,bau,pvInv,heizung,wSchaetz:HZ.wSchaetz,WA:HZ.WA,w};
})();
