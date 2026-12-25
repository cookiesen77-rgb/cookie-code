#!/usr/bin/env node
// 生成移动端欢迎页与 splash 的位图：ASCII 字形 mark、启动 splash 首帧、单色通知图标与 Android 启动图标前景。
// 只认 assets/ascii/cookie-mark.svg + welcome-motion/horizon.jpg 两个源，重跑覆盖生成物。
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";
import * as NodeURL from "node:url";
import sharp from "sharp";
import { parseSvgGeometry, renderAscii } from "./wb-ascii-icons.mjs";
import { PNG } from "pngjs";

const REPO_ROOT = NodePath.resolve(NodePath.dirname(NodeURL.fileURLToPath(import.meta.url)), "..");
const MOBILE = NodePath.join(REPO_ROOT, "apps/mobile/assets");
const geometry = parseSvgGeometry(
  NodeFS.readFileSync(NodePath.join(REPO_ROOT, "assets/ascii/cookie-mark.svg"), "utf8"),
);

// 与 packages/client-runtime/src/welcomeMotion.ts 的 layers 保持一致：640x380 坐标放大 3 倍。
const SCALE = 3;
const MARK_LAYER = { width: 140 * SCALE, height: 108 * SCALE, x: 320 * SCALE, y: 168 * SCALE };
const HORIZON_TOP = 96;
const FRAME_W = 1920;
const FRAME_H = 1140;

const WHITE = [
  { offset: 0, color: [255, 255, 255] },
  { offset: 1, color: [255, 255, 255] },
];
// 取原 mark.png 的渐变两端：深色底白到浅蓝，浅色底深灰到近黑。
const MARK_STOPS = {
  dark: [
    { offset: 0, color: [255, 255, 255] },
    { offset: 1, color: [110, 157, 216] },
  ],
  light: [
    { offset: 0, color: [28, 28, 32] },
    { offset: 1, color: [9, 9, 11] },
  ],
};

function renderAsciiPng(width, height, inset, stops) {
  // renderAscii 只画正方形；非正方形画布把正方形贴在水平中线。
  const size = Math.min(width, height);
  const square = renderAscii(geometry, size, inset, stops);
  const canvas = new Uint8Array(width * height * 4);
  const xOffset = Math.round((width - size) / 2);
  for (let y = 0; y < size; y++) {
    canvas.set(square.subarray(y * size * 4, (y + 1) * size * 4), (y * width + xOffset) * 4);
  }
  const png = new PNG({ width, height });
  png.data = Buffer.from(canvas.buffer);
  return PNG.sync.write(png);
}

// 把 RGBA 贴到 RGB 底图的 (left, top)，src-over。
function blitOver(dst, dstW, src, srcW, srcH, left, top) {
  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < srcW; x++) {
      const s = (y * srcW + x) * 4;
      const alpha = src[s + 3];
      if (alpha === 0) continue;
      const d = ((top + y) * dstW + left + x) * 3;
      const a = alpha / 255;
      for (let c = 0; c < 3; c++) {
        dst[d + c] = Math.round(src[s + c] * a + dst[d + c] * (1 - a));
      }
    }
  }
}

async function writeFile(relativePath, data) {
  const absolutePath = NodePath.join(REPO_ROOT, relativePath);
  NodeFS.mkdirSync(NodePath.dirname(absolutePath), { recursive: true });
  NodeFS.writeFileSync(absolutePath, data);
  console.log(`[wb-welcome-assets] wrote ${relativePath} (${data.length} bytes)`);
}

async function renderMark(scheme) {
  const png = await sharp(
    renderAsciiPng(MARK_LAYER.width, MARK_LAYER.height, 0, MARK_STOPS[scheme]),
  )
    .png()
    .toBuffer();
  const dir = scheme === "dark" ? "welcome-motion" : "welcome-motion/light";
  await writeFile(`apps/mobile/assets/${dir}/mark.png`, png);
  return png;
}

