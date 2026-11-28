"use client";


/**
 * Cue Foundations · Cell-to-Card Calendar Expansion
 * ────────────────────────────────────────────
 * A themeable weekly calendar grid where clicking an event cell performs a FLIP animation into a centered detail card with backdrop blur.
 *
 * The full AI prompt used to design this lives at:
 *   lib/prompts/cell-to-card-calendar-expansion.md
 *
 * Awwwards-tier premium version → https://cuedesign.space/component/cue175
 *
 * Original Cue ID: cue175
 * Category: Sections & Layouts
 * ────────────────────────────────────────────
 */

import { useLayoutEffect, useRef, useState } from "react";

/* ============================================================================
   PremiumCalendar — light/dark 7×5 grid with FLIP cell-to-card expansion
   ----------------------------------------------------------------------------
   7 day-tabs (MON..SUN), 35 cells per tab. Each event cell has an icon + a
   red/teal dot. Click → FLIP animate from cell rect to 320×160 detail card.
   Toggle at top swaps CSS variables for full light/dark reskin.
   Requires Inter in the target project. Zero deps.
   ============================================================================ */

type Tab = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";
type Dot = "red" | "teal";
type IconName = "openai" | "dribbble" | "netflix" | "sailboat" | "appleTv" | "spotify" | "snowflake";
type EventData = { icon: IconName; dot: Dot; title: string; desc: string };
type TabData = { startOffset: number; days: number; activeDay: number; events: Record<number, EventData> };

const ICONS: Record<IconName, string> = {
  openai:   `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0462 6.0462 0 0 0 5.3-3.1818 5.9847 5.9847 0 0 0 3.9976-2.9 6.051 6.051 0 0 0-.2756-8.0971zM11.6601 21.9363a4.0152 4.0152 0 0 1-2.9002-1.3l2.8093-1.6212a.9904.9904 0 0 0 .4952-.8571v-4.8727l3.4143 1.9702v3.4005a4.0534 4.0534 0 0 1-3.8186 1.2803zm-6.2205-2.6105a4.005 4.005 0 0 1-.9512-3.0454l2.8092 1.6212a.9904.9904 0 0 0 .9905 0l4.2173-2.4363v3.9404L9.091 21.376a4.043 4.043 0 0 1-3.6514-2.0502zm-1.8906-6.6666a4.0097 4.0097 0 0 1 1.949-1.7456v3.2424a.9904.9904 0 0 0 .4953.8571l4.2172 2.4364-1.707 2.9554-3.4144-1.9702a4.0534 4.0534 0 0 1-1.5401-5.7755zm10.7453-3.5226l-4.2173 2.4363-1.707-2.9554 3.4143-1.9702a4.0534 4.0534 0 0 1 5.7754 1.5401 4.0097 4.0097 0 0 1-.409 4.6853v-3.2423a.9904.9904 0 0 0-.4953-.8571zm3.8471 2.9103l-2.8092-1.6212a.9904.9904 0 0 0-.9905 0l-4.2173 2.4364v-3.9405l3.4144-1.9702a4.043 4.043 0 0 1 4.6026 5.0955zM12.3399 2.0637a4.0152 4.0152 0 0 1 2.9002 1.3l-2.8093 1.6212a.9904.9904 0 0 0-.4952.8571v4.8727L8.5213 8.7445V5.344A4.0534 4.0534 0 0 1 12.3399 2.0637zm-2.0398 9.3871l-1.6364-.9441 1.6364-.944 1.6365.944-1.6365 9.441z"/></svg>`,
  dribbble: `<svg viewBox="0 0 24 24" fill="#ea4c89"><path d="M12 24C5.385 24 0 18.615 0 12S5.385 0 12 0s12 5.385 12 12-5.385 12-12 12zm8.423-11.834c-.16-.044-2.613-.679-5.39-.245 1.01 2.82 1.576 5.485 1.62 5.7.5-1.127.876-2.33.876-3.6 0-.647-.042-1.278-.106-1.855zM14.622 18.25c-.067-.286-1.077-4.267-3.875-6.793-4.268.966-7.857.946-8.082.944a9.929 9.929 0 0 0 5.498 8.016c.334-1.42 1.054-4.57 2.459-7.167 2.279.803 4.072 1.77 5.082 2.378-.453.947-1.135 1.79-1.996 2.457L14.622 18.25zm-2.63-14.73c.31.066.626.155.947.269 1.137.404 2.185.992 3.1 1.724a8.6 8.6 0 0 0-4.047 1.993c-2.458-1.577-4.634-3.328-5.32-3.957.917-.466 1.928-.759 3.018-.838l2.302.81z"/></svg>`,
  netflix:  `<div style="color: #E50914; font-weight: 800; font-size: 16px; transform: scaleY(1.3);">N</div>`,
  sailboat: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 18H2M16 14L10 2 4 14h12z"/><path d="M12 2v16"/></svg>`,
  appleTv:  `<svg viewBox="0 0 32 16" width="26" height="13" style="width:26px; height:auto; margin-top: 4px;"><path fill="currentColor" d="M9.5,6c-.1-1.3,1.1-2.1,2.4-2.2-.7-1-1.8-1.1-2.2-1.2-.9-.1-1.8.5-2.3.5-.5,0-1.2-.5-1.9-.5-1,0-1.9.5-2.4,1.4-1,1.7-.3,4.3.6,5.6.5.7,1,1.3,1.7,1.3.7,0,1-.4,1.8-.4.8,0,1,.4,1.8.4.7,0,1.2-.6,1.7-1.3.5-.7.7-1.3.7-1.3-.1,0-1.4-.5-1.4-2.1zM9.2,4.1C9.6,3.6,9.8,3,9.7,2.4c-.6,0-1.2.3-1.6.8-.3.4-.6,1-.5,1.6.6,0,1.2-.2,1.6-.7z"/><text x="13" y="11" fill="currentColor" font-family="Inter, sans-serif" font-size="10" font-weight="700">tv</text></svg>`,
  spotify:  `<svg viewBox="0 0 24 24" fill="#1DB954"><path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.495 17.291c-.225.367-.696.48-1.063.255-2.91-1.776-6.577-2.18-10.89-1.196-.408.093-.815-.164-.908-.573-.092-.408.165-.815.574-.907 4.706-1.077 8.784-.627 12.033 1.357.367.225.48.696.254 1.064zm1.517-3.376c-.283.456-.884.6-1.341.317-3.342-2.057-8.455-2.686-12.224-1.472-.519.168-1.082-.116-1.25-.634-.168-.519.116-1.082.634-1.25 4.316-1.389 9.946-.689 13.864 1.722.457.283.6 1.042.317 1.499zm.135-3.535C15.112 7.994 8.775 7.785 5.109 8.898c-.624.189-1.282-.163-1.471-.787-.189-.624.163-1.282.787-1.471 4.298-1.305 11.272-1.054 16.035 1.771.554.329.736 1.044.406 1.598-.329.554-1.044.736-1.598.406z"/></svg>`,
  snowflake:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1"><path d="M12 2v20m6.5-15.5l-13 11m13 0l-13-11"/></svg>`,
};

