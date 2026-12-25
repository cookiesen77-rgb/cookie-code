#!/usr/bin/env node
// 从 assets/ascii/cookie-mark.svg 生成 Cookie Code 的全套 ASCII 风格图标（PNG / ICO）。
// 只用 Node 内置模块：不依赖 Icon Composer、ImageMagick 或任何 npm 包。
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";
import * as NodeURL from "node:url";
import * as NodeZlib from "node:zlib";

const REPO_ROOT = NodePath.resolve(NodePath.dirname(NodeURL.fileURLToPath(import.meta.url)), "..");
const SOURCE_SVG = NodePath.join(REPO_ROOT, "assets/ascii/cookie-mark.svg");

const RAMP = " .:-=+*#%@";
const FONT_HEIGHT = 7;
const SUB_SAMPLES = 4;

// 5x7 位图字体，与 RAMP 一一对应；空格不画。
const GLYPHS = {
  ".": [".....", ".....", ".....", ".....", ".....", "..##.", "..##."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "=": [".....", ".....", "#####", ".....", "#####", ".....", "....."],
  "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
  "*": [".....", "..#..", "#.#.#", ".###.", "#.#.#", "..#..", "....."],
  "#": [".#.#.", ".#.#.", "#####", ".#.#.", "#####", ".#.#.", ".#.#."],
  "%": ["##..#", "##.#.", "...#.", "..#..", ".#...", ".#.##", "#..##"],
  "@": [".###.", "#...#", "#.###", "#.#.#", "#.###", "#....", ".###."],
};

// 图标槽位与 scripts/lib/brand-assets.ts 的 BRAND_ASSET_PATHS 保持一致。
const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256];
const VARIANTS = [
  {
    label: "production",
    dir: "assets/prod",
    prefix: "black-",
    webPrefix: "cookie-black-web-",
    publicIcons: false,
  },
  {
    label: "nightly",
    dir: "assets/nightly",
    prefix: "nightly-",
    webPrefix: "nightly-web-",
    publicIcons: false,
  },
  {
    label: "development",
    dir: "assets/dev",
    prefix: "blueprint-",
    webPrefix: "blueprint-web-",
    publicIcons: true,
  },
];

export function parseSvgGeometry(svg) {
  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1]?.trim().split(/\s+/).map(Number);
  const stops = [...svg.matchAll(/<stop[^>]*offset="([^"]+)"[^>]*stop-color="([^"]+)"/g)].map(
    (match) => ({ offset: Number(match[1]), color: parseHex(match[2]) }),
  );
  const gradient =
    /<linearGradient[^>]*x1="([^"]+)"[^>]*y1="([^"]+)"[^>]*x2="([^"]+)"[^>]*y2="([^"]+)"/.exec(svg);
  const ring =
    /<path[^>]*\sd="M(\d+) (\d+)a(\d+) [\d.]+ 0 1 1 0 (\d+)a(\d+) [\d.]+ 0 1 1 0-?(\d+)zM(\d+) (\d+)a(\d+) [\d.]+ 0 1 0 0 (\d+)a(\d+) [\d.]+ 0 1 0 0-?(\d+)z"/.exec(
      svg,
    );
  const bites = [
    ...svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"[^>]*fill="#000"/g),
  ].map((match) => ({ x: Number(match[1]), y: Number(match[2]), r: Number(match[3]) }));
  if (
    !viewBox ||
    viewBox.length !== 4 ||
    stops.length < 2 ||
    !gradient ||
    !ring ||
    bites.length === 0
  ) {
    throw new Error(`无法从 ${SOURCE_SVG} 解析出品牌几何参数`);
  }
  return {
    viewBox: { x: viewBox[0], y: viewBox[1], width: viewBox[2], height: viewBox[3] },
    stops,
    gradient: {
      x1: Number(gradient[1]),
      y1: Number(gradient[2]),
      x2: Number(gradient[3]),
      y2: Number(gradient[4]),
    },
    ring: {
      // 路径从圆顶起画，圆心在起点下方一个半径处。
      outer: { x: Number(ring[1]), y: Number(ring[2]) + Number(ring[3]), r: Number(ring[3]) },
      inner: { x: Number(ring[7]), y: Number(ring[8]) + Number(ring[9]), r: Number(ring[9]) },
    },
    bites,
  };
}

function parseHex(hex) {
  const value = hex.replace("#", "");
  return [0, 2, 4].map((offset) => Number.parseInt(value.slice(offset, offset + 2), 16));
}

function isInsideMark(geometry, x, y) {
  const { outer, inner } = geometry.ring;
  const distanceOuter = Math.hypot(x - outer.x, y - outer.y);
  if (distanceOuter > outer.r) return false;
  if (Math.hypot(x - inner.x, y - inner.y) < inner.r) return false;
  return !geometry.bites.some((bite) => Math.hypot(x - bite.x, y - bite.y) < bite.r);
}

function colorAt(geometry, x, y) {
  const { x1, y1, x2, y2 } = geometry.gradient;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const raw = ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy);
  const t = Math.min(1, Math.max(0, raw));
  const [first, second] = geometry.stops;
  const span = second.offset - first.offset;
  const local = span === 0 ? 0 : Math.min(1, Math.max(0, (t - first.offset) / span));
  return first.color.map((channel, index) =>
    Math.round(channel + (second.color[index] - channel) * local),
  );
}

