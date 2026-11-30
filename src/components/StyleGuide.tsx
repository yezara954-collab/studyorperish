import {WordSpecimens} from "./WordSpecimens";
import type { CSSProperties } from "react";
import type {Translate} from "../i18n";
import {bindings,shelfAsset} from "./ShelfScene";
export function StyleGuide({t,back}:{t:Translate;back:()=>void}){
 const statuses=["unread","reading","finished"];
 const titles=["guideShort","guideLong","guideChinese"] as const;
 return <div className="folio-guide folio-panel"><h2>{t("styleGuide")}</h2>
 <section><h3>{t("guidePalette")}</h3><div className="folio-swatches">{["night","indigo","gold","paper","wood","ink","danger"].map(key=><code key={key} style={{"--swatch":"var(--folio-"+key+")"} as CSSProperties}>{key}</code>)}</div></section>
 <section><h3>{t("guideControls")}</h3><button className="folio-primary">{t("importBook")}</button> <button className="folio-secondary">{t("cancelAction")}</button> <button className="folio-danger">{t("shelfRemove")}</button> <span className="folio-badge">4</span> <span className="folio-tip">{t("guideShort")}</span></section>
 <div className="folio-panel"><button className="folio-tab" aria-current="page">{t("navShelf")}</button><button className="folio-tab">{t("navWords")}</button></div>
 <section><h3>{t("guideBindings")}</h3><div className="folio-specimens folio-frame">{bindings.flatMap((name,index)=>statuses.map((status,i)=><div key={name+status} className="book-spine" style={{"--spine-skin":`url(${shelfAsset("spine-texture-"+name+".webp")})`,"--spine-leather":"var(--folio-wood)"} as CSSProperties}><span className="book-spine-title">{t(titles[(index+i)%3])}</span><i className="book-ribbon" data-status={status}/></div>))}</div></section>
 <section className="notebook-specimen"><h3>{t("notebook")}</h3>
 <div className="notebook-cover"><span className="notebook-cover-frame"><i/><strong>{t("notebookCoverTitle")}</strong></span><span className="notebook-ribbon"/></div>
 <p>{t("notebookCoverEmpty")}</p>
 <div className="notebook-toolbar"><button>{t("notebookClose")}</button><button>{t("notebookContents")}</button><select aria-label={t("filterBook")}><option>{t("allBooks")}</option></select></div>
 <div className="notebook-spread" data-landscape="true"><section className="notebook-page"><div className="notebook-page-body"><h3 className="notebook-contents-heading">{t("notebookContents")}</h3><button className="notebook-contents-row"><strong>{t("guideShort")}</strong><small>{t("notebookDirectoryEntry").replace("{count}","1").replace("{pages}","2")}</small></button></div></section>
 <section className="notebook-page"><div className="notebook-page-body"><article className="notebook-entry"><span className="notebook-entry-quote">{t("guideLong")}</span><div className="notebook-entry-details"><small>{t("guideShort")}</small><button className="notebook-entry-options" aria-label={t("notebookEntryOptions")}>⋯</button></div><p className="notebook-entry-note">{t("personalNote")}</p></article></div></section></div></section><WordSpecimens t={t}/><section className="folio-panel"><h3>{t("guideDialog")}</h3><p>{t("shelfRemoveConfirm").replace("{title}",t("guideShort"))}</p><button className="folio-secondary">{t("cancelAction")}</button></section><button onClick={back}>{t("settings")}</button></div>;
}
