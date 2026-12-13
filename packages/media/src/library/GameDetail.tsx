/**
 * GameDetail: a game's library page. Hero art, Play with a launch-options menu, play time, an
 * achievements ring with recent unlocks, friends who play, an activity feed, DLC, properties
 * (install folder, size, verify files) and uninstall with a confirmation.
 */
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { cx, Dialog, DropdownMenu, ProgressBar, ProgressRing, useNow, type MenuEntry } from "@aadi-ui/react";
import { MediaIcon } from "../icons";
import { Announcer, placeholderColor, useAnnouncer } from "../browse/shared";
import { ProfileAvatar } from "../browse/Profiles";
import { badgeArt } from "../store/art";
import { priceText, sizeText } from "../store/shared";
import { hoursText, installText, isInstalled, lastPlayedText, primaryAction, type GameAction, type LibraryCollection, type LibraryGame } from "./model";

/** One achievement. */
export interface Achievement {
  /** Stable id (also the badge seed). */
  id: string;
  /** Name. */
  name: string;
  /** How to get it. */
  description?: string;
  /** When it was unlocked (ms); missing = locked. */
  unlockedAt?: number | null;
  /** Badge art URL. Default a generated badge. */
  icon?: string;
}

/** A friend who owns the game. */
export interface GameFriend {
  /** Stable id. */
  id: string;
  /** Display name. */
  name: string;
  /** Avatar seed (generated avatar). */
  seed?: string | number;
  /** Avatar image URL; the generated avatar shows if it is missing or fails to load. */
  avatar?: string;
  /** Presence. */
  status?: "online" | "in-game" | "offline";
  /** Their hours in this game. */
  hours?: number;
}

/** One line of the activity feed. */
export interface GameActivity {
  /** Stable id. */
  id: string;
  /** Who (“You”, a friend's name). */
  who: string;
  /** Their avatar image URL (else a generated avatar from `who`). */
  avatar?: string;
  /** What happened (“unlocked First Light”). */
  text: string;
  /** When (ms). */
  time: number;
}

/** A piece of downloadable content. */
export interface GameDlc {
  /** Stable id. */
  id: string;
  /** Name. */
  name: string;
  /** Price in whole currency units (0 = free). */
  price?: number;
  /** Owned. */
  owned?: boolean;
  /** Installed (owned DLC only). */
  installed?: boolean;
  /** Size in bytes. */
  size?: number;
}

/** A launch option in Play's menu. */
export interface LaunchOption {
  /** Stable id. */
  id: string;
  /** Menu text (“Play in safe mode”). */
  label: string;
}

/** Props for `GameDetail`. */
export interface GameDetailProps {
  /** The game. */
  game: LibraryGame;
  /** Play / Install / Update / Pause / Resume. */
  onAction?: (action: GameAction) => void;
  /** Extra launch options in the arrow menu next to Play. */
  launchOptions?: LaunchOption[];
  /** Called with a launch option's id. */
  onLaunch?: (id: string) => void;
  /** All achievements (unlocked ones have `unlockedAt`). */
  achievements?: Achievement[];
  /** Friends who play. */
  friends?: GameFriend[];
  /** Recent activity, newest first. */
  activity?: GameActivity[];
  /** Downloadable content. */
  dlc?: GameDlc[];
  /** DLC buttons. */
  onDlcAction?: (dlc: GameDlc, action: "buy" | "install") => void;
  /** Install folder path (text only). */
  installPath?: string;
  /** Verify the game's files. Omit to hide the button. */
  onVerify?: () => void;
  /** Verify progress 0–1 while running; null when idle. */
  verifyProgress?: number | null;
  /** Uninstall (after the confirmation). Omit to hide the button. */
  onUninstall?: () => void;
  /** Favourite toggle. Omit to hide it. */
  onFavouriteChange?: (favourite: boolean) => void;
  /** Collections (hand-picked ones appear in the Collections menu). */
  collections?: LibraryCollection[];
  /** Called with the new collections after adding or removing this game. */
  onCollectionsChange?: (next: LibraryCollection[]) => void;
  /** Back to the library. Omit to hide the button. */
  onBack?: () => void;
  /** Clock (ms). Default Date.now() after mount. */
  now?: number;
  /** Locale. Default "en-IN". */
  locale?: string;
  /** ISO currency for DLC prices. Default "INR". */
  currency?: string;
  /** Heading level of the game title; sections use the next level. Default 2. */
  headingLevel?: 1 | 2 | 3;
  /** Extra class on the root element. */
  className?: string;
}

