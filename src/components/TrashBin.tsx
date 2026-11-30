import { useEffect, useState } from "react";
import type { Library } from "../useLibrary";
import { localDateKey, reviewRules } from "../reviewSchedule";
import { BrowseWords } from "./BrowseWords";
import { Review, Corners, emptySession } from "./Review";

type Props = Pick<
  Library,
  "nav" | "bin" | "t" | "reviewWord" | "reviewProgress" | "prefs" | "manageWord"
> & { now: number };

export function useWordsClock(bin: Props["bin"], live: boolean) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    let timer = 0;
    const refresh = () => {
      window.clearTimeout(timer);
      const instant = Date.now();
      setNow(instant);
      const wait = bin.reduce((earliest, { review }) => {
        const remaining = review.nextReviewAt - instant;
        return remaining > 0 ? Math.min(earliest, remaining) : earliest;
      }, live ? 1000 : 60_000);
      timer = window.setTimeout(refresh, wait);
    };
    refresh();
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [bin, live]);
  return now;
}

export function dueWordCount(bin: Props["bin"], now: number) {
  return bin.filter(({ review }) => review.nextReviewAt <= now).length;
}

export function TrashBin(props: Props) {
  const { bin, t, reviewProgress, now } = props;
  const [browsing, setBrowsing] = useState(false);
  const [session, setSession] = useState(emptySession);
  const date = localDateKey(now);
  useEffect(() => setSession(emptySession), [date]);

  const counts = [
    {
      label: "reviewDueToday",
      value: dueWordCount(bin, now),
    },
    {
      label: "reviewNewWords",
      value: bin.filter(({ review }) => review.count === 0).length,
    },
    {
      label: "reviewMastered",
      value: bin.filter(({ review }) => review.mastered).length,
    },
  ] as const;

  return (
    <main className="desk review-desk">
      <header className="review-heading">
        <h1>{t("wordTrashBin")}</h1>
        <button
          type="button"
          className="review-mode"
          onClick={() => setBrowsing(!browsing)}
        >
          {t(browsing ? "reviewBackToCards" : "reviewBrowse")}
        </button>
      </header>
      <dl className="review-counters">
        {counts.map(({ label, value }) => (
          <div key={label}>
            <Corners/><dt>{t(label)}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {browsing ? (
        <BrowseWords {...props} pageSize={reviewRules.browsePageSize} />
      ) : (
        <Review
          {...props}
          goShelf={()=>props.nav("shelf")}
          now={now}
          session={session}
          setSession={setSession}
          reviewedToday={
            reviewProgress.date === date ? reviewProgress.today : 0
          }
        />
      )}
    </main>
  );
}
