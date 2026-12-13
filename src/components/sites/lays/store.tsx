"use client";

import { createContext, useContext } from "react";
import type { User } from "@/lib/crunchLabApi";
import type { BagAssets, Cutouts } from "./bag3d";

export type LaysState = {
  assets: BagAssets | null;
  /** Bag and ingredient images, filled in progressively after the page shows. */
  cutouts: Cutouts;
  ready: boolean;
  active: number;
  setActive: (i: number) => void;
  box: string[];
  addToBox: (id: string) => boolean;
  removeFromBox: (slot: number) => void;
  checkout: () => Promise<void>;
  /** True while an order is being sent to the API. */
  checkingOut: boolean;
  basket: number;
  sound: boolean;
  toggleSound: () => void;
  toast: (msg: string) => void;
  scrollTo: (target: string) => void;
  /** Signed-in profile: undefined while checking, null when signed out. */
  user: User | null | undefined;
  /** Re-reads the session (after sign-in, sign-out or a name change). */
  refreshUser: () => Promise<void>;
  setUser: (user: User | null) => void;
  profileOpen: boolean;
  openProfile: () => void;
  closeProfile: () => void;
};

export const LaysContext = createContext<LaysState | null>(null);

export function useLays() {
  const v = useContext(LaysContext);
  if (!v) throw new Error("useLays must be used inside <LaysExperience>");
  return v;
}
