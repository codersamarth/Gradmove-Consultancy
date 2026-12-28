// Loaded only when someone downloads, because the PDF library is large.
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, PDFName, PDFString, rgb, type PDFFont } from 'pdf-lib';
import { page as sheet, type Face, type Layout } from './layout';

export async function makePdf(layout: Layout, name: string, fonts: Record<Face, ArrayBuffer>): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(`${name} CV`, { showInWindowTitleBar: true });
  doc.setAuthor(name);
  const embedded = {} as Record<Face, PDFFont>;
  for (const face of Object.keys(fonts) as Face[]) embedded[face] = await doc.embedFont(fonts[face], { subset: true });
  const ink = rgb(0.07, 0.07, 0.07);

  for (const ops of layout.pages) {
    const page = doc.addPage([sheet.width, sheet.height]);
    const links = [];
    for (const op of ops) {
      const y = sheet.height - op.y;
      if (op.kind === 'rule') {
        page.drawLine({ start: { x: op.x, y }, end: { x: op.x + op.width, y }, thickness: 0.6, color: ink });
        continue;
      }
      page.drawText(op.text, { x: op.x, y, size: op.size, font: embedded[op.face], color: ink });
      if (op.href) {
        links.push(doc.context.register(doc.context.obj({
          Type: 'Annot', Subtype: 'Link', Border: [0, 0, 0],
          Rect: [op.x, y - op.size * 0.25, op.x + op.width, y + op.size * 0.8],
          A: { Type: 'Action', S: 'URI', URI: PDFString.of(op.href) },
        })));
      }
    }
    if (links.length) page.node.set(PDFName.of('Annots'), doc.context.obj(links));
  }
  return doc.save();
}
