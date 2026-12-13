import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { FLAVORS, type Flavor } from "./flavors";
import { drawIngredient, drawPackArt, drawPackBack, type PackFonts } from "./packArt";

export const BAG_W = 1.6;
export const BAG_H = 2.4;
const DEPTH = 0.26;
const SEAL = 0.075;

/** One face of a pillow bag. side = 1 front, -1 back. */
function pillowGeometry(side: 1 | -1) {
  const sx = 40;
  const sy = 60;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= sy; j++) {
    const v = j / sy;
    for (let i = 0; i <= sx; i++) {
      const u = i / sx;
      // body region between the seals
      const vb = Math.min(1, Math.max(0, (v - SEAL) / (1 - 2 * SEAL)));
      const inBody = v > SEAL && v < 1 - SEAL;
      const puffU = Math.pow(Math.sin(Math.PI * u), 0.55);
      const puffV = Math.pow(Math.sin(Math.PI * vb), 0.7);
      let z = inBody ? DEPTH * puffU * puffV : 0;
      // gentle wrinkles
      z += inBody ? 0.012 * Math.sin(u * 23 + v * 7) * Math.sin(v * 17) * puffV : 0;
      // crimp ridges on seals
      if (!inBody) z = 0.006 * Math.sin(u * Math.PI * 70);
      // bag pinches in slightly where it puffs
      const pinch = 1 - 0.06 * puffV * Math.pow(Math.abs(u - 0.5) * 2, 3);
      const x = (u - 0.5) * BAG_W * pinch;
      const y = (v - 0.5) * BAG_H;
      pos.push(side === 1 ? x : -x, y, z * side);
      uv.push(u, v);
    }
  }
  for (let j = 0; j < sy; j++) {
    for (let i = 0; i < sx; i++) {
      const a = j * (sx + 1) + i;
      const b = a + 1;
      const c = a + sx + 1;
      const d = c + 1;
      idx.push(a, b, d, a, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

let frontGeo: THREE.BufferGeometry | null = null;
let backGeo: THREE.BufferGeometry | null = null;

export type PackTextures = { front: THREE.Texture; back: THREE.Texture; frontCanvas: HTMLCanvasElement };

const canvasCache = new Map<string, { front: HTMLCanvasElement; back: HTMLCanvasElement }>();

/** Pack art is drawn once per flavor and shared by every renderer. */
function packCanvases(f: Flavor, fonts: PackFonts) {
  let c = canvasCache.get(f.id);
  if (!c) {
    c = { front: drawPackArt(f, fonts), back: drawPackBack(f, fonts) };
    canvasCache.set(f.id, c);
  }
  return c;
}

export function makePackTextures(f: Flavor, fonts: PackFonts, renderer: THREE.WebGLRenderer): PackTextures {
  const c = packCanvases(f, fonts);
  const front = new THREE.CanvasTexture(c.front);
  front.colorSpace = THREE.SRGBColorSpace;
  front.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const back = new THREE.CanvasTexture(c.back);
  back.colorSpace = THREE.SRGBColorSpace;
  return { front, back, frontCanvas: c.front };
}

export function createBag(tex: PackTextures) {
  frontGeo ??= pillowGeometry(1);
  backGeo ??= pillowGeometry(-1);
  const matOpts = {
    roughness: 0.42,
    metalness: 0.04,
    clearcoat: 0.55,
    clearcoatRoughness: 0.28,
    side: THREE.FrontSide,
  } as const;
  const front = new THREE.Mesh(frontGeo, new THREE.MeshPhysicalMaterial({ ...matOpts, map: tex.front }));
  const back = new THREE.Mesh(backGeo, new THREE.MeshPhysicalMaterial({ ...matOpts, map: tex.back }));
  const group = new THREE.Group();
  group.add(front, back);
  return group;
}

/** Curved chip mesh for floating fields. */
export function createChipMesh(color = "#f3c552") {
  const g = new THREE.CircleGeometry(0.28, 18);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const wob = 1 + 0.12 * Math.sin(Math.atan2(y, x) * 5);
    p.setXYZ(i, x * wob * 1.15, y * wob * 0.9, (x * x - y * y) * 0.9);
  }
  g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.55, side: THREE.DoubleSide });
  return new THREE.Mesh(g, m);
}

