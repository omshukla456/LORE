import { PrintCover } from '../components/common/PrintCover';
import { useState, useRef, useEffect, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Pencil,
  Plus,
  Share2,
  X,
  Trash2,
  PanelsTopLeft,
} from 'lucide-react';
import { useLore } from '../context/LoreContext';
import { formatCategoryLabel } from '../utils/taste';
import {
  badges,
  catalog,
  layouts,
  limit,
  parseBoard,
  pinFor,
  readLink,
  shareURL,
  skies,
  type BoardData,
  type Pin,
} from './boardData';
import './board.css';

function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="sheet">
        <header>
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

function Mountains() {
  return (
    <svg
      className="horizon"
      viewBox="0 0 800 260"
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden
    >
      <defs>
        <pattern
          id="stars"
          width="167"
          height="93"
          patternUnits="userSpaceOnUse"
        >
          <path fill="white" d="M32 23l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z" />
          {Array.from({ length: 18 }, (_, i) => (
            <circle
              key={i}
              fill="white"
              cx={(i * 59) % 167}
              cy={(i * i * 13) % 93}
              r={(i % 3) * 0.39 + 0.24}
            />
          ))}
        </pattern>
      </defs>
      <rect width="800" height="260" fill="url(#stars)" opacity=".65" />
      <circle
        cx="648"
        cy="118"
        r="62"
        fill="var(--sun)"
        style={{ filter: 'drop-shadow(0 0 26px var(--glow))' }}
      />
      <path d="M430 100l108-55-101 55M695 57l70-35-64 35" fill="white" />
      {[0, 1, 2].map((n) => (
        <path
          key={n}
          fill="var(--ink)"
          opacity={[0.46, 0.72, 1][n]}
          d={
            'M0 260 ' +
            Array.from({ length: 101 }, (_, i) => {
              const y =
                141 +
                n * 38 +
                26 * Math.sin(i * 0.19 + n * 4) +
                15 * Math.cos(i * 0.45 + n) +
                7 * Math.sin(i * 71);
              return 'L' + i * 8 + ' ' + y;
            }).join(' ') +
            'V270Z'
          }
        />
      ))}
    </svg>
  );
}

function Art({ pin }: { pin: Pin }) {
  const [failed, setFailed] = useState(false);
  const src = catalog.get(pin.id)?.imageUrl;
  return src && !failed ? (
    <img
      src={src}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  ) : (
    <PrintCover title={pin.title} />
  );
}

function Canvas({
  data,
  open,
  editable,
}: {
  data: BoardData;
  open: (i: number) => void;
  editable: boolean;
}) {
  return (
    <>
      <section className="landscape">
        <Mountains />
        <div>
          <small>
            {data.author || 'Anonymous'} &nbsp; / &nbsp; PERSONAL LORE
          </small>
          <h1>{data.title || 'My Personal Lore'}</h1>
          <p>{data.bio}</p>
        </div>
      </section>
      <div className="pins" data-layout={data.layout}>
        {data.pins.map((p, i) => (
          <button
            className="poster"
            key={p.id + p.title + i}
            onClick={() => open(i)}
          >
            <Art pin={p} />
            {p.badge && <span className="sticker">{p.badge}</span>}
            <span className="legend">
              <small>
                {catalog.has(p.id)
                  ? formatCategoryLabel(catalog.get(p.id)!.category)
                  : 'Personal pick'}
              </small>
              <b>{p.title}</b>
              {p.caption && <span>{p.caption}</span>}
            </span>
          </button>
        ))}
        {editable && data.pins.length < limit && (
          <button className="new-pin" onClick={() => open(-1)}>
            <Plus /> Add a pin
          </button>
        )}
      </div>
    </>
  );
}