const CALENDAR_DATA: Record<Tab, TabData> = {
  mon: { startOffset: 0, days: 31, activeDay: 5,
    events: {
      10: { icon: "dribbble", dot: "red",  title: "UI Review",   desc: "Reviewing Monday designs and component architecture." },
      22: { icon: "appleTv",  dot: "teal", title: "Apple Event", desc: "Livestream for the new MacBooks and M4 chips." },
    } },
  tue: { startOffset: 5, days: 28, activeDay: 12,
    events: {
      4:  { icon: "openai",   dot: "teal", title: "GPT-5 Rumors",  desc: "Checking Twitter for leaks and new AI agent frameworks." },
      15: { icon: "sailboat", dot: "teal", title: "Midjourney V7", desc: "Testing new photorealistic styles." },
    } },
  wed: { startOffset: 1, days: 31, activeDay: 30,
    events: {
      3:  { icon: "openai",    dot: "teal", title: "OpenAI DevDay",             desc: "Tune in for the latest updates on GPT models and API features." },
      12: { icon: "dribbble",  dot: "red",  title: "Design Critique",           desc: "Weekly team sync on Dribbble portfolio updates." },
      15: { icon: "netflix",   dot: "teal", title: "Stranger Things Premiere",  desc: "Season 5 finally drops. Block the calendar." },
      16: { icon: "sailboat",  dot: "teal", title: "Midjourney Prompt Jam",     desc: "Exploring v6 parameters with the team." },
      20: { icon: "appleTv",   dot: "teal", title: "Severance S2",              desc: "New episode drops tonight. Praise Kier." },
      25: { icon: "spotify",   dot: "teal", title: "Spotify Wrapped Drop",      desc: "Check the new personalized data viz for this year." },
      28: { icon: "snowflake", dot: "red",  title: "Winter Ski Trip",           desc: "Flight leaves at 6:00 AM from Gate D." },
    } },
  thu: { startOffset: 3, days: 30, activeDay: 18,
    events: {
      8:  { icon: "spotify", dot: "teal", title: "Podcast Release",  desc: "Listening to the new tech design podcast." },
      26: { icon: "netflix", dot: "red",  title: "Tech Documentary", desc: "Watching the new Silicon Valley documentary." },
    } },
  fri: { startOffset: 6, days: 31, activeDay: 2,
    events: {
      2:  { icon: "dribbble",  dot: "teal", title: "Friday Push",     desc: "Shipping the new UI components to production." },
      20: { icon: "snowflake", dot: "red",  title: "Company Retreat", desc: "Ice skating and winter team building." },
    } },
  sat: { startOffset: 2, days: 30, activeDay: 10,
    events: {
      14: { icon: "appleTv", dot: "teal", title: "Movie Marathon", desc: "Binge watching the entire Lord of the Rings trilogy." },
    } },
  sun: { startOffset: 4, days: 31, activeDay: 25,
    events: {
      9:  { icon: "sailboat", dot: "teal", title: "Sailing Practice", desc: "Out on the water testing the new rig." },
      19: { icon: "openai",   dot: "red",  title: "Side Project",     desc: "Coding a new AI agent with ChatGPT." },
    } },
};