/** The detail page. Sections are labelled regions; the uninstall confirmation starts on Cancel. */
export function GameDetail({ game: g, onAction, launchOptions = [], onLaunch, achievements = [], friends = [], activity = [], dlc = [], onDlcAction, installPath, onVerify, verifyProgress = null, onUninstall, onFavouriteChange, collections = [], onCollectionsChange, onBack, now, locale = "en-IN", currency = "INR", headingLevel = 2, className }: GameDetailProps) {
  const live = useNow(60_000, now == null);
  const t = now ?? live;
  const id = useId();
  const [msg, say] = useAnnouncer();
  const [confirm, setConfirm] = useState(false);
  const H = `h${headingLevel}` as "h2";
  const S = `h${Math.min(6, headingLevel + 1)}` as "h3";
  const p = primaryAction(g);
  const unlocked = achievements.filter((a) => a.unlockedAt != null).sort((a, b) => b.unlockedAt! - a.unlockedAt!);
  const total = achievements.length || g.achievements?.total || 0;
  const got = achievements.length ? unlocked.length : g.achievements?.unlocked ?? 0;
  const installed = isInstalled(g);
  const manual = collections.filter((c) => !c.rule);

  // Announce install-state changes and the end of a verify once.
  const prevInstall = useRef(g.install);
  useEffect(() => {
    if (prevInstall.current !== g.install && prevInstall.current) {
      if (g.install === "installed") say(`${g.title} is ready to play`);
      else if (g.install === "not-installed") say(`${g.title} uninstalled`);
    }
    prevInstall.current = g.install;
  }, [g.install, g.title, say]);
  const wasVerifying = useRef(false);
  useEffect(() => {
    if (verifyProgress != null) wasVerifying.current = true;
    else if (wasVerifying.current) {
      wasVerifying.current = false;
      say("All files verified");
    }
  }, [verifyProgress, say]);

  const playMenu: MenuEntry[] = launchOptions.map((o) => ({ label: o.label, disabled: !installed, onSelect: () => onLaunch?.(o.id) }));
  const collMenu: MenuEntry[] = manual.map((c) => ({
    type: "checkbox",
    label: c.name,
    checked: !!c.gameIds?.includes(g.id),
    onCheckedChange: (on: boolean) => {
      onCollectionsChange?.(collections.map((x) => (x.id !== c.id ? x : { ...x, gameIds: on ? [...(x.gameIds ?? []), g.id] : (x.gameIds ?? []).filter((y) => y !== g.id) })));
      say(on ? `Added to ${c.name}` : `Removed from ${c.name}`);
    },
  }));

  return (
    <article className={cx("lkm-gd", className)} aria-labelledby={`${id}-t`} style={{ "--lkm-ph": g.accent ?? placeholderColor(g.id) } as CSSProperties}>
      <div className="lkm-gd__hero">
        {(g.hero ?? g.capsule) && <img src={g.hero ?? g.capsule} alt="" decoding="async" draggable={false} />}
        <span className="lkm-gd__scrim" aria-hidden="true" />
        {onBack && (
          <button type="button" className="lkm-gd__back" onClick={onBack}>
            <MediaIcon name="chevronLeft" size={18} className="lkm-flip" /> Library
          </button>
        )}
        <H id={`${id}-t`} className="lkm-gd__title">{g.title}</H>
      </div>

      <div className="lkm-gd__bar">
        <div className="lkm-gd__play" data-kind={p.action}>
          <button type="button" className="lkm-gd__pbtn" onClick={() => onAction?.(p.action)} disabled={g.install === "queued"}>
            <MediaIcon name={p.action === "play" || p.action === "resume" ? "play" : p.action === "pause" ? "pause" : "download"} size={18} />
            {p.label}
            <span className="lk-sr-only"> {g.title}{p.action === "install" && g.size ? `, ${sizeText(g.size, locale)}` : ""}</span>
          </button>
          {playMenu.length > 0 && (
            <DropdownMenu items={playMenu} align="end">
              <button type="button" className="lkm-gd__parrow" aria-label="Launch options">
                <MediaIcon name="chevronDown" size={16} />
              </button>
            </DropdownMenu>
          )}
        </div>
        <dl className="lkm-gd__stats">
          <div><dt>Play time</dt><dd>{hoursText(g.hours, locale)}</dd></div>
          <div><dt>Last played</dt><dd>{lastPlayedText(g.lastPlayed, t, locale)}</dd></div>
          <div><dt>{installed ? "Size on disk" : "Download"}</dt><dd>{g.install === "downloading" || g.install === "paused" ? installText(g, locale) : sizeText(g.size, locale)}</dd></div>
          {total > 0 && <div><dt>Achievements</dt><dd>{got} / {total}</dd></div>}
        </dl>
        <div className="lkm-gd__tools">
          {onFavouriteChange && (
            <button type="button" className="lkm-iconround" aria-pressed={!!g.favourite} aria-label="Favourite" onClick={() => onFavouriteChange(!g.favourite)}>
              <MediaIcon name={g.favourite ? "heartFill" : "heart"} size={18} />
            </button>
          )}
          {collMenu.length > 0 && onCollectionsChange && (
            <DropdownMenu items={[{ type: "label", label: "Add to collection" }, ...collMenu]} align="end">
              <button type="button" className="lkm-iconround" aria-label="Collections">
                <MediaIcon name="folder" size={18} />
              </button>
            </DropdownMenu>
          )}
        </div>
      </div>

      <div className="lkm-gd__cols">
        <div className="lkm-gd__main">
          <section className="lkm-gd__sec" aria-labelledby={`${id}-act`}>
            <S id={`${id}-act`} className="lkm-gd__h">Activity</S>
            {activity.length ? (
              <ul className="lkm-gd__feed">
                {activity.map((a) => (
                  <li key={a.id}>
                    <ProfileAvatar seed={a.who} src={a.avatar} size={32} />
                    <p><strong>{a.who}</strong> {a.text}<span className="lkm-gd__when">{lastPlayedText(a.time, t, locale)}</span></p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="lkm-muted">No activity yet. Play to start your story.</p>
            )}
          </section>

          {dlc.length > 0 && (
            <section className="lkm-gd__sec" aria-labelledby={`${id}-dlc`}>
              <S id={`${id}-dlc`} className="lkm-gd__h">Downloadable content</S>
              <ul className="lkm-gd__dlc">
                {dlc.map((d) => (
                  <li key={d.id}>
                    <span className="lkm-gd__dname">{d.name}<span className="lkm-gd__dsub">{d.owned ? (d.installed ? "Installed" : "Owned · not installed") : priceText(d.price, currency, locale)}{d.size ? ` · ${sizeText(d.size, locale)}` : ""}</span></span>
                    {d.owned ? (
                      d.installed ? (
                        <span className="lkm-gd__ok"><MediaIcon name="check" size={16} /> Installed</span>
                      ) : (
                        <button type="button" className="lkm-btn" data-size="sm" onClick={() => onDlcAction?.(d, "install")}>Install<span className="lk-sr-only"> {d.name}</span></button>
                      )
                    ) : (
                      <button type="button" className="lkm-btn" data-size="sm" data-kind="accent" onClick={() => onDlcAction?.(d, "buy")}>{d.price ? priceText(d.price, currency, locale) : "Get"}<span className="lk-sr-only"> {d.name}</span></button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="lkm-gd__sec" aria-labelledby={`${id}-prop`}>
            <S id={`${id}-prop`} className="lkm-gd__h">Properties</S>
            <dl className="lkm-facts">
              <div><dt>Install folder</dt><dd><code className="lkm-gd__path">{installed ? installPath ?? "—" : "Not installed"}</code></dd></div>
              <div><dt>Size</dt><dd>{sizeText(g.size, locale)}</dd></div>
              {g.developer && <div><dt>Studio</dt><dd>{g.developer}</dd></div>}
              {g.platforms?.length ? <div><dt>Platforms</dt><dd>{g.platforms.join(", ")}</dd></div> : null}
            </dl>
            {installed && (onVerify || onUninstall) && (
              <div className="lkm-gd__props">
                {verifyProgress != null ? (
                  <ProgressBar value={Math.round(verifyProgress * 100)} label="Verifying files" showLabel showValue className="lkm-gd__verify" />
                ) : (
                  onVerify && <button type="button" className="lkm-btn" data-size="sm" onClick={onVerify}><MediaIcon name="shield" size={16} /> Verify files</button>
                )}
                {onUninstall && <button type="button" className="lkm-btn" data-size="sm" data-kind="outline" onClick={() => setConfirm(true)} disabled={verifyProgress != null}><MediaIcon name="trash" size={16} /> Uninstall…</button>}
              </div>
            )}
          </section>
        </div>

        <aside className="lkm-gd__side" aria-label="Achievements and friends">
          {total > 0 && (
            <section className="lkm-gd__sec" aria-labelledby={`${id}-ach`}>
              <S id={`${id}-ach`} className="lkm-gd__h">Achievements</S>
              <div className="lkm-gd__ach">
                <ProgressRing value={got} max={total} diameter={72} label="Achievements unlocked" formatValue={(v, m) => `${v} of ${m}`} tone="green">
                  <span className="lkm-gd__ring">{Math.round((got / total) * 100)}%</span>
                </ProgressRing>
                <p className="lkm-gd__achx"><strong>{got} of {total}</strong> unlocked{got === total ? " · all done" : ""}</p>
              </div>
              {unlocked.length > 0 && (
                <ul className="lkm-gd__badges" aria-label="Recent unlocks">
                  {unlocked.slice(0, 4).map((a) => (
                    <li key={a.id}>
                      <img src={a.icon ?? badgeArt({ seed: a.id })} alt="" width={44} height={44} />
                      <span><strong>{a.name}</strong>{a.description && <span className="lkm-gd__dsub">{a.description}</span>}<span className="lkm-gd__dsub">{lastPlayedText(a.unlockedAt, t, locale)}</span></span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
          <section className="lkm-gd__sec" aria-labelledby={`${id}-fr`}>
            <S id={`${id}-fr`} className="lkm-gd__h">Friends who play</S>
            {friends.length ? (
              <ul className="lkm-gd__friends">
                {friends.map((f) => (
                  <li key={f.id} data-status={f.status ?? "offline"}>
                    <span className="lkm-gd__fav"><ProfileAvatar seed={f.seed ?? f.id} src={f.avatar} size={36} /></span>
                    <span><strong>{f.name}</strong><span className="lkm-gd__dsub">{f.status === "in-game" ? "Playing now" : f.status === "online" ? "Online" : "Offline"}{f.hours != null ? ` · ${hoursText(f.hours, locale)}` : ""}</span></span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="lkm-muted">None of your friends play this yet.</p>
            )}
          </section>
        </aside>
      </div>

      <Dialog
        className="lkm-7c"
        open={confirm}
        onOpenChange={setConfirm}
        title={`Uninstall ${g.title}?`}
        description={`This frees ${sizeText(g.size, locale)}. Your play time and achievements stay; saves in the cloud stay too.`}
        width={440}
        footer={
          <>
            <button type="button" className="lkm-btn" data-size="sm" data-autofocus="" onClick={() => setConfirm(false)}>Cancel</button>
            <button type="button" className="lkm-btn" data-size="sm" data-kind="danger" onClick={() => { setConfirm(false); onUninstall?.(); }}>Uninstall</button>
          </>
        }
      />
      <Announcer message={msg} />
    </article>
  );
}
