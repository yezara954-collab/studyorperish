import { useEffect, useState } from "react";
import type { Library } from "../useLibrary";
import { localDateKey, reviewRules, tomorrow } from "../reviewSchedule";
import { BrowseWords } from "./BrowseWords";
import { Review, Corners, emptySession } from "./Review";
import "./review.css";

type Props = Pick<
  Library,
  "nav" | "bin" | "t" | "reviewWord" | "reviewProgress" | "prefs" | "manageWord"
>;

export function TrashBin(props: Props) {
  const { bin, t, reviewProgress } = props;
  const [now, setNow] = useState(Date.now);
  const [browsing, setBrowsing] = useState(false);
  const [session, setSession] = useState(emptySession);
  const date = localDateKey(now);
  const cutoff = tomorrow(now);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = window.setInterval(tick, 1000);
    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", tick);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  useEffect(() => setSession(emptySession), [date]);

  const counts = [
    {
      label: "reviewDueToday",
      value: bin.filter(({ review }) => review.nextReviewAt < cutoff).length,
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