const TABS: Tab[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];


import "./cue-calendar.css";
export default function PremiumCalendar() {
  const [tab, setTab] = useState<Tab>("wed");
  const [isLight, setLight] = useState(() => document.documentElement.dataset.theme !== "dark");
  const [selected, setSelected] = useState<EventData | null>(null);
  const [read, setRead] = useState(new Set<string>());
  const dialog = useRef<HTMLDialogElement>(null);
  const origin = useRef<HTMLButtonElement | null>(null);
  const closing = useRef(false);
  const data = CALENDAR_DATA[tab];

  function animateCard(reverse = false) {
    const card = dialog.current;
    if (!card || !origin.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const from = origin.current.getBoundingClientRect();
    const to = card.getBoundingClientRect();
    const small = {transform: `translate(${from.x + from.width/2 - to.x - to.width/2}px,${from.y + from.height/2 - to.y - to.height/2}px) scale(${from.width/to.width},${from.height/to.height})`, opacity: 0.2};
    const full = {transform:"none", opacity:1};
    return card.animate(reverse ? [full,small] : [small,full], {duration:reverse ? 200 : 370,easing:"cubic-bezier(.22,1,.36,1)"});
  }
  useLayoutEffect(() => {
    if (!selected) return;
    dialog.current?.showModal();
    const animation = animateCard();
    return () => animation?.cancel();
  }, [selected]);
  function close() {
    if (closing.current) return;
    closing.current = true;
    const animation = animateCard(true);
    if (animation) animation.onfinish = () => dialog.current?.close();
    else dialog.current?.close();
  }
  return <section className={`cue-calendar ${isLight ? 'light-theme' : ''}`} aria-label="Sample event calendar">
    <div className="calendar-wrapper">
      <div className="cal-navbar"><button className={`theme-switch ${isLight ? '' : 'dark-active'}`} aria-label="Dark calendar theme" aria-pressed={!isLight} onClick={() => setLight(!isLight)}>
        <span className="switch-icons" aria-hidden="true">☀　☾</span><span className="switch-thumb" />
      </button></div>
      <div className="cal-header-row">{TABS.map(t => <button key={t} className={`cal-header ${t === tab ? 'active' : ''}`} aria-pressed={t===tab} onClick={()=>setTab(t)}>{t}</button>)}</div>
      <div className="cal-grid">{Array.from({length:7*Math.ceil((data.days+data.startOffset)/7)},(_,i)=>{
        const day=i-data.startOffset+1;
        const empty=day<1 || day>data.days;
        const ev=empty ? undefined : data.events[day];
        const key=`${tab}-${day}`;
        return <button key={key} disabled={!ev} className={`cal-cell ${empty?'empty':''} ${ev?'has-event':''} ${day===data.activeDay?'active-day':''}`}
          aria-label={ev ? `Day ${day}, ${ev.title}` : undefined}
          onClick={e=>{if(ev){origin.current=e.currentTarget;setRead(old=>new Set(old).add(key));setSelected(ev)}}}>
          {!empty && <span className="day-num">{day}</span>}
          {ev && <><span className="icon-slot" aria-hidden="true" dangerouslySetInnerHTML={{__html:ICONS[ev.icon]}}/><span className={`dot ${ev.dot} ${read.has(key)?'read':''}`}/></>}
        </button>
      })}</div>
    </div>
    <dialog ref={dialog} aria-labelledby="cue-event-title" onCancel={e=>{e.preventDefault();close()}} onClose={()=>{closing.current=false;setSelected(null);origin.current?.focus()}}
      onClick={e=>{if(e.target===dialog.current){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}}}>
      {selected && <><div className="expand-header"><span className="expand-icon" aria-hidden="true" dangerouslySetInnerHTML={{__html:ICONS[selected.icon]}}/>
        <h2 className="expand-title" id="cue-event-title">{selected.title}</h2><button autoFocus className="close-btn" aria-label="Close event" onClick={close}>×</button></div><p className="expand-body">{selected.desc}</p></>}
    </dialog>
  </section>;
}
