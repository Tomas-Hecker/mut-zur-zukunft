/* Schreibt eine echte Excel-Datei (.xlsx) im Browser, ohne fremde Bibliothek.
   Excel.datei([{ name, breiten: [..], fest: Zeilen, zeilen: [[Zelle, …], …] }]) → Promise<Blob>
   Zelle: null, Zahl, Text, oder { v, s } mit Stil s: titel, kopf, datum, n0, n1, n2, fett, grau */
(function () {
  const STIL = { norm: 0, titel: 1, kopf: 2, datum: 3, n0: 4, n1: 5, n2: 6, fett: 7, grau: 8, n2f: 9 };
  const esc = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const sp = i => { let s = ""; for (i++; i; i = (i - 1) / 26 | 0) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
  const KOPF = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main", RN = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  function blatt(b) {
    const o = [KOPF, `<worksheet xmlns="${NS}"><sheetViews><sheetView workbookViewId="0" showGridLines="${b.fest ? 1 : 0}">${b.fest ? `<pane ySplit="${b.fest}" topLeftCell="A${b.fest + 1}" activePane="bottomLeft" state="frozen"/>` : ""}</sheetView></sheetViews><cols>${b.breiten.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>`];
    b.zeilen.forEach((z, r) => {
      let s = `<row r="${r + 1}">`;
      z.forEach((c, i) => {
        if (c === null || c === undefined || c === "") return;
        const w = typeof c === "object" ? c : { v: c }, st = STIL[w.s] || 0, a = sp(i) + (r + 1); if (w.v === null || w.v === undefined) return;
        s += typeof w.v === "number" ? (isFinite(w.v) ? `<c r="${a}" s="${st}"><v>${w.v}</v></c>` : "") : `<c r="${a}" s="${st}" t="inlineStr"><is><t xml:space="preserve">${esc(w.v)}</t></is></c>`;
      });
      o.push(s + "</row>");
    });
    o.push(`</sheetData>${b.filter ? `<autoFilter ref="${b.filter}"/>` : ""}<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/></worksheet>`);
    return o.join("");
  }
  const XF = (n, f, fi, al = "") => `<xf numFmtId="${n}" fontId="${f}" fillId="${fi}" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1"${al ? ' applyAlignment="1"' : ""}>${al}</xf>`;
  const STILE = KOPF + `<styleSheet xmlns="${NS}"><numFmts count="2"><numFmt numFmtId="164" formatCode="dd\\.mm\\.yyyy\\ hh:mm"/><numFmt numFmtId="165" formatCode="#,##0.0"/></numFmts><fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="16"/><color rgb="FF36452A"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><sz val="11"/><color rgb="FF5D6552"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEEF1E4"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="10">${XF(0, 0, 0)}${XF(0, 1, 0)}${XF(0, 2, 2, '<alignment vertical="center" wrapText="1"/>')}${XF(164, 0, 0)}${XF(3, 0, 0)}${XF(165, 0, 0)}${XF(4, 0, 0)}${XF(165, 2, 0)}${XF(0, 3, 0)}${XF(4, 2, 0)}</cellXfs><cellStyles count="1"><cellStyle name="Standard" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  let T = null;
  function crc(u) { if (!T) T = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; }); let c = ~0; for (let i = 0; i < u.length; i++) c = T[(c ^ u[i]) & 255] ^ c >>> 8; return ~c >>> 0; }
  async function packen(u) { if (typeof CompressionStream === "undefined") return null; try { return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer()); } catch (e) { return null; } }
  async function zip(D) {
    const teile = [], verz = []; let pos = 0, j = new Date(); const zeit = j.getHours() << 11 | j.getMinutes() << 5 | j.getSeconds() >> 1, tag = j.getFullYear() - 1980 << 9 | j.getMonth() + 1 << 5 | j.getDate();
    for (const [name, text] of D) {
      const n = new TextEncoder().encode(name), u = new TextEncoder().encode(text), p = await packen(u), d = p || u, c = crc(u);
      const h = (sig, len) => { const v = new DataView(new ArrayBuffer(len)); v.setUint32(0, sig, true); const o = len === 46 ? 6 : 4; if (len === 46) v.setUint16(4, 20, true); [[20, 2], [0x800, 2], [p ? 8 : 0, 2], [zeit, 2], [tag, 2], [c, 4], [d.length, 4], [u.length, 4], [n.length, 2]].reduce((a, [x, b]) => { b === 2 ? v.setUint16(a, x, true) : v.setUint32(a, x, true); return a + b; }, o); return v; };
      teile.push(h(0x04034b50, 30), n, d); const z = h(0x02014b50, 46); z.setUint32(42, pos, true); verz.push(z, n); pos += 30 + n.length + d.length;
    }
    const gr = verz.reduce((a, x) => a + x.byteLength, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, D.length, true); e.setUint16(10, D.length, true); e.setUint32(12, gr, true); e.setUint32(16, pos, true);
    return new Blob([...teile, ...verz, e], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }
  function datei(B) {
    const typ = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
    return zip([
      ["[Content_Types].xml", KOPF + `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${typ}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${typ}styles+xml"/>${B.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${typ}worksheet+xml"/>`).join("")}</Types>`],
      ["_rels/.rels", KOPF + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${RN}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ["xl/workbook.xml", KOPF + `<workbook xmlns="${NS}" xmlns:r="${RN}"><sheets>${B.map((b, i) => `<sheet name="${esc(b.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
      ["xl/_rels/workbook.xml.rels", KOPF + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${B.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${RN}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${B.length + 1}" Type="${RN}/styles" Target="styles.xml"/></Relationships>`],
      ["xl/styles.xml", STILE], ...B.map((b, i) => [`xl/worksheets/sheet${i + 1}.xml`, blatt(b)])]);
  }
  window.Excel = { datei };
})();
