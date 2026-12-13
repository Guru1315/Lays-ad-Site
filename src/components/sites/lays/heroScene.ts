import * as THREE from "three";
import { createBag, createChipMesh, getSharedRenderer, makePackTextures, setupEnvironment } from "./bag3d";
import { FLAVORS } from "./flavors";
import type { PackFonts } from "./packArt";

type Pose = { x: number; y: number; z: number; s: number; ry: number; rz: number; a: number };

// Piecewise layout by |offset|, measured from the source screenshot at 1896px.
const XS = [0, 1.58, 3.15, 4.65, 6.0];
const YS = [0.32, 0.18, -0.06, -0.56, -1.1];
const SS = [0.92, 0.72, 0.63, 0.56, 0.5];
const ZS = [0, -0.5, -1.0, -1.4, -1.8];
const AS = [1, 1, 1, 1, 0];

function lerpTable(t: number[], d: number) {
  const i = Math.min(Math.floor(d), t.length - 2);
  const f = Math.min(1, d - i);
  return t[i] + (t[i + 1] - t[i]) * f;
}

const wrap = (v: number, n: number) => ((((v + n / 2) % n) + n) % n) - n / 2;
const mod = (v: number, n: number) => ((v % n) + n) % n;

export type HeroCallbacks = {
  onSelect: (index: number) => void;
  onZoom: (zoomed: boolean) => void;
  onInteract: () => void;
};

export class HeroScene {
  private renderer: THREE.WebGLRenderer;
  private canvas: HTMLCanvasElement;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  private bags: THREE.Group[] = [];
  private poses: Pose[] = [];
  private chips: { mesh: THREE.Mesh; base: THREE.Vector3; spin: THREE.Vector3; phase: number }[] = [];
  private pos: number;
  private target: number;
  private dragging = false;
  private dragStartX = 0;
  private dragStartTarget = 0;
  private dragDelta = 0;
  private zoomed = false;
  private zoomSpin = 0;
  private zoomAmt = 0;
  private pointer = new THREE.Vector2();
  private mouse = new THREE.Vector2();
  private raycaster = new THREE.Raycaster();
  private raf = 0;
  private running = true;
  private clock = new THREE.Clock();
  private unitPerPx = 0.01;
  private spread = 1;
  private disposers: (() => void)[] = [];

  constructor(
    container: HTMLElement,
    fonts: PackFonts,
    start: number,
    private cb: HeroCallbacks,
  ) {
    // The hero draws with the shared renderer (already warmed up by the loader).
    this.renderer = getSharedRenderer();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.canvas = this.renderer.domElement;
    this.canvas.className = "hero-canvas";
    container.appendChild(this.canvas);
    setupEnvironment(this.renderer, this.scene);
    this.camera.position.set(0, 0, 10);
    this.pos = start;
    this.target = start;

    FLAVORS.forEach((f, i) => {
      const bag = createBag(makePackTextures(f, fonts, this.renderer));
      bag.userData.index = i;
      bag.children.forEach((m) => {
        const mat = (m as THREE.Mesh).material as THREE.MeshPhysicalMaterial;
        mat.transparent = true;
      });
      this.scene.add(bag);
      this.bags.push(bag);
      this.poses.push({ x: 0, y: 0, z: 0, s: 1, ry: 0, rz: 0, a: 1 });
    });

    for (let i = 0; i < 9; i++) {
      const chip = createChipMesh();
      const ang = (i / 9) * Math.PI * 2;
      const base = new THREE.Vector3(Math.cos(ang) * (3.2 + (i % 3)), Math.sin(ang) * 2.1, -2.5 - (i % 4) * 0.8);
      chip.position.copy(base);
      chip.scale.setScalar(0.6 + (i % 3) * 0.25);
      this.scene.add(chip);
      this.chips.push({ mesh: chip, base, spin: new THREE.Vector3(0.3 + (i % 3) * 0.2, 0.5, 0.2), phase: i * 1.7 });
    }

    this.resize();
    this.bindEvents();
    this.loop();
  }

  private bindEvents() {
    const c = this.canvas;
    const down = (e: PointerEvent) => {
      this.dragging = true;
      this.dragStartX = e.clientX;
      this.dragStartTarget = this.target;
      this.dragDelta = 0;
      c.setPointerCapture(e.pointerId);
      this.cb.onInteract();
    };
    const move = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      this.mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      if (!this.dragging) {
        c.style.cursor = this.hit(e) ? "pointer" : "grab";
        return;
      }
      this.dragDelta = e.clientX - this.dragStartX;
      c.style.cursor = "grabbing";
      if (this.zoomed) {
        this.zoomSpin += e.movementX * 0.01;
      } else {
        const stepPx = Math.max(120, r.width * 0.14);
        this.target = this.dragStartTarget - this.dragDelta / stepPx;
      }
    };
    const up = (e: PointerEvent) => {
      if (!this.dragging) return;
      this.dragging = false;
      c.style.cursor = "grab";
      if (Math.abs(this.dragDelta) < 6) {
        this.click(e);
        if (!this.zoomed) this.target = this.dragStartTarget;
        return;
      }
      if (this.zoomed) return;
      this.target = Math.round(this.target);
      this.cb.onSelect(mod(this.target, FLAVORS.length));
    };
    c.addEventListener("pointerdown", down);
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);
    const onResize = () => this.resize();
    window.addEventListener("resize", onResize);
    this.disposers.push(() => {
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerup", up);
      c.removeEventListener("pointercancel", up);
      window.removeEventListener("resize", onResize);
    });
  }

  private hit(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect();
    this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.bags.filter((b) => b.visible), true);
    const obj = hits[0]?.object.parent;
    return obj ? (obj.userData.index as number) : null;
  }

  private click(e: PointerEvent) {
    const idx = this.hit(e);
    const n = FLAVORS.length;
    const center = mod(Math.round(this.target), n);
    if (this.zoomed) {
      this.setZoom(false);
      return;
    }
    if (idx === null) return;
    if (idx === center) {
      this.setZoom(true);
    } else {
      this.goTo(idx);
      this.cb.onSelect(idx);
    }
  }

  setZoom(z: boolean) {
    if (this.zoomed === z) return;
    this.zoomed = z;
    if (!z) this.zoomSpin = 0;
    this.cb.onZoom(z);
  }

  /** Move to flavor index along the shortest path round the ring. */
  goTo(index: number) {
    const n = FLAVORS.length;
    const cur = mod(Math.round(this.target), n);
    let d = index - cur;
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    this.target = Math.round(this.target) + d;
  }

  setRunning(on: boolean) {
    if (on === this.running) return;
    this.running = on;
    if (on) {
      this.clock.getDelta();
      this.loop();
    } else cancelAnimat