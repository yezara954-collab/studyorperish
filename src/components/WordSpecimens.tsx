import {useState} from "react";
import {ReviewCard,Candle,Corners} from "./Review";
import type {Translate} from "../i18n";
import {firstReview} from "../reviewSchedule";
export function WordSpecimens({t}:{t:Translate}){
 const [version,setVersion]=useState(0);
 return <section className="word-specimens"><h3>{t("wordTrashBin")}</h3>
 <dl className="review-counters">{(["reviewDueToday","reviewNewWords","reviewMastered"] as const).map((key,i)=><div key={key}><Corners/><dt>{t(key)}</dt><dd>{i}</dd></div>)}</dl>
 <ReviewCard key={version} t={t} lang="en" chinese={false} reduced={false} busy={false} now={0} grade={()=>setVersion(version+1)} word={{w:"candle",entry:["ˈkændəl","n.","n. a wick embedded in wax"],review:firstReview(0)}}/>
 <ul className="review-word-list"><li><details><summary>candle · {t("reviewStageNumber").replace("{stage}","0")}</summary>n. a wick embedded in wax</details></li></ul>
 {(["reviewSessionComplete","reviewCaughtUp"] as const).map((key,i)=><div className="review-empty" key={key}><Candle lit={!i}/><h3>{t(key)}</h3></div>)}
 </section>
}
