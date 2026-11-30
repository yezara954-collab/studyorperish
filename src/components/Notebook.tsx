import { AppModal } from "./AppModal";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import type { Translate } from "../i18n";
import type { Highlight } from "../memory";
import { usePageGesture, usePageKeys } from "../navigation";
import { fragmentText, type NotebookFragment } from "../notebookPagination";
import {
  notebookDate,
  useNotebookPages,
  type NotebookBook,
  type NotebookDirectory,
  type NotebookLayout,
} from "../useNotebookPages";
import type { Library } from "../useLibrary";
import "./notebook.css";
import "./notebook-art.css";
import "./notebook-set-c.css";

type Props = Pick<
  Library,
  | "annotations"
  | "ready"
  | "prefs"
  | "t"
  | "jumpToHighlight"
  | "saveAnnotation"
  | "deleteAnnotation"
>;
type Bookmark = {
  page: number;
  id?: string;
  quote?: number;
  note?: number;
  directory?: boolean;
};
const bookmarkKey = "study-or-perish:notebook-bookmark";
const firstBookmark: Bookmark = { page: 0, directory: true };

function readBookmark(): { filter: string; spot: Bookmark } {
  try {
    const saved = JSON.parse(localStorage.getItem(bookmarkKey) ?? "null");
    if (
      saved &&
      typeof saved.filter === "string" &&
      Number.isSafeInteger(saved.spot?.page) &&
      saved.spot.page >= 0
    )
      return saved;
  } catch {}
  return { filter: "", spot: firstBookmark };
}

function bookmarkedPage(layout: NotebookLayout, bookmark: Bookmark) {
  if (bookmark.directory)
    return Math.min(bookmark.page, layout.directory.length - 1);
  if (bookmark.id) {
    const index = layout.entries.findIndex(({ id }) => id === bookmark.id);
    if (index >= 0) {
      let fallback = -1;
      for (const [page, { fragments }] of layout.pages.entries()) {
        for (const fragment of fragments) {
          if (fragment.start.entry !== index) continue;
          if (fallback < 0) fallback = page;
          if (
            (bookmark.note ?? 0) > 0
              ? fragment.start.note <= bookmark.note! &&
                bookmark.note! < fragment.noteEnd
              : fragment.start.quote <= (bookmark.quote ?? 0) &&
                (bookmark.quote ?? 0) < fragment.quoteEnd
          )
            return layout.directory.length + page;
        }
      }
      if (fallback >= 0) return layout.directory.length + fallback;
    }
  }
  return Math.min(bookmark.page, layout.total - 1);
}

function markPage(layout: NotebookLayout, page: number): Bookmark {
  const fragment = layout.pages[page - layout.directory.length]?.fragments[0];
  if (!fragment) return { page, directory: true };
  return {
    page,
    id: layout.entries[fragment.start.entry].id,
    quote: fragment.start.quote,
    note: fragment.start.note,
  };
}

export function Notebook(library: Props) {
  const { t } = library;
  const [opened, setOpened] = useState(false);
  const [reading, setReading] = useState(readBookmark);
  const [request, setRequest] = useState({ serial: 0, resume: false });
  const [turning, setTurning] = useState<"open" | "close">();
  const [total, setTotal] = useState(1);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const count = library.annotations.filter(item => item.kind === "highlight").length;

  function change(open: boolean, resume = false) {
    if (turning) return;
    if (open) {
      setRequest(previous => ({ serial: previous.serial + 1, resume }));
      setOpened(true);
    }
    setTurning(open ? "open" : "close");
    const reduced = library.prefs.performanceMode || matchMedia("(prefers-reduced-motion: reduce)").matches;
    timer.current = window.setTimeout(() => {
      setTurning(undefined);
      if (!open) setOpened(false);
    }, reduced ? 200 : 900);
  }

  return (
    <main className="desk notebook-desk" aria-label={t("notebook")} data-turning={turning}>
      <div className="notebook-interior" data-visible={opened} inert={!opened || Boolean(turning)}>
        <NotebookPages library={library} saved={reading} save={setReading}
          request={request} opened={opened} report={setTotal} close={() => change(false)} />
      </div>
      {(!opened || turning) && (
        <div className="notebook-cover-wrap" inert={Boolean(turning)}>
          <div className="notebook-cover-stage">
            <div className="notebook-props" aria-hidden="true"><i/><i/><i/><i/></div>
            <button type="button" className="notebook-cover"
              disabled={!library.ready} onClick={() => change(true)} aria-label={t("notebookOpen")}>
              <span className="notebook-cover-frame"><i/><strong>{t("notebookCoverTitle")}</strong></span>
            </button>
            <button className="notebook-resume" type="button" disabled={!library.ready}
              onClick={() => change(true, true)} aria-label={t("notebookResume")} title={t("notebookResume")} />
            <span className="notebook-cover-count">{count
              ? t("notebookCoverCount").replace("{count}", String(count)).replace("{pages}", String(total))
              : t("notebookCoverEmpty")}</span>
          </div>
        </div>
      )}
    </main>
  );
}