function Studio({
  snapshot,
  storageKey,
}: {
  snapshot?: BoardData;
  storageKey: string;
}) {
  const { state, currentUser, getMediaById } = useLore();
  const [data, set] = useState<BoardData>(() => {
    if (snapshot) return snapshot;
    try {
      const saved = parseBoard(localStorage.getItem(storageKey) || '');
      if (saved) return saved;
    } catch {}
    const pins = state.library
      .filter((l) => l.isFavourite && l.visibility === 'public')
      .flatMap((l) => {
        const m = getMediaById(l.mediaId);
        return m ? [pinFor(m)] : [];
      })
      .slice(0, 7);
    return {
      author: currentUser.displayName.slice(0, 48),
      title: 'My Personal Lore',
      bio: 'The things I keep coming back to.',
      sky: skies[0],
      layout: layouts[0],
      pins,
    };
  });
  const [panel, show] = useState<'design' | 'share' | number | null>(null);
  const [query, search] = useState('');
  const [copied, check] = useState(false);
  const [error, warn] = useState(false);
  const close = () => {
    show(null);
    search('');
  };
  function update(patch: Partial<BoardData>) {
    if (snapshot) return;
    const next = { ...data, ...patch };
    set(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      warn(false);
    } catch {
      warn(true);
    }
  }
  const pins = data.pins;
  const index = typeof panel === 'number' ? panel : -1;
  const pin = pins[index];
  const move = (by: number) => {
    const next = pins.slice();
    next.splice(index, 1);
    next.splice(index + by, 0, pin);
    update({ pins: next });
    show(index + by);
  };
  const edit = (patch: Partial<Pin>) =>
    update({
      pins: pins.map((p, i) => (index === i ? { ...p, ...patch } : p)),
    });
  const copy = async () => {
    check(false);
    try {
      await navigator.clipboard.writeText(shareURL(data));
      check(true);
    } catch {
      /* The selectable URL remains available. */
    }
  };
  const add = (p: Pin) => {
    update({ pins: [...pins, p] });
    close();
  };
  const library = new Set(state.library.map((l) => l.mediaId));
  return (
    <div className={'board ' + data.sky + (snapshot ? ' visitor' : '')}>
      <header>
        {snapshot ? (
          <>
            <Link to="/" aria-label="LORE" className="lore-wordmark" />
            <Link className="action" to="/board">
              Make my own
            </Link>
          </>
        ) : (
          <>
            <h2>
              <PanelsTopLeft /> My Personal Lore
            </h2>
            <div className="tools">
              {pins.length < limit && (
                <button onClick={() => show(-1)}>
                  <Plus /> Add pin
                </button>
              )}
              <button onClick={() => show('design')}>
                <Pencil /> Design
              </button>
              <button
                disabled={!pins.length}
                className="action"
                onClick={() => {
                  show('share');
                  copy();
                }}
              >
                <Share2 /> Share
              </button>
            </div>
          </>
        )}
      </header>
      {error && (
        <p role="alert">
          Storage unavailable. Your edits will be lost on reload.
        </p>
      )}
      <Canvas data={data} editable={!snapshot} open={show} />
      {!snapshot && (
        <footer>
          {pins.length} / {limit} pins · Tap a pin to edit or move it. Changes
          save on this device.
        </footer>
      )}
      {panel === 'design' && (
        <Modal title="Design your board" close={close}>
          <label>
            Board title
            <input
              maxLength={48}
              value={data.title}
              onChange={(e) => update({ title: e.target.value })}
            />
          </label>
          <label>
            Display name
            <input
              maxLength={48}
              value={data.author}
              onChange={(e) => update({ author: e.target.value })}
            />
          </label>
          <label>
            Intro
            <textarea
              maxLength={140}
              value={data.bio}
              onChange={(e) => update({ bio: e.target.value })}
            />
          </label>
          <fieldset>
            <legend>Sky</legend>
            <div className="tools">
              {skies.map((s) => (
                <button
                  key={s}
                  className={s}
                  aria-pressed={s === data.sky}
                  onClick={() => update({ sky: s })}
                >
                  <i />
                  {s}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Layout</legend>
            <div className="tools">
              {layouts.map((s) => (
                <button
                  key={s}
                  aria-pressed={s === data.layout}
                  onClick={() => update({ layout: s })}
                >
                  {s}
                </button>
              ))}
            </div>
          </fieldset>
          <button className="action" onClick={close}>
            Done
          </button>
        </Modal>
      )}
      {panel === 'share' && (
        <Modal title="Share this edition" close={close}>
          <p>
            Anyone with this link can see your board, displayed name and
            captions. This snapshot can’t be revoked. Share again after edits.
          </p>
          <input
            aria-label="Board link"
            readOnly
            value={shareURL(data)}
            onFocus={(e) => e.target.select()}
          />
          <button className="action" onClick={copy}>
            {copied ? (
              <>
                <Check /> Link copied
              </>
            ) : (
              <>
                <Copy /> Copy link
              </>
            )}
          </button>
          <a target="_blank" rel="noreferrer" href={shareURL(data)}>
            Open visitor view ↗
          </a>
        </Modal>
      )}
      {panel === -1 && (
        <Modal title="Add a pin" close={close}>
          <input
            aria-label="Search pins"
            placeholder="Search your library and catalog"
            value={query}
            maxLength={90}
            onChange={(e) => search(e.target.value)}
          />
          {query.trim() && (
            <button
              onClick={() =>
                add({ id: '', title: query.trim(), caption: '', badge: '' })
              }
            >
              Add “{query.trim()}” as text
            </button>
          )}
          <div className="choices">
            {state.media
              .filter((m) =>
                m.title.toLowerCase().includes(query.trim().toLowerCase()),
              )
              .sort(
                (a, b) => Number(library.has(b.id)) - Number(library.has(a.id)),
              )
              .map((m) => (
                <button
                  key={m.id}
                  disabled={pins.some((p) =>
                    p.id ? p.id === m.id : p.title === m.title,
                  )}
                  onClick={() => add(pinFor(m))}
                >
                  <Art pin={pinFor(m)} />
                  {m.title}
                  <small>
                    {library.has(m.id)
                      ? 'Library'
                      : formatCategoryLabel(m.category)}
                  </small>
                </button>
              ))}
          </div>
        </Modal>
      )}
      {pin && (
        <Modal title={pin.title} close={close}>
          {snapshot ? (
            <>
              <div className="detail">
                <Art pin={pin} />
              </div>
              <p>
                {pin.badge} {pin.caption}
              </p>
            </>
          ) : (
            <>
              <label>
                Why it belongs here
                <textarea
                  placeholder="The first movie I saw with…"
                  maxLength={100}
                  value={pin.caption}
                  onChange={(e) => edit({ caption: e.target.value })}
                />
              </label>
              <div className="tools">
                {badges.map((b) => (
                  <button
                    key={b}
                    aria-pressed={b === pin.badge}
                    onClick={() => edit({ badge: b })}
                  >
                    {b || 'None'}
                  </button>
                ))}
              </div>
              <div className="tools">
                <button disabled={!index} onClick={() => move(-1)}>
                  <ArrowLeft /> Earlier
                </button>
                <button
                  disabled={index === pins.length - 1}
                  onClick={() => move(1)}
                >
                  Later <ArrowRight />
                </button>
                <button
                  onClick={() => {
                    update({ pins: pins.filter((_, i) => i !== index) });
                    close();
                  }}
                >
                  <Trash2 /> Remove
                </button>
              </div>
              <button className="action" onClick={close}>
                Done
              </button>
            </>
          )}
        </Modal>
      )}
    </div>
  );
}

export default function Board({ shared = false }: { shared?: boolean }) {
  const { authUser } = useLore();
  const { hash } = useLocation();
  if (shared) {
    const snapshot = readLink(hash);
    return snapshot?.pins.length ? (
      <Studio snapshot={snapshot} key={hash} storageKey="" />
    ) : (
      <main className="p-12">
        This board link is incomplete or invalid.{' '}
        <Link className="underline" to="/board">
          Create a board
        </Link>
      </main>
    );
  }
  const key = 'lore.board.v1.' + (authUser?.id || 'guest');
  return <Studio storageKey={key} key={key} />;
}
