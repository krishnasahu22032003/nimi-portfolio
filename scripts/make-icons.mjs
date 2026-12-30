/* Run once from the project folder:  node scripts/make-icons.mjs
   Makes every other icon and the link-preview image from YOUR app/icon.png.
   app/icon.png is left as it is, unless it isn't square (then the original is kept as icon-original.png). */
import sharp from "sharp";
import { readFile, writeFile } from "node:fs/promises";

const SOURCE = "app/icon.png";
const WHITE = { r: 255, g: 255, b: 255, alpha: 1 };

const original = await readFile(SOURCE);
const { width, height } = await sharp(original).metadata();
const logo = await sharp(original).trim().png().toBuffer(); // cut away the empty border

/* logo centred on a white square; `fill` = share of the square it occupies */
async function square(size, fill = 0.9) {
  const inner = Math.round(size * fill);
  const art = await sharp(logo).resize(inner, inner, { fit: "inside" }).png().toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background: WHITE } })
    .composite([{ input: art, gravity: "centre" }])
    .ensureAlpha()
    .png()
    .toBuffer();
}

/* a .ico file is a small header followed by the PNG */
function ico(png, size) {
  const head = Buffer.alloc(22);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(1, 4);
  head.writeUInt8(size, 6);
  head.writeUInt8(size, 7);
  head.writeUInt16LE(1, 10);
  head.writeUInt16LE(32, 12);
  head.writeUInt32LE(png.length, 14);
  head.writeUInt32LE(22, 18);
  return Buffer.concat([head, png]);
}

await writeFile("app/favicon.ico", ico(await square(48, 0.96), 48));
if (width !== height || width < 48) {
  // Google wants a square icon
  await writeFile("icon-original.png", original);
  await writeFile(SOURCE, await square(192));
  console.log(`app/icon.png was ${width}x${height}, so it was made square`);
}
await writeFile("app/apple-icon.png", await square(180, 0.78));
await writeFile("public/icon-192.png", await square(192));
await writeFile("public/icon-512.png", await square(512));

const big = await sharp(logo).resize(420, 420, { fit: "inside" }).png().toBuffer();
await sharp({ create: { width: 1200, height: 630, channels: 4, background: WHITE } })
  .composite([{ input: big, gravity: "centre" }])
  .png()
  .toFile("app/opengraph-image.png");

console.log("Icons created from", SOURCE);