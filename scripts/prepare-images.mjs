/**
 * Prépare les photos du site à partir des originaux de public/images/.
 * Les originaux ne sont jamais modifiés : les versions web vont dans public/images/site/.
 *
 * Sur la photo extérieure : les panneaux d'agence (téléphones, portrait) sont recouverts en
 * prolongeant les barreaux de la clôture, et la plaque d'immatriculation est floutée.
 *
 * Usage : npm run images
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const SRC = "public/images";
const OUT = "public/images/site";
const MANIFEST = "src/config/photos.generated.json";
mkdirSync(OUT, { recursive: true });

const original = (time) => path.join(SRC, `photo_2026-12-16_${time}.jpg`);

/** Prolonge verticalement la bande [fromY, fromY+fromH] pour recouvrir la zone cible. */
async function stretchUp(input, { left, width, top, bottom, fromY, fromH }) {
  const height = bottom - top;
  const strip = await sharp(input)
    .extract({ left, top: fromY, width, height: fromH })
    .resize(width, height, { fit: "fill", kernel: "cubic" })
    .removeAlpha()
    .toBuffer();
  const mask = Buffer.from(
    `<svg width="${width}" height="${height}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0.93" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`,
  );
  return {
    input: await sharp(strip).ensureAlpha().composite([{ input: mask, blend: "dest-in" }]).png().toBuffer(),
    left,
    top,
  };
}

async function retouchedExterior() {
  const file = original("00-55-40");
  const plate = { left: 138, top: 806, width: 46, height: 26 };
  return sharp(file)
    .composite([
      await stretchUp(file, { left: 726, width: 48, top: 717, bottom: 759, fromY: 757, fromH: 22 }),
      await stretchUp(file, { left: 801, width: 64, top: 716, bottom: 777, fromY: 775, fromH: 17 }),
      { input: await sharp(file).extract(plate).blur(9).toBuffer(), left: plate.left, top: plate.top },
    ])
    .png()
    .toBuffer();
}

async function main() {
  const hasExterior = existsSync(original("00-55-40"));
  const exterior = hasExterior ? await retouchedExterior() : null;
  if (!hasExterior) console.warn("Original extérieur absent : les versions déjà générées sont conservées.");

  const jobs = [
    { name: "exterieur", input: exterior, crop: { left: 0, top: 6, width: 1280, height: 1088 }, width: 1920 },
    { name: "terrasse", input: exterior, crop: { left: 420, top: 470, width: 600, height: 420 }, width: 1200 },
    { name: "salon", input: original("00-55-42") },
    { name: "salon-canape", input: original("00-55-19") },
    { name: "salon-television", input: original("00-55-53") },
    { name: "cuisine", input: original("00-55-44") },
    { name: "chambre-parentale", input: original("00-55-47") },
    { name: "chambre-deux-lits-1", input: original("00-56-03") },
    { name: "chambre-deux-lits-2", input: original("00-56-00") },
    { name: "illustration", input: original("00-55-50"), crop: { left: 0, top: 0, width: 1280, height: 799 } },
  ];

  const manifest = {};
  for (const { name, input, crop, width } of jobs) {
    const out = path.join(OUT, `${name}.jpg`);
    if (input && (Buffer.isBuffer(input) || existsSync(input))) {
      let img = sharp(input);
      if (crop) img = sharp(await img.extract(crop).toBuffer());
      if (width) img = img.resize(width, null, { kernel: "lanczos3" }).sharpen({ sigma: 0.8 });
      await img.jpeg({ quality: 84, mozjpeg: true }).toFile(out);
    }
    if (!existsSync(out)) {
      console.warn(`Image ignorée (introuvable) : ${name}`);
      continue;
    }
    const meta = await sharp(out).metadata();
    const tiny = await sharp(out).resize(12).jpeg({ quality: 45 }).toBuffer();
    manifest[name] = {
      src: `/images/site/${name}.jpg`,
      width: meta.width,
      height: meta.height,
      blur: `data:image/jpeg;base64,${tiny.toString("base64")}`,
    };
    console.log(`${name} : ${meta.width}×${meta.height}`);
  }

  // Image de partage (Open Graph) : la vraie photo du mobil-home, cadrée sur la terrasse.
  const exteriorOut = path.join(OUT, "exterieur.jpg");
  if (existsSync(exteriorOut)) {
    await sharp(exteriorOut).extract({ left: 0, top: 480, width: 1920, height: 1008 }).resize(1200, 630).jpeg({ quality: 86 }).toFile(path.join(OUT, "partage.jpg"));
  }
  mkdirSync(path.dirname(MANIFEST), { recursive: true });
  writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
}

await main();