function makeEnv(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  return env;
}

let shared: { renderer: THREE.WebGLRenderer; env: THREE.Texture } | null = null;

/**
 * One WebGL renderer shared by the shop/rack cut-outs and the hero, so the
 * lighting environment and bag shaders are prepared once instead of per view.
 * It lives for the whole page and is never disposed.
 */
export function getSharedRenderer() {
  if (!shared) {
    const renderer = newRenderer();
    shared = { renderer, env: makeEnv(renderer) };
  }
  return shared.renderer;
}

export function setupEnvironment(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  const env = shared && renderer === shared.renderer ? shared.env : makeEnv(renderer);
  scene.environment = env;
  scene.environmentIntensity = 0.55;
  const key = new THREE.DirectionalLight("#ffffff", 1.25);
  key.position.set(2, 3, 5);
  const rim = new THREE.DirectionalLight("#ffe2c0", 0.9);
  rim.position.set(-4, 1, -3);
  scene.add(key, rim, new THREE.AmbientLight("#ffffff", 0.2));
  return env;
}

export function newRenderer(canvas?: HTMLCanvasElement) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.NeutralToneMapping;
  r.toneMappingExposure = 1.0;
  r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  return r;
}

export type BagAssets = {
  fonts: PackFonts;
};

/** Images painted by the shop, wall and rack, filled in progressively after the page shows. */
export type Cutouts = {
  /** Transparent cut-outs rendered from the 3D bags, keyed by flavor id. */
  images: Record<string, HTMLCanvasElement>;
  /** Ingredient illustrations that pop out from behind the bag on the wall. */
  ingredients: Record<string, HTMLCanvasElement>;
};

/** Copy a frame into a plain 2D canvas: no image encoding, so it stays fast. */
function copyCanvas(src: HTMLCanvasElement) {
  const c = document.createElement("canvas");
  c.width = src.width;
  c.height = src.height;
  c.getContext("2d")!.drawImage(src, 0, 0);
  return c;
}

function cssFont(varName: string, fallback: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  return v || fallback;
}

const CUT_W = 420;
const CUT_H = 580;

/** Off-screen studio used to photograph each 3D bag into a 2D cut-out. */
type Studio = { scene: THREE.Scene; cam: THREE.PerspectiveCamera; bag: THREE.Group | null };
let studio: Studio | null = null;

function getStudio(renderer: THREE.WebGLRenderer): Studio {
  if (!studio) {
    const scene = new THREE.Scene();
    setupEnvironment(renderer, scene);
    const cam = new THREE.PerspectiveCamera(26, CUT_W / CUT_H, 0.1, 50);
    cam.position.set(0, 0, 7.2);
    studio = { scene, cam, bag: null };
  }
  return studio;
}

/** Puts a bag in the studio the first time; later flavors only swap its textures. */
function ensureStudioBag(s: Studio, tex: PackTextures) {
  if (s.bag) return false;
  // One bag, one pair of materials: swapping the map keeps the compiled shader
  // instead of recompiling it for every flavor.
  s.bag = createBag(tex);
  // same material setup as the hero, so the hero reuses this compiled shader
  s.bag.children.forEach((m) => (((m as THREE.Mesh).material as THREE.Material).transparent = true));
  s.bag.rotation.set(0.05, -0.32, 0.04);
  s.scene.add(s.bag);
  return true;
}

/**
 * Compiles the bag shader without freezing the page: three.js uses the browser's
 * parallel shader compile where available, so the loader keeps animating.
 */
async function compileStudio(f: Flavor, fonts: PackFonts) {
  const renderer = getSharedRenderer();
  const s = getStudio(renderer);
  ensureStudioBag(s, makePackTextures(f, fonts, renderer));
  await renderer.compileAsync(s.scene, s.cam).catch(() => undefined);
}

