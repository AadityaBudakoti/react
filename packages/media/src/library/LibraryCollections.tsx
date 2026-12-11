/**
 * LibraryCollections: the library's collection list (sidebar). Create, rename and delete
 * collections, make dynamic ones from filters, and pick one to show. Adding and removing games
 * happens from a game's menu (GameLibrary, GameDetail).
 */
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Checkbox, cx, Dialog, DropdownMenu, Field, NumberField, TextInput } from "@aadi-ui/react";
import { MediaIcon } from "../icons";
import { Announcer, useAnnouncer } from "../browse/shared";
import { collectionGames, ruleText, type CollectionRule, type LibraryCollection, type LibraryGame } from "./model";

/** Props for `LibraryCollections`. */
export interface LibraryCollectionsProps {
  /** Collections, in order. */
  collections: LibraryCollection[];
  /** Called with the new list after create, rename, edit or delete. */
  onCollectionsChange: (next: LibraryCollection[]) => void;
  /** Games (for counts). */
  games: LibraryGame[];
  /** Selected collection id; null = all games (controlled). */
  value: string | null;
  /** Called with the picked collection id (null = all games). */
  onValueChange: (id: string | null) => void;
  /** Platforms offered in the dynamic-collection form. */
  platforms?: string[];
  /** Genres offered in the dynamic-collection form. */
  genres?: string[];
  /** Makes ids for new collections. Default `c-<time>`. */
  makeId?: () => string;
  /** Extra class on the root element. */
  className?: string;
}

