import { useConfirm } from "./AppModal";
import { useRef, useState } from "react";
import type { Translate } from "../i18n";
import type { Word } from "../memory";
import { PageControls } from "../navigation";
import { reviewRules } from "../reviewSchedule";

export function BrowseWords({
  bin,
  t,
  manageWord,
  pageSize,
}: {
  bin: Word[];
  t: Translate;
  pageSize: number;
  manageWord: (key: string, action: "reset" | "delete") => Promise<void>;
}) {
  const confirm = useConfirm();
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState("all");
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(false);
  const working = useRef(false);
  const lowerQuery = query.trim().toLocaleLowerCase();
  const matches = bin.filter(
    (word) =>
      word.w.toLocaleLowerCase().includes(lowerQuery) &&
      (stage === "all" ||
        (stage === "mastered"
          ? word.review.mastered
          : String(word.review.stage) === stage)),
  );
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const current = Math.min(page, pages - 1);
  const pageWords = matches.slice(current * pageSize, (current + 1) * pageSize);
  const stageLabel = (value: number) =>
    t("reviewStageNumber").replace("{stage}", String(value));

  async function change(word: Word, action: "reset" | "delete") {
    if (working.current) return;
    const key =
      action === "delete" ? "reviewDeleteConfirm" : "reviewResetConfirm";
    if (!(await confirm(t(key).replace("{word}", () => word.w)))) return;
    working.current = true;
    setBusy(true);
    try {
      await manageWord(word.w, action);
      if (action === "delete" && pageWords.length === 1 && current > 0)
        setPage(current - 1);
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  return (
    <section className="review-browse" aria-label={t("reviewBrowse")}>
      <div className="review-filters">
        <label>
          {t("reviewSearch")}
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
          />
        </label>
        <label>
          {t("reviewFilterStage")}
          <select
            value={stage}
            onChange={(e) => {
              setStage(e.target.value);
              setPage(0);
            }}
          >
            <option value="all">{t("reviewAllStages")}</option>
            {reviewRules.nodes.map((_, index) => (
              <option value={index} key={index}>
                {stageLabel(index)}
              </option>
            ))}
            <option value="mastered">{t("reviewMastered")}</option>
          </select>
        </label>
      </div>
      {pageWords.length ? (
        <ul className="review-word-list">
          {pageWords.map((word) => (
            <li key={word.w}>
              <details><summary>
                <strong>{word.w}</strong>
                <span><i aria-hidden="true">♨ </i>
                  {word.review.mastered
                    ? t("reviewMastered")
                    : stageLabel(word.review.stage)}
                </span>
                <small>{t("wordsNext")} · {new Date(word.review.nextReviewAt).toLocaleString()}</small></summary><p>{word.entry?.[2] || t("noEntryInTheOfflineEdition")}</p>{word.example && <blockquote>{word.example}</blockquote>}
              <div className="review-word-actions">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void change(word, "reset")}
                  aria-label={t("reviewResetWord").replace(
                    "{word}",
                    () => word.w,
                  )}
                >
                  {t("reviewReset")}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void change(word, "delete")}
                  aria-label={t("reviewDeleteWord").replace(
                    "{word}",
                    () => word.w,
                  )}
                >
                  {t("reviewDelete")}
                </button>
              </div></details>
            </li>
          ))}
        </ul>
      ) : (
        <p>{t("reviewNoWords")}</p>
      )}
      {pages > 1 && (
        <PageControls index={current} count={pages} setIndex={setPage} t={t} />
      )}
    </section>
  );
}