async function renderSplash(scheme, markPng) {
  const dir = scheme === "dark" ? "welcome-motion" : "welcome-motion/light";
  const horizon = await sharp(NodePath.join(MOBILE, dir, "horizon.jpg"))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const bg = scheme === "dark" ? 0 : 255;
  const frame = new Uint8Array(FRAME_W * FRAME_H * 3).fill(bg);
  // 首帧：rise=32 → horizon 中心 222（顶边 32*3），opacity 0.28，over 底色。
  for (let y = HORIZON_TOP; y < FRAME_H; y++) {
    for (let x = 0; x < FRAME_W; x++) {
      const s = ((y - HORIZON_TOP) * horizon.info.width + x) * 3;
      const d = (y * FRAME_W + x) * 3;
      for (let c = 0; c < 3; c++) {
        frame[d + c] = Math.round(horizon.data[s + c] * 0.28 + bg * 0.72);
      }
    }
  }
  const mark = await sharp(markPng).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const left = Math.round(MARK_LAYER.x - MARK_LAYER.width / 2);
  const top = Math.round(MARK_LAYER.y - MARK_LAYER.height / 2);
  blitOver(frame, FRAME_W, mark.data, mark.info.width, mark.info.height, left, top);
  const splash = await sharp(Buffer.from(frame), {
    raw: { width: FRAME_W, height: FRAME_H, channels: 3 },
  })
    .png()
    .toBuffer();
  await writeFile(`apps/mobile/assets/splash/welcome-${scheme}.png`, splash);
}

// 旧版 nitro 欢迎图仍带 T3 字样：按行用两侧像素线性插值抹平，再贴 ASCII mark。
async function renderLegacyWelcome(darkMarkPng) {
  const legacy = NodePath.join(MOBILE, "welcome.jpg");
  const decoded = await sharp(legacy).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = decoded.info;
  const box = { left: 735, right: 1185, top: 290, bottom: 630 };
  const frame = Buffer.from(decoded.data);
  for (let y = box.top; y < box.bottom; y++) {
    const li = (y * width + box.left) * channels;
    const ri = (y * width + box.right) * channels;
    for (let x = box.left; x < box.right; x++) {
      const t = (x - box.left) / (box.right - box.left);
      const d = (y * width + x) * channels;
      for (let c = 0; c < 3; c++) {
        frame[d + c] = Math.round(frame[li + c] * (1 - t) + frame[ri + c] * t);
      }
    }
  }
  const mark = await sharp(darkMarkPng).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const left = Math.round(MARK_LAYER.x - MARK_LAYER.width / 2);
  const top = Math.round(MARK_LAYER.y - MARK_LAYER.height / 2);
  blitOver(frame, width, mark.data, mark.info.width, mark.info.height, left, top);
  await writeFile(
    "apps/mobile/assets/welcome.jpg",
    await sharp(frame, { raw: { width, height, channels } }).jpeg({ quality: 92 }).toBuffer(),
  );
}

async function renderMonochrome() {
  await writeFile(
    "apps/mobile/assets/android-notification-icon.png",
    await sharp(renderAsciiPng(96, 96, 16, WHITE))
      .png()
      .toBuffer(),
  );
  // Android 自适应图标前景：72/108 安全区里放 0.48 画布的 mark，居中。
  await writeFile(
    "apps/mobile-nitro/android/app/src/main/res/drawable-nodpi/ic_launcher_foreground.png",
    await sharp(renderAsciiPng(432, 432, 112, WHITE))
      .png()
      .toBuffer(),
  );
}

// 营销站 1024 圆角图标：100..924 的圆角块（半径按原图 224）+ 底部柔和阴影 + ASCII mark。
const TILE = { left: 100, top: 100, size: 824, radius: 224 };
const TILE_MARK_STOPS = [
  { offset: 0, color: [255, 255, 255] },
  { offset: 1, color: [200, 200, 205] },
];

