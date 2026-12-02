import {
  foxMindBlockLabels, foxMindInlineRuns, foxMindReadingMinutes,
  type FoxMindBlock, type FoxMindDocument, type FoxMindDocumentMeta,
} from './foxmind-document.ts';
import { encodeStoredZip } from './text-document.ts';

/**
 * Word editable con la plantilla FoxMind (F0): Nunito para títulos y etiquetas,
 * Literata para el texto corrido, sangría de primera línea entre párrafos,
 * justificado con división silábica automática y bloques con su color.
 * Si se entrega el PNG del trazo del logo (ya atenuado al 6 %, como
 * public/foxmind/foxmind-trazo-marca.png), va como marca de agua detrás del texto.
 */

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PR = 'http://schemas.openxmlformats.org/package/2006/relationships';
const CT = 'application/vnd.openxmlformats-officedocument.wordprocessingml';
const header = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const xml = (value: string) => value.replace(/[&<>"']/gu, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[char]!));
const hex = (value: string) => value.replace('#', '').toUpperCase();

export const foxMindPalette = {
  ink: '#1c2e3b', inkSoft: '#2f4453', muted: '#4d6170', faint: '#7b8d99', line: '#d3dee6',
  lake: '#1b3a52', pine: '#1d6b57', pineSoft: '#dcefe7', sky: '#d6ebf7', mist: '#f4f8f6',
  orange: '#e8590c', orangeInk: '#b8420a', orangeSoft: '#ffe9dc', violet: '#6d5bd0', violetSoft: '#ece9fb',
  trail: '#d9a66b', sun: '#ffc94d', sunSoft: '#fff4d6',
} as const;

type BlockStyle = { fill: string; accent: string; border?: string };
export const foxMindBlockStyles: Readonly<Record<Exclude<FoxMindBlock['type'], 'paragraph' | 'list'>, BlockStyle>> = {
  key: { fill: foxMindPalette.sky, accent: foxMindPalette.lake },
  definition: { fill: foxMindPalette.pineSoft, accent: foxMindPalette.pine },
  example: { fill: foxMindPalette.mist, accent: foxMindPalette.pine, border: foxMindPalette.line },
  warning: { fill: foxMindPalette.orangeSoft, accent: foxMindPalette.orangeInk },
  connection: { fill: foxMindPalette.violetSoft, accent: foxMindPalette.violet },
  check: { fill: foxMindPalette.sunSoft, accent: '#7a5600' },
  source: { fill: '#ffffff', accent: foxMindPalette.muted, border: foxMindPalette.line },
};

const sans = '<w:rFonts w:ascii="Nunito" w:hAnsi="Nunito" w:cs="Nunito"/>';
const read = '<w:rFonts w:ascii="Literata" w:hAnsi="Literata" w:cs="Literata"/>';

type RunProps = { font?: 'sans' | 'read'; bold?: boolean; italic?: boolean; caps?: boolean; color?: string; spacing?: number; size?: number };
/** Propiedades de corrida en el orden que exige el esquema de WordprocessingML. */
function rpr({ font, bold, italic, caps, color, spacing, size }: RunProps): string {
  return (font === 'sans' ? sans : font === 'read' ? read : '') + (bold ? '<w:b/>' : '') + (italic ? '<w:i/>' : '') + (caps ? '<w:caps/>' : '')
    + (color ? `<w:color w:val="${hex(color)}"/>` : '') + (spacing ? `<w:spacing w:val="${spacing}"/>` : '') + (size ? `<w:sz w:val="${size}"/>` : '');
}
function run(text: string, props = ''): string {
  return `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ''}<w:t xml:space="preserve">${xml(text)}</w:t></w:r>`;
}
function inline(text: string, base: RunProps = {}, termColor: string = foxMindPalette.pine): string {
  return foxMindInlineRuns(text).map(part => part.style === 'term'
    ? run(part.text, rpr({ ...base, font: 'sans', bold: true, color: termColor }))
    : run(part.text, rpr(part.style === 'italic' ? { ...base, italic: !base.italic } : base))).join('');
}
function paragraph(content: string, props = ''): string {
  return `<w:p>${props ? `<w:pPr>${props}</w:pPr>` : ''}${content}</w:p>`;
}
function label(text: string, color: string, size = 17): string {
  return run(text.toLocaleUpperCase('es'), rpr({ font: 'sans', bold: true, caps: true, color, spacing: 20, size }));
}

export type FoxMindDocxOptions = { watermarkPng?: Uint8Array; watermarkSize?: { width: number; height: number } };

export function createFoxMindDocx(document: FoxMindDocument, meta: FoxMindDocumentMeta, options: FoxMindDocxOptions = {}): Uint8Array {
  const subject = meta.subjectColor && /^#[0-9a-f]{6}$/iu.test(meta.subjectColor) ? meta.subjectColor : foxMindPalette.pine;
  const body: string[] = [];
  // Franja de la materia y ruta en el plan.
  body.push(paragraph('', `<w:pBdr><w:top w:val="single" w:sz="36" w:space="0" w:color="${hex(subject)}"/></w:pBdr><w:spacing w:after="160"/>`));
  if (meta.trail.length) {
    body.push(paragraph(meta.trail.map((step, index) => run(index ? `  ›  ${step}` : step,
      rpr({ font: 'sans', bold: true, color: index ? foxMindPalette.muted : subject, size: 19 }))).join(''), '<w:spacing w:after="120"/>'));
  }
  body.push(paragraph(inline(document.title), '<w:pStyle w:val="Title"/>'));
  // Subrayado naranja corto: borde inferior de un párrafo con sangría derecha grande.
  body.push(paragraph('', `<w:pBdr><w:bottom w:val="single" w:sz="36" w:space="0" w:color="${hex(foxMindPalette.orange)}"/></w:pBdr><w:spacing w:after="200"/><w:ind w:right="8500"/><w:rPr><w:sz w:val="4"/></w:rPr>`));
  if (document.dek) body.push(paragraph(inline(document.dek, { italic: true }), '<w:pStyle w:val="Dek"/>'));
  // Fila de datos.
  const facts: [string, string][] = [];
  if (meta.preparedFor) facts.push(['Preparado para', meta.preparedFor]);
  if (meta.date) facts.push(['Fecha', meta.date]);
  if (meta.level) facts.push(['Nivel', meta.level]);
  facts.push(['Lectura', `${foxMindReadingMinutes(document)} min`]);
  body.push(`<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders><w:top w:val="single" w:sz="4" w:color="${hex(foxMindPalette.line)}"/><w:insideV w:val="single" w:sz="4" w:color="${hex(foxMindPalette.line)}"/></w:tblBorders><w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="320" w:type="dxa"/></w:tblCellMar><w:tblLook w:val="0000"/></w:tblPr><w:tblGrid>${facts.map(() => '<w:gridCol/>').join('')}</w:tblGrid><w:tr>${facts.map(([name, value], index) => `<w:tc><w:tcPr><w:tcW w:w="0" w:type="auto"/>${index ? '<w:tcMar><w:left w:w="240" w:type="dxa"/></w:tcMar>' : ''}</w:tcPr>${paragraph(label(name, foxMindPalette.faint, 15), '<w:spacing w:before="120" w:after="0"/>')}${paragraph(run(value, rpr({ font: 'sans', bold: true, size: 20 })), '<w:spacing w:after="120"/>')}</w:tc>`).join('')}</w:tr></w:tbl>`);
  // Ruta.
  if (document.objectives.length) {
    body.push(paragraph(label('Tu ruta', foxMindPalette.lake, 18), '<w:spacing w:before="280" w:after="100"/>'));
    body.push(paragraph(run('Al terminar vas a poder:', rpr({ font: 'sans', color: foxMindPalette.muted, size: 20 })), '<w:spacing w:after="60"/>'));
    for (const objective of document.objectives) body.push(paragraph(inline(objective, { font: 'sans', bold: true }), '<w:pStyle w:val="Route"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>'));
  }
  let listId = 2;
  const lists: boolean[] = [true];
  document.sections.forEach((section, index) => {
    if (section.heading) body.push(paragraph(run(`${index + 1} `, `<w:color w:val="${hex(foxMindPalette.orange)}"/>`) + inline(section.heading), '<w:pStyle w:val="Heading1"/>'));
    for (const note of section.notes) {
      body.push(paragraph(run(note.term, rpr({ font: 'sans', bold: true, size: 18 })) + run(`  ${note.text}`, rpr({ font: 'sans', color: foxMindPalette.muted, size: 18 })),
        `<w:pBdr><w:left w:val="single" w:sz="12" w:space="8" w:color="${hex(foxMindPalette.trail)}"/></w:pBdr><w:spacing w:after="80"/><w:ind w:left="5200"/><w:jc w:val="left"/>`));
    }
    let previous: FoxMindBlock['type'] | 'start' = 'start';
    for (const block of section.blocks) {
      if (block.type === 'paragraph') {
        for (const [at, text] of block.text.split(/\n{2,}/u).entries()) {
          const indent = previous === 'paragraph' || at > 0;
          body.push(paragraph(inline(text), `<w:pStyle w:val="${indent ? 'BodyIndent' : 'BodyText'}"/>`));
        }
      } else if (block.type === 'list') {
        lists.push(block.ordered);
        const id = listId++;
        for (const item of block.items) body.push(paragraph(inline(item), `<w:pStyle w:val="BodyText"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="${id}"/></w:numPr><w:ind w:left="567" w:hanging="283"/><w:jc w:val="left"/>`));
      } else {
        const style = foxMindBlockStyles[block.type];
        const border = style.border ? `<w:pBdr><w:top w:val="single" w:sz="4" w:space="6" w:color="${hex(style.border)}"/><w:left w:val="single" w:sz="4" w:space="6" w:color="${hex(style.border)}"/><w:bottom w:val="single" w:sz="4" w:space="6" w:color="${hex(style.border)}"/><w:right w:val="single" w:sz="4" w:space="6" w:color="${hex(style.border)}"/></w:pBdr>` : `<w:pBdr><w:left w:val="single" w:sz="24" w:space="8" w:color="${hex(style.accent)}"/></w:pBdr>`;
        const props = `<w:pStyle w:val="Block"/>${border}<w:shd w:val="clear" w:color="auto" w:fill="${hex(style.fill)}"/>`;
        const title = block.type === 'definition' ? `${foxMindBlockLabels.definition} · ${block.term}` : foxMindBlockLabels[block.type];
        let content = label(title, style.accent) + '<w:r><w:br/></w:r>';
        if (block.type === 'check') content += inline(block.question, { font: 'read' }) + '<w:r><w:br/></w:r>' + run('Respuesta: ', rpr({ font: 'sans', bold: true, color: style.accent, size: 19 })) + inline(block.answer, { font: 'read', italic: true });
        else content += inline(block.text, { font: 'read' });
        body.push(paragraph(content, props));
      }
      previous = block.type;
    }
  });
  if (document.checks.length) {
    body.push(paragraph(run('Para comprobar'), `<w:pStyle w:val="Heading1"/><w:pBdr><w:top w:val="single" w:sz="12" w:space="6" w:color="${hex(foxMindPalette.ink)}"/></w:pBdr>`));
    lists.push(true);
    const id = listId++;
    for (const check of document.checks) {
      body.push(paragraph(inline(check.question), `<w:pStyle w:val="BodyText"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="${id}"/></w:numPr><w:spacing w:after="40"/><w:ind w:left="567" w:hanging="340"/>`));
      body.push(paragraph(run('Respuesta: ', rpr({ font: 'sans', bold: true, color: foxMindPalette.pine, size: 19 })) + inline(check.answer, { italic: true, color: foxMindPalette.muted }), '<w:pStyle w:val="BodyText"/><w:spacing w:after="200"/><w:ind w:left="567"/>'));
    }
  }
  if (document.sources.length) {
    body.push(paragraph(label('Fuentes', foxMindPalette.ink, 16), `<w:pBdr><w:top w:val="single" w:sz="4" w:space="6" w:color="${hex(foxMindPalette.line)}"/></w:pBdr><w:spacing w:before="320" w:after="80"/>`));
    document.sources.forEach((source, index) => body.push(paragraph(run(`${index + 1}  `, `${sans}<w:b/><w:color w:val="${hex(foxMindPalette.orangeInk)}"/>`) + inline(source), '<w:pStyle w:val="Source"/>')));
  }

  const watermark = options.watermarkPng;
  const headerXml = `${header}<w:hdr xmlns:w="${W}" xmlns:r="${R}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">`
    + paragraph(run('FoxMind', rpr({ font: 'sans', bold: true, color: foxMindPalette.lake, size: 20 }))
      + '<w:r><w:tab/></w:r>' + label(meta.kindLabel, foxMindPalette.orangeInk, 16)
      + (meta.serial ? run(` · ${meta.serial}`, rpr({ font: 'sans', bold: true, caps: true, color: foxMindPalette.faint, size: 16 })) : '')
      + (watermark ? watermarkDrawing(options.watermarkSize) : ''),
    '<w:tabs><w:tab w:val="right" w:pos="9638"/></w:tabs><w:spacing w:after="0"/>')
    + '</w:hdr>';
  const topic = meta.trail.at(-1) ?? document.title;
  const footerXml = `${header}<w:ftr xmlns:w="${W}">`
    + paragraph(run(topic, rpr({ font: 'sans', bold: true, color: foxMindPalette.muted, size: 17 })) + '<w:r><w:tab/></w:r>'
      + run('Página ', rpr({ font: 'sans', color: foxMindPalette.muted, size: 17 }))
      + `<w:r><w:rPr>${sans}<w:sz w:val="17"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>`,
    `<w:pBdr><w:top w:val="single" w:sz="4" w:space="6" w:color="${hex(foxMindPalette.line)}"/></w:pBdr><w:tabs><w:tab w:val="right" w:pos="9638"/></w:tabs>`)
    + '</w:ftr>';

  const styleRun = (font: string, size: number, color: string = foxMindPalette.ink, extra = '') => `<w:rPr>${font}${extra}<w:color w:val="${hex(color)}"/><w:sz w:val="${size}"/><w:szCs w:val="${size}"/></w:rPr>`;
  const styles = `${header}<w:styles xmlns:w="${W}"><w:docDefaults><w:rPrDefault><w:rPr>${read}<w:sz w:val="22"/><w:lang w:val="es-AR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="300" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>`
    + `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/>${styleRun(read, 22)}</w:style>`
    + `<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:after="160" w:line="264" w:lineRule="auto"/></w:pPr>${styleRun(sans, 52, foxMindPalette.ink, '<w:b/>')}</w:style>`
    + `<w:style w:type="paragraph" w:styleId="Dek"><w:name w:val="Dek"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="240"/></w:pPr>${styleRun(read, 26, foxMindPalette.inkSoft, '<w:i/>')}</w:style>`
    + `<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="BodyText"/><w:pPr><w:keepNext/><w:spacing w:before="440" w:after="160" w:line="264" w:lineRule="auto"/><w:outlineLvl w:val="0"/></w:pPr>${styleRun(sans, 32, foxMindPalette.ink, '<w:b/>')}</w:style>`
    + `<w:style w:type="paragraph" w:styleId="BodyText"><w:name w:val="Body Text"/><w:basedOn w:val="Normal"/><w:pPr><w:jc w:val="both"/></w:pPr>${styleRun(read, 22)}</w:style>`
    + `<w:style w:type="paragraph" w:styleId="BodyIndent"><w:name w:val="Body Text First Indent"/><w:basedOn w:val="BodyText"/><w:pPr><w:ind w:firstLine="400"/></w:pPr></w:style>`
    + `<w:style w:type="paragraph" w:styleId="Block"><w:name w:val="FoxMind Block"/><w:basedOn w:val="Normal"/><w:pPr><w:keepLines/><w:spacing w:before="200" w:after="200" w:line="288" w:lineRule="auto"/><w:ind w:left="170" w:right="170"/></w:pPr>${styleRun(read, 21)}</w:style>`
    + `<w:style w:type="paragraph" w:styleId="Route"><w:name w:val="FoxMind Route"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="80"/><w:ind w:left="454" w:hanging="454"/></w:pPr>${styleRun(sans, 21)}</w:style>`
    + `<w:style w:type="paragraph" w:styleId="Source"><w:name w:val="FoxMind Source"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="80"/><w:ind w:left="397" w:hanging="397"/></w:pPr>${styleRun(read, 19, foxMindPalette.muted)}</w:style>`
    + '</w:styles>';
  const numbering = `${header}<w:numbering xmlns:w="${W}">`
    + [false, true].map((ordered, id) => `<w:abstractNum w:abstractNumId="${id}"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="${ordered ? 'decimal' : 'bullet'}"/><w:lvlText w:val="${ordered ? '%1.' : '•'}"/><w:lvlJc w:val="left"/><w:rPr>${sans}<w:b/><w:color w:val="${hex(foxMindPalette.orange)}"/></w:rPr></w:lvl></w:abstractNum>`).join('')
    + lists.map((ordered, index) => `<w:num w:numId="${index + 1}"><w:abstractNumId w:val="${Number(ordered)}"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>`).join('')
    + '</w:numbering>';
  const settings = `${header}<w:settings xmlns:w="${W}"><w:autoHyphenation/><w:consecutiveHyphenLimit w:val="2"/><w:hyphenationZone w:val="425"/><w:defaultTabStop w:val="709"/><w:characterSpacingControl w:val="doNotCompress"/><w:themeFontLang w:val="es-AR"/></w:settings>`;
  const document_ = `${header}<w:document xmlns:w="${W}" xmlns:r="${R}"><w:body>${body.join('')}`
    + '<w:sectPr><w:headerReference w:type="default" r:id="rIdHeader"/><w:footerReference w:type="default" r:id="rIdFooter"/>'
    + '<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1361" w:right="1134" w:bottom="1247" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>';
  const relationships = [['rIdStyles', 'styles', 'styles.xml'], ['rIdNumbering', 'numbering', 'numbering.xml'], ['rIdSettings', 'settings', 'settings.xml'], ['rIdHeader', 'header', 'header1.xml'], ['rIdFooter', 'footer', 'footer1.xml']]
    .map(([id, type, target]) => `<Relationship Id="${id}" Type="${R}/${type}" Target="${target}"/>`).join('');
  const overrides = [['document', 'document.main'], ['styles', 'styles'], ['numbering', 'numbering'], ['settings', 'settings'], ['header1', 'header'], ['footer1', 'footer']]
    .map(([part, type]) => `<Override PartName="/word/${part}.xml" ContentType="${CT}.${type}+xml"/>`).join('');
  const entries: (string | Uint8Array)[][] = [
    ['[Content_Types].xml', `${header}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${watermark ? '<Default Extension="png" ContentType="image/png"/>' : ''}${overrides}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`],
    ['_rels/.rels', `${header}<Relationships xmlns="${PR}"><Relationship Id="rId1" Type="${R}/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`],
    ['docProps/core.xml', `${header}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${xml(document.title)}</dc:title><dc:creator>FoxMind</dc:creator><dc:language>es-AR</dc:language></cp:coreProperties>`],
    ['word/_rels/document.xml.rels', `${header}<Relationships xmlns="${PR}">${relationships}</Relationships>`],
    ['word/document.xml', document_],
    ['word/styles.xml', styles],
    ['word/numbering.xml', numbering],
    ['word/settings.xml', settings],
    ['word/header1.xml', headerXml],
    ['word/footer1.xml', footerXml],
  ];
  if (watermark) {
    entries.push(['word/_rels/header1.xml.rels', `${header}<Relationships xmlns="${PR}"><Relationship Id="rIdMark" Type="${R}/image" Target="media/foxmind-trazo.png"/></Relationships>`]);
    entries.push(['word/media/foxmind-trazo.png', watermark]);
  }
  return encodeStoredZip(entries);
}

/** Trazo del logo detrás del texto, sobre el margen derecho y a baja opacidad. */
function watermarkDrawing(size = { width: 1, height: 1 }): string {
  const emuPerMm = 36000;
  const width = 95 * emuPerMm;
  const height = Math.round(width * size.height / Math.max(1, size.width));
  return `<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="0" behindDoc="1" locked="1" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/>`
    + `<wp:positionH relativeFrom="page"><wp:align>right</wp:align></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>${Math.round(150 * emuPerMm)}</wp:posOffset></wp:positionV>`
    + `<wp:extent cx="${width}" cy="${height}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="1" name="Marca de agua FoxMind" descr=""/><wp:cNvGraphicFramePr/>`
    + `<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="1" name="foxmind-trazo.png"/><pic:cNvPicPr/></pic:nvPicPr>`
    + `<pic:blipFill><a:blip r:embed="rIdMark"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>`
    + `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${width}" cy="${height}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:anchor></w:drawing></w:r>`;
}
