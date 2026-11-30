import { useLayoutEffect, useEffect, useRef, useState, type PointerEvent } from "react";
import type { Translate } from "../i18n";
import type { Word } from "../memory";
import { rate, reviewRules, type Grade } from "../reviewSchedule";
import type { Library } from "../useLibrary";

export type Session = Record<Grade, number> & { mastered: number };
export const emptySession: Session = {
  forgot: 0,
  fuzzy: 0,
  remember: 0,
  mastered: 0,
};
let usedSwipe = false;
const grades = ["forgot", "fuzzy", "remember"] as const;
const labels = {
  forgot: "forgot",
  fuzzy: "fuzzy",
  remember: "reviewRemembered",
} as const;

function duration(ms: number, lang: string) {
  const units = [
    ["day", 86_400_000],
    ["hour", 3_600_000],
    ["minute", 60_000],
    ["second", 1_000],
  ] as const;
  const [unit, size] = units.find(([, value]) => ms >= value) ?? units[3];
  return new Intl.NumberFormat(lang, {
    style: "unit",
    unit,
    unitDisplay: "short",
  }).format(Math.max(1, Math.ceil(ms / size)));
}

type ReviewProps = Pick<Library, "t" | "bin" | "prefs" | "reviewWord"> & {
  goShelf: () => void;
  session: Session;
  setSession: React.Dispatch<React.SetStateAction<Session>>;
  now: number;
  reviewedToday: number;
};