/** Renders one flavor's bag cut-out and ingredient art. */
function renderCutout(f: Flavor, fonts: PackFonts) {
  const renderer = getSharedRenderer();
  const s = getStudio(renderer);
  const tex = makePackTextures(f, fonts, renderer);

  if (!ensureStudioBag(s, tex)) {
    const [front, back] = s.bag!.children as THREE.Mesh[];
    const fm = front.material as THREE.MeshPhysicalMaterial;
    const bm = back.material as THREE.MeshPhysicalMaterial;
    fm.map?.dispose();
    bm.map?.dispose();
    fm.map = tex.front;
    bm.map = tex.back;
  }

  // The hero shares this renderer, so save and restore its size around the shot.
  const size = renderer.getSize(new THREE.Vector2());
  const ratio = renderer.getPixelRatio();
  renderer.setPixelRatio(1);
  renderer.setSize(CUT_W, CUT_H, false);
  renderer.render(s.scene, s.cam);
  const image = copyCanvas(renderer.domElement);
  renderer.setPixelRatio(ratio);
  if (size.x > 0 && size.y > 0) renderer.setSize(size.x, size.y, false);

  const ingredient = document.createElement("canvas");
  ingredient.width = 320;
  ingredient.height = 320;
  drawIngredient(ingredient.getContext("2d")!, f, 160, 160, 0.95);
  return { image, ingredient };
}

/** Runs `fn` when the browser is idle (or soon, where requestIdleCallback is missing). */
function whenIdle(): Promise<void> {
  return new Promise((resolve) => {
    if ("requestIdleCallback" in window) window.requestIdleCallback(() => resolve(), { timeout: 400 });
    else setTimeout(resolve, 16);
  });
}

/**
 * The minimum needed before the page can show: fonts for the pack art, and one bag
 * rendered so the WebGL shader is compiled before the hero draws. Everything else
 * is produced afterwards by `renderCutouts`.
 */
export async function prepareBagAssets(
  onProgress: (p: number) => void,
  isCancelled: () => boolean = () => false,
  onCutout?: (id: string, image: HTMLCanvasElement, ingredient: HTMLCanvasElement) => void,
): Promise<BagAssets | null> {
  const fonts: PackFonts = {
    script: cssFont("--font-pacifico", "cursive"),
    display: cssFont("--font-archivo", "sans-serif"),
    mono: cssFont("--font-jetbrains", "monospace"),
  };
  await Promise.all([
    document.fonts.load(`80px ${fonts.script}`),
    document.fonts.load(`800 30px ${fonts.display}`),
    document.fonts.load(`700 22px ${fonts.mono}`),
  ]).catch(() => undefined);
  onProgress(0.5);
  // let the loader paint before the (blocking) shader compile
  await new Promise((r) => setTimeout(r, 0));
  if (isCancelled()) return null;

  const first = FLAVORS[0];
  await compileStudio(first, fonts);
  onProgress(0.85);
  if (isCancelled()) return null;
  const { image, ingredient } = renderCutout(first, fonts);
  onCutout?.(first.id, image, ingredient);
  onProgress(1);
  return { fonts };
}

/** Renders the remaining cut-outs one per idle slot, so scrolling and the hero stay smooth. */
export async function renderCutouts(
  fonts: PackFonts,
  skip: Set<string>,
  onCutout: (id: string, image: HTMLCanvasElement, ingredient: HTMLCanvasElement) => void,
  isCancelled: () => boolean = () => false,
) {
  for (const f of FLAVORS) {
    if (skip.has(f.id)) continue;
    await whenIdle();
    if (isCancelled()) return;
    const { image, ingredient } = renderCutout(f, fonts);
    onCutout(f.id, image, ingredient);
  }
  // Free the last textures but keep the materials, so their compiled shader stays cached.
  studio?.bag?.children.forEach((m) => ((m as THREE.Mesh).material as THREE.MeshPhysicalMaterial).map?.dispose());
}

