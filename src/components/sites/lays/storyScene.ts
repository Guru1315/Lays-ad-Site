import * as THREE from "three";
import { createBag, createChipMesh, makePackTextures, newRenderer, setupEnvironment } from "./bag3d";
import type { Flavor } from "./flavors";
import type { PackFonts } from "./packArt";

/** Bag-local anchor points for the three callouts of each chapter. */
export const HOTSPOTS: [number, number, number][][] = [
  [
    [0.55, 1.12, 0.02],
    [-0.55, 0.55, 0.2],
    [-0.1, -0.7, 0.24],
  ],
  [
    [0.0, 0.4, 0.26],
    [-0.6, -0.2, 0.18],
    [0.5, -0.6, 0.2],
  ],
  [
    [0.4, -0.55, 0.24],
    [-0.5, -0.75, 0.15],
    [0.55, 0.2, 0.2],
  ],
  [
    [-0.45, 0.2, 0.2],
    [0.25, -0.35, 0.26],
    [0.0, -1.12, 0.02],
  ],
];

const POSES = [
  { ry: -0.55, rz: -0.42, rx: 0.1, cam: 8.4, x: 1.45 },
  { ry: 0.45, rz: 0.22, rx: -0.05, cam: 7.4, x: 1.5 },
  { ry: -0.25, rz: -0.18, rx: 0.2, cam: 6.6, x: 1.25 },
  { ry: 0.4, rz: 0.32, rx: 0.0, cam: 7.8, x: 1.4 },
];

const smooth = (t: number) => t * t * (3 - 2 * t);

export class StoryScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  private bag: THREE.Group;
  private chips: THREE.Mesh[] = [];
  private raf = 0;
  private running = false;
  private progress = 0;
  private shown = 0;
  private clock = new THREE.Clock();
  private v = new THREE.Vector3();
  private mobile = false;

  constructor(
    private canvas: HTMLCanvasElement,
    flavor: Flavor,
    fonts: PackFonts,
    private onFrame: (points: { x: number; y: number }[], chapterFloat: number) => void,
  ) {
    this.renderer = newRenderer(canvas);
    setupEnvironment(this.renderer, this.scene);
    this.bag = createBag(makePackTextures(flavor, fonts, this.renderer));
    this.scene.add(this.bag);
    for (let i = 0; i < 7; i++) {
      const c = createChipMesh();
      c.position.set(-4 + i * 1.6, ((i * 37) % 7) - 3, -3 - (i % 3));
      c.scale.setScalar(0.7 + (i % 3) * 0.3);
      this.chips.push(c);
      this.scene.add(c);
    }
    this.resize();
    window.addEventListener("resize", this.resize);
  }

  setProgress(p: number) {
    this.progress = p;
  }

  setRunning(on: boolean) {
    if (on === this.running) return;
    this.running = on;
    if (on) {
      this.clock.getDelta();
      this.loop();
    } else cancelAnimationFrame(this.raf);
  }

  resize = () => {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.mobile = w < 800;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  /** Chapter position: holds on each chapter, then turns to the next. */
  static chapterFloat(p: number) {
    const raw = Math.min(3.999, Math.max(0, p * 4));
    const c = Math.floor(raw);
    const f = raw - c;
    const turn = c < 3 ? smooth(Math.min(1, Math.max(0, (f - 0.7) / 0.3))) : 0;
    return c + turn;
  }

  private loop = () => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, this.clock.getDelta());
    const t = this.clock.elapsedTime;
    this.shown += (this.progress - this.shown) * (1 - Math.pow(0.002, dt));
    const cf = StoryScene.chapterFloat(this.shown);
    const c = Math.min(3, Math.floor(cf));
    const f = cf - c;
    const a = POSES[c];
    const b = POSES[Math.min(3, c + 1)];
    const lerp = (k: keyof (typeof POSES)[0]) => a[k] + (b[k] - a[k]) * f;

    // full spin while turning between chapters
    this.bag.rotation.set(
      lerp("rx") + Math.sin(t * 0.9) * 0.03,
      lerp("ry") + f * Math.PI * 2 + Math.sin(t * 0.7) * 0.05,
      lerp("rz"),
    );
    const bx = this.mobile ? 0 : lerp("x");
    this.bag.position.set(bx, (this.mobile ? -0.9 : 0) + Math.sin(t * 1.2) * 0.06, 0);
    this.camera.position.set(this.mobile ? 0 : 0.2, 0, lerp("cam") + (this.mobile ? 2.5 : 0));
    this.camera.lookAt(this.mobile ? 0 : 0.2, 0, 0);

    this.chips.forEach((chip, i) => {
      chip.rotation.x += dt * (0.4 + i * 0.05);
      chip.rotation.y += dt * 0.3;
      chip.position.y += Math.sin(t + i) * 0.002;
    });

    this.renderer.render(this.scene, this.camera);

    // project hotspots of the current chapter
    const pts = HOTSPOTS[Math.round(cf) % 4].map(([x, y, z]) => {
      this.v.set(x, y, z);
      this.bag.localToWorld(this.v);
      this.v.project(this.camera);
      return { x: (this.v.x * 0.5 + 0.5) * this.canvas.clientWidth, y: (-this.v.y * 0.5 + 0.5) * this.canvas.clientHeight };
    });
    this.onFrame(pts, cf);
  };

  dispose() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.resize);
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        const mat = m.material as THREE.MeshPhysicalMaterial;
        mat.map?.dispose();
        mat.dispose();
      }
    });
    this.renderer.dispose();
  }
}
