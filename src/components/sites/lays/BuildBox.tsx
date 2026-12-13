"use client";

import { useState } from "react";
import { BagImage } from "./BagImage";
import { BAG_PRICE, BOX_SAVING, FLAVORS } from "./flavors";
import { useLays } from "./store";

const SLOT_POSE = [
  { x: -150, r: -12, z: 1 },
  { x: 0, r: 0, z: 3 },
  { x: 150, r: 12, z: 2 },
];

export function BuildBox() {
  const { box, addToBox, removeFromBox, checkout, checkingOut } = useLays();
  const [dragOver, setDragOver] = useState(false);
  const full = box.length === 3;
  const total = (BAG_PRICE * 3).toFixed(2);
  const sale = (BAG_PRICE * 3 - BOX_SAVING).toFixed(2);

  return (
    <section id="build-box" className="box" data-theme-section="build-box">
      <div className="box-left">
        <p className="kicker mono">BUILD-A-BOX — CONCEPT STORE</p>
        <h2 className="box-title condensed">
          <span>BUILD YOUR</span>
          <span>
            <em className="box-three">3</em> PACK &amp;
          </span>
          <span className="box-outline">SAVE ${BOX_SAVING.toFixed(2)}</span>
        </h2>

        <div className="box-grid">
          {FLAVORS.map((f) => {
            const n = box.filter((id) => id === f.id).length;
            return (
              <div key={f.id} className={`box-tile ${n ? "is-picked" : ""}`} style={{ ["--c" as string]: f.color }}>
                <span className="box-tile-name condensed">
                  {f.lines.map((l) => (
                    <span key={l}>{l}</span>
                  ))}
                </span>
                <button
                  type="button"
                  className="box-tile-card"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", f.id);
                    e.dataTransfer.effectAllowed = "copy";
                  }}
                  onClick={() => addToBox(f.id)}
                  aria-label={`Add ${f.name} to the tray${n ? ` (${n} in tray)` : ""}`}
                >
                  <BagImage id={f.id} />
                  <span className="box-tile-badge" aria-hidden="true">
                    {n ? n : "+"}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
        <p className="box-foot mono">TAP A BAG — OR DRAG IT INTO THE TRAY</p>
      </div>

      <div className="box-right">
        <div
          className={`box-tray ${dragOver ? "is-over" : ""} ${full ? "is-full" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const id = e.dataTransfer.getData("text/plain");
            if (FLAVORS.some((f) => f.id === id)) addToBox(id);
          }}
          aria-label={`Tray, ${box.length} of 3 bags`}
        >
          {[0, 1, 2].map((slot) => {
            const id = box[slot];
            const f = FLAVORS.find((x) => x.id === id);
            const p = SLOT_POSE[slot];
            return (
              <div
                key={slot}
                className={`box-slot ${f ? "is-filled" : ""}`}
                style={{ ["--x" as string]: `${p.x}px`, ["--r" as string]: `${p.r}deg`, zIndex: p.z }}
              >
                {f ? (
                  <>
                    <BagImage key={`${id}-${slot}`} id={f.id} label={`${f.name} bag in tray`} className="box-slot-bag" />
                    <button
                      type="button"
                      className="box-remove"
                      onClick={() => removeFromBox(slot)}
                      aria-label={`Remove ${f.name} from the tray`}
                    >
                      ×
                    </button>
                  </>
                ) : (
                  <span className="box-slot-empty mono">
                    {slot + 1}
                  </span>
                )}
              </div>
            );
          })}
        </div>
        <button
          type="button"
          className="box-cta condensed"
          disabled={!full || checkingOut}
          aria-busy={checkingOut}
          onClick={() => void checkout()}
        >
          {checkingOut ? "SAVING…" : full ? "ADD TO BASKET" : `PICK ${3 - box.length} MORE`}
          <s>${total}</s>
          <b>${sale}</b>
        </button>
        <p className="box-note mono">DEMO STORE — ORDERS ARE SAVED, NOTHING IS CHARGED</p>
      </div>
    </section>
  );
}