async function roundedTile(fillSvg, shadowOpacity) {
  const mask = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024">` +
      `<rect x="${TILE.left}" y="${TILE.top}" width="${TILE.size}" height="${TILE.size}" rx="${TILE.radius}" fill="#fff"/></svg>`,
  );
  const shadow = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024">` +
      `<defs><filter id="b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="16"/></filter></defs>` +
      `<rect x="${TILE.left}" y="${TILE.top + 24}" width="${TILE.size}" height="${TILE.size}" rx="${TILE.radius}" fill="#000" fill-opacity="${shadowOpacity}" filter="url(#b)"/></svg>`,
  );
  const base = await sharp(fillSvg).png().toBuffer();
  const clipped = await sharp(base)
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toBuffer();
  return sharp({
    create: { width: 1024, height: 1024, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: shadow }, { input: clipped }])
    .png()
    .toBuffer();
}

async function renderMarketingIcons() {
  // 原图标 T3 占 604x352（中心 508,504），mark 按同中心放 640 宽。
  const markSize = 640;
  const markInset = Math.round((1024 - markSize) / 2);
  const squareMark = await sharp(renderAsciiPng(markSize, markSize, 0, TILE_MARK_STOPS))
    .png()
    .toBuffer();

  // prod：纯黑圆角块
  const blackTile = await sharp({
    create: { width: 1024, height: 1024, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 1 } },
  })
    .png()
    .toBuffer();
  const prod = await sharp(await roundedTile(blackTile, 0.18))
    .composite([{ input: squareMark, left: markInset, top: markInset }])
    .webp({ quality: 92, alphaQuality: 100 })
    .toBuffer();
  await writeFile("apps/marketing/src/assets/icon.webp", prod);

  // nightly：background.svg（scale 8.1, ty -2.17）+ cloud 两层（scale 15/25，按 icon.json 位移）+ mark
  const nightlyAssets = NodePath.join(REPO_ROOT, "assets/nightly/app-icon.icon/Assets");
  const bgLayer = await sharp(NodePath.join(nightlyAssets, "background.svg"), { density: 300 })
    .resize(1024, 1024)
    .png()
    .toBuffer();
  const placeCloud = async (file, scale, tx, ty) => {
    // cloud svg 是 64x32，Icon Composer 里 scale 以 layer 基准 1/16 计：scale 15/25 → 960/1600 px 宽
    const w = Math.round(1024 * (scale / 16));
    const h = Math.round(w / 2);
    return {
      input: await sharp(NodePath.join(nightlyAssets, file), { density: 300 })
        .resize(w, h)
        .png()
        .toBuffer(),
      left: Math.round(512 + tx - w / 2),
      top: Math.round(512 + ty - h / 2),
    };
  };
  const clouds = [
    await placeCloud("cloud-upper-right.svg", 15, 387.96, -134.3),
    await placeCloud("cloud-lower-left.svg", 25, -309.64, 268.66),
  ];
  let nightBg = bgLayer;
  for (const cloud of clouds) {
    // 云层按 icon.json 的位移会越出 1024 画布，先裁出落在画布内的部分再叠。
    const meta = await sharp(cloud.input).metadata();
    const x0 = Math.max(0, cloud.left);
    const y0 = Math.max(0, cloud.top);
    const x1 = Math.min(1024, cloud.left + meta.width);
    const y1 = Math.min(1024, cloud.top + meta.height);
    if (x1 <= x0 || y1 <= y0) continue;
    const cropped = await sharp(cloud.input)
      .extract({ left: x0 - cloud.left, top: y0 - cloud.top, width: x1 - x0, height: y1 - y0 })
      .png()
      .toBuffer();
    nightBg = await sharp(nightBg)
      .composite([{ input: cropped, left: x0, top: y0 }])
      .png()
      .toBuffer();
  }
  const nightly = await sharp(await roundedTile(nightBg, 0.25))
    .composite([{ input: squareMark, left: markInset, top: markInset }])
    .webp({ quality: 92, alphaQuality: 100 })
    .toBuffer();
  await writeFile("apps/marketing/src/assets/icon-nightly.webp", nightly);
}

async function main() {
  const darkMark = await renderMark("dark");
  const lightMark = await renderMark("light");
  await renderSplash("dark", darkMark);
  await renderSplash("light", lightMark);
  await renderLegacyWelcome(darkMark);
  await renderMonochrome();
  await renderMarketingIcons();
}

await main();
