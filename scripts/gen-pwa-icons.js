const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

const svgPath = path.join(process.cwd(), "public", "logo.svg");
const outDir = path.join(process.cwd(), "public", "icons");
fs.mkdirSync(outDir, { recursive: true });

async function run() {
  const svg = fs.readFileSync(svgPath);
  for (const size of [192, 512]) {
    const out = path.join(outDir, `icon-${size}.png`);
    await sharp(svg, { density: 512 })
      .resize(size, size, {
        fit: "contain",
        background: { r: 15, g: 23, b: 42, alpha: 1 }, // #0F172A midnight
      })
      .png()
      .toFile(out);
    console.log("Wrote", out);
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