/** The collection list. Rows show counts; dynamic rows show their rules. Every change is announced. */
export function LibraryCollections({ collections, onCollectionsChange, games, value, onValueChange, platforms = [], genres = [], makeId = () => `c-${Date.now().toString(36)}`, className }: LibraryCollectionsProps) {
  const [msg, say] = useAnnouncer();
  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<LibraryCollection | null>(null);
  const [ruleFor, setRuleFor] = useState<LibraryCollection | "new" | null>(null);
  const hid = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const focusRow = (id: string | null) => requestAnimationFrame(() => listRef.current?.querySelector<HTMLElement>(`[data-cid="${id ?? "__all"}"]`)?.focus());

  const create = (name: string) => {
    const c: LibraryCollection = { id: makeId(), name, gameIds: [] };
    onCollectionsChange([...collections, c]);
    say(`Created collection ${name}`);
    setCreating(false);
    focusRow(c.id);
  };
  const rename = (c: LibraryCollection, name: string) => {
    onCollectionsChange(collections.map((x) => (x.id === c.id ? { ...x, name } : x)));
    if (name !== c.name) say(`Renamed ${c.name} to ${name}`);
    setRenaming(null);
    focusRow(c.id);
  };
  const remove = (c: LibraryCollection) => {
    const i = collections.findIndex((x) => x.id === c.id);
    onCollectionsChange(collections.filter((x) => x.id !== c.id));
    if (value === c.id) onValueChange(null);
    say(`Deleted collection ${c.name}`);
    setDeleting(null);
    focusRow(collections[i + 1]?.id ?? collections[i - 1]?.id ?? null);
  };
  const saveRule = (name: string, rule: CollectionRule) => {
    if (ruleFor === "new") {
      const c: LibraryCollection = { id: makeId(), name, rule };
      onCollectionsChange([...collections, c]);
      say(`Created dynamic collection ${name}`);
      focusRow(c.id);
    } else if (ruleFor) {
      onCollectionsChange(collections.map((x) => (x.id === ruleFor.id ? { ...x, name, rule } : x)));
      say(`Updated ${name}`);
      focusRow(ruleFor.id);
    }
    setRuleFor(null);
  };

  return (
    <nav className={cx("lkm-colls", className)} aria-labelledby={hid}>
      <div className="lkm-colls__head">
        <h2 id={hid} className="lkm-colls__h">Collections</h2>
        <DropdownMenu
          align="end"
          items={[
            { label: "New collection", icon: <MediaIcon name="plus" size={16} />, onSelect: () => setCreating(true) },
            { label: "New dynamic collection…", icon: <MediaIcon name="sparkle" size={16} />, onSelect: () => setRuleFor("new") },
          ]}
        >
          <button type="button" className="lkm-iconround" aria-label="New collection">
            <MediaIcon name="plus" size={18} />
          </button>
        </DropdownMenu>
      </div>
      <ul ref={listRef} className="lkm-colls__list">
        <li>
          <button type="button" className="lkm-colls__row" data-cid="__all" aria-current={value == null ? "true" : undefined} onClick={() => onValueChange(null)}>
            <MediaIcon name="gamepad" size={18} />
            <span className="lkm-colls__name">All games</span>
            <span className="lkm-colls__n">{games.length}</span>
          </button>
        </li>
        {collections.map((c) =>
          renaming === c.id ? (
            <li key={c.id}>
              <NameForm label={`Rename ${c.name}`} initial={c.name} onSave={(n) => rename(c, n)} onCancel={() => (setRenaming(null), focusRow(c.id))} />
            </li>
          ) : (
            <li key={c.id} className="lkm-colls__item">
              <button type="button" className="lkm-colls__row" data-cid={c.id} aria-current={value === c.id ? "true" : undefined} onClick={() => onValueChange(c.id)}>
                <MediaIcon name={c.rule ? "sparkle" : "folder"} size={18} />
                <span className="lkm-colls__name">
                  {c.name}
                  {c.rule && <span className="lkm-colls__rule">{ruleText(c.rule)}</span>}
                </span>
                <span className="lkm-colls__n">{collectionGames(c, games).length}</span>
                <span className="lk-sr-only">{c.rule ? ", dynamic" : ""} games</span>
              </button>
              <DropdownMenu
                align="end"
                items={[
                  { label: "Rename", icon: <MediaIcon name="pencil" size={16} />, onSelect: () => setRenaming(c.id) },
                  ...(c.rule ? [{ label: "Edit rules…", icon: <MediaIcon name="sparkle" size={16} />, onSelect: () => setRuleFor(c) }] : []),
                  { type: "separator" as const },
                  { label: "Delete…", icon: <MediaIcon name="trash" size={16} />, destructive: true, onSelect: () => setDeleting(c) },
                ]}
              >
                <button type="button" className="lkm-colls__more" aria-label={`Options for ${c.name}`}>
                  <MediaIcon name="more" size={18} />
                </button>
              </DropdownMenu>
            </li>
          ),
        )}
        {creating && (
          <li>
            <NameForm label="New collection name" initial="" onSave={create} onCancel={() => setCreating(false)} />
          </li>
        )}
      </ul>
      {collections.length === 0 && !creating && <p className="lkm-muted lkm-colls__empty">No collections yet. Group games your way, or make a dynamic one that fills itself.</p>}

      <Dialog
        className="lkm-7c"
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete “${deleting?.name ?? ""}”?`}
        description="The games stay in your library; only the collection goes."
        width={420}
        footer={
          <>
            <button type="button" className="lkm-btn" data-size="sm" data-autofocus="" onClick={() => setDeleting(null)}>Cancel</button>
            <button type="button" className="lkm-btn" data-size="sm" data-kind="danger" onClick={() => deleting && remove(deleting)}>Delete</button>
          </>
        }
      />
      <Dialog className="lkm-7c" open={!!ruleFor} onOpenChange={(o) => !o && setRuleFor(null)} title={ruleFor === "new" ? "New dynamic collection" : "Edit dynamic collection"} description="Games that match every rule appear automatically." width={480}>
        {ruleFor && <RuleForm key={ruleFor === "new" ? "new" : ruleFor.id} initial={ruleFor === "new" ? null : ruleFor} platforms={platforms} genres={genres} games={games} onSave={saveRule} onCancel={() => setRuleFor(null)} />}
      </Dialog>
      <Announcer message={msg} />
    </nav>
  );
}

function NameForm({ label, initial, onSave, onCancel }: { label: string; initial: string; onSave: (name: string) => void; onCancel: () => void }) {
  const [v, setV] = useState(initial);
  const [err, setErr] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // Opened from a menu: the menu hands focus back to its trigger as it closes, so focus after it.
    const go = () => {
      if (document.activeElement !== ref.current) {
        ref.current?.focus();
        ref.current?.select();
      }
    };
    go();
    const a = window.setTimeout(go, 60);
    const b = window.setTimeout(go, 240);
    return () => (window.clearTimeout(a), window.clearTimeout(b));
  }, []);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = v.trim();
    if (!n) {
      setErr("Give the collection a name.");
      ref.current?.focus();
      return;
    }
    onSave(n.slice(0, 60));
  };
  return (
    <form className="lkm-colls__form" onSubmit={submit} noValidate>
      <input
        ref={ref}
        className="lkm-colls__input"
        aria-label={label}
        aria-invalid={err ? true : undefined}
        aria-describedby={err ? "lkm-colls-err" : undefined}
        value={v}
        maxLength={60}
        onChange={(e) => (setV(e.target.value), setErr(""))}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            onCancel();
          }
        }}
      />
      <button type="submit" className="lkm-btn" data-size="sm" data-kind="accent">Save</button>
      {err && <p id="lkm-colls-err" className="lkm-colls__err" role="alert">{err}</p>}
    </form>
  );
}

function RuleForm({ initial, platforms, genres, games, onSave, onCancel }: { initial: LibraryCollection | null; platforms: string[]; genres: string[]; games: LibraryGame[]; onSave: (name: string, rule: CollectionRule) => void; onCancel: () => void }) {
  const r0 = initial?.rule ?? {};
  const [name, setName] = useState(initial?.name ?? "");
  const [installed, setInstalled] = useState(!!r0.installed);
  const [favourite, setFavourite] = useState(!!r0.favourite);
  const [plats, setPlats] = useState<string[]>(r0.platforms ?? []);
  const [gens, setGens] = useState<string[]>(r0.genres ?? []);
  const [minHours, setMinHours] = useState<number | null>(r0.minHours ?? null);
  const [err, setErr] = useState("");
  const rule: CollectionRule = { ...(installed ? { installed: true } : {}), ...(favourite ? { favourite: true } : {}), ...(plats.length ? { platforms: plats } : {}), ...(gens.length ? { genres: gens } : {}), ...(minHours ? { minHours } : {}) };
  const count = collectionGames({ id: "x", name, rule }, games).length;
  const chip = (list: string[], set: (v: string[]) => void, v: string) => (
    <button key={v} type="button" className="lkm-chip" aria-pressed={list.includes(v)} onClick={() => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v])}>
      {v}
    </button>
  );
  return (
    <form
      className="lkm-rule"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return setErr("Give the collection a name.");
        onSave(name.trim().slice(0, 60), rule);
      }}
    >
      <Field label="Name" error={err || undefined}>
        <TextInput value={name} onValueChange={(v) => (setName(v), setErr(""))} data-autofocus="" />
      </Field>
      <div className="lkm-rule__checks">
        <Checkbox checked={installed} onCheckedChange={setInstalled}>Installed</Checkbox>
        <Checkbox checked={favourite} onCheckedChange={setFavourite}>Favourites</Checkbox>
      </div>
      {platforms.length > 0 && (
        <div role="group" aria-label="Platforms" className="lkm-rule__chips">
          <span className="lkm-rule__k" aria-hidden="true">Platforms</span>
          {platforms.map((p) => chip(plats, setPlats, p))}
        </div>
      )}
      {genres.length > 0 && (
        <div role="group" aria-label="Genres" className="lkm-rule__chips">
          <span className="lkm-rule__k" aria-hidden="true">Genres</span>
          {genres.map((g) => chip(gens, setGens, g))}
        </div>
      )}
      <NumberField label="At least this many hours played" value={minHours ?? 0} onValueChange={(v) => setMinHours(v || null)} min={0} max={10000} step={5} />
      <p className="lkm-muted" aria-live="polite">{ruleText(rule)}: {count} {count === 1 ? "game" : "games"} match now.</p>
      <div className="lkm-wr__acts">
        <button type="button" className="lkm-btn" data-size="sm" onClick={onCancel}>Cancel</button>
        <button type="submit" className="lkm-btn" data-size="sm" data-kind="accent">Save</button>
      </div>
    </form>
  );
}