export function Review({
  t,
  bin,
  prefs,
  reviewWord,
  session,
  setSession,
  now,
  reviewedToday, goShelf,
}: ReviewProps) {
  const [busy, setBusy] = useState(false);
  const working = useRef(false);
  const total = grades.reduce((sum, grade) => sum + session[grade], 0);
  const next = bin.reduce<Word | undefined>(
    (earliest, item) =>
      !earliest || item.review.nextReviewAt < earliest.review.nextReviewAt
        ? item
        : earliest,
    undefined,
  );
  const due = next && next.review.nextReviewAt <= now ? next : undefined;
  const limit = reviewedToday >= prefs.reviewDailyLimit;
  const complete = total >= reviewRules.sessionSize;

  async function submit(word: Word, grade: Grade) {
    if (working.current || complete || limit) return;
    working.current = true;
    setBusy(true);
    try {
      const result = await reviewWord(word.w, grade);
      if (result)
        setSession((stats) => ({
          ...stats,
          [grade]: stats[grade] + 1,
          mastered: stats.mastered + Number(result.mastered),
        }));
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  const progress = t("reviewSessionProgress")
    .replace("{count}", String(total))
    .replace("{limit}", String(reviewRules.sessionSize));
  const daily = t("reviewDayProgress")
    .replace("{count}", String(reviewedToday))
    .replace("{limit}", String(prefs.reviewDailyLimit));

  return (
    <section className="review-body" aria-label={t("reviewWords")}>
      <div className="review-progress">
        <span>{progress}</span>
        <span>{daily}</span><progress value={total} max={reviewRules.sessionSize} aria-label={progress}/>
      </div>
      {complete || limit || !due ? (
        <div className="review-empty" data-lit={complete}><Corners/><Candle lit={complete}/>
          <h2>
            {t(
              complete
                ? "reviewSessionComplete"
                : limit
                  ? "reviewDailyReached"
                  : "reviewCaughtUp",
            )}
          </h2>
          {total > 0 && (
            <dl className="review-summary">
              {grades.map((grade) => (
                <div key={grade}>
                  <dt>{t(labels[grade])}</dt>
                  <dd>{session[grade]}</dd>
                </div>
              ))}
              <div>
                <dt>{t("reviewNewlyMastered")}</dt>
                <dd>{session.mastered}</dd>
              </div>
            </dl>
          )}
          {limit && complete && <p>{t("reviewDailyReached")}</p>}
          {!due && (complete || limit) && <p>{t("reviewCaughtUp")}</p>}
          {!due && next && (
            <p>
              {t("reviewNextCard").replace(
                "{time}",
                duration(next.review.nextReviewAt - now, prefs.lang),
              )}
            </p>
          )}
          {!next && <><p>{t("wordsEmpty")}</p><button className="folio-primary" onClick={goShelf}>{t("navShelf")}</button></>}
          {complete && !limit && (
            <button
              type="button"
              className="folio-primary"
              onClick={() => setSession(emptySession)}
            >
              {t("reviewContinue")}
            </button>
          )}
        </div>
      ) : (
        <ReviewCard
          key={due.w}
          word={due}
          t={t}
          lang={prefs.lang}
          chinese={prefs.zhDefs}
          busy={busy}
          reduced={prefs.performanceMode}
          now={now}
          grade={(value) => void submit(due, value)}
        />
      )}
    </section>
  );
}

export function ReviewCard({
  word,
  t,
  lang,
  chinese,
  busy,
  reduced,
  now,
  grade,
}: {
  word: Word;
  t: Translate;
  lang: string;
  chinese: boolean;
  busy: boolean;
  reduced: boolean;
  now: number;
  grade: (value: Grade) => void;
}) {
  const [hideHint, setHideHint] = useState(usedSwipe);
  const [expanded,setExpanded]=useState(false);
  const [direction,setDirection]=useState<Grade>();
  const [leaving,setLeaving]=useState(false);
  const card=useRef<HTMLDivElement>(null);
  const flight=useRef(0);
  useEffect(()=>()=>clearTimeout(flight.current),[]);
  function commit(value: Grade, viaSwipe = false) {
    if (flight.current || busy) return;
    if (viaSwipe) {
      usedSwipe = true;
      setHideHint(true);
    }
    setDirection(value);
    setLeaving(true);
    flight.current = window.setTimeout(() => {
      flight.current = 0;
      grade(value);
      setLeaving(false);
      setDirection(undefined);
    }, reduced || matchMedia("(prefers-reduced-motion: reduce)").matches ? 110 : 235);
  }
  const [flipped, setFlipped] = useState(false);
  const [audioError, setAudioError] = useState("");
  const [scrollable, setScrollable] = useState(false);
  const answer = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const area = answer.current!;
    const update = () =>
      setScrollable(area.scrollHeight > area.clientHeight + 1);
    const observer = new ResizeObserver(update);
    observer.observe(area);
    update();
    return () => observer.disconnect();
  }, [chinese, word, expanded, flipped]);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const suppressTap = useRef(false);

  function pronounce() {
    const voice = window.speechSynthesis;
    if (!voice || typeof SpeechSynthesisUtterance !== "function") {
      setAudioError(t("speechUnavailableOnThisDevice"));
      return;
    }
    setAudioError("");
    const utterance = new SpeechSynthesisUtterance(word.w);
    utterance.lang = "en-US";
    utterance.onerror = ({ error }) => {
      if (error !== "canceled" && error !== "interrupted")
        setAudioError(t("englishVoiceUnavailable"));
    };
    voice.cancel();
    voice.speak(utterance);
  }

  function pointerDown(e: PointerEvent<HTMLDivElement>) {
    if (leaving || busy || !e.isPrimary || e.button !== 0) return;
    suppressTap.current = false;
    const target = e.target as Element;
    if (target.closest("button") || flipped && scrollable && target.closest(".review-answer")) return;
    e.currentTarget.dataset.dragging = "true";
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    if (!target.closest("button"))
      e.currentTarget.setPointerCapture(e.pointerId);
  }

  function pointerUp(e: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || start.id !== e.pointerId) return;
    drag.current = null;
    delete e.currentTarget.dataset.dragging;
    card.current?.style.removeProperty("transform");
    setDirection(undefined);
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (
      Math.abs(dx) >= reviewRules.swipeDistance &&
      Math.abs(dx) > Math.abs(dy) * 1.2
    ) {
      suppressTap.current = true;
      commit(dx < 0 ? "forgot" : "remember", true);
    } else if (
      dy <= -reviewRules.swipeDistance &&
      Math.abs(dy) > Math.abs(dx) * 1.2
    ) {
      suppressTap.current = true;
      commit("fuzzy", true);
    }
  }

  const entries = [
    { text: word.entry?.[2] || t("noEntryInTheOfflineEdition"), lang: word.entry?.[2] ? "en" : undefined },
    ...(chinese && word.entry?.[3] ? [{ text: word.entry[3], lang: "zh" }] : []),
  ];
  const preview = previewDefinitions(entries);
  const definitions = expanded ? entries : preview.lines;

  return (
    <>
      <div
        className="review-card" ref={card} data-direction={direction} data-leaving={leaving}
        data-flipped={flipped}
        data-reduced={reduced}
        data-scrollable={flipped && scrollable}
        onPointerDown={pointerDown}
        onPointerUp={pointerUp}
        onPointerMove={(event) => {
          const start = drag.current;
          if(start?.id===event.pointerId){
            const x=event.clientX-start.x,y=event.clientY-start.y;
            if(Math.hypot(x,y)>8){
              suppressTap.current=true;
              setDirection(Math.abs(x)>Math.abs(y)?(x<0?"forgot":"remember"):y<0?"fuzzy":undefined);
              if(!reduced && !matchMedia("(prefers-reduced-motion: reduce)").matches)event.currentTarget.style.transform=`translate(${x*.55}px,${y*.45}px) rotate(${Math.max(-12,Math.min(12,x/20))}deg)`;
            }
          }
          if (
            start?.id === event.pointerId &&
            Math.hypot(event.clientX - start.x, event.clientY - start.y) > 12 &&
            !event.currentTarget.hasPointerCapture(event.pointerId)
          ) {
            event.currentTarget.setPointerCapture(event.pointerId);
          }
        }}
        onLostPointerCapture={(event) => {
          if (drag.current?.id !== event.pointerId) return;
          drag.current = null;
          delete event.currentTarget.dataset.dragging;
          setDirection(undefined);
          card.current?.style.removeProperty("transform");
        }}
        onClickCapture={(event) => {
          if (!suppressTap.current || !event.detail) return;
          suppressTap.current = false;
          event.preventDefault();
          event.stopPropagation();
        }}
        onClick={(event) => {
          if (busy || leaving || (event.target as Element).closest("button")) return;
          if(!(event.target as Element).closest(".review-answer[data-scrollable=true]"))setFlipped(!flipped);
        }}
      >
        <div className="review-card-turn">
          <div
            className="review-face review-front"
            inert={flipped}
            aria-hidden={flipped}
          >
            <Corners/><Candle lit/><h2 data-long={word.w.length>14}>{word.w}
              <button
                className="review-pronounce"
                type="button"
                onClick={pronounce}
                aria-label={t("reviewSpeakWord").replace(
                  "{word}",
                  () => word.w,
                )}
              >
                <Speaker/>
              </button>
            </h2>
            <button
              type="button"
              className="review-reveal"
              disabled={busy || leaving}
              onClick={() => setFlipped(true)}
            >
              {t("revealAnswer")}
            </button>
          </div>
          <div
            className="review-face review-back"
            inert={!flipped}
            aria-hidden={!flipped}
          >
            <Corners/><h2>{word.w} <button className="review-pronounce" onClick={pronounce} aria-label={t("reviewSpeakWord").replace("{word}",word.w)}><Speaker/></button></h2>
            {(word.entry?.[0] || word.entry?.[1]) && (
              <p className="review-phonetic">{word.entry[0] && `/${word.entry[0]}/`} {word.entry[1]}</p>
            )}
            <div
              className="review-answer"
              ref={answer}
              data-scrollable={scrollable}
              tabIndex={flipped && scrollable ? 0 : undefined}
            >
              {definitions.map(({ text, lang }, index) => (
                <p className="review-definition" key={index} lang={lang}>{text}</p>
              ))}
              {word.example?.trim() && <blockquote>{word.example}</blockquote>}
              {word.source && <p className="review-source">{word.source}</p>}
            </div>
            {preview.hidden && (
              <button type="button" className="words-more" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
                {t(expanded ? "wordsLess" : "navMore")}
              </button>
            )}
          </div>
        </div>
      </div>
      {audioError && (
        <p className="review-audio-error" role="status">
          {audioError}
        </p>
      )}
      <small className="words-hint" data-used={hideHint}>{t("wordsHint")}</small><div className="review-ratings">
        {grades.map((value) => (
          <button
            type="button"
            className="review-rating"
            data-grade={value} data-active={direction===value}
            key={value}
            disabled={busy || leaving}
            onClick={() => commit(value)}
          >
            <Corners/><strong>{t(labels[value])}</strong>
            <span>
              {duration(rate(word.review, value, now).nextReviewAt - now, lang)}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}

function Speaker(){return <img src={import.meta.env.BASE_URL+"assets/words/icon-speaker.svg"} alt="" width="22" height="22"/>}
export function Candle({lit}:{lit:boolean}){return <div className="word-candle" data-lit={lit} aria-hidden="true"><i/></div>}
function previewDefinitions(entries: { text: string; lang?: string }[]) {
  const counts = new Map<string, number>();
  const lines: typeof entries = [];
  let hidden = false;
  for (const { text, lang } of entries) {
    let part = "";
    for (const raw of text.replaceAll("\\r\\n", "\n").replaceAll("\\n", "\n").split(/\r?\n/)) {
      const line = raw.trim();
      if (!line) continue;
      part = line.match(/^(n|v|vt|vi|adj|adv|a|s|r|prep|pron|conj|int|art|num|aux|det|interj)\.\s/i)?.[1]?.toLowerCase() ?? part;
      const group = part.replace(/^a$/, "adj").replace(/^r$/, "adv");
      const count = counts.get(group) ?? 0;
      if (count >= 2 || lines.length >= 3) {
        hidden = true;
        continue;
      }
      counts.set(group, count + 1);
      const chars = Array.from(line);
      hidden ||= chars.length > 120;
      lines.push({ text: chars.length > 120 ? chars.slice(0, 119).join("") + "…" : line, lang });
    }
  }
  return { lines, hidden };
}

export function Corners(){return <span className="words-corners" aria-hidden="true"><i/><i/><i/></span>}
