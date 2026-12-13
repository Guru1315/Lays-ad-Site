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
      