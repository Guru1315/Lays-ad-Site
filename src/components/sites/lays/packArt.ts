import type { Flavor } from "./flavors";

export type PackFonts = { script: string; display: string; mono: string };

const W = 1024;
const H = 1536;
/** Backing-store scale: art is drawn in 1024x1536 units onto a 768x1152 canvas. */
const S = 0.75;
const SEAL = 0.075; // fraction of height used by each crimped seal

/** Deterministic PRNG so every pack renders identically. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function seedOf(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Wavy chip silhouette. */
export function chipPath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rand: () => number) {
  const pts = 14;
  ctx.beginPath();
  for (let i = 0; i <= pts; i++) {
    const a = (i / pts) * Math.PI * 2;
    const rr = r * (0.82 + rand() * 0.22) * (i % 2 ? 1 : 0.96);
    const px = x + Math.cos(a) * rr * 1.08;
    const py = y + Math.sin(a) * rr * 0.86;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.quadraticCurveTo(x + Math.cos(a - 0.2) * rr * 1.12, y + Math.sin(a - 0.2) * rr * 0.9, px, py);
  }
  ctx.closePath();
}

function drawChip(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, rand: () => number, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.shadowColor = "rgba(0,0,0,0.22)";
  ctx.shadowOffsetX = 6;
  ctx.shadowOffsetY = 10;
  chipPath(ctx, 0, 0, r, rand);
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r * 1.1);
  g.addColorStop(0, "#fff3c4");
  g.addColorStop(0.45, color);
  g.addColorStop(1, shade(color, -0.25));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowColor = "transparent";
  // seasoning specks
  for (let i = 0; i < 46; i++) {
    const a = rand() * Math.PI * 2;
    const d = rand() * r * 0.85;
    ctx.fillStyle = rand() > 0.5 ? "rgba(120,40,10,0.35)" : "rgba(255,255,255,0.25)";
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d * 0.8, 1.5 + rand() * 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // ridges
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.ellipse(0, i * r * 0.2, r * 0.8, r * 0.12, 0, Math.PI * 0.1, Math.PI * 0.9);
    ctx.stroke();
  }
  ctx.restore();
}

export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;
  const t = amt < 0 ? 0 : 255;
  const p = Math.abs(amt);
  r = Math.round((t - r) * p + r);
  g = Math.round((t - g) * p + g);
  b = Math.round((t - b) * p + b);
  return `rgb(${r},${g},${b})`;
}