function sampleIntoGeometry(geometry, size, inset, x, y) {
  const body = size - inset * 2;
  return {
    svgX: geometry.viewBox.x + ((x - inset) / body) * geometry.viewBox.width,
    svgY: geometry.viewBox.y + ((y - inset) / body) * geometry.viewBox.height,
  };
}

function clampByte(value) {
  return Math.min(255, Math.max(0, Math.round(value)));
}

function createCanvas(size) {
  return new Uint8Array(size * size * 4);
}

function setPixel(canvas, size, x, y, color, alpha) {
  if (x < 0 || y < 0 || x >= size || y >= size || alpha <= 0) return;
  const offset = (y * size + x) * 4;
  const existing = canvas[offset + 3];
  if (alpha >= existing) {
    canvas[offset] = color[0];
    canvas[offset + 1] = color[1];
    canvas[offset + 2] = color[2];
    canvas[offset + 3] = clampByte(alpha);
  }
}

function fillBlock(canvas, size, left, top, width, height, color) {
  const x0 = Math.floor(left);
  const y0 = Math.floor(top);
  const x1 = Math.floor(left + width);
  const y1 = Math.floor(top + height);
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      setPixel(canvas, size, x, y, color, 255);
    }
  }
}

/** 小尺寸直接按品牌几何光栅化，缩到 16/24/32 时仍能看清圆环。 */
function renderRaster(geometry, size, inset) {
  const canvas = createCanvas(size);
  const step = 1 / SUB_SAMPLES;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let hits = 0;
      for (let sy = 0; sy < SUB_SAMPLES; sy++) {
        for (let sx = 0; sx < SUB_SAMPLES; sx++) {
          const point = sampleIntoGeometry(
            geometry,
            size,
            inset,
            x + (sx + 0.5) * step,
            y + (sy + 0.5) * step,
          );
          if (isInsideMark(geometry, point.svgX, point.svgY)) hits++;
        }
      }
      if (hits === 0) continue;
      const center = sampleIntoGeometry(geometry, size, inset, x + 0.5, y + 0.5);
      setPixel(
        canvas,
        size,
        x,
        y,
        colorAt(geometry, center.svgX, center.svgY),
        (hits / (SUB_SAMPLES * SUB_SAMPLES)) * 255,
      );
    }
  }
  return canvas;
}

function columnsForSize(size) {
  if (size >= 512) return 24;
  if (size >= 180) return 16;
  if (size >= 128) return 12;
  if (size >= 64) return 10;
  return 8;
}

export function renderAscii(geometry, size, inset, stops = geometry.stops) {
  const canvas = createCanvas(size);
  const body = size - inset * 2;
  const toned = stops === geometry.stops ? geometry : { ...geometry, stops };
  const columns = columnsForSize(size);
  const cell = body / columns;
  const scale = Math.max(1, Math.floor(cell / FONT_HEIGHT));
  const step = 1 / SUB_SAMPLES;
  for (let gy = 0; gy < columns; gy++) {
    for (let gx = 0; gx < columns; gx++) {
      let hits = 0;
      for (let sy = 0; sy < SUB_SAMPLES; sy++) {
        for (let sx = 0; sx < SUB_SAMPLES; sx++) {
          const px = inset + gx * cell + (sx + 0.5) * step * cell;
          const py = inset + gy * cell + (sy + 0.5) * step * cell;
          const point = sampleIntoGeometry(geometry, size, inset, px, py);
          if (isInsideMark(geometry, point.svgX, point.svgY)) hits++;
        }
      }
      if (hits === 0) continue;
      const coverage = hits / (SUB_SAMPLES * SUB_SAMPLES);
      const glyphKey = RAMP[Math.min(RAMP.length - 1, Math.ceil(coverage * (RAMP.length - 1)))];
      const glyph = GLYPHS[glyphKey];
      if (!glyph) continue;
      const center = sampleIntoGeometry(
        geometry,
        size,
        inset,
        inset + (gx + 0.5) * cell,
        inset + (gy + 0.5) * cell,
      );
      const color = colorAt(toned, center.svgX, center.svgY);
      const glyphWidth = 5 * scale;
      const glyphHeight = FONT_HEIGHT * scale;
      const left = inset + gx * cell + (cell - glyphWidth) / 2;
      const top = inset + gy * cell + (cell - glyphHeight) / 2;
      for (let row = 0; row < FONT_HEIGHT; row++) {
        for (let col = 0; col < 5; col++) {
          if (glyph[row][col] !== "#") continue;
          fillBlock(canvas, size, left + col * scale, top + row * scale, scale, scale, color);
        }
      }
    }
  }
  return canvas;
}

