/**
 * Draws the picture of every ready-made design in src/data/readyDesigns.json.
 * Run `node scripts/build-ready-designs.js` after changing a design's case, colour, charms or layout.
 * Charm x/y are the centre of the charm, as a fraction of the case photo.
 */
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const WIDTH = 900;
const HEIGHT = 1200;
// The designer draws a charm at 100px x size on a case photo about 262px wide; keep the same proportion.
const CHARM_BASE = (WIDTH / 262) * 100;
const OUT_DIR = 'public/images/ReadyDesigns';

const products = JSON.parse(fs.readFileSync('src/data/products.json', 'utf8'));
const designs = JSON.parse(fs.readFileSync('src/data/readyDesigns.json', 'utf8'));
fs.mkdirSync(OUT_DIR, { recursive: true });

for (const design of designs) {
  const caseData = products.cases.find((c) => c.type === design.caseType);
  const colour = caseData?.colors.find((c) => c.color === design.color);
  if (!colour) throw new Error(`${design.slug}: case or colour not found`);

  const layers = await Promise.all(
    design.charms.map(async ({ category, id, x, y, rotate = 0 }) => {
      const pin = products.pins[category]?.find((p) => p.id === id);
      if (!pin) throw new Error(`${design.slug}: charm ${category} ${id} not found`);
      const size = Math.round(CHARM_BASE * (pin.size ?? 0.5));
      const charm = await sharp(path.join('public', pin.src))
        .resize(size, size, { fit: 'inside' })
        .png()
        .toBuffer();
      const { data, info } = await sharp(charm)
        .rotate(rotate, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toBuffer({ resolveWithObject: true });
      return {
        input: data,
        left: Math.round(x * WIDTH - info.width / 2),
        top: Math.round(y * HEIGHT - info.height / 2),
      };
    })
  );

  const base = await sharp(path.join('public', colour.image)).resize(WIDTH, HEIGHT, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  await sharp(base).composite(layers).webp({ quality: 86 }).toFile(path.join(OUT_DIR, `${design.slug}.webp`));
  console.log(`${design.slug}.webp`);
}