export function drawIngredient(ctx: CanvasRenderingContext2D, f: Flavor, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.shadowColor = "rgba(0,0,0,0.22)";
  ctx.shadowOffsetX = 5;
  ctx.shadowOffsetY = 8;
  const c = f.ingredientColor;
  switch (f.ingredient) {
    case "potato": {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(0, 0, 90, 64, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(80,40,10,0.45)";
      [[-30, -10], [20, 15], [40, -25], [-10, 30]].forEach(([a, b]) => {
        ctx.beginPath();
        ctx.arc(a, b, 5, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }
    case "onion": {
      ctx.strokeStyle = "#f4eaf2";
      ctx.lineWidth = 12;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(0, 0, 80 - i * 22, 66 - i * 18, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = c;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 86, 72, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#3aa64f";
      ctx.fillRect(-120, -110, 14, 120);
      ctx.fillRect(-96, -130, 12, 130);
      break;
    }
    case "skewer": {
      ctx.fillStyle = "#c79a5b";
      ctx.fillRect(-130, -6, 260, 12);
      ["#7a3b16", "#d6452a", "#3c8f3a", "#7a3b16"].forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.roundRect(-100 + i * 52, -32, 44, 64, 12);
        ctx.fill();
      });
      break;
    }
    case "bottle": {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.roundRect(-40, -40, 80, 140, 22);
      ctx.fill();
      ctx.fillRect(-16, -100, 32, 70);
      ctx.fillStyle = "#f2f2f2";
      ctx.fillRect(-36, 0, 72, 46);
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(-28, -30, 10, 110);
      break;
    }
    case "chili": {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(-110, -30);
      ctx.bezierCurveTo(-40, -70, 60, -40, 120, 60);
      ctx.bezierCurveTo(40, 10, -40, 10, -110, 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#2f8a2f";
      ctx.beginPath();
      ctx.roundRect(-140, -26, 40, 30, 10);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.beginPath();
      ctx.ellipse(-20, -32, 50, 6, 0.1, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "cheese": {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(-100, 50);
      ctx.lineTo(100, 50);
      ctx.lineTo(100, -10);
      ctx.lineTo(-100, -60);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(0, 100, 70, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = shade(c, -0.25);
      [[-40, 10], [30, 20], [60, -5]].forEach(([a, b]) => {
        ctx.beginPath();
        ctx.arc(a, b, 10, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }
    case "tomato": {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(0, 0, 70, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#2f8a2f";
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.rotate((i / 5) * Math.PI * 2);
        ctx.beginPath();
        ctx.ellipse(0, -70, 10, 26, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = "#6b2c8f";
      ctx.beginPath();
      ctx.ellipse(110, 60, 50, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "honey": {
      ctx.fillStyle = "#8f1a14";
      ctx.beginPath();
      ctx.ellipse(0, 40, 110, 50, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(-30, -120);
      ctx.bezierCurveTo(-30, -20, 30, -20, 30, -120);
      ctx.fill();
      ctx.fillStyle = "#d61f1f";
      ctx.beginPath();
      ctx.ellipse(60, -40, 60, 16, -0.6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "bacon": {
      ctx.lineWidth = 34;
      ctx.lineCap = "round";
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.moveTo(-130, 0);
      ctx.bezierCurveTo(-60, -60, 0, 60, 130, -10);
      ctx.stroke();
      ctx.lineWidth = 8;
      ctx.strokeStyle = "#f6d3b8";
      ctx.stroke();
      ctx.fillStyle = "#f7c23a";
      ctx.beginPath();
      ctx.roundRect(-70, 40, 140, 70, 10);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

/** Lay-style sun badge: yellow burst, red ribbon, script wordmark. */
export function drawBadge(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fonts: PackFonts) {
  ctx.save();
  ctx.translate(x, y);
  // rays
  ctx.fillStyle = "#ffcf00";
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffe14d";
  for (let i = 0; i < 28; i++) {
    const a0 = (i / 28) * Math.PI * 2;
    const a1 = a0 + Math.PI / 28;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r * 0.98, a0, a1);
    ctx.closePath();
    ctx.fill();
  }
  const g = ctx.createRadialGradient(0, -r * 0.2, r * 0.1, 0, 0, r);
  g.addColorStop(0, "rgba(255,255,255,0.35)");
  g.addColorStop(1, "rgba(255,170,0,0.25)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  // ribbon
  ctx.fillStyle = "#e3001b";
  ctx.beginPath();
  ctx.moveTo(-r * 1.08, -r * 0.18);
  ctx.bezierCurveTo(-r * 0.4, -r * 0.62, r * 0.4, -r * 0.42, r * 1.08, -r * 0.36);
  ctx.lineTo(r * 1.08, r * 0.22);
  ctx.bezierCurveTo(r * 0.4, r * 0.22, -r * 0.4, r * 0.02, -r * 1.08, r * 0.38);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = r * 0.03;
  ctx.stroke();
  // wordmark
  ctx.rotate(-0.08);
  ctx.fillStyle = "#ffffff";
  ctx.font = `${Math.round(r * 0.62)}px ${fonts.script}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(120,0,0,0.6)";
  ctx.shadowOffsetY = r * 0.03;
  ctx.fillText("Lay's", 0, -r * 0.08);
  ctx.restore();
}

/** Flat pack texture (1024x1536), seals at top and bottom, art edge to edge. */
export function drawPackArt(f: Flavor, fonts: PackFonts): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = W * S;
  cv.height = H * S;
  const ctx = cv.getContext("2d")!;
  ctx.scale(S, S);
  const rand = rng(seedOf(f.id));

  // body
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, f.bag[0]);
  bg.addColorStop(1, f.bag[1]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // flavor glow behind the badge (one gradient fill, cheap to draw)
  const glow = ctx.createRadialGradient(W * 0.5, H * 0.45, 40, W * 0.5, H * 0.5, W * 0.9);
  glow.addColorStop(0, "rgba(255,255,255,0.28)");
  glow.addColorStop(0.5, "rgba(255,255,255,0.06)");
  glow.addColorStop(1, "rgba(0,0,0,0.12)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // vertical colour band (top centre), as on the real packs
  ctx.fillStyle = f.seal;
  ctx.fillRect(W * 0.44, 0, W * 0.12, H * 0.2);

  // seals
  const sealH = H * SEAL;
  for (const top of [0, H - sealH]) {
    ctx.fillStyle = shade(f.bag[1], -0.12);
    ctx.fillRect(0, top, W, sealH);
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    for (let x = 0; x < W; x += 12) ctx.fillRect(x, top, 5, sealH);
  }

  // top claims
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.font = `700 26px ${fonts.display}`;
  ctx.textAlign = "center";
  ctx.fillText("NO COLORS FROM", W * 0.2, H * 0.12);
  ctx.fillText("ARTIFICIAL SOURCES", W * 0.2, H * 0.14);
  ctx.fillText("NO ARTIFICIAL", W * 0.8, H * 0.12);
  ctx.fillText("FLAVORS", W * 0.8, H * 0.14);
  ctx.font = `700 22px ${fonts.mono}`;
  ctx.fillText("1938", W * 0.5, H * 0.15);

  // badge
  drawBadge(ctx, W * 0.5, H * 0.34, 250, fonts);

  // flavor label
  ctx.save();
  ctx.translate(W * 0.5, H * 0.56);
  ctx.rotate(-0.06);
  ctx.fillStyle = "rgba(255,255,255,0.95)";
  ctx.beginPath();
  ctx.roundRect(-300, -62, 600, 124, 26);
  ctx.fill();
  ctx.fillStyle = f.bag[1];
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const label = f.packLabel;
  let size = 92;
  ctx.font = `${size}px ${fonts.script}`;
  while (ctx.measureText(label).width > 560 && size > 40) {
    size -= 4;
    ctx.font = `${size}px ${fonts.script}`;
  }
  ctx.fillText(label, 0, -4);
  ctx.restore();
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.font = `800 30px ${fonts.display}`;
  ctx.textAlign = "center";
  ctx.fillText("REAL POTATOES", W * 0.5, H * 0.63);

  // ingredient + chips
  drawIngredient(ctx, f, W * 0.23, H * 0.75, 1.15);
  drawChip(ctx, W * 0.62, H * 0.79, 170, f.chip, rand, -0.3);
  drawChip(ctx, W * 0.8, H * 0.7, 120, f.chip, rand, 0.6);
  drawChip(ctx, W * 0.42, H * 0.86, 110, f.chip, rand, 0.2);

  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.font = `700 22px ${fonts.mono}`;
  ctx.textAlign = "left";
  ctx.fillText("POTATO CHIPS · NET WT 7.75 OZ", W * 0.06, H - sealH - 26);

  // gloss
  const gl = ctx.createLinearGradient(0, 0, W, 0);
  gl.addColorStop(0, "rgba(255,255,255,0)");
  gl.addColorStop(0.3, "rgba(255,255,255,0.12)");
  gl.addColorStop(0.36, "rgba(255,255,255,0)");
  ctx.fillStyle = gl;
  ctx.fillRect(0, 0, W, H);
  return cv;
}

/** Back of pack: same colours, nutrition-style panel. */
export function drawPackBack(f: Flavor, fonts: PackFonts): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = W / 2;
  cv.height = H / 2;
  const ctx = cv.getContext("2d")!;
  const bg = ctx.createLinearGradient(0, 0, cv.width, cv.height);
  bg.addColorStop(0, f.bag[1]);
  bg.addColorStop(1, f.bag[0]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.fillRect(cv.width * 0.18, cv.height * 0.3, cv.width * 0.64, cv.height * 0.42);
  ctx.fillStyle = "#222";
  ctx.font = `800 26px ${fonts.display}`;
  ctx.fillText("Nutrition Facts", cv.width * 0.22, cv.height * 0.36);
  ctx.fillRect(cv.width * 0.22, cv.height * 0.38, cv.width * 0.56, 6);
  for (let i = 0; i < 8; i++) ctx.fillRect(cv.width * 0.22, cv.height * (0.42 + i * 0.035), cv.width * (0.3 + (i % 3) * 0.08), 4);
  drawBadge(ctx, cv.width * 0.5, cv.height * 0.16, 70, fonts);
  return cv;
}