export function renderAsciiSvg(geometry, size, inset) {
  const { stops } = geometry;
  const { x1, y1, x2, y2 } = geometry.gradient;
  const body = size - inset * 2;
  const columns = columnsForSize(size);
  const cell = body / columns;
  const scale = Math.max(1, Math.floor(cell / FONT_HEIGHT));
  const rects = [];
  for (let gy = 0; gy < columns; gy++) {
    for (let gx = 0; gx < columns; gx++) {
      let hits = 0;
      for (let sy = 0; sy < SUB_SAMPLES; sy++) {
        for (let sx = 0; sx < SUB_SAMPLES; sx++) {
          const px = inset + gx * cell + ((sx + 0.5) / SUB_SAMPLES) * cell;
          const py = inset + gy * cell + ((sy + 0.5) / SUB_SAMPLES) * cell;
          const point = sampleIntoGeometry(geometry, size, inset, px, py);
          if (isInsideMark(geometry, point.svgX, point.svgY)) hits++;
        }
      }
      if (hits === 0) continue;
      const coverage = hits / (SUB_SAMPLES * SUB_SAMPLES);
      const glyphKey = RAMP[Math.min(RAMP.length - 1, Math.ceil(coverage * (RAMP.length - 1)))];
      const glyph = GLYPHS[glyphKey];
      if (!glyph) continue;
      const left = inset + gx * cell + (cell - 5 * scale) / 2;
      const top = inset + gy * cell + (cell - FONT_HEIGHT * scale) / 2;
      for (let row = 0; row < FONT_HEIGHT; row++) {
        for (let col = 0; col < 5; col++) {
          if (glyph[row][col] !== "#") continue;
          rects.push(
            `<rect x="${(left + col * scale).toFixed(2)}" y="${(top + row * scale).toFixed(2)}" width="${scale}" height="${scale}"/>`,
          );
        }
      }
    }
  }
  const stopTags = stops
    .map(
      (stop) =>
        `<stop offset="${stop.offset}" stop-color="#${stop.color.map((c) => c.toString(16).padStart(2, "0")).join("")}"/>`,
    )
    .join("");
  return (
    `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none" xmlns="http://www.w3.org/2000/svg">` +
    `<defs><linearGradient id="ck-r" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stopTags}</linearGradient></defs>` +
    `<g fill="url(#ck-r)">${rects.join("")}</g></svg>\n`
  );
}

function renderIcon(geometry, size, inset) {
  return size >= 48 ? renderAscii(geometry, size, inset) : renderRaster(geometry, size, inset);
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index++) {
    let value = index;
    for (let bit = 0; bit < 8; bit++) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[index] = value >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([length, typeBuf, data, crc]);
}

function encodePng(size, rgba) {
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", NodeZlib.deflateSync(raw, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function encodeIco(renditions) {
  const header = Buffer.alloc(6 + renditions.length * 16);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(renditions.length, 4);
  let offset = header.length;
  renditions.forEach(({ size, png }, index) => {
    const entry = 6 + index * 16;
    const encoded = size === 256 ? 0 : size;
    header[entry] = encoded;
    header[entry + 1] = encoded;
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...renditions.map((rendition) => rendition.png)]);
}

function writeIcon(relativePath, buffer) {
  const absolutePath = NodePath.join(REPO_ROOT, relativePath);
  NodeFS.mkdirSync(NodePath.dirname(absolutePath), { recursive: true });
  NodeFS.writeFileSync(absolutePath, buffer);
  console.log(`[wb-ascii-icons] wrote ${relativePath} (${buffer.length} bytes)`);
}