function NotebookPages({
  library,
  saved,
  save,
  close, request, opened, report,
}: {
  request: { serial: number; resume: boolean };
  opened: boolean;
  report: (total: number) => void;
  library: Props;
  saved: { filter: string; spot: Bookmark };
  save: (reading: { filter: string; spot: Bookmark }) => void;
  close: () => void;
}) {
  const { t, annotations, prefs } = library;
  const [filter, setFilter] = useState(saved.filter);
  const [spot, setSpot] = useState(saved.spot);
  const [editor, setEditor] = useState<Highlight>();
  const [jump, setJump] = useState("");
  const [direction, setDirection] = useState(0);
  const [landscape, setLandscape] = useState(
    () => matchMedia("(orientation: landscape)").matches,
  );
  const body = useRef<HTMLDivElement>(null);
  const lastLayout = useRef<NotebookLayout | undefined>(undefined);

  useEffect(() => {
    const orientation = matchMedia("(orientation: landscape)");
    const rotate = () => setLandscape(orientation.matches);
    orientation.addEventListener("change", rotate);
    return () => orientation.removeEventListener("change", rotate);
  }, []);

  const all = useMemo(
    () =>
      annotations
        .filter((item): item is Highlight => item.kind === "highlight")
        .sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id)),
    [annotations],
  );
  const allBooks = useMemo(() => {
    const groups = new Map<string, NotebookBook>();
    for (const entry of all) {
      const previous = groups.get(entry.bookId);
      groups.set(entry.bookId, {
        id: entry.bookId,
        title: entry.bookTitle,
        count: (previous?.count ?? 0) + 1,
      });
    }
    return [...groups.values()].sort((a, b) =>
      a.title.localeCompare(b.title, prefs.lang),
    );
  }, [all, prefs.lang]);
  const selection = allBooks.some(({ id }) => id === filter) ? filter : "";
  const entries = useMemo(
    () => (selection ? all.filter(({ bookId }) => bookId === selection) : all),
    [all, selection],
  );
  const groups = useMemo(
    () =>
      selection ? allBooks.filter(({ id }) => id === selection) : allBooks,
    [allBooks, selection],
  );
  const date = useMemo(
    () => new Intl.DateTimeFormat(prefs.lang, { dateStyle: "medium" }),
    [prefs.lang],
  );
  const layout = useNotebookPages({
    entries,
    books: groups,
    filter: selection,
    landscape,
    language: prefs.lang,
    date,
    lostLabel: t("notebookPositionLost"),
    body,
  });
  const ready = Boolean(
    layout &&
    (layout.entries === entries ||
      (layout.entries.length === entries.length &&
        layout.entries.every((entry, index) => entry === entries[index]))),
  );
  // Work with the same annotation snapshot as the measured fragments during a reflow.
  const total = layout?.total ?? 1;
  useEffect(() => { if (ready && !selection) report(total); }, [ready, selection, total, report]);
  useLayoutEffect(() => {
    if (!request.serial) return;
    setFilter(request.resume ? saved.filter : "");
    setSpot(request.resume ? saved.spot : firstBookmark);
    setDirection(0);
    setJump("");
    lastLayout.current = undefined;
  }, [request]);
  const active = layout ? bookmarkedPage(layout, spot) : 0;
  const step = landscape ? 2 : 1;
  const firstPage = active - (active % step);
  const shown = Math.min(step, total - firstPage);

  useLayoutEffect(() => {
    if (!layout || !ready) return;
    const previous = lastLayout.current;
    lastLayout.current = layout;
    if (
      !previous ||
      layout.entries.length <= previous.entries.length ||
      layout.total <= previous.total
    )
      return;
    const previousPage = bookmarkedPage(previous, spot);
    const isAppend =
      previous.entries.length > 0 &&
      previous.entries.every((entry, index) => layout.entries[index] === entry);
    const onLastSpread =
      previousPage - (previousPage % step) + step >= previous.total;
    if (isAppend && previousPage >= previous.directory.length && onLastSpread) {
      setDirection(1);
      setSpot(markPage(layout, layout.total - 1));
    }
  }, [layout, ready, spot, step]);

  useEffect(() => {
    if (!opened || !layout || !ready) return;
    const bookmark = layout.entries.some(({ id }) => id === spot.id)
      ? { ...spot, page: active }
      : markPage(layout, active);
    const reading = { filter: selection, spot: bookmark };
    save(reading);
    try {
      localStorage.setItem(bookmarkKey, JSON.stringify(reading));
    } catch {}
  }, [selection, active, layout, ready, spot, save, opened]);

  function goto(page: number) {
    if (!layout || !ready) return;
    const next = Math.min(layout.total - 1, Math.max(0, page));
    setDirection(Math.sign(next - active));
    setSpot(markPage(layout, next));
    setJump("");
  }

  function turn(delta: number) {
    const next = firstPage + delta * step;
    if (!editor && next >= 0 && next < total) goto(next);
  }

  usePageKeys(opened && ready && !editor, turn);
  const gesture = usePageGesture(
    turn,
    prefs.fingerInk,
    ready && !editor,
    false,
  );

  function jumpToPage(event: FormEvent) {
    event.preventDefault();
    const target = Number(jump);
    if (Number.isInteger(target) && target >= 1 && target <= total)
      goto(target - 1);
  }

  function changeFilter(value: string) {
    setFilter(value);
    setSpot(firstBookmark);
    setDirection(0);
    setJump("");
    lastLayout.current = undefined;
  }

  const range =
    shown === 2 ? `${firstPage + 1}–${firstPage + 2}` : String(firstPage + 1);
  return (
    <>
      <header className="notebook-toolbar">
        <button type="button" onClick={close}>
          {t("notebookClose")}
        </button>
        <button
          type="button"
          onClick={() => goto(0)}
          disabled={!ready || firstPage === 0}
        >
          {t("notebookContents")}
        </button>
        <select
          aria-label={t("filterBook")}
          value={selection}
          onChange={(event) => changeFilter(event.target.value)}
        >
          <option value="">{t("allBooks")}</option>
          {allBooks.map(({ id, title }) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </select>
      </header>
      <div
        className="notebook-spread"
        data-landscape={landscape}
        data-finger-ink={prefs.fingerInk}
        {...gesture}
      >
        <div className="notebook-page notebook-probe" aria-hidden="true" inert>
          <div className="notebook-page-body" ref={body}>
            <article className="notebook-entry">
              <span className="notebook-entry-quote" />
              <div className="notebook-entry-details">
                <small />
                <span className="notebook-entry-options">⋯</span>
              </div>
              <p className="notebook-entry-note" />
            </article>
            <h2 className="notebook-contents-heading">
              {t("notebookContents")}
            </h2>
            <span className="notebook-contents-row">
              <strong />
              <small>0 · 0</small>
            </span>
          </div>
          <footer className="notebook-page-number">1</footer>
        </div>
        {layout &&
          Array.from({ length: step }, (_, offset) => {
            const index = firstPage + offset;
            const number = index + 1;
            const dir = layout.directory[index];
            const page = layout.pages[index - layout.directory.length];
            return (
              <section
                className="notebook-page"
                aria-label={
                  index < total
                    ? t("notebookReadPage").replace("{page}", String(number))
                    : undefined
                }
                aria-hidden={index >= total ? true : undefined}
                data-turn={
                  direction < 0 ? "back" : direction > 0 ? "forward" : undefined
                }
                key={index}
                data-notebook-page={index < total ? number : undefined}
              >
                {active === index && index < total && (
                  <span className="notebook-ribbon" aria-hidden="true" />
                )}
                <div className="notebook-page-body">
                  {dir && <Directory entries={dir} goto={goto} t={t} />}
                  {page?.fragments.map((fragment) => {
                    const item = layout.entries[fragment.start.entry];
                    return (
                      <NotebookEntry
                        key={`${item.id}:${fragment.start.quote}:${fragment.start.note}`}
                        item={item}
                        fragment={fragment}
                        date={date}
                        open={() => library.jumpToHighlight(item)}
                        edit={() => setEditor(item)}
                        t={t}
                      />
                    );
                  })}
                </div>
                <footer className="notebook-page-number">
                  {index < total ? number : ""}
                </footer>
              </section>
            );
          })}
        {ready && firstPage > 0 && (
          <button
            className="notebook-edge notebook-edge-left"
            type="button"
            aria-label={t("notebookPreviousEdge")}
            onClick={() => turn(-1)}
          >
            ‹
          </button>
        )}
        {ready && firstPage + step < total && (
          <button
            className="notebook-edge notebook-edge-right"
            type="button"
            aria-label={t("notebookNextEdge")}
            onClick={() => turn(1)}
          >
            ›
          </button>
        )}
      </div>
      <div className="notebook-controls">
        <button
          type="button"
          disabled={!ready || firstPage <= 0}
          onClick={() => turn(-1)}
        >
          {t("previous")}
        </button>
        <form onSubmit={jumpToPage}>
          <input
            type="number"
            aria-label={t("notebookJumpPage")}
            min={1}
            max={total}
            step={1}
            inputMode="numeric"
            value={jump}
            placeholder={String(active + 1)}
            onChange={(event) => setJump(event.target.value)}
          />
          <button type="submit" disabled={!ready || !jump}>
            {t("notebookGo")}
          </button>
        </form>
        <button
          type="button"
          disabled={!ready || firstPage + step >= total}
          onClick={() => turn(1)}
        >
          {t("next")}
        </button>
        <output aria-live="polite">
          {t("inkPageCount")
            .replace("{page}", range)
            .replace("{total}", String(total))}
        </output>
      </div>
      {editor && (
        <EntryEditor
          item={editor}
          library={library}
          close={() => setEditor(undefined)}
        />
      )}
    </>
  );
}

function Directory({
  entries,
  goto,
  t,
}: {
  entries: NotebookDirectory[];
  goto: (index: number) => void;
  t: Translate;
}) {
  return (
    <>
      <h2 className="notebook-contents-heading">{t("notebookContents")}</h2>
      {entries.length ? (
        entries.map((book) => {
          const range =
            book.first === book.last
              ? String(book.first)
              : `${book.first}–${book.last}`;
          return (
            <button
              type="button"
              key={book.id}
              className="notebook-contents-row"
              title={book.title}
              onClick={() => goto(book.first - 1)}
            >
              <strong>{book.title}</strong>
              <small>
                {t("notebookDirectoryEntry")
                  .replace("{count}", String(book.count))
                  .replace("{pages}", range)}
              </small>
            </button>
          );
        })
      ) : (
        <p>{t("emptyNotebook")}</p>
      )}
    </>
  );
}

function NotebookEntry({
  item,
  fragment,
  date,
  open,
  edit,
  t,
}: {
  item: Highlight;
  fragment: NotebookFragment;
  date: Intl.DateTimeFormat;
  open: () => void;
  edit: () => void;
  t: Translate;
}) {
  const gesture = useRef<
    { id: number; x: number; y: number; timer: number } | undefined
  >(undefined);
  const eaten = useRef(false);
  const text = fragmentText(item, fragment);

  function cancel() {
    if (gesture.current) window.clearTimeout(gesture.current.timer);
    gesture.current = undefined;
  }

  useEffect(() => cancel, []);

  function down(event: PointerEvent<HTMLElement>) {
    if (
      !event.isPrimary ||
      event.button !== 0 ||
      (event.target as Element).closest(".notebook-entry-options")
    )
      return;
    cancel();
    eaten.current = false;
    gesture.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      timer: window.setTimeout(() => {
        eaten.current = true;
        cancel();
        edit();
      }, 480),
    };
  }

  return (
    <article
      className="notebook-entry"
      data-highlight-id={item.id}
      onPointerDown={down}
      onPointerMove={(event) => {
        const start = gesture.current;
        if (
          start?.id === event.pointerId &&
          Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8
        ) {
          eaten.current = true;
          cancel();
        }
      }}
      onPointerUp={cancel}
      onPointerCancel={cancel}
      onPointerLeave={cancel}
      onContextMenu={(event) => {
        event.preventDefault();
        if (eaten.current) return;
        eaten.current = true;
        cancel();
        edit();
      }}
    >
      {text.quote &&
        (item.positionLost ? (
          <span className="notebook-entry-quote">{text.quote}</span>
        ) : (
          <button
            className="notebook-entry-quote"
            type="button"
            onClick={(event) => {
              if (!eaten.current || !event.detail) open();
            }}
          >
            {text.quote}
          </button>
        ))}
      {text.meta && (
        <div className="notebook-entry-details">
          <small>{notebookDate(item, date, t("notebookPositionLost"))}</small>
          <button
            type="button"
            className="notebook-entry-options"
            aria-label={t("notebookEntryOptions")}
            onClick={edit}
          >
            ⋯
          </button>
        </div>
      )}
      {text.note && <p className="notebook-entry-note">{text.note}</p>}
    </article>
  );
}

