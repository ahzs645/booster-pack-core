import qrcode from 'qrcode-generator';
import { productUrl } from './index.js';
const width = 630;
const height = 880;
const margin = 55;
const lineWidth = width - margin * 2;
const ink = '#36533b';
const gold = '#c9b51f';
const family = '"DM Sans", Arial, sans-serif';
function paper() {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const shade = ctx.createLinearGradient(0, 0, width, height);
  shade.addColorStop(0, '#faf9ef');
  shade.addColorStop(1, '#efeee3');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);
  ctx.textBaseline = 'top';
  return ctx;
}
function wrap(ctx, text, max) {
  const lines = [];
  let line = '';
  for (const word of text.trim().split(/\s+/)) {
    const candidate = line ? line + ' ' + word : word;
    if (line && ctx.measureText(candidate).width > max) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}
function front(card, image) {
  const ctx = paper();
  ctx.fillStyle = ink;
  ctx.font = '650 36px ' + family;
  const title = wrap(ctx, card.name, lineWidth);
  title.forEach((line, i) => ctx.fillText(line, margin, 59 + i * 40, lineWidth));
  const paragraphs = card.description?.trim()
    ? card.description.split(/\n+/)
    : Object.entries(card.specs)
        .slice(0, 3)
        .map(([label, value]) => label + ' · ' + value);
  let size = 28;
  let body;
  let bodyHeight;
  let leading;
  do {
    size -= 1;
    ctx.font = '400 ' + size + 'px ' + family;
    leading = Math.round(size * 1.18);
    body = paragraphs.map((paragraph) => wrap(ctx, paragraph, lineWidth));
    bodyHeight = body.reduce((h, lines) => h + lines.length * leading, 0) + (body.length - 1) * 9;
  } while (bodyHeight > 318 && size > 18);
  const bodyTop = 778 - bodyHeight;
  const artTop = 69 + title.length * 40;
  const artHeight = Math.max(50, bodyTop - artTop - 34);
  if (image) {
    const imageWidth = image.naturalWidth ?? image.width;
    const imageHeight = image.naturalHeight ?? image.height;
    if (!imageWidth || !imageHeight) throw new TypeError('Supply a decoded product image.');
    const scale = Math.min((lineWidth * 0.97) / imageWidth, artHeight / imageHeight);
    const w = imageWidth * scale;
    const h = imageHeight * scale;
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.filter = 'grayscale(1)';
    ctx.drawImage(image, (width - w) / 2, artTop + (artHeight - h) / 2, w, h);
    ctx.restore();
  } else {
    ctx.save();
    ctx.fillStyle = '#647464';
    ctx.font = '400 21px ' + family;
    ctx.textAlign = 'center';
    ctx.fillText('Catalog illustration unavailable', width / 2, artTop + artHeight / 2);
    ctx.restore();
  }
  ctx.fillStyle = '#44493f';
  ctx.font = '400 ' + size + 'px ' + family;
  let y = bodyTop;
  for (const lines of body) {
    for (const line of lines) {
      ctx.fillText(line, margin, y, lineWidth);
      y += leading;
    }
    y += 9;
  }
  ctx.fillStyle = gold;
  ctx.fillRect(margin, 809, lineWidth, 3);
  ctx.font = '550 24px ' + family;
  ctx.fillStyle = '#324435';
  ctx.textAlign = 'right';
  ctx.fillText(card.partNumber, width - margin, 820);
  return ctx.canvas.toDataURL('image/png');
}
function back(card, logo) {
  const ctx = paper();
  ctx.fillStyle = '#f3db1a';
  ctx.fillRect(0, 0, 108, height);
  ctx.save();
  ctx.translate(53, 434);
  ctx.rotate(-Math.PI / 2);
  drawWordmark(ctx, logo, -286, -44, 572, 88);
  ctx.restore();
  ctx.fillStyle = ink;
  ctx.fillRect(21, 785, 67, 3);
  ctx.fillRect(21, 833, 67, 3);
  ctx.font = '700 36px Arial';
  ctx.fillText('003', 23, 791);
  // Product records may have more attributes than fit on a physical card.
  // The QR code and accessible catalog link lead to the complete specification.
  let y = 60;
  for (const [label, value] of Object.entries(card.specs)) {
    ctx.font = '400 22px ' + family;
    const labels = wrap(ctx, label, 189);
    const values = wrap(ctx, value, 222);
    const row = Math.max(labels.length, values.length) * 26 + 20;
    if (y + row > 650) break;
    ctx.fillStyle = '#596154';
    labels.forEach((line, i) => ctx.fillText(line, 139, y + i * 26, 189));
    ctx.fillStyle = '#363e33';
    values.forEach((line, i) => ctx.fillText(line, 347, y + i * 26, 222));
    y += row;
    ctx.fillStyle = '#c5c9bb';
    ctx.fillRect(139, y - 10, 444, 1);
  }
  ctx.font = '400 19px "Pack Mono", monospace';
  ctx.fillStyle = '#63705d';
  ctx.fillText(card.partNumber, 139, y + 9);
  ctx.font = '400 20px ' + family;
  ctx.fillStyle = '#4c564a';
  ['Scan to open this part', 'in the online catalog.'].forEach((line, i) =>
    ctx.fillText(line, 139, 749 + i * 24),
  );
  const code = qrcode(0, 'M');
  code.addData(productUrl(card));
  code.make();
  const modules = code.getModuleCount();
  const cell = Math.floor(190 / (modules + 8));
  const edge = cell * (modules + 8);
  const left = width - 44 - edge;
  const top = height - 43 - edge;
  ctx.fillStyle = '#fff';
  ctx.fillRect(left, top, edge, edge);
  ctx.fillStyle = '#19271e';
  for (let row = 0; row < modules; row++) {
    for (let col = 0; col < modules; col++) {
      if (code.isDark(row, col))
        ctx.fillRect(left + (col + 4) * cell, top + (row + 4) * cell, cell, cell);
    }
  }
  return ctx.canvas.toDataURL('image/png');
}
function drawWordmark(g, logo, x, y, w, h) {
  if (logo) {
    g.drawImage(logo, x, y, w, h);
    return;
  }
  g.save();
  g.fillStyle = ink;
  g.font = 'bold ' + Math.round(h * 0.76) + 'px Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('Series 003', x + w / 2, y + h / 2, w);
  g.restore();
}
/** Render a decoded product illustration and wordmark into a printable front and reverse. */
export function renderCardFaces(card, { image, logo } = {}) {
  return { front: front(card, image), back: back(card, logo) };
}
const W = 600;
const H = 900;
function foil(g, w, h) {
  const gloss = g.createLinearGradient(0, 0, w, h * 0.09);
  for (const [stop, color] of [
    [0, '#c1ae06'],
    [0.015, '#f9df18'],
    [0.043, '#ffe91e'],
    [0.09, '#f5db0c'],
    [0.32, '#ffe718'],
    [0.68, '#f8df0a'],
    [0.94, '#f3d90b'],
    [0.978, '#ffed27'],
    [1, '#bfaa04'],
  ])
    gloss.addColorStop(stop, color);
  g.fillStyle = gloss;
  g.fillRect(0, 0, w, h);
}
/** Folds are drawn on the wrapper at runtime, in the same coordinates as its lettering. */
function folds(g) {
  const creases = [
    [3, 37, 128, 112, 12],
    [19, 72, 84, 102, 8],
    [177, 56, 292, 65, 5],
    [582, 61, 471, 153, 9],
    [589, 64, 537, 119, 16],
    [590, 639, 572, 760, 6],
    [14, 813, 100, 752, 10],
    [24, 846, 113, 794, 18],
    [584, 833, 489, 769, 9],
    [503, 842, 438, 823, 13],
  ];
  for (const [x, y, endX, endY, breadth] of creases) {
    const dx = endX - x,
      dy = endY - y,
      length = Math.hypot(dx, dy);
    g.save();
    g.translate(x, y);
    g.rotate(Math.atan2(dy, dx));
    const crease = g.createLinearGradient(0, -breadth, 0, breadth);
    crease.addColorStop(0, 'rgba(112,86,0,0)');
    crease.addColorStop(0.46, 'rgba(104,77,0,.095)');
    crease.addColorStop(0.52, 'rgba(255,255,204,.58)');
    crease.addColorStop(1, 'rgba(255,255,220,0)');
    g.fillStyle = crease;
    g.beginPath();
    g.moveTo(0, -breadth);
    g.quadraticCurveTo(length * 0.45, -breadth * 0.7, length, 0);
    g.quadraticCurveTo(length * 0.55, breadth * 0.25, 0, breadth);
    g.fill();
    g.restore();
  }
  for (const y of [0, H - 51]) {
    const band = g.createLinearGradient(0, y, 0, y + 51);
    for (const [p, color] of [
      [0, '#d4b910'],
      [0.09, '#fff033'],
      [0.21, '#f4db09'],
      [0.28, '#d4ba13'],
      [0.33, '#fff143'],
      [0.49, '#f4dd0a'],
      [0.56, '#c8b20e'],
      [0.63, '#fff43e'],
      [0.76, '#ebd20a'],
      [0.81, '#d6bf0e'],
      [0.9, '#ffef36'],
      [1, '#f7df12'],
    ])
      band.addColorStop(p, color);
    g.fillStyle = band;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y);
    g.lineTo(W, y + 49);
    g.bezierCurveTo(390, y + 53, 199, y + 46, 0, y + 51);
    g.closePath();
    g.fill();
    for (let x = 2; x < W; x += 5) {
      g.fillStyle = 'rgba(112,89,0,.10)';
      g.fillRect(x, y + 2, 1, 7);
    }
  }
}
export function drawWrapper(canvas, logo) {
  const g = canvas.getContext('2d');
  g.save();
  g.scale(canvas.width / W, canvas.height / H);
  foil(g, W, H);
  folds(g);
  drawWordmark(g, logo, 44, 163, 511, 78);
  g.fillStyle = '#fff291';
  g.fillRect(50, 238, 482, 3);
  g.fillStyle = '#32552c';
  g.fillRect(48, 369, 502, 6);
  g.fillRect(48, 425, 502, 2);
  g.fillRect(48, 533, 502, 6);
  g.font = 'bold 52px "Pack Condensed", "Arial Narrow", sans-serif';
  g.fillText('10 CARDS', 48, 417);
  g.font = 'bold 113px Arial, sans-serif';
  g.fillText('003', 45, 520);
  g.restore();
}
/** Fit the printed face inside the actual UV panel; keep the unseen reverse plain yellow. */
export function drawWrapperSheet(layout, logo) {
  const face = document.createElement('canvas');
  face.width = W;
  face.height = H;
  drawWrapper(face, logo);
  const sheet = document.createElement('canvas');
  sheet.width = layout.width;
  sheet.height = layout.height;
  const g = sheet.getContext('2d');
  foil(g, sheet.width, sheet.height);
  const { x, y, w, h } = layout.front;
  for (const back of layout.back) {
    for (const top of [0, H - 51])
      g.drawImage(
        face,
        0,
        top,
        W,
        51,
        back.x,
        back.y + (back.h * top) / H,
        back.w,
        (back.h * 51) / H,
      );
  }
  g.drawImage(face, x, y, w, h);
  return sheet;
}