function main() {
  const geometry = parseSvgGeometry(NodeFS.readFileSync(SOURCE_SVG, "utf8"));
  const written = new Set();
  for (const variant of VARIANTS) {
    const emitPng = (name, size, inset) => {
      const relativePath = `${variant.dir}/${name}`;
      writeIcon(relativePath, encodePng(size, renderIcon(geometry, size, inset)));
      written.add(relativePath);
      return relativePath;
    };
    const emitIco = (name) => {
      const relativePath = `${variant.dir}/${name}`;
      const renditions = ICO_SIZES.map((size) => ({
        size,
        png: encodePng(size, renderIcon(geometry, size, 0)),
      }));
      writeIcon(relativePath, encodeIco(renditions));
      written.add(relativePath);
      return relativePath;
    };

    const textSvgPath = `${variant.dir}/app-icon.icon/Assets/text.svg`;
    writeIcon(textSvgPath, Buffer.from(renderAsciiSvg(geometry, 128, 0)));
    written.add(textSvgPath);
    emitPng(`${variant.prefix}ios-1024.png`, 1024, 0);
    emitPng(`${variant.prefix}macos-1024.png`, 1024, 100);
    emitPng(`${variant.prefix}universal-1024.png`, 1024, 0);
    emitIco(
      variant.label === "production" ? "cookie-black-windows.ico" : `${variant.prefix}windows.ico`,
    );
    emitIco(`${variant.webPrefix}favicon.ico`);
    emitPng(`${variant.webPrefix}favicon-16x16.png`, 16, 0);
    emitPng(`${variant.webPrefix}favicon-32x32.png`, 32, 0);
    emitPng(`${variant.webPrefix}apple-touch-180.png`, 180, 0);
    emitPng(`${variant.webPrefix}icon-192x192.png`, 192, 0);
    emitPng(`${variant.webPrefix}icon-512x512.png`, 512, 0);

    if (variant.publicIcons) {
      const copies = [
        [`${variant.webPrefix}favicon.ico`, "favicon.ico"],
        [`${variant.webPrefix}favicon-16x16.png`, "favicon-16x16.png"],
        [`${variant.webPrefix}favicon-32x32.png`, "favicon-32x32.png"],
        [`${variant.webPrefix}apple-touch-180.png`, "apple-touch-icon.png"],
        [`${variant.webPrefix}icon-192x192.png`, "icon-192x192.png"],
        [`${variant.webPrefix}icon-512x512.png`, "icon-512x512.png"],
      ];
      for (const [sourceName, targetName] of copies) {
        const target = NodePath.join(REPO_ROOT, "apps/web/public", targetName);
        NodeFS.copyFileSync(NodePath.join(REPO_ROOT, variant.dir, sourceName), target);
        console.log(`[wb-ascii-icons] copied apps/web/public/${targetName}`);
      }
    }
    if (variant.label === "production") {
      // 营销站与文档站的 favicon 只取 production 一套，槽位与 web 相同。
      const publicCopies = [
        [`${variant.webPrefix}favicon.ico`, "apps/marketing/public/favicon.ico"],
        [`${variant.webPrefix}favicon-16x16.png`, "apps/marketing/public/favicon-16x16.png"],
        [`${variant.webPrefix}favicon-32x32.png`, "apps/marketing/public/favicon-32x32.png"],
        [`${variant.webPrefix}apple-touch-180.png`, "apps/marketing/public/apple-touch-icon.png"],
        [`${variant.webPrefix}favicon.ico`, "apps/docs/public/favicon.ico"],
        [`${variant.webPrefix}apple-touch-180.png`, "apps/docs/public/apple-touch-icon.png"],
      ];
      for (const [sourceName, target] of publicCopies) {
        NodeFS.copyFileSync(
          NodePath.join(REPO_ROOT, variant.dir, sourceName),
          NodePath.join(REPO_ROOT, target),
        );
        console.log(`[wb-ascii-icons] copied ${target}`);
      }
    }
  }
  const nitroTextSvgPath = "apps/mobile-nitro/ios/ReactNitro/AppIcon.icon/Assets/text.svg";
  writeIcon(nitroTextSvgPath, Buffer.from(renderAsciiSvg(geometry, 128, 0)));
  written.add(nitroTextSvgPath);
  if (written.size === 0) {
    throw new Error("没有生成任何图标");
  }
}

if (
  process.argv[1] &&
  NodePath.resolve(process.argv[1]) === NodeURL.fileURLToPath(import.meta.url)
) {
  main();
}
