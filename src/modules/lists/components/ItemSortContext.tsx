"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

/** "checked" is shopping lists only — see ItemList, which falls back to "custom" for other kinds. */
export type ItemSort = "custom" | "category" | "checked";
/** Only meaningful when itemSort is "category": group categories by their own drag order, or alphabetically. */
export type CategorySortDir = "position" | "alpha";
/** Only meaningful when itemSort is "checked": which of the two groups comes first. */
export type CheckedSortDir = "unchecked" | "checked";

/** ItemList's group key for checked-off items on checklist lists (shopping, project) — see ItemList. */
export const DONE_GROUP_KEY = "done";

type StoredSort = {
  itemSort: ItemSort;
  categoryDir: CategorySortDir;
  checkedDir: CheckedSortDir;
  /** Keys of collapsed ItemList groups (category ids, "uncategorized", "unchecked", and "done:<category id>" for the done group's category sub-groups). */
  collapsedGroups: string[];
  /** The done group is the one group that starts collapsed, so it's tracked as "opened" rather than "collapsed". */
  doneGroupOpen: boolean;
  /** Category sort only (shopping lists): drop the category headers and show one flat list, still ordered by category. */
  categoryNamesHidden: boolean;
};

type ItemSortState = {
  /** Whether the sort chip row is showing in place of ListControls' usual buttons — independent of which sort is actually active. */
  sortPanelOpen: boolean;
  toggleSortPanel: () => void;
  itemSort: ItemSort;
  setItemSort: (sort: ItemSort) => void;
  categoryDir: CategorySortDir;
  setCategoryDir: (dir: CategorySortDir) => void;
  checkedDir: CheckedSortDir;
  setCheckedDir: (dir: CheckedSortDir) => void;
  categoryNamesHidden: boolean;
  setCategoryNamesHidden: (hidden: boolean) => void;
  isGroupCollapsed: (key: string) => boolean;
  toggleGroup: (key: string) => void;
  /** Collapse or expand every group in `keys` at once (ListControls' collapse-all / expand-all). */
  setGroupsCollapsed: (keys: string[], collapsed: boolean) => void;
};

const ItemSortContext = createContext<ItemSortState | null>(null);

function storageKey(listId: string) {
  return `famlist:itemSort:${listId}`;
}

