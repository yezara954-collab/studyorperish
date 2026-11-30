import { useState } from "react";
import { Review, ReviewCard, Corners, emptySession } from "./Review";
import { BrowseWords } from "./BrowseWords";
import type { Translate } from "../i18n";
import { firstReview } from "../reviewSchedule";

export function WordSpecimens({ t }: { t: Translate }) {
  const [version, setVersion] = useState(0);
  const word = {
    w: "candle",
    entry: ["ˈkændəl", "n.", "n. A wick embedded in wax."],
    example: "She set the candle beside the open book.",
    source: "Style guide",
    review: firstReview(0),
  };
  const prefs = { lang: "en", reviewDailyLimit: 100, zhDefs: false, performanceMode: false } as React.ComponentProps<typeof Review>["prefs"];
  const stateProps = {
    t,
    bin: [word],
    prefs,
    now: 0,
    reviewedToday: 0,
    setSession: () => {},
    goShelf: () => {},
    reviewWord: async () => undefined,
  };
  return (
    <section className="word-specimens">
      <h3>{t("wordTrashBin")}</h3>
      <dl className="review-counters">
        {(["reviewDueToday", "reviewNewWords", "reviewMastered"] as const).map((key, index) => (
          <div key={key}><Corners /><dt>{t(key)}</dt><dd>{index}</dd></div>
        ))}
      </dl>
      <ReviewCard key={version} t={t} lang="en" chinese={false} reduced={false} busy={false}
        now={0} grade={() => setVersion((value) => value + 1)} word={word} />
      <div className="review-ratings" aria-label={t("wordsHint")}>
        <button className="review-rating" data-grade="forgot" data-active="true"><Corners /><strong>{t("forgot")}</strong></button>
        <button className="review-rating" data-grade="fuzzy" data-active="true"><Corners /><strong>{t("fuzzy")}</strong></button>
        <button className="review-rating" data-grade="remember" data-active="true"><Corners /><strong>{t("reviewRemembered")}</strong></button>
      </div>
      <BrowseWords bin={[word]} pageSize={15} t={t} manageWord={async () => {}} />
      <Review {...stateProps} session={{ forgot: 5, fuzzy: 5, remember: 10, mastered: 0 }} />
      <Review {...stateProps} session={emptySession} />
    </section>
  );
}
