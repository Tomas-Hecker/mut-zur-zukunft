/* Erklärungen zu den Info-Knöpfen im Wärmepumpen-Konzept (siehe ../../info.js).
   Schlüssel = Anfang des Texts von Feld, Überschrift oder Tabellenkopf. */
(() => {
  const e = t => [t];
  Info.texte("#s-kurz", {
    "Verbrauch im Jahr": e("Steht auf der Jahresabrechnung deines Gas- oder Ölversorgers. Achte auf die Einheit. Ein Kubikmeter Gas und ein Liter Öl enthalten jeweils rund 10 kWh."),
    "Beheizte Wohnfläche": e("Alle Räume, die du heizt. Daran sieht der Rechner, wie gut das Haus gedämmt ist und ob der Verbrauch stimmen kann."),
    "So warm war es im Haus": e("Wer wärmer heizt, verbraucht mehr, obwohl das Haus gleich gut gedämmt ist. Ein Grad macht rund 7 % aus. Der Rechner nimmt diesen Unterschied heraus."),
    "Alter der Heizung": e("Alte Kessel verlieren mehr Wärme durch den Schornstein. Dann kommt vom Verbrauch weniger im Haus an."),
  });
  Info.texte("#s-haus", {
    "Postleitzahl": e("Daraus nimmt der Rechner das typische Wetter deiner Gegend. Es bestimmt, wie viel Wärme das Haus im Jahr braucht und wie sparsam die Wärmepumpe läuft."),
    "Normaußentemperatur": e("Die Temperatur an einem sehr kalten Wintertag in deiner Gegend. Auf diesen Tag wird die Heizung ausgelegt, damit es auch dann warm bleibt."),
    "Baujahr": e("Aus dem Baujahr schätzt der Rechner, wie gut Wände, Dach, Fenster und Kellerdecke dämmen."),
    "Wohnungen": e("Die Zahl der Wohnungen im Haus. Davon hängt ab, bis zu welchen Kosten es Förderung gibt."),
    "Personen": e("Wie viele Menschen im Haus wohnen. Daraus schätzt der Rechner die Wärme für warmes Wasser."),
    "Nach oben": e("Was über den obersten beheizten Räumen liegt: ein kalter Dachboden, beheizte Dachschrägen oder ein Flachdach. Danach richtet sich der Wärmeverlust nach oben."),
    "Nach unten": e("Was unter den untersten beheizten Räumen liegt: ein kalter Keller, das Erdreich oder Außenluft. Danach richtet sich der Wärmeverlust nach unten."),
    "Luftdichtheit": e("Durch Ritzen an Fenstern und Türen geht warme Luft verloren. Alte Häuser sind meist undichter und brauchen deshalb mehr Wärme."),
    "Zuschlag auf die Heizlast": e("Eine Reserve für Häuser, in denen die Heizung nachts stark heruntergeht und morgens schnell aufheizen soll. Mit Wärmepumpe läuft die Heizung besser gleichmäßig durch, dann reicht 0."),
    "Bauteile: U-Werte": e("Der U-Wert sagt, wie viel Wärme durch einen Quadratmeter Bauteil verloren geht, je Grad Unterschied zwischen innen und außen. Beispiel Außenwand: ungedämmt 1 bis 1,7, gut gedämmt rund 0,2."),
  });
  Info.texte("#s-plan", {
    "Dachform": e("Das Dach über dem obersten Geschoss. Es dient der Ansicht. Bei beheizten Dachschrägen geht die Neigung auch in die Heizlast ein, weil ein steiles Dach mehr Fläche hat."),
    "Dachneigung": e("Der Winkel zwischen Dach und Waagerechter. Er steht oft im Schnitt oder in der Baubeschreibung. Üblich sind 30 bis 45 Grad."),
    "Kniestock": e("Die senkrechte Wand im Dachgeschoss, vom Boden bis dort, wo die Schräge beginnt. 0, wenn die Schräge direkt am Boden ansetzt."),
    "Lichte Raumhöhe": e("Die Höhe vom Fußboden bis zur Decke."),
    "Raumtemperatur": e("Wie warm der Raum sein soll. Der Rechner setzt übliche Werte ein: 20 °C in Wohnräumen, 24 °C im Bad, 15 °C im Treppenhaus außerhalb der Wohnung."),
    "Lage von links": e("Wo der Raum im Grundriss liegt, gemessen vom linken Rand. Daran erkennt der Rechner, welche Räume aneinanderstoßen und welche Wände außen liegen."),
    "Lage von oben": e("Wo der Raum im Grundriss liegt, gemessen vom oberen Rand."),
    "Außenwand, Länge": e("Wie viele Meter Wand dieses Raums nach draußen gehen. Lässt du das Feld leer, liest der Rechner es aus dem Grundriss ab."),
    "Fenster und Außentüren": e("Die Fläche aller Fenster und Außentüren im Raum, Breite mal Höhe. Lässt du das Feld leer, nimmt der Rechner 15 % der Bodenfläche."),
    "Fensterart": e("Nur ändern, wenn dieser Raum andere Fenster hat als der Rest des Hauses."),
    "Decke": e("Was über diesem Raum liegt. Über einem beheizten Raum geht kaum Wärme verloren, unter dem Dach viel."),
    "Boden": e("Was unter diesem Raum liegt. Über einem kalten Keller oder dem Erdreich geht Wärme verloren."),
    "Platz für Heizkörper": e("Wie lang ein neuer Heizkörper höchstens sein darf, zum Beispiel die Breite der Fensternische in Millimetern."),
    "Heizkörper": e("Die Bauart. Bei Flachheizkörpern zählt die erste Ziffer die Platten und die zweite die Bleche dazwischen: Typ 22 hat zwei Platten und zwei Bleche. Von oben durch das Gitter kannst du sie zählen."),
    "beheizte Fläche": e("Die Bodenfläche mit Fußbodenheizung. Unter Einbauschränken oder der Badewanne liegt meist keine."),
    "W bei 75/65/20": e("Die Normleistung aus dem Datenblatt: die Wärme bei 75 °C Vorlauf, 65 °C Rücklauf und 20 °C im Raum."),
  });
  Info.texte("#s-hk", {
    "Ziel-Vorlauftemperatur": e("Wie heiß das Heizwasser am kältesten Tag höchstens sein soll. Je niedriger, desto weniger Strom braucht die Wärmepumpe, aber desto größer müssen die Heizkörper sein. Die Tabelle darunter hilft bei der Wahl."),
    "Spreizung": e("Um wie viel Grad das Wasser auf dem Weg durch die Heizkörper abkühlt. Kennst du den Wert nicht, lass ihn stehen."),
    "Heizlast für Heizkörper": e("Die Heizlast ist die Wärmeleistung am kältesten Tag. Die Norm rechnet vorsichtig. Kennst du deinen Verbrauch, richtet sich die Größe der Wärmepumpe danach. Die Heizkörper bleiben nach Norm gerechnet, damit jeder Raum warm wird."),
    "Sperrzeit": e("Manche Netzbetreiber schalten Wärmepumpen zeitweise ab. In den übrigen Stunden muss die Wärmepumpe dann mehr leisten. Frag deinen Netzbetreiber oder lass 0 stehen."),
    "Kosten Heizkörper": e("Neue Heizkörper mit Montage und Mehrwertsteuer."),
    "Heizkörper tauschen": e("Wie viele Heizkörper bei diesem Vorlauf zu klein sind und größer werden müssen."),
    "Jahresarbeitszahl": e("Wie viel Wärme die Wärmepumpe im Jahr aus einer kWh Strom macht. 3 heißt: aus 1 kWh Strom werden 3 kWh Wärme."),
    "Heizkörper + 20 Jahre Strom": e("Neue Heizkörper und der Strom für 20 Jahre zusammen, zum Strompreis von heute. Der Haken markiert die günstigste Zeile."),
    "Heizlast": e("So viel Wärmeleistung braucht der Raum am kältesten Tag, in Watt."),
    "W/m²": e("Die Heizlast je Quadratmeter Wohnfläche. Je kleiner, desto besser ist der Raum gedämmt."),
    "Leistung bei": e("So viel Wärme geben die heutigen Heizkörper bei der gewählten Vorlauftemperatur ab. Grün: reicht für die Heizlast. Orange: reicht nicht."),
    "Vorlauf nötig": e("So heiß müsste das Heizwasser sein, damit die heutigen Heizkörper den Raum am kältesten Tag warm bekommen. Der Raum mit dem höchsten Wert bestimmt den Vorlauf für das ganze Haus."),
  });
  Info.texte("#s-kosten", {
    "Leitung Wärmepumpe": e("Wie weit die Wärmepumpe vom Haus entfernt steht. Kurze Wege sparen Geld und Wärme."),
    "davon im Graben": e("Der Teil der Leitung, der unter der Erde verlegt wird. Das kostet mehr."),
    "Leitungen im Haus": e("Der Weg von der Hauswand bis zum Heizungsraum."),
    "Warmwasser über": e("Die Wärmepumpe macht auch das warme Wasser für Bad und Küche. Dafür braucht es einen passenden Speicher."),
    "Zirkulation": e("Eine kleine Pumpe hält das warme Wasser in Bewegung, damit es am Hahn sofort warm ist. Das ist bequem, kostet aber Wärme."),
    "Zählerschrank": e("In älteren Häusern muss der Zählerschrank für die Wärmepumpe oft erneuert werden. Das klärt der Elektriker."),
    "Kesselsockel": e("Der Betonsockel unter dem alten Heizkessel wird entfernt, wenn dort Platz gebraucht wird."),
    "Einheitspreis netto": e("Der Preis für ein Stück oder einen Meter, ohne Mehrwertsteuer. Hier kannst du Zahlen aus deinem Angebot eintragen."),
    "Quelle": e("Woher der Preis stammt. „Referenzprojekt“ ist die Kostenberechnung eines Wärmepumpenprojekts in Hessen, „Schätzung“ ist daraus umgerechnet."),
  });
  Info.texte("#s-wirt", {
    "Gasverbrauch im Jahr": e("Steht in kWh auf der Jahresabrechnung. Mit dem echten Verbrauch wird das Ergebnis deutlich genauer."),
    "So warm war es im Haus": e("Wer wärmer heizt, verbraucht mehr, obwohl das Haus gleich gut gedämmt ist. Ein Grad macht rund 7 % aus. Der Rechner nimmt diesen Unterschied heraus, bevor er die Wärmepumpe auslegt. Ausgelegt wird auf mindestens 20 °C."),
    "Ölverbrauch im Jahr": e("Liter Heizöl mal 10 ergibt kWh. Nimm am besten den Durchschnitt mehrerer Jahre."),
    "Nutzungsgrad Kessel": e("Wie viel der Energie aus Gas oder Öl als Wärme ankommt. Der Rest geht durch den Schornstein verloren."),
    "Neue Gasheizung": e("Damit wird die Wärmepumpe verglichen: Was würde es kosten, stattdessen wieder eine Gasheizung einzubauen?"),
    "Neue Ölheizung": e("Damit wird die Wärmepumpe verglichen: Was würde es kosten, stattdessen wieder eine Ölheizung einzubauen?"),
    "Strompreis Wärmepumpe": e("Was eine kWh Strom für die Wärmepumpe kostet. Viele Versorger haben dafür einen günstigeren Tarif mit eigenem Zähler."),
    "Zins": e("Was ein Kredit kostet oder was dein Geld sonst an Zinsen bringen würde. Damit wird der Kaufpreis auf die Jahre verteilt."),
    "Betrachtung": e("Über so viele Jahre wird verglichen. Eine Heizung hält etwa 20 Jahre."),
    "Gaspreis steigt": e("Deine Annahme, wie stark Gas jedes Jahr teurer wird, samt CO₂-Preis."),
    "Ölpreis steigt": e("Deine Annahme, wie stark Öl jedes Jahr teurer wird, samt CO₂-Preis."),
    "Strompreis steigt": e("Deine Annahme, wie stark Strom jedes Jahr teurer wird."),
  });
})();
