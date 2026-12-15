// Where the person is: one of four sections and, over it, the pages opened from there. The "back" of the browser and of Android
// do the same as the button of the screen.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { BackHandler, Platform } from "react-native";
import type { MedicineDraft } from "../assistant/commands.ts";
import type { ReadingKind } from "../domain/journal.ts";

export const TABS = ["today", "medicines", "health", "more"] as const;
export type Tab = (typeof TABS)[number];

export type Page =
  | { name: "add"; draft?: MedicineDraft } | { name: "edit"; id: string } | { name: "medicine"; id: string } | { name: "readings"; kind: ReadingKind }
  | { name: "together" | "medi" | "progress" | "visits" | "notes" | "card" | "family" | "box" | "finder" | "report" | "reminders" | "look" | "data" | "how" | "about" };

export interface Nav {
  tab: Tab;
  page: Page | null;
  open: (page: Page) => void;
  /** Opens a page in the place of this one, so "back" does not return here. */
  replace: (page: Page) => void;
  back: () => void;
  go: (tab: Tab) => void;
}

const NavContext = createContext<Nav | null>(null);
export const NavProvider = NavContext.Provider;
export function useNav(): Nav {
  const nav = useContext(NavContext);
  if (!nav) throw new Error("NavProvider is missing");
  return nav;
}

const web = Platform.OS === "web";

export function useNavState(): Nav {
  const [tab, setTab] = useState<Tab>("today");
  const [stack, setStack] = useState<Page[]>([]);

  useEffect(() => {
    if (web) {
      // The state of the browser says how many pages were open at that moment.
      const onPop = (e: PopStateEvent) => setStack((s) => s.slice(0, (e.state as { depth?: number } | null)?.depth ?? 0));
      globalThis.addEventListener("popstate", onPop);
      return () => globalThis.removeEventListener("popstate", onPop);
    }
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (stack.length === 0) return false;
      setStack((s) => s.slice(0, -1));
      return true;
    });
    return () => sub.remove();
  }, [stack.length]);

  const open = useCallback((page: Page) => {
    if (web) globalThis.history.pushState({ depth: stack.length + 1 }, "");
    setStack((s) => [...s, page]);
  }, [stack.length]);
  const replace = useCallback((page: Page) => setStack((s) => [...s.slice(0, -1), page]), []);
  const back = useCallback(() => {
    if (web && (globalThis.history.state as { depth?: number } | null)?.depth) globalThis.history.back();
    else setStack((s) => s.slice(0, -1));
  }, []);
  const go = useCallback((next: Tab) => {
    if (web) globalThis.history.pushState({ depth: 0 }, "");
    setStack([]);
    setTab(next);
  }, []);
  const page = stack.at(-1) ?? null;
  return useMemo(() => ({ tab, page, open, replace, back, go }), [tab, page, open, replace, back, go]);
}