function EntryEditor({
  item,
  library,
  close,
}: {
  item: Highlight;
  library: Props;
  close: () => void;
}) {
  const { t } = library;
  const [note, setNote] = useState(item.note ?? "");
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);

  async function change(action: () => Promise<boolean>) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    try {
      if (await action()) close();
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  let form: ReactNode;
  if (deleting) {
    form = (
      <>
        <p>{t("notebookDeletePrompt")}</p>
        <div className="notebook-editor-actions">
          <button
            type="button"
            disabled={busy}
            onClick={() => setDeleting(false)}
          >
            {t("cancelAction")}
          </button>
          <button
            type="button"
            disabled={busy}
            className="notebook-danger"
            onClick={() => void change(() => library.deleteAnnotation(item.id))}
          >
            {t("confirmDelete")}
          </button>
        </div>
      </>
    );
  } else {
    form = (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (note !== item.note)
            void change(() => library.saveAnnotation({ ...item, note }));
        }}
      >
        <label>
          {t("notebookEditNote")}
          <textarea
            value={note}
            disabled={busy}
            onChange={(event) => setNote(event.target.value)}
          />
        </label>
        <div className="notebook-editor-actions">
          {!item.positionLost && <button type="button" disabled={busy} onClick={() => { library.jumpToHighlight(item); close(); }}>{t("notebookGoText")}</button>}
          <button
            type="button"
            disabled={busy}
            className="notebook-danger"
            onClick={() => setDeleting(true)}
          >
            {t("deleteHighlight")}
          </button>
          <button
            type="submit"
            className="primary"
            disabled={busy || note === item.note}
          >
            {t("saveNote")}
          </button>
        </div>
      </form>
    );
  }
  return (
    <AppModal
      t={t}
      close={close}
      blocked={busy}
      className="notebook-editor"
      aria-labelledby="notebook-editor-title"
    >
      <h2 id="notebook-editor-title">{t("notebookEntryOptions")}</h2>
      {form}
    </AppModal>
  );
}