/** Reads this browser's remembered sort for listId, if any — never touched during SSR (see the mount-time effect below, not this). */
function readStored(listId: string): StoredSort | null {
  try {
    const raw = localStorage.getItem(storageKey(listId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed.itemSort !== "custom" && parsed.itemSort !== "category" && parsed.itemSort !== "checked") return null;
    if (parsed.categoryDir !== "position" && parsed.categoryDir !== "alpha") return null;
    // Absent in values saved before the Checked sort existed — default it
    // rather than discarding the rest of the remembered sort.
    const checkedDir: CheckedSortDir = parsed.checkedDir === "checked" ? "checked" : "unchecked";
    // Likewise absent before group collapse state was remembered.
    const collapsedGroups = Array.isArray(parsed.collapsedGroups)
      ? parsed.collapsedGroups.filter((k: unknown): k is string => typeof k === "string")
      : [];
    const doneGroupOpen = parsed.doneGroupOpen === true;
    const categoryNamesHidden = parsed.categoryNamesHidden === true;
    return { itemSort: parsed.itemSort, categoryDir: parsed.categoryDir, checkedDir, collapsedGroups, doneGroupOpen, categoryNamesHidden };
  } catch {
    return null;
  }
}

/**
 * Shared between ListControls (the toggle icon + chips) and ItemList (the
 * actual grouping/ordering) — same pattern as DeleteModeContext/
 * ItemEditContext, plus persistence: the sort and which groups are
 * collapsed are remembered per list (browser-local, not synced) so
 * reopening a list shows it the way you left it. sortPanelOpen deliberately isn't
 * persisted — that's just whether the chip row happens to be showing, not
 * a view preference.
 */
export function ItemSortProvider({ listId, children }: { listId: string; children: ReactNode }) {
  const [sortPanelOpen, setSortPanelOpen] = useState(false);
  const [itemSort, setItemSortState] = useState<ItemSort>("custom");
  const [categoryDir, setCategoryDirState] = useState<CategorySortDir>("position");
  const [checkedDir, setCheckedDirState] = useState<CheckedSortDir>("unchecked");
  const [collapsedGroups, setCollapsedGroups] = useState<string[]>([]);
  const [doneGroupOpen, setDoneGroupOpen] = useState(false);
  const [categoryNamesHidden, setCategoryNamesHiddenState] = useState(false);

  // Deferred to a mount-time effect (rather than useState's lazy initializer)
  // so the server-rendered markup and the client's first render match —
  // localStorage doesn't exist during SSR. Means a brief flash back to
  // "Custom" order on load if the remembered sort was "Category".
  useEffect(() => {
    const stored = readStored(listId);
    if (stored) {
      // Deliberate: this is the standard SSR-safe way to hydrate from
      // localStorage (match the server's default on first paint, then sync
      // once mounted) — there's no way to read it before this point without
      // a hydration mismatch, so the lint rule's general advice doesn't fit.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setItemSortState(stored.itemSort);
      setCategoryDirState(stored.categoryDir);
      setCheckedDirState(stored.checkedDir);
      setCollapsedGroups(stored.collapsedGroups);
      setDoneGroupOpen(stored.doneGroupOpen);
      setCategoryNamesHiddenState(stored.categoryNamesHidden);
    }
  }, [listId]);

  function persist(patch: Partial<StoredSort>) {
    const next: StoredSort = { itemSort, categoryDir, checkedDir, collapsedGroups, doneGroupOpen, categoryNamesHidden, ...patch };
    try {
      localStorage.setItem(storageKey(listId), JSON.stringify(next));
    } catch {
      // Private browsing / storage disabled — the sort still works for this
      // session, it just won't be remembered next time.
    }
  }

  function setItemSort(sort: ItemSort) {
    setItemSortState(sort);
    persist({ itemSort: sort });
  }

  function setCategoryDir(dir: CategorySortDir) {
    setCategoryDirState(dir);
    persist({ categoryDir: dir });
  }

  function setCheckedDir(dir: CheckedSortDir) {
    setCheckedDirState(dir);
    persist({ checkedDir: dir });
  }

  function setCategoryNamesHidden(hidden: boolean) {
    setCategoryNamesHiddenState(hidden);
    persist({ categoryNamesHidden: hidden });
  }

  function isGroupCollapsed(key: string) {
    return key === DONE_GROUP_KEY ? !doneGroupOpen : collapsedGroups.includes(key);
  }

  function toggleGroup(key: string) {
    if (key === DONE_GROUP_KEY) {
      setDoneGroupOpen(!doneGroupOpen);
      persist({ doneGroupOpen: !doneGroupOpen });
      return;
    }
    const next = collapsedGroups.includes(key) ? collapsedGroups.filter((k) => k !== key) : [...collapsedGroups, key];
    setCollapsedGroups(next);
    persist({ collapsedGroups: next });
  }

  function setGroupsCollapsed(keys: string[], collapsed: boolean) {
    const nextDoneOpen = keys.includes(DONE_GROUP_KEY) ? !collapsed : doneGroupOpen;
    const others = keys.filter((k) => k !== DONE_GROUP_KEY);
    const next = collapsed
      ? [...new Set([...collapsedGroups, ...others])]
      : collapsedGroups.filter((k) => !others.includes(k));
    setCollapsedGroups(next);
    setDoneGroupOpen(nextDoneOpen);
    persist({ collapsedGroups: next, doneGroupOpen: nextDoneOpen });
  }

  return (
    <ItemSortContext.Provider
      value={{
        sortPanelOpen,
        toggleSortPanel: () => setSortPanelOpen((v) => !v),
        itemSort,
        setItemSort,
        categoryDir,
        setCategoryDir,
        checkedDir,
        setCheckedDir,
        categoryNamesHidden,
        setCategoryNamesHidden,
        isGroupCollapsed,
        toggleGroup,
        setGroupsCollapsed,
      }}
    >
      {children}
    </ItemSortContext.Provider>
  );
}

export function useItemSort() {
  const ctx = useContext(ItemSortContext);
  if (!ctx) throw new Error("useItemSort must be used within an ItemSortProvider");
  return ctx;
}
