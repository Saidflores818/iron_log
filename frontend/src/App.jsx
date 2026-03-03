import { useState, useEffect, useRef, useCallback } from "react";

// ─── Config ───────────────────────────────────────────────────────────────────
const API = "http://127.0.0.1:8000";
const TokenStore = {
  get:    () => localStorage.getItem("ironlog_token"),
  set:    t  => localStorage.setItem("ironlog_token", t),
  remove: () => localStorage.removeItem("ironlog_token"),
};
const apiFetch = async (path, opts = {}) => {
  const token = TokenStore.get();
  const res = await fetch(`${API}${path}`, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...opts.headers,
    },
  });
  if (res.status === 204) return null;
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail ?? "Error");
  return data;
};
const api = {
  get:   p     => apiFetch(p),
  post:  (p,b) => apiFetch(p, { method:"POST",  body: JSON.stringify(b) }),
  patch: (p,b) => apiFetch(p, { method:"PATCH", body: JSON.stringify(b) }),
  del:   p     => apiFetch(p, { method:"DELETE" }),
};

// ─── Constants ────────────────────────────────────────────────────────────────
const T = {
  bg:"#0a0a0a", surface:"#111111", card:"#181818", card2:"#1e1e1e",
  border:"#272727", accent:"#c8f53b", accent2:"#ff5c00",
  text:"#f0f0f0", muted:"#5a5a5a", muted2:"#888",
};
const GROUPS = [
  { id:"push", label:"Push", icon:"💪", muscles:"Pecho · Hombros · Tríceps",        color:"#c8f53b" },
  { id:"pull", label:"Pull", icon:"🔙", muscles:"Espalda · Bíceps · Antebrazos",    color:"#3bf5c8" },
  { id:"legs", label:"Legs", icon:"🦵", muscles:"Cuádriceps · Isquios · Glúteos",   color:"#f53b8c" },
  { id:"arms", label:"Arms", icon:"🏋️", muscles:"Bíceps · Tríceps · Antebrazos",   color:"#f5a03b" },
  { id:"back", label:"Back", icon:"🔥", muscles:"Dorsales · Trapecios · Romboides", color:"#a03bf5" },
  { id:"core", label:"Core", icon:"⚡", muscles:"Abdomen · Oblicuos · Lumbares",    color:"#3b9ef5" },
];
const GI = Object.fromEntries(GROUPS.map(g => [g.id, g]));
const OBJ = {
  volumen:       { label:"VOLUMEN",       icon:"📈", color:"#f5a03b" },
  definicion:    { label:"DEFINICIÓN",    icon:"✂️",  color:"#3bf5c8" },
  mantenimiento: { label:"MANTENIMIENTO", icon:"⚖️",  color:"#c8f53b" },
};
const DAYS_ES = ["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"];

// ─── Helpers ──────────────────────────────────────────────────────────────────
const greet    = () => { const h = new Date().getHours(); return h<12?"Buenos días":h<18?"Buenas tardes":"Buenas noches"; };
const first    = n  => n?.split(" ")[0] ?? "";
const fmtDate  = d  => new Date(d).toLocaleDateString("es-MX",{weekday:"short",day:"numeric",month:"short"});
const fmtTime  = d  => new Date(d).toLocaleTimeString("es-MX",{hour:"2-digit",minute:"2-digit"});
const fmtKg    = n  => n >= 1000 ? `${(n/1000).toFixed(1)}t` : `${Math.round(n)}kg`;
const initials = n  => (n??"?").split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase();
const pad      = n  => String(n).padStart(2,"0");

// ════════════════════════════════════════════════════════════════════════════
//  STYLES
// ════════════════════════════════════════════════════════════════════════════
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,300;0,400;0,600;0,700;0,800;0,900;1,800&family=Barlow:wght@300;400;500;600&display=swap');
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
body{background:${T.bg};font-family:'Barlow',sans-serif;color:${T.text};min-height:100vh;overflow-x:hidden;overscroll-behavior:none}
input,select,button{font-family:'Barlow',sans-serif}
body::before{content:'';position:fixed;inset:0;background-image:url("data:image/svg+xml,%3Csvg viewBox='0 0 512 512' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.035'/%3E%3C/svg%3E");pointer-events:none;z-index:9999;opacity:.6}

.app{max-width:430px;margin:0 auto;min-height:100vh;padding-bottom:80px;position:relative}

/* ── TopBar ── */
.tb{display:flex;align-items:center;justify-content:space-between;padding:16px 20px 12px;position:sticky;top:0;background:rgba(10,10,10,.96);backdrop-filter:blur(16px);z-index:40;border-bottom:1px solid ${T.border}}
.tb-logo{font-family:'Barlow Condensed',sans-serif;font-weight:900;font-size:1.3rem;letter-spacing:.14em;text-transform:uppercase;color:${T.accent};display:flex;align-items:center;gap:6px}
.tb-logo-dot{width:6px;height:6px;border-radius:50%;background:${T.accent};animation:blink 2s infinite}
@keyframes blink{0%,100%{opacity:1}50%{opacity:.3}}
.tb-right{display:flex;align-items:center;gap:10px}
.tb-btn{background:none;border:none;cursor:pointer;color:${T.muted2};transition:color .18s;padding:4px}
.tb-btn:hover{color:${T.text}}
.tb-btn svg{width:20px;height:20px}
.tb-av{width:32px;height:32px;background:linear-gradient(135deg,${T.accent},${T.accent2});border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:'Barlow Condensed',sans-serif;font-weight:900;font-size:.8rem;color:#000;cursor:pointer;border:none;transition:transform .2s,box-shadow .2s}
.tb-av:hover{transform:scale(1.08);box-shadow:0 0 12px rgba(200,245,59,.3)}

/* ── BottomNav ── */
.bn{position:fixed;bottom:0;left:50%;transform:translateX(-50%);width:100%;max-width:430px;background:rgba(8,8,8,.96);backdrop-filter:blur(24px);border-top:1px solid ${T.border};display:flex;z-index:40;padding-bottom:env(safe-area-inset-bottom)}
.bn-btn{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;padding:10px 0 12px;cursor:pointer;color:${T.muted};font-size:.58rem;font-weight:600;text-transform:uppercase;letter-spacing:.1em;background:none;border:none;transition:color .2s;position:relative}
.bn-btn.on{color:${T.accent}}
.bn-btn.on::after{content:'';position:absolute;top:0;left:50%;transform:translateX(-50%);width:20px;height:2px;background:${T.accent};border-radius:99px}
.bn-btn svg{width:20px;height:20px}

/* ── Page ── */
.pg{padding:22px 18px 0;animation:fadeUp .3s ease both}
@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
.sttl{font-family:'Barlow Condensed',sans-serif;font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.18em;color:${T.muted};margin-bottom:10px;display:flex;align-items:center;gap:8px}
.sttl::after{content:'';flex:1;height:1px;background:${T.border}}

/* ── Auth ── */
.aw{min-height:100vh;display:flex;flex-direction:column;justify-content:center;padding:32px 22px;max-width:430px;margin:0 auto}
.a-logo{font-family:'Barlow Condensed',sans-serif;font-size:2.4rem;font-weight:900;text-transform:uppercase;color:${T.accent};letter-spacing:.1em;line-height:1}
.a-tagline{color:${T.muted2};font-size:.85rem;margin:4px 0 32px}
.a-h{font-family:'Barlow Condensed',sans-serif;font-size:1.6rem;font-weight:800;text-transform:uppercase;letter-spacing:.05em;margin-bottom:18px}
.a-card{background:${T.card};border:1px solid ${T.border};border-radius:16px;overflow:hidden;margin-bottom:12px}
.a-field{display:flex;flex-direction:column;gap:5px;padding:13px 15px;border-bottom:1px solid ${T.border}}
.a-field:last-child{border-bottom:none}
.a-lbl{font-size:.67rem;font-weight:600;text-transform:uppercase;letter-spacing:.12em;color:${T.muted}}
.a-inp{background:${T.bg};border:1px solid ${T.border};border-radius:8px;color:${T.text};font-size:.92rem;padding:9px 11px;outline:none;transition:border-color .18s;width:100%}
.a-inp:focus{border-color:${T.accent}}
.a-sel{background:${T.bg};border:1px solid ${T.border};border-radius:8px;color:${T.text};font-size:.88rem;padding:9px 11px;outline:none;width:100%}
.a-pwrap{position:relative}
.a-ptog{position:absolute;right:9px;top:50%;transform:translateY(-50%);background:none;border:none;color:${T.muted};cursor:pointer;font-size:.95rem;padding:3px}
.a-btn{width:100%;background:${T.accent};color:#000;border:none;border-radius:12px;padding:15px;font-family:'Barlow Condensed',sans-serif;font-size:1.1rem;font-weight:900;text-transform:uppercase;letter-spacing:.1em;cursor:pointer;transition:filter .18s,transform .14s;margin-bottom:10px}
.a-btn:hover{filter:brightness(1.07)}
.a-btn:active{transform:scale(.97)}
.a-btn:disabled{opacity:.45;cursor:not-allowed;filter:none;transform:none}
.a-steps{display:flex;gap:5px;margin-bottom:18px}
.a-step{height:3px;flex:1;border-radius:99px;transition:background .3s}
.a-err{background:#1c0a0a;border:1px solid #ff3b3b44;border-radius:10px;padding:10px 13px;font-size:.8rem;color:#ff6b6b;margin-bottom:12px;display:flex;gap:8px;align-items:flex-start}
.a-sw{text-align:center;font-size:.82rem;color:${T.muted}}
.a-sw button{background:none;border:none;color:${T.accent};font-size:.82rem;font-weight:600;cursor:pointer;padding:0 2px}

/* ── Dashboard ── */
.dash-greet-time{font-size:.68rem;font-weight:500;letter-spacing:.2em;text-transform:uppercase;color:${T.muted};margin-bottom:2px}
.dash-name{font-family:'Barlow Condensed',sans-serif;font-size:2.6rem;font-weight:900;line-height:.95;text-transform:uppercase;letter-spacing:-.01em;margin-bottom:18px}
.dash-name em{font-style:normal;color:${T.accent}}

.obj-pill{display:inline-flex;align-items:center;gap:8px;background:${T.card};border:1px solid ${T.border};border-radius:99px;padding:7px 14px 7px 10px;margin-bottom:18px}
.obj-pill-dot{width:8px;height:8px;border-radius:50%;background:var(--c)}
.obj-pill-lbl{font-family:'Barlow Condensed',sans-serif;font-size:.88rem;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--c)}
.obj-pill-lvl{font-size:.7rem;color:${T.muted};margin-left:4px;text-transform:capitalize}

/* Metric cards row */
.metrics{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:20px}
.mc{background:${T.card};border:1px solid ${T.border};border-radius:12px;padding:12px 10px;text-align:center;position:relative;overflow:hidden;transition:border-color .2s}
.mc::before{content:'';position:absolute;inset:0;background:radial-gradient(circle at top,var(--gc,transparent) 0%,transparent 70%);opacity:.07;pointer-events:none}
.mc-val{font-family:'Barlow Condensed',sans-serif;font-size:1.7rem;font-weight:900;line-height:1;color:var(--vc,${T.text})}
.mc-lbl{font-size:.6rem;font-weight:600;text-transform:uppercase;letter-spacing:.12em;color:${T.muted};margin-top:2px}

/* Weekly volume bar chart */
.vol-chart{background:${T.card};border:1px solid ${T.border};border-radius:14px;padding:16px;margin-bottom:20px}
.vol-bars{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;align-items:flex-end;height:64px;margin-bottom:6px}
.vol-bar-wrap{display:flex;flex-direction:column;align-items:center;gap:2px;height:100%}
.vol-bar{width:100%;border-radius:4px 4px 0 0;background:${T.border};transition:height .6s cubic-bezier(.4,0,.2,1),background .3s;min-height:4px;margin-top:auto}
.vol-bar.today{background:${T.accent}}
.vol-bar.has-data{background:#3a4a1a}
.vol-bar.today.has-data{background:${T.accent}}
.vol-day{font-size:.58rem;font-weight:600;text-transform:uppercase;letter-spacing:.06em;color:${T.muted};text-align:center}
.vol-day.today{color:${T.accent}}
.vol-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
.vol-title{font-family:'Barlow Condensed',sans-serif;font-size:.85rem;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:${T.muted2}}
.vol-total{font-family:'Barlow Condensed',sans-serif;font-size:1.1rem;font-weight:800;color:${T.accent}}

/* Recent sessions */
.recent-card{background:${T.card};border:1px solid ${T.border};border-radius:12px;padding:13px 15px;margin-bottom:8px;display:flex;align-items:center;gap:12px;cursor:pointer;transition:border-color .18s,background .18s}
.recent-card:hover{border-color:#333;background:${T.card2}}
.rc-icon{width:38px;height:38px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:1.2rem;flex-shrink:0;background:var(--c)18}
.rc-info{flex:1;min-width:0}
.rc-grupo{font-family:'Barlow Condensed',sans-serif;font-size:1rem;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:var(--c)}
.rc-meta{font-size:.7rem;color:${T.muted2};margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rc-right{text-align:right;flex-shrink:0}
.rc-vol{font-family:'Barlow Condensed',sans-serif;font-size:1rem;font-weight:800;color:${T.text}}
.rc-sets{font-size:.65rem;color:${T.muted};text-transform:uppercase;letter-spacing:.08em}

/* Group selector */
.group-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}
.gc{background:${T.card};border:1.5px solid ${T.border};border-radius:13px;padding:15px 13px;cursor:pointer;position:relative;overflow:hidden;transition:border-color .16s,transform .13s,background .16s;user-select:none}
.gc:active{transform:scale(.96)}
.gc.sel{border-color:var(--c);background:${T.surface}}
.gc.sel::before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse at top left,var(--ca) 0%,transparent 65%);pointer-events:none}
.gc-ck{position:absolute;top:8px;right:8px;width:18px;height:18px;border-radius:50%;background:var(--c);display:flex;align-items:center;justify-content:center;font-size:.58rem;color:#000;font-weight:900;opacity:0;transform:scale(.3);transition:opacity .18s,transform .22s cubic-bezier(.34,1.56,.64,1)}
.gc.sel .gc-ck{opacity:1;transform:scale(1)}
.gc-icon{font-size:1.6rem;margin-bottom:7px;display:block}
.gc-lbl{font-family:'Barlow Condensed',sans-serif;font-size:1.1rem;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:${T.text};line-height:1}
.gc.sel .gc-lbl{color:var(--c)}
.gc-sub{font-size:.63rem;color:${T.muted};margin-top:3px;line-height:1.3}

/* Info bar */
.ibar{padding:10px 13px;background:${T.surface};border:1px solid ${T.border};border-radius:10px;font-size:.76rem;color:${T.muted};display:flex;align-items:center;gap:8px;min-height:40px;margin-bottom:10px}
.ibar-dot{width:6px;height:6px;border-radius:50%;background:${T.accent};flex-shrink:0;animation:pulse 2s infinite}
@keyframes pulse{0%,100%{box-shadow:0 0 0 0 rgba(200,245,59,.4)}60%{box-shadow:0 0 0 6px rgba(200,245,59,0)}}
.ibar strong{color:${T.text};font-weight:600}

/* CTA */
.cta-btn{width:100%;background:${T.accent};color:#000;border:none;border-radius:14px;padding:18px 20px;font-family:'Barlow Condensed',sans-serif;font-size:1.25rem;font-weight:900;text-transform:uppercase;letter-spacing:.1em;cursor:pointer;display:flex;align-items:center;justify-content:space-between;transition:transform .14s,box-shadow .2s,filter .16s;position:relative;overflow:hidden}
.cta-btn::before{content:'';position:absolute;inset:0;background:linear-gradient(105deg,transparent 30%,rgba(255,255,255,.15) 50%,transparent 70%);transform:translateX(-100%);transition:transform .55s}
.cta-btn:hover::before{transform:translateX(100%)}
.cta-btn:hover{filter:brightness(1.06);box-shadow:0 0 32px rgba(200,245,59,.28);transform:translateY(-1px)}
.cta-btn:active{transform:scale(.97) translateY(0)}
.cta-btn:disabled{background:${T.border};color:${T.muted};cursor:not-allowed;box-shadow:none;filter:none;transform:none}
.cta-btn:disabled::before{display:none}
.cta-sub{font-family:'Barlow',sans-serif;font-size:.68rem;font-weight:400;text-transform:none;letter-spacing:0;opacity:.7;display:block;margin-top:1px}

/* ── Workout Session ── */
.ws-hdr{background:${T.card};border:1px solid ${T.border};border-radius:13px;padding:13px 15px;display:flex;align-items:center;gap:10px;margin-bottom:16px}
.ws-badge{font-family:'Barlow Condensed',sans-serif;font-size:.8rem;font-weight:800;text-transform:uppercase;letter-spacing:.08em;padding:4px 12px;border-radius:99px;color:#000;flex-shrink:0}
.ws-info{flex:1;min-width:0}
.ws-title{font-family:'Barlow Condensed',sans-serif;font-size:1.1rem;font-weight:800;text-transform:uppercase;letter-spacing:.04em}
.ws-sub{font-size:.7rem;color:${T.muted2};margin-top:1px}
.ws-timer{font-family:'Barlow Condensed',sans-serif;font-size:1.4rem;font-weight:900;letter-spacing:.05em;color:${T.accent};flex-shrink:0}

/* Exercise card */
.ex{background:${T.card};border:1px solid ${T.border};border-radius:13px;margin-bottom:9px;overflow:hidden;transition:border-color .18s}
.ex.open{border-color:#333}
.ex-hdr{display:flex;align-items:center;gap:10px;padding:12px 14px;cursor:pointer;user-select:none}
.ex-prog{font-family:'Barlow Condensed',sans-serif;font-size:.8rem;font-weight:700;color:var(--c);min-width:28px;flex-shrink:0;background:var(--c)16;border-radius:6px;padding:2px 6px;text-align:center}
.ex-name{font-family:'Barlow Condensed',sans-serif;font-size:.95rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;flex:1;line-height:1.2}
.ex-tipo{font-size:.6rem;font-weight:600;text-transform:uppercase;letter-spacing:.1em;padding:2px 7px;background:${T.surface};border:1px solid ${T.border};border-radius:99px;color:${T.muted};flex-shrink:0}
.ex-chev{color:${T.muted};font-size:.7rem;transition:transform .2s;flex-shrink:0}
.ex.open .ex-chev{transform:rotate(180deg)}
.ex-body{border-top:1px solid ${T.border};padding:12px 14px}

/* Rest timer */
.rest-timer{background:linear-gradient(135deg,#1a2000,#0f1500);border:1px solid ${T.accent}44;border-radius:12px;padding:14px 16px;display:flex;align-items:center;gap:12px;margin-bottom:12px;animation:fadeUp .3s ease}
.rt-circle{width:52px;height:52px;border-radius:50%;border:3px solid ${T.accent};display:flex;align-items:center;justify-content:center;font-family:'Barlow Condensed',sans-serif;font-size:1.1rem;font-weight:900;color:${T.accent};flex-shrink:0;position:relative}
.rt-info{flex:1}
.rt-lbl{font-size:.68rem;font-weight:600;text-transform:uppercase;letter-spacing:.12em;color:${T.accent};opacity:.7;margin-bottom:2px}
.rt-msg{font-family:'Barlow Condensed',sans-serif;font-size:.95rem;font-weight:700;color:${T.accent}}
.rt-skip{background:none;border:1px solid ${T.accent}44;border-radius:8px;color:${T.accent};font-size:.7rem;font-weight:600;text-transform:uppercase;letter-spacing:.08em;padding:5px 10px;cursor:pointer;transition:background .18s}
.rt-skip:hover{background:${T.accent}18}

/* Set table */
.set-cols{display:grid;grid-template-columns:22px 1fr 72px 8px 72px 28px 28px;gap:6px;align-items:center;padding:0 0 6px}
.set-col-lbl{font-size:.6rem;text-transform:uppercase;letter-spacing:.1em;color:${T.muted};text-align:center}
.set-row{display:grid;grid-template-columns:22px 1fr 72px 8px 72px 28px 28px;gap:6px;align-items:center;background:${T.surface};border:1px solid ${T.border};border-radius:9px;padding:7px 8px;transition:border-color .18s}
.set-row.done-row{border-color:${T.accent}44;background:#181f00}
.set-num{font-family:'Barlow Condensed',sans-serif;font-size:.8rem;font-weight:700;color:${T.muted};text-align:center}
.set-prev{font-size:.65rem;color:${T.muted};text-align:center;line-height:1.2}
.set-inp{background:${T.bg};border:1px solid ${T.border};border-radius:7px;color:${T.text};font-family:'Barlow Condensed',sans-serif;font-size:1rem;font-weight:700;text-align:center;padding:6px 4px;outline:none;transition:border-color .18s;width:100%}
.set-inp:focus{border-color:${T.accent}}
.set-sep{color:${T.muted};font-size:.7rem;text-align:center}
.set-done-btn{background:none;border:1.5px solid ${T.border};border-radius:7px;width:28px;height:28px;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:.75rem;color:${T.muted};transition:all .18s}
.set-done-btn.done{background:${T.accent}22;border-color:${T.accent};color:${T.accent}}
.set-del-btn{background:none;border:none;width:28px;height:28px;display:flex;align-items:center;justify-content:center;cursor:pointer;color:${T.muted};font-size:.8rem;transition:color .18s;border-radius:7px}
.set-del-btn:hover{color:#ff3b3b;background:#ff3b3b18}
.add-set{display:flex;align-items:center;gap:5px;background:none;border:1px dashed ${T.border};border-radius:9px;color:${T.muted};font-size:.75rem;font-weight:600;text-transform:uppercase;letter-spacing:.08em;padding:8px 12px;width:100%;margin-top:8px;cursor:pointer;transition:all .18s}
.add-set:hover{border-color:${T.accent};color:${T.accent}}

/* Finish button */
.fin-btn{width:100%;background:${T.accent};color:#000;border:none;border-radius:13px;padding:17px;font-family:'Barlow Condensed',sans-serif;font-size:1.15rem;font-weight:900;text-transform:uppercase;letter-spacing:.1em;cursor:pointer;margin-top:20px;transition:filter .18s,transform .14s;display:flex;align-items:center;justify-content:center;gap:10px}
.fin-btn:hover{filter:brightness(1.06)}
.fin-btn:active{transform:scale(.97)}

/* ── Progress page ── */
.prog-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:20px}
.ps{background:${T.card};border:1px solid ${T.border};border-radius:12px;padding:13px 10px;text-align:center}
.ps-val{font-family:'Barlow Condensed',sans-serif;font-size:1.65rem;font-weight:900;color:${T.accent};line-height:1}
.ps-lbl{font-size:.6rem;font-weight:600;text-transform:uppercase;letter-spacing:.1em;color:${T.muted};margin-top:2px}
.hist-card{background:${T.card};border:1px solid ${T.border};border-radius:12px;padding:13px 15px;margin-bottom:8px;cursor:pointer;transition:border-color .18s,background .18s}
.hist-card:hover{border-color:#333;background:${T.card2}}
.hc-top{display:flex;align-items:center;gap:10px;margin-bottom:0}
.hc-dot{width:9px;height:9px;border-radius:50%;flex-shrink:0}
.hc-grupo{font-family:'Barlow Condensed',sans-serif;font-size:.95rem;font-weight:800;text-transform:uppercase;letter-spacing:.04em;flex:1}
.hc-sets{font-family:'Barlow Condensed',sans-serif;font-size:1.1rem;font-weight:900;color:${T.muted2}}
.hc-sets small{font-size:.6rem;font-weight:600;text-transform:uppercase;letter-spacing:.08em;margin-left:2px}
.hc-meta{font-size:.7rem;color:${T.muted};margin-top:4px;display:flex;align-items:center;gap:10px}
.hc-ex-list{margin-top:10px;border-top:1px solid ${T.border};padding-top:10px;display:flex;flex-direction:column;gap:5px}
.hc-serie{display:flex;align-items:center;gap:8px;font-size:.75rem}
.hc-serie-name{color:${T.muted2};flex:1}
.hc-serie-val{font-family:'Barlow Condensed',sans-serif;font-weight:700;color:${T.text}}
.hc-edit-inp{background:${T.bg};border:1px solid ${T.border};border-radius:6px;color:${T.text};font-family:'Barlow Condensed',sans-serif;font-size:.85rem;font-weight:700;text-align:center;padding:3px 6px;outline:none;transition:border-color .18s;width:52px}
.hc-edit-inp:focus{border-color:${T.accent}}
.hc-save-btn{background:${T.accent}22;border:1px solid ${T.accent}44;border-radius:6px;color:${T.accent};font-size:.65rem;font-weight:700;text-transform:uppercase;letter-spacing:.08em;padding:3px 8px;cursor:pointer;transition:background .18s}
.hc-save-btn:hover{background:${T.accent}44}
.hc-del-btn{background:none;border:none;color:${T.muted};cursor:pointer;font-size:.75rem;padding:2px 4px;border-radius:5px;transition:color .15s}
.hc-del-btn:hover{color:#ff3b3b}
.empty{display:flex;flex-direction:column;align-items:center;gap:10px;padding:50px 20px;text-align:center;color:${T.muted}}
.empty-icon{font-size:2.8rem;opacity:.3}

/* ── Profile ── */
.prof-hero{background:${T.card};border:1px solid ${T.border};border-radius:14px;padding:20px;display:flex;flex-direction:column;align-items:center;gap:6px;margin-bottom:18px;text-align:center}
.prof-av{width:60px;height:60px;background:linear-gradient(135deg,${T.accent},${T.accent2});border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:'Barlow Condensed',sans-serif;font-weight:900;font-size:1.4rem;color:#000}
.prof-name{font-family:'Barlow Condensed',sans-serif;font-size:1.5rem;font-weight:900;text-transform:uppercase;letter-spacing:.04em}
.prof-email{font-size:.78rem;color:${T.muted}}
.fgroup{background:${T.card};border:1px solid ${T.border};border-radius:13px;overflow:hidden;margin-bottom:10px}
.frow{display:flex;align-items:center;padding:12px 15px;border-bottom:1px solid ${T.border};gap:10px}
.frow:last-child{border-bottom:none}
.flbl{font-size:.68rem;font-weight:600;text-transform:uppercase;letter-spacing:.1em;color:${T.muted};min-width:80px}
.fval{font-size:.88rem;color:${T.text};flex:1}
.finp{background:${T.bg};border:1px solid ${T.border};border-radius:8px;color:${T.text};font-size:.88rem;padding:6px 10px;outline:none;flex:1;transition:border-color .18s}
.finp:focus{border-color:${T.accent}}
.fsel{background:${T.bg};border:1px solid ${T.border};border-radius:8px;color:${T.text};font-size:.85rem;padding:6px 10px;outline:none;flex:1}
.save-btn{width:100%;background:${T.accent};color:#000;border:none;border-radius:12px;padding:14px;font-family:'Barlow Condensed',sans-serif;font-size:1rem;font-weight:900;text-transform:uppercase;letter-spacing:.1em;cursor:pointer;transition:filter .18s;margin-top:4px}
.save-btn:hover{filter:brightness(1.06)}
.save-btn:disabled{opacity:.5;cursor:not-allowed}
.logout-btn{width:100%;background:none;border:1px solid ${T.border};border-radius:12px;padding:13px;font-family:'Barlow Condensed',sans-serif;font-size:.9rem;font-weight:700;text-transform:uppercase;letter-spacing:.1em;cursor:pointer;margin-top:8px;color:${T.muted};transition:border-color .18s,color .18s}
.logout-btn:hover{border-color:#ff3b3b66;color:#ff6b6b}

/* ── Toast ── */
.toast{position:fixed;top:72px;left:50%;transform:translateX(-50%) translateY(-14px);background:${T.accent};color:#000;padding:10px 18px;border-radius:99px;font-family:'Barlow Condensed',sans-serif;font-weight:800;font-size:.88rem;letter-spacing:.08em;text-transform:uppercase;z-index:300;white-space:nowrap;opacity:0;transition:opacity .25s,transform .25s;pointer-events:none}
.toast.on{opacity:1;transform:translateX(-50%) translateY(0)}
.toast.err{background:#ff3b3b;color:#fff}

/* Loader */
.loader{display:flex;align-items:center;justify-content:center;height:100px;gap:5px}
.loader span{width:6px;height:6px;background:${T.accent};border-radius:50%;animation:lb .8s infinite}
.loader span:nth-child(2){animation-delay:.13s}
.loader span:nth-child(3){animation-delay:.26s}
@keyframes lb{0%,60%,100%{transform:scale(1)}30%{transform:scale(1.5)}}
`;

// ════════════════════════════════════════════════════════════════════════════
//  SHARED
// ════════════════════════════════════════════════════════════════════════════

function Loader() { return <div className="loader"><span/><span/><span/></div>; }

// ── PWA Install ──────────────────────────────────────────────────────────────
function usePWAInstall() {
  const [prompt, setPrompt]       = useState(null);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    if (window.matchMedia("(display-mode: standalone)").matches) { setInstalled(true); return; }
    const h = e => { e.preventDefault(); setPrompt(e); };
    window.addEventListener("beforeinstallprompt", h);
    window.addEventListener("appinstalled", () => { setInstalled(true); setPrompt(null); });
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);
  const install = async () => {
    if (!prompt) return;
    prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome === "accepted") setPrompt(null);
  };
  return { canInstall: !!prompt && !installed, install };
}

function InstallBanner({ onInstall, onDismiss }) {
  return (
    <div style={{
      position:"fixed", bottom:84, left:"50%", transform:"translateX(-50%)",
      width:"calc(100% - 32px)", maxWidth:398,
      background:"linear-gradient(135deg,#1a2200,#111)",
      border:`1px solid ${T.accent}66`, borderRadius:16, padding:"14px 16px",
      display:"flex", alignItems:"center", gap:12,
      zIndex:100, boxShadow:`0 8px 32px rgba(0,0,0,.6)`,
      animation:"slideUp .35s cubic-bezier(.34,1.56,.64,1)",
    }}>
      <style>{`@keyframes slideUp{from{opacity:0;transform:translateX(-50%) translateY(20px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}`}</style>
      <div style={{width:42,height:42,background:T.accent,borderRadius:12,display:"flex",
        alignItems:"center",justifyContent:"center",fontSize:"1.4rem",flexShrink:0}}>⚡</div>
      <div style={{flex:1,minWidth:0}}>
        <p style={{fontFamily:"'Barlow Condensed',sans-serif",fontWeight:800,fontSize:".95rem",
          textTransform:"uppercase",letterSpacing:".04em",color:T.text,lineHeight:1}}>Instalar IronLog</p>
        <p style={{fontSize:".7rem",color:T.muted,marginTop:2}}>Accede sin browser · funciona offline</p>
      </div>
      <button onClick={onInstall} style={{background:T.accent,border:"none",borderRadius:9,
        color:"#000",fontFamily:"'Barlow Condensed',sans-serif",fontWeight:800,fontSize:".8rem",
        textTransform:"uppercase",letterSpacing:".08em",padding:"7px 12px",cursor:"pointer",flexShrink:0}}>
        Instalar
      </button>
      <button onClick={onDismiss} style={{background:"none",border:"none",color:T.muted,
        cursor:"pointer",fontSize:"1rem",padding:"4px",flexShrink:0}}>✕</button>
    </div>
  );
}

function TopBar({ user, onProfile, onBack, title }) {
  return (
    <header className="tb">
      <span className="tb-logo">
        <span className="tb-logo-dot"/>⚡ IronLog
      </span>
      <div className="tb-right">
        {onBack && (
          <button className="tb-btn" onClick={onBack}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
          </button>
        )}
        <button className="tb-av" onClick={onProfile}>{initials(user?.nombre)}</button>
      </div>
    </header>
  );
}

function BottomNav({ active, onChange }) {
  const tabs = [
    { id:"home",     label:"Inicio",
      icon: a => <svg viewBox="0 0 24 24" fill={a?"currentColor":"none"} stroke="currentColor" strokeWidth="1.8"><path d="M3 12L12 3l9 9"/><path d="M9 21V12h6v9"/></svg> },
    { id:"progress", label:"Progreso",
      icon: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polyline points="3,17 7,12 11,15 15,8 21,13"/></svg> },
    { id:"logros",   label:"Logros",
      icon: a => <svg viewBox="0 0 24 24" fill={a?"currentColor":"none"} stroke="currentColor" strokeWidth="1.8"><path d="M8 21h8M12 17v4M7 4H5a1 1 0 00-1 1v3a4 4 0 004 4h8a4 4 0 004-4V5a1 1 0 00-1-1h-2"/><rect x="7" y="2" width="10" height="9" rx="1"/></svg> },
    { id:"profile",  label:"Perfil",
      icon: a => <svg viewBox="0 0 24 24" fill={a?"currentColor":"none"} stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg> },
  ];
  return (
    <nav className="bn">
      {tabs.map(t => (
        <button key={t.id} className={`bn-btn${active===t.id?" on":""}`} onClick={()=>onChange(t.id)}>
          {t.icon(active===t.id)}{t.label}
        </button>
      ))}
    </nav>
  );
}

// ════════════════════════════════════════════════════════════════════════════
//  AUTH
// ════════════════════════════════════════════════════════════════════════════

function LoginScreen({ onAuth }) {
  const [f, setF]       = useState({ email:"", password:"" });
  const [loading, setL] = useState(false);
  const [err, setErr]   = useState("");
  const [show, setShow] = useState(false);

  const go = async () => {
    setErr(""); setL(true);
    try {
      const d = await api.post("/auth/login", f);
      TokenStore.set(d.access_token);
      onAuth(d.usuario);
    } catch(e) { setErr(e.message); }
    finally { setL(false); }
  };

  return (
    <div className="aw">
      <p className="a-logo">⚡ IronLog</p>
      <p className="a-tagline">Tu entrenamiento. Tu progreso. Tu récord.</p>
      <p className="a-h">Iniciar Sesión</p>
      {err && <div className="a-err">⚠ {err}</div>}
      <div className="a-card">
        <div className="a-field">
          <label className="a-lbl">Email</label>
          <input className="a-inp" type="email" placeholder="tu@email.com"
            value={f.email} onChange={e=>setF(p=>({...p,email:e.target.value}))}
            onKeyDown={e=>e.key==="Enter"&&go()}/>
        </div>
        <div className="a-field">
          <label className="a-lbl">Contraseña</label>
          <div className="a-pwrap">
            <input className="a-inp" type={show?"text":"password"} placeholder="••••••"
              style={{paddingRight:34}} value={f.password}
              onChange={e=>setF(p=>({...p,password:e.target.value}))}
              onKeyDown={e=>e.key==="Enter"&&go()}/>
            <button className="a-ptog" onClick={()=>setShow(s=>!s)}>{show?"🙈":"👁️"}</button>
          </div>
        </div>
      </div>
      <button className="a-btn" onClick={go} disabled={loading||!f.email||!f.password}>
        {loading?"Verificando...":"Entrar →"}
      </button>
      <p className="a-sw">¿No tienes cuenta? <button onClick={()=>onAuth(null,"register")}>Regístrate</button></p>
    </div>
  );
}

function RegisterScreen({ onAuth, showToast }) {
  const [step, setStep] = useState(1);
  const [f, setF]       = useState({ nombre:"", email:"", password:"", objetivo_fisico:"volumen", nivel_experiencia:"principiante" });
  const [loading, setL] = useState(false);
  const [err, setErr]   = useState("");
  const [show, setShow] = useState(false);

  const go = async () => {
    setErr(""); setL(true);
    try {
      const d = await api.post("/auth/register", f);
      TokenStore.set(d.access_token);
      showToast(`¡Bienvenido, ${d.usuario.nombre.split(" ")[0]}! 🔥`);
      onAuth(d.usuario);
    } catch(e) { setErr(e.message); }
    finally { setL(false); }
  };

  return (
    <div className="aw">
      <p className="a-logo">⚡ IronLog</p>
      <p className="a-tagline">Crea tu cuenta gratis</p>
      <div className="a-steps">
        {[1,2].map(s=><div key={s} className="a-step" style={{background:step>=s?T.accent:T.border}}/>)}
      </div>
      <p className="a-h">{step===1?"Tus credenciales":"Tu perfil atlético"}</p>
      {err && <div className="a-err">⚠ {err}</div>}
      {step===1 ? (
        <>
          <div className="a-card">
            <div className="a-field"><label className="a-lbl">Nombre completo</label>
              <input className="a-inp" placeholder="Alex Torres" value={f.nombre} onChange={e=>setF(p=>({...p,nombre:e.target.value}))}/></div>
            <div className="a-field"><label className="a-lbl">Email</label>
              <input className="a-inp" type="email" placeholder="alex@email.com" value={f.email} onChange={e=>setF(p=>({...p,email:e.target.value}))}/></div>
            <div className="a-field"><label className="a-lbl">Contraseña (mín. 6 caracteres)</label>
              <div className="a-pwrap">
                <input className="a-inp" type={show?"text":"password"} placeholder="••••••"
                  style={{paddingRight:34}} value={f.password} onChange={e=>setF(p=>({...p,password:e.target.value}))}/>
                <button className="a-ptog" onClick={()=>setShow(s=>!s)}>{show?"🙈":"👁️"}</button>
              </div></div>
          </div>
          <button className="a-btn" disabled={!f.nombre||!f.email||f.password.length<6}
            onClick={()=>{setErr("");setStep(2);}}>Siguiente →</button>
        </>
      ) : (
        <>
          <div className="a-card">
            <div className="a-field"><label className="a-lbl">Objetivo físico</label>
              <select className="a-sel" value={f.objetivo_fisico} onChange={e=>setF(p=>({...p,objetivo_fisico:e.target.value}))}>
                <option value="volumen">📈 Volumen — ganar músculo</option>
                <option value="definicion">✂️ Definición — perder grasa</option>
                <option value="mantenimiento">⚖️ Mantenimiento</option>
              </select></div>
            <div className="a-field"><label className="a-lbl">Nivel de experiencia</label>
              <select className="a-sel" value={f.nivel_experiencia} onChange={e=>setF(p=>({...p,nivel_experiencia:e.target.value}))}>
                <option value="principiante">🌱 Principiante — menos de 1 año</option>
                <option value="intermedio">💪 Intermedio — 1-3 años</option>
                <option value="avanzado">🔥 Avanzado — más de 3 años</option>
              </select></div>
          </div>
          <button className="a-btn" onClick={go} disabled={loading}>
            {loading?"Creando cuenta...":"✓ Crear cuenta"}
          </button>
          <button onClick={()=>setStep(1)} style={{background:"none",border:"none",color:T.muted,cursor:"pointer",fontSize:".8rem",width:"100%",textAlign:"center",padding:"6px 0"}}>← Volver</button>
        </>
      )}
      <p className="a-sw" style={{marginTop:14}}>¿Ya tienes cuenta? <button onClick={()=>onAuth(null,"login")}>Inicia sesión</button></p>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
//  DASHBOARD
// ════════════════════════════════════════════════════════════════════════════

function Dashboard({ user, onStartWorkout }) {
  const [selected, setSelected] = useState(null);
  const [stats, setStats]       = useState(null);
  const obj = OBJ[user?.objetivo_fisico] ?? OBJ.volumen;

  useEffect(() => {
    api.get("/stats/dashboard").then(setStats).catch(()=>{});
  }, []);

  // Build 7-day chart data
  const today = new Date();
  const weekDays = Array.from({length:7}, (_,i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (6-i));
    return { key: DAYS_ES[d.getDay()], date: d, isToday: i===6 };
  });
  const volData = stats?.volumen_semana ?? {};
  const maxVol  = Math.max(...Object.values(volData), 1);
  const totalVolSemana = Object.values(volData).reduce((a,b)=>a+b, 0);

  return (
    <div className="pg">
      {/* Greeting */}
      <p className="dash-greet-time">{greet()} · {today.toLocaleDateString("es-MX",{weekday:"long",day:"numeric",month:"short"})}</p>
      <h1 className="dash-name">Hola,<br/><em>{first(user?.nombre)}</em></h1>

      {/* Objetivo pill */}
      <div className="obj-pill" style={{"--c":obj.color}}>
        <span className="obj-pill-dot"/>
        <span className="obj-pill-lbl">{obj.label}</span>
        <span className="obj-pill-lvl">· {user?.nivel_experiencia}</span>
      </div>

      {/* Metrics */}
      <div className="metrics">
        <div className="mc" style={{"--vc":T.accent,"--gc":T.accent}}>
          <p className="mc-val">{stats?.totales.sesiones ?? "—"}</p>
          <p className="mc-lbl">Sesiones</p>
        </div>
        <div className="mc" style={{"--vc":"#3bf5c8","--gc":"#3bf5c8"}}>
          <p className="mc-val">{stats ? fmtKg(stats.totales.kg_totales) : "—"}</p>
          <p className="mc-lbl">Volumen total</p>
        </div>
        <div className="mc" style={{"--vc":"#f5a03b","--gc":"#f5a03b"}}>
          <p className="mc-val">{stats?.totales.series ?? "—"}</p>
          <p className="mc-lbl">Series</p>
        </div>
      </div>

      {/* Weekly volume chart */}
      <div className="vol-chart">
        <div className="vol-header">
          <span className="vol-title">Volumen esta semana</span>
          <span className="vol-total">{fmtKg(totalVolSemana)}</span>
        </div>
        <div className="vol-bars">
          {weekDays.map(({key, isToday}) => {
            const vol    = volData[key] ?? 0;
            const hasData = vol > 0;
            const pct    = hasData ? Math.max((vol/maxVol)*100, 8) : 6;
            return (
              <div key={key} className="vol-bar-wrap">
                <div className={`vol-bar${isToday?" today":""}${hasData?" has-data":""}`}
                  style={{height:`${pct}%`}}/>
              </div>
            );
          })}
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:5}}>
          {weekDays.map(({key,isToday}) => (
            <p key={key} className={`vol-day${isToday?" today":""}`}>{key}</p>
          ))}
        </div>
      </div>

      {/* Recent sessions */}
      {stats?.ultimas_sesiones?.length > 0 && (
        <>
          <p className="sttl">Últimas sesiones</p>
          {stats.ultimas_sesiones.map(s => {
            const g = GI[s.grupo_muscular] ?? {icon:"💪",label:s.grupo_muscular,color:T.muted};
            return (
              <div key={s.id} className="recent-card" style={{"--c":g.color}}>
                <div className="rc-icon" style={{"--c":g.color}}>{g.icon}</div>
                <div className="rc-info">
                  <p className="rc-grupo">{g.label}</p>
                  <p className="rc-meta">{fmtDate(s.fecha)} · {fmtTime(s.fecha)}</p>
                </div>
                <div className="rc-right">
                  <p className="rc-vol">{fmtKg(s.volumen_total)}</p>
                  <p className="rc-sets">{s.series_count} series</p>
                </div>
              </div>
            );
          })}
        </>
      )}

      {/* Group selector */}
      <p className="sttl" style={{marginTop:22}}>¿Qué entrenamos hoy?</p>
      <div className="group-grid">
        {GROUPS.map(g => {
          const isSel = selected?.id === g.id;
          return (
            <div key={g.id} className={`gc${isSel?" sel":""}`}
              style={{"--c":g.color,"--ca":g.color+"20"}}
              onClick={()=>setSelected(isSel?null:g)}
              role="button" tabIndex={0} aria-pressed={isSel}
              onKeyDown={e=>e.key==="Enter"&&setSelected(isSel?null:g)}>
              <div className="gc-ck">✓</div>
              <span className="gc-icon">{g.icon}</span>
              <p className="gc-lbl">{g.label}</p>
              <p className="gc-sub">{g.muscles}</p>
            </div>
          );
        })}
      </div>

      <div className="ibar">
        {selected
          ? <><span className="ibar-dot"/><span><strong style={{color:selected.color}}>{selected.label}</strong> — {selected.muscles}</span></>
          : <span>Selecciona un grupo muscular para continuar</span>}
      </div>
      <button className="cta-btn" disabled={!selected} onClick={()=>selected&&onStartWorkout(selected)}>
        <span>
          Empezar Entrenamiento
          {selected && <span className="cta-sub">{selected.label} · {selected.muscles}</span>}
        </span>
        <span style={{fontSize:"1.3rem"}}>→</span>
      </button>
      <div style={{height:12}}/>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
//  WORKOUT SESSION
// ════════════════════════════════════════════════════════════════════════════

const REST_SECONDS = 90;

function WorkoutSession({ grupo, onFinish, showToast }) {
  const [ejercicios, setEjs]  = useState([]);
  const [loading, setLoad]    = useState(true);
  const [expanded, setExp]    = useState(null);
  const [sets, setSets]       = useState({});         // {exId: [{peso,reps,done}]}
  const [prevBest, setPrev]   = useState({});         // {exId: {peso,reps}} último récord
  const [sesionId, setSesId]  = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [rest, setRest]       = useState(null);       // null | seconds remaining
  const startRef = useRef(Date.now());
  const restRef  = useRef(null);

  // Main timer
  useEffect(() => {
    const iv = setInterval(()=>setElapsed(Math.floor((Date.now()-startRef.current)/1000)),1000);
    return ()=>clearInterval(iv);
  }, []);

  // Rest timer
  useEffect(() => {
    if (rest === null) return;
    if (rest <= 0) { setRest(null); return; }
    restRef.current = setTimeout(()=>setRest(r=>r-1), 1000);
    return ()=>clearTimeout(restRef.current);
  }, [rest]);

  const fmtT = s => `${pad(Math.floor(s/60))}:${pad(s%60)}`;

  // Vibrate on rest end
  useEffect(()=>{
    if(rest===0 && "vibrate" in navigator) navigator.vibrate([200,100,200]);
  },[rest]);

  useEffect(()=>{
    (async()=>{
      try{
        const [exs, ses] = await Promise.all([
          api.get(`/ejercicios?grupo_muscular=${grupo.id}`),
          api.post("/sesiones",{grupo_muscular:grupo.id}),
        ]);
        // Load previous best for each exercise
        let allSesiones = [];
        try { allSesiones = await api.get("/sesiones"); } catch {}
        const best = {};
        allSesiones.forEach(s=>{
          (s.series||[]).forEach(sr=>{
            const eid = sr.ejercicio_id;
            if(!best[eid]||sr.peso_kg>best[eid].peso) best[eid]={peso:sr.peso_kg,reps:sr.repeticiones};
          });
        });
        setPrev(best);
        setEjs(exs);
        setSesId(ses.id);
        const init = {};
        exs.forEach(e=>{
          const b = best[e.id];
          init[e.id] = [{peso:b?String(b.peso):"0",reps:b?String(b.reps):"10",done:false},
                        {peso:b?String(b.peso):"0",reps:b?String(b.reps):"10",done:false},
                        {peso:b?String(b.peso):"0",reps:b?String(b.reps):"10",done:false}];
        });
        setSets(init);
        setExp(exs[0]?.id??null);
      } catch(e){ showToast("Error al iniciar sesión",true); }
      finally{ setLoad(false); }
    })();
  },[grupo.id]);

  const updSet = (eid,i,field,val) =>
    setSets(p=>{const c=[...(p[eid]??[])];c[i]={...c[i],[field]:val};return{...p,[eid]:c};});
  const addSet  = eid => setSets(p=>({...p,[eid]:[...(p[eid]??[]),{peso:"0",reps:"10",done:false}]}));
  const delSet  = (eid,i) => setSets(p=>({...p,[eid]:p[eid].filter((_,j)=>j!==i)}));
  const doneSet = (eid,i) => {
    const wasUndone = !sets[eid]?.[i]?.done;
    updSet(eid,i,"done",wasUndone);
    if(wasUndone) setRest(REST_SECONDS); // start rest timer after completing set
  };

  const handleFinish = async () => {
    if(!sesionId) return;
    try{
      const ps=[];
      ejercicios.forEach(ex=>{
        (sets[ex.id]??[]).forEach((s,i)=>{
          if(parseInt(s.reps)>0)
            ps.push(api.post(`/sesiones/${sesionId}/series`,{
              ejercicio_id:ex.id,peso_kg:parseFloat(s.peso)||0,
              repeticiones:parseInt(s.reps)||0,orden:i+1,
            }));
        });
      });
      await Promise.all(ps);
      showToast(`🔥 Sesión completada · ${fmtT(elapsed)}`);
      onFinish();
    } catch{ showToast("Error al guardar",true); }
  };

  const totalDone = Object.values(sets).reduce((a,arr)=>a+arr.filter(s=>s.done).length,0);
  const totalSets = Object.values(sets).reduce((a,arr)=>a+arr.length,0);

  if(loading) return <div className="pg"><Loader/></div>;

  return(
    <div className="pg">
      {/* Session header */}
      <div className="ws-hdr">
        <span className="ws-badge" style={{background:grupo.color}}>{grupo.icon}</span>
        <div className="ws-info">
          <p className="ws-title">{grupo.label} Day</p>
          <p className="ws-sub">{ejercicios.length} ejercicios · {totalDone}/{totalSets} sets</p>
        </div>
        <span className="ws-timer">{fmtT(elapsed)}</span>
      </div>

      {/* Rest timer */}
      {rest !== null && (
        <div className="rest-timer">
          <div className="rt-circle">{rest}</div>
          <div className="rt-info">
            <p className="rt-lbl">Tiempo de descanso</p>
            <p className="rt-msg">{rest > 0 ? `Recuperando... ${fmtT(rest)}` : "¡Listo! Siguiente serie 💪"}</p>
          </div>
          <button className="rt-skip" onClick={()=>setRest(null)}>Saltar</button>
        </div>
      )}

      {/* Exercises */}
      {ejercicios.map(ex=>{
        const isOpen  = expanded===ex.id;
        const doneSets = (sets[ex.id]??[]).filter(s=>s.done).length;
        const totalEx  = (sets[ex.id]??[]).length;
        const prev     = prevBest[ex.id];
        return(
          <div key={ex.id} className={`ex${isOpen?" open":""}`} style={{"--c":grupo.color}}>
            <div className="ex-hdr" onClick={()=>setExp(isOpen?null:ex.id)}>
              <span className="ex-prog">{doneSets}/{totalEx}</span>
              <span className="ex-name">{ex.nombre_ejercicio}</span>
              <span className="ex-tipo">{ex.tipo_movimiento}</span>
              <span className="ex-chev">▼</span>
            </div>
            {isOpen && (
              <div className="ex-body">
                {prev && (
                  <div style={{fontSize:".7rem",color:T.muted,marginBottom:8,display:"flex",alignItems:"center",gap:5}}>
                    <span style={{color:T.accent}}>↑</span> Mejor: <strong style={{color:T.muted2}}>{prev.peso}kg × {prev.reps} reps</strong>
                  </div>
                )}
                {/* Column headers */}
                <div className="set-cols">
                  <span/><span className="set-col-lbl">Anterior</span>
                  <span className="set-col-lbl">Kg</span><span/>
                  <span className="set-col-lbl">Reps</span><span/><span/>
                </div>
                <div style={{display:"flex",flexDirection:"column",gap:5}}>
                  {(sets[ex.id]??[]).map((s,i)=>(
                    <div key={i} className={`set-row${s.done?" done-row":""}`}>
                      <span className="set-num">{i+1}</span>
                      <span className="set-prev">
                        {prev ? `${prev.peso}×${prev.reps}` : "—"}
                      </span>
                      <input className="set-inp" type="number" value={s.peso} min="0" step="2.5"
                        inputMode="decimal" onChange={e=>updSet(ex.id,i,"peso",e.target.value)}
                        onFocus={e=>e.target.select()}/>
                      <span className="set-sep">×</span>
                      <input className="set-inp" type="number" value={s.reps} min="1"
                        inputMode="numeric" onChange={e=>updSet(ex.id,i,"reps",e.target.value)}
                        onFocus={e=>e.target.select()}/>
                      <button className={`set-done-btn${s.done?" done":""}`} onClick={()=>doneSet(ex.id,i)}>✓</button>
                      <button className="set-del-btn" onClick={()=>delSet(ex.id,i)}>✕</button>
                    </div>
                  ))}
                </div>
                <button className="add-set" onClick={()=>addSet(ex.id)}>＋ Serie</button>
              </div>
            )}
          </div>
        );
      })}

      <button className="fin-btn" onClick={handleFinish}>
        <span>✓ Finalizar</span>
        <span style={{fontSize:".85rem",fontWeight:600,opacity:.75}}>{totalDone} series completadas</span>
      </button>
      <div style={{height:14}}/>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
//  CHARTS
// ════════════════════════════════════════════════════════════════════════════

const fmtDate2 = d => { const p = d.split("-"); return `${p[2]}/${p[1]}`; };
const fmtWeek  = w => { const [,wn] = w.split("-W"); return `S${parseInt(wn)}`; };

function LineChart({ data, color = T.accent }) {
  const W = 320, H = 130, PAD = { top:18, right:14, bottom:28, left:38 };
  const iW = W - PAD.left - PAD.right;
  const iH = H - PAD.top  - PAD.bottom;
  const [hover, setHover] = useState(null);
  const svgRef = useRef(null);

  if (!data || data.length === 0) return (
    <div style={{height:H,display:"flex",alignItems:"center",justifyContent:"center",color:T.muted,fontSize:".78rem"}}>
      Entrena más para ver tu progresión
    </div>
  );

  const vals  = data.map(d => d.max_kg ?? d.volumen ?? 0);
  const minV  = Math.min(...vals) * 0.88;
  const maxV  = Math.max(...vals) * 1.08 || 1;
  const sx    = i => PAD.left + (i / Math.max(data.length - 1, 1)) * iW;
  const sy    = v => PAD.top  + iH - ((v - minV) / (maxV - minV)) * iH;

  const pts      = data.map((_,i) => `${sx(i)},${sy(vals[i])}`);
  const linePath = `M ${pts.join(" L ")}`;
  const areaPath = `M ${sx(0)},${PAD.top+iH} L ${pts.join(" L ")} L ${sx(data.length-1)},${PAD.top+iH} Z`;

  const yTicks = [minV, (minV+maxV)/2, maxV].map(v => ({
    v, y: sy(v), lbl: v >= 1000 ? `${(v/1000).toFixed(1)}t` : `${Math.round(v)}`,
  }));
  const xIdxs = data.length <= 4 ? data.map((_,i)=>i) : [0, Math.floor((data.length-1)/2), data.length-1];

  const onMove = e => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = (e.touches ? e.touches[0].clientX : e.clientX);
    const x  = (cx - rect.left) * (W / rect.width);
    let best = 0, bestD = Infinity;
    data.forEach((_,i) => { const d = Math.abs(sx(i)-x); if (d < bestD) { bestD=d; best=i; } });
    setHover(best);
  };

  const gid = `g${color.replace(/[^a-z0-9]/gi,"")}`;

  return (
    <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} style={{width:"100%",overflow:"visible",touchAction:"pan-y"}}
      onMouseMove={onMove} onTouchMove={onMove}
      onMouseLeave={()=>setHover(null)} onTouchEnd={()=>setHover(null)}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity=".3"/>
          <stop offset="100%" stopColor={color} stopOpacity="0"/>
        </linearGradient>
      </defs>

      {/* Grid */}
      {yTicks.map((t,i) => (
        <g key={i}>
          <line x1={PAD.left} y1={t.y} x2={W-PAD.right} y2={t.y} stroke={T.border} strokeWidth="1" strokeDasharray="3,4"/>
          <text x={PAD.left-5} y={t.y+4} textAnchor="end" fill={T.muted} fontSize="9.5"
            fontFamily="Barlow Condensed,sans-serif" fontWeight="600">{t.lbl}</text>
        </g>
      ))}

      {/* Area + Line */}
      <path d={areaPath} fill={`url(#${gid})`}/>
      <path d={linePath} fill="none" stroke={color} strokeWidth="2.5"
        strokeLinecap="round" strokeLinejoin="round"/>

      {/* Dots */}
      {data.map((_,i) => (
        <circle key={i} cx={sx(i)} cy={sy(vals[i])}
          r={hover===i ? 5.5 : 3.5}
          fill={hover===i ? color : T.bg}
          stroke={color} strokeWidth="2"
          style={{transition:"r .12s"}}/>
      ))}

      {/* X labels */}
      {xIdxs.map(i => {
        const d = data[i];
        const lbl = d.fecha ? fmtDate2(d.fecha) : d.semana ? fmtWeek(d.semana) : `${i+1}`;
        return (
          <text key={i} x={sx(i)} y={H-4} textAnchor="middle" fill={T.muted}
            fontSize="9" fontFamily="Barlow Condensed,sans-serif" fontWeight="600">{lbl}</text>
        );
      })}

      {/* Hover tooltip */}
      {hover !== null && (() => {
        const tx = Math.max(PAD.left+32, Math.min(sx(hover), W-PAD.right-32));
        return (
          <g>
            <line x1={sx(hover)} y1={PAD.top} x2={sx(hover)} y2={PAD.top+iH}
              stroke={color} strokeWidth="1" strokeDasharray="3,3" opacity=".5"/>
            <rect x={tx-30} y={sy(vals[hover])-26} width={60} height={20} rx={5}
              fill={T.card2} stroke={color} strokeWidth="1"/>
            <text x={tx} y={sy(vals[hover])-12} textAnchor="middle" fill={color}
              fontSize="11" fontFamily="Barlow Condensed,sans-serif" fontWeight="800">
              {vals[hover]}kg
            </text>
          </g>
        );
      })()}
    </svg>
  );
}

function BarChart({ data }) {
  const W = 320, H = 120, PAD = { top:14, right:8, bottom:28, left:42 };
  const iW = W - PAD.left - PAD.right;
  const iH = H - PAD.top  - PAD.bottom;
  const [hover, setHover] = useState(null);

  if (!data || data.length === 0) return (
    <div style={{height:H,display:"flex",alignItems:"center",justifyContent:"center",color:T.muted,fontSize:".78rem"}}>
      Sin datos aún
    </div>
  );

  const vals = data.map(d => d.volumen ?? 0);
  const maxV = Math.max(...vals) * 1.12 || 1;
  const bW   = iW / data.length;
  const gap  = bW * 0.3;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{width:"100%",overflow:"visible"}}
      onMouseLeave={()=>setHover(null)}>
      {/* Y ticks */}
      {[0, maxV/2, maxV].map((v,i) => {
        const y = PAD.top + iH - (v/maxV)*iH;
        return (
          <g key={i}>
            <line x1={PAD.left} y1={y} x2={W-PAD.right} y2={y} stroke={T.border} strokeWidth="1" strokeDasharray="3,4"/>
            <text x={PAD.left-5} y={y+4} textAnchor="end" fill={T.muted} fontSize="9.5"
              fontFamily="Barlow Condensed,sans-serif" fontWeight="600">
              {v>=1000?`${(v/1000).toFixed(1)}t`:Math.round(v)}
            </text>
          </g>
        );
      })}

      {/* Bars */}
      {data.map((d,i) => {
        const bH  = Math.max((vals[i]/maxV)*iH, 3);
        const x   = PAD.left + i*bW + gap/2;
        const y   = PAD.top + iH - bH;
        const hot = hover === i;
        return (
          <g key={i} onMouseEnter={()=>setHover(i)} style={{cursor:"pointer"}}>
            <rect x={x} y={y} width={bW-gap} height={bH} rx={3}
              fill={hot ? T.accent : T.accent+"50"} style={{transition:"fill .18s"}}/>
            {/* Top glow on hover */}
            {hot && <rect x={x} y={y} width={bW-gap} height={3} rx={2} fill={T.accent} opacity=".8"/>}
            <text x={x+(bW-gap)/2} y={H-5} textAnchor="middle"
              fill={hot?T.accent:T.muted} fontSize="8.5"
              fontFamily="Barlow Condensed,sans-serif" fontWeight="700">
              {d.semana ? fmtWeek(d.semana) : `S${i+1}`}
            </text>
            {hot && (
              <g>
                <rect x={Math.max(x+1, PAD.left)} y={y-22} width={60} height={18} rx={4}
                  fill={T.card2} stroke={T.accent} strokeWidth="1"/>
                <text x={Math.max(x+1, PAD.left)+30} y={y-9} textAnchor="middle"
                  fill={T.accent} fontSize="11" fontFamily="Barlow Condensed,sans-serif" fontWeight="800">
                  {fmtKg(vals[i])}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function DonutChart({ data }) {
  const [hover, setHover] = useState(null);
  if (!data || data.length === 0) return null;

  const R = 54, r = 32, CX = 72, CY = 72;
  let angle = -Math.PI / 2;

  const slices = data.map(d => {
    const g   = GI[d.grupo] ?? { color: T.muted, label: d.grupo };
    const a   = (d.pct / 100) * 2 * Math.PI;
    const s   = angle;
    angle    += a;
    const x1  = CX + R * Math.cos(s), y1  = CY + R * Math.sin(s);
    const x2  = CX + R * Math.cos(angle), y2  = CY + R * Math.sin(angle);
    const xi1 = CX + r * Math.cos(s), yi1 = CY + r * Math.sin(s);
    const xi2 = CX + r * Math.cos(angle), yi2 = CY + r * Math.sin(angle);
    const lg  = a > Math.PI ? 1 : 0;
    return {
      ...d, color: g.color, label: g.label,
      path: `M ${x1} ${y1} A ${R} ${R} 0 ${lg} 1 ${x2} ${y2} L ${xi2} ${yi2} A ${r} ${r} 0 ${lg} 0 ${xi1} ${yi1} Z`,
    };
  });

  const hov = hover !== null ? slices[hover] : null;

  return (
    <div style={{display:"flex",alignItems:"center",gap:18}}>
      <svg viewBox="0 0 144 144" style={{width:144,flexShrink:0}}>
        {slices.map((s,i) => (
          <path key={i} d={s.path} fill={s.color}
            opacity={hover===null||hover===i ? 1 : 0.3}
            stroke={T.bg} strokeWidth="2.5"
            style={{transition:"opacity .2s",cursor:"pointer"}}
            onMouseEnter={()=>setHover(i)} onMouseLeave={()=>setHover(null)}/>
        ))}
        <text x={CX} y={CY-7} textAnchor="middle"
          fill={hov ? hov.color : T.accent} fontSize="20"
          fontFamily="Barlow Condensed,sans-serif" fontWeight="900">
          {hov ? `${hov.pct}%` : "💪"}
        </text>
        <text x={CX} y={CY+10} textAnchor="middle" fill={T.muted}
          fontSize="9" fontFamily="Barlow Condensed,sans-serif" fontWeight="700">
          {hov ? hov.label.toUpperCase() : "GRUPOS"}
        </text>
      </svg>
      <div style={{display:"flex",flexDirection:"column",gap:7,flex:1}}>
        {slices.map((s,i) => (
          <div key={i} style={{display:"flex",alignItems:"center",gap:8,cursor:"pointer",
              opacity:hover===null||hover===i?1:.35,transition:"opacity .2s"}}
            onMouseEnter={()=>setHover(i)} onMouseLeave={()=>setHover(null)}>
            <span style={{width:8,height:8,borderRadius:"50%",background:s.color,flexShrink:0}}/>
            <span style={{fontFamily:"'Barlow Condensed',sans-serif",fontWeight:700,
              fontSize:".85rem",textTransform:"uppercase",letterSpacing:".04em",
              color:s.color,flex:1}}>{s.label}</span>
            <span style={{fontFamily:"'Barlow Condensed',sans-serif",fontWeight:800,
              fontSize:".9rem",color:T.muted2}}>
              {s.count}<span style={{fontSize:".62rem",marginLeft:2,color:T.muted}}>ses</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function RecordCard({ sesiones }) {
  const exMap = {};
  sesiones.forEach(s => {
    (s.series ?? []).forEach(sr => {
      const id  = sr.ejercicio_id;
      const nom = sr.ejercicio?.nombre_ejercicio ?? `Ejercicio #${id}`;
      if (!exMap[id]) exMap[id] = { id, nombre: nom, maxKg: 0 };
      if (sr.peso_kg > exMap[id].maxKg) exMap[id].maxKg = sr.peso_kg;
    });
  });
  const ejercicios = Object.values(exMap).sort((a,b) => b.maxKg - a.maxKg);
  const [selId, setSelId] = useState(ejercicios[0]?.id ?? null);
  const [chartData, setChart] = useState(null);
  const [loading, setLoad]    = useState(false);

  useEffect(() => {
    if (!selId) return;
    setLoad(true);
    api.get(`/stats/records/${selId}`)
      .then(setChart).catch(()=>setChart([])).finally(()=>setLoad(false));
  }, [selId]);

  if (ejercicios.length === 0) return (
    <div style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:13,padding:"20px 16px",
      textAlign:"center",color:T.muted,fontSize:".82rem"}}>
      Completa al menos una sesión para ver tus récords
    </div>
  );

  const sel = exMap[selId];

  return (
    <div style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:13,padding:"15px"}}>
      {/* Exercise pills */}
      <div style={{display:"flex",gap:5,flexWrap:"wrap",marginBottom:14}}>
        {ejercicios.slice(0,8).map(e => (
          <button key={e.id} onClick={()=>setSelId(e.id)} style={{
            background: selId===e.id ? T.accent+"20" : T.surface,
            border: `1px solid ${selId===e.id ? T.accent : T.border}`,
            borderRadius:8, color: selId===e.id ? T.accent : T.muted2,
            fontFamily:"'Barlow Condensed',sans-serif", fontWeight:700,
            fontSize:".7rem", textTransform:"uppercase", letterSpacing:".06em",
            padding:"4px 10px", cursor:"pointer", transition:"all .18s",
          }}>
            {e.nombre}
          </button>
        ))}
      </div>

      {/* Record badge */}
      {sel && (
        <div style={{display:"flex",alignItems:"baseline",gap:6,marginBottom:14}}>
          <span style={{fontFamily:"'Barlow Condensed',sans-serif",fontWeight:900,
            fontSize:"2.6rem",color:T.accent,lineHeight:1}}>{sel.maxKg}</span>
          <span style={{fontFamily:"'Barlow Condensed',sans-serif",fontWeight:700,
            fontSize:".9rem",color:T.muted}}>kg</span>
          <span style={{background:T.accent+"18",border:`1px solid ${T.accent}44`,borderRadius:99,
            padding:"2px 10px",fontFamily:"'Barlow Condensed',sans-serif",fontWeight:700,
            fontSize:".68rem",textTransform:"uppercase",letterSpacing:".1em",color:T.accent,marginLeft:4}}>
            🏆 Récord personal
          </span>
        </div>
      )}

      {/* Line chart */}
      {loading ? <Loader/> : <LineChart data={chartData??[]} color={T.accent}/>}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
//  PROGRESS PAGE
// ════════════════════════════════════════════════════════════════════════════

function ProgressPage({ showToast }) {
  const [sesiones, setSes] = useState([]);
  const [volSem, setVol]   = useState([]);
  const [dist, setDist]    = useState([]);
  const [loading, setLoad] = useState(true);
  const [expanded, setExp] = useState(null);
  const [editing, setEd]   = useState({});
  const [tab, setTab]      = useState("graficas");

  const load = useCallback(async () => {
    try {
      const [ses, vol, gd] = await Promise.all([
        api.get("/sesiones"),
        api.get("/stats/volumen_semanal?semanas=8"),
        api.get("/stats/grupos_dist"),
      ]);
      setSes(ses); setVol(vol); setDist(gd);
    } finally { setLoad(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const startEdit  = sr => setEd(p=>({...p,[sr.id]:{peso:String(sr.peso_kg),reps:String(sr.repeticiones)}}));
  const cancelEdit = id => setEd(p=>{const n={...p};delete n[id];return n;});
  const saveEdit   = async (sesId, srId) => {
    const e = editing[srId];
    try {
      await api.patch(`/sesiones/${sesId}/series/${srId}`,{peso_kg:parseFloat(e.peso)||0,repeticiones:parseInt(e.reps)||0});
      showToast("✓ Serie actualizada"); cancelEdit(srId); load();
    } catch { showToast("Error al guardar",true); }
  };
  const delSerie  = async (sesId,srId) => { try { await api.del(`/sesiones/${sesId}/series/${srId}`); showToast("Serie eliminada"); load(); } catch { showToast("Error",true); } };
  const delSesion = async id           => { try { await api.del(`/sesiones/${id}`); showToast("Sesión eliminada"); load(); } catch { showToast("Error",true); } };

  const totalKg    = sesiones.reduce((a,s)=>a+(s.series??[]).reduce((b,sr)=>b+sr.peso_kg*sr.repeticiones,0),0);
  const totalSeries= sesiones.reduce((a,s)=>a+(s.series?.length??0),0);

  const card  = {background:T.card,border:`1px solid ${T.border}`,borderRadius:13,padding:"15px",marginBottom:12};
  const sttl  = {fontFamily:"'Barlow Condensed',sans-serif",fontSize:".72rem",fontWeight:700,
    textTransform:"uppercase",letterSpacing:".18em",color:T.muted,marginBottom:10,
    display:"flex",alignItems:"center",gap:8};
  const sttlLine = {...sttl,"::after":{content:"''",flex:1,height:1,background:T.border}};

  return (
    <div className="pg">
      {/* Tab switcher */}
      <div style={{display:"flex",background:T.surface,border:`1px solid ${T.border}`,
        borderRadius:12,padding:3,marginBottom:20,gap:3}}>
        {[{id:"graficas",label:"📈 Gráficas"},{id:"historial",label:"📋 Historial"}].map(t=>(
          <button key={t.id} onClick={()=>setTab(t.id)} style={{
            flex:1,padding:"9px 0",borderRadius:9,border:"none",cursor:"pointer",
            fontFamily:"'Barlow Condensed',sans-serif",fontWeight:700,fontSize:".82rem",
            textTransform:"uppercase",letterSpacing:".08em",transition:"all .2s",
            background:tab===t.id?T.accent:"transparent",color:tab===t.id?"#000":T.muted,
          }}>{t.label}</button>
        ))}
      </div>

      {loading ? <Loader/> : tab === "graficas" ? (
        <>
          {/* Summary pills */}
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8,marginBottom:18}}>
            {[
              {val:sesiones.length, lbl:"Sesiones", c:T.accent},
              {val:totalSeries,     lbl:"Series",   c:"#3bf5c8"},
              {val:fmtKg(totalKg),  lbl:"Volumen",  c:"#f5a03b"},
            ].map(m=>(
              <div key={m.lbl} style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:12,padding:"12px 10px",textAlign:"center"}}>
                <p style={{fontFamily:"'Barlow Condensed',sans-serif",fontSize:"1.65rem",fontWeight:900,color:m.c,lineHeight:1}}>{m.val}</p>
                <p style={{fontSize:".6rem",fontWeight:600,textTransform:"uppercase",letterSpacing:".1em",color:T.muted,marginTop:2}}>{m.lbl}</p>
              </div>
            ))}
          </div>

          {/* Weekly volume bar chart */}
          <div className="sttl">Volumen semanal</div>
          <div style={card}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
              <span style={{fontFamily:"'Barlow Condensed',sans-serif",fontSize:".78rem",fontWeight:700,
                textTransform:"uppercase",letterSpacing:".1em",color:T.muted2}}>Últimas 8 semanas</span>
              {volSem.length>0 && (
                <span style={{fontFamily:"'Barlow Condensed',sans-serif",fontWeight:800,fontSize:"1.05rem",color:T.accent}}>
                  {fmtKg(volSem[volSem.length-1]?.volumen??0)} esta semana
                </span>
              )}
            </div>
            <BarChart data={volSem}/>
          </div>

          {/* Personal records line chart */}
          <div className="sttl" style={{marginTop:4}}>Récords personales</div>
          <RecordCard sesiones={sesiones}/>

          {/* Group distribution donut */}
          {dist.length > 0 && (
            <>
              <div className="sttl" style={{marginTop:16}}>Distribución por grupo</div>
              <div style={card}><DonutChart data={dist}/></div>
            </>
          )}
        </>
      ) : (
        <>
          {/* Historial */}
          {sesiones.length === 0 ? (
            <div className="empty">
              <span className="empty-icon">📋</span>
              <p>Aún no hay sesiones.<br/>¡Completa tu primer entrenamiento!</p>
            </div>
          ) : sesiones.map(s => {
            const g   = GI[s.grupo_muscular] ?? {label:s.grupo_muscular,color:T.muted,icon:"💪"};
            const vol = (s.series??[]).reduce((a,sr)=>a+sr.peso_kg*sr.repeticiones,0);
            const isExp = expanded === s.id;
            return (
              <div key={s.id} className="hist-card" style={{borderColor:isExp?"#333":T.border}}>
                <div className="hc-top" onClick={()=>setExp(isExp?null:s.id)}>
                  <span className="hc-dot" style={{background:g.color}}/>
                  <span className="hc-grupo" style={{color:g.color}}>{g.icon} {g.label}</span>
                  <span className="hc-sets">{s.series?.length??0}<small>series</small></span>
                  <span style={{color:T.muted,fontSize:".7rem",marginLeft:4}}>{isExp?"▲":"▼"}</span>
                </div>
                <div className="hc-meta">
                  <span>📅 {fmtDate(s.fecha)}</span>
                  <span>🕐 {fmtTime(s.fecha)}</span>
                  <span>🏋️ {fmtKg(vol)}</span>
                </div>
                {isExp && (
                  <div className="hc-ex-list">
                    {(s.series??[]).length===0 ? (
                      <p style={{fontSize:".75rem",color:T.muted}}>Sin series registradas</p>
                    ) : (s.series??[]).map(sr => {
                      const isEd = !!editing[sr.id];
                      return (
                        <div key={sr.id} className="hc-serie">
                          <span className="hc-serie-name">{sr.ejercicio?.nombre_ejercicio ?? `Ej. #${sr.ejercicio_id}`}</span>
                          {isEd ? (
                            <>
                              <input className="hc-edit-inp" type="number"
                                value={editing[sr.id].peso} onFocus={e=>e.target.select()}
                                onChange={e=>setEd(p=>({...p,[sr.id]:{...p[sr.id],peso:e.target.value}}))}/>
                              <span style={{fontSize:".65rem",color:T.muted}}>kg ×</span>
                              <input className="hc-edit-inp" type="number"
                                value={editing[sr.id].reps} onFocus={e=>e.target.select()}
                                onChange={e=>setEd(p=>({...p,[sr.id]:{...p[sr.id],reps:e.target.value}}))}/>
                              <span style={{fontSize:".65rem",color:T.muted}}>reps</span>
                              <button className="hc-save-btn" onClick={()=>saveEdit(s.id,sr.id)}>✓</button>
                              <button className="hc-del-btn"  onClick={()=>cancelEdit(sr.id)}>✕</button>
                            </>
                          ) : (
                            <>
                              <span className="hc-serie-val">{sr.peso_kg}kg × {sr.repeticiones}</span>
                              <button className="hc-del-btn" title="Editar" onClick={()=>startEdit(sr)} style={{fontSize:".8rem"}}>✏️</button>
                              <button className="hc-del-btn" title="Eliminar" onClick={()=>delSerie(s.id,sr.id)}>🗑</button>
                            </>
                          )}
                        </div>
                      );
                    })}
                    <div style={{display:"flex",justifyContent:"flex-end",marginTop:6}}>
                      <button onClick={()=>delSesion(s.id)}
                        style={{background:"none",border:"1px solid #ff3b3b33",borderRadius:8,color:"#ff6b6b",
                          fontSize:".7rem",fontWeight:600,padding:"4px 10px",cursor:"pointer",
                          textTransform:"uppercase",letterSpacing:".08em"}}>
                        Eliminar sesión
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </>
      )}
      <div style={{height:10}}/>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
//  ACHIEVEMENTS PAGE
// ════════════════════════════════════════════════════════════════════════════

const CAT_LABELS = { milestone:"Hitos", racha:"Rachas", volumen:"Volumen", record:"Récords", variedad:"Variedad" };
const CAT_COLORS = { milestone:T.accent, racha:"#f5a03b", volumen:"#3bf5c8", record:"#f53b8c", variedad:"#a03bf5" };

function StreakRing({ value, max = 30, color = T.accent, size = 88 }) {
  const R   = (size - 10) / 2;
  const circ = 2 * Math.PI * R;
  const pct  = Math.min(value / max, 1);
  const dash = circ * pct;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{transform:"rotate(-90deg)"}}>
      <circle cx={size/2} cy={size/2} r={R} fill="none" stroke={T.border} strokeWidth="8"/>
      <circle cx={size/2} cy={size/2} r={R} fill="none" stroke={color} strokeWidth="8"
        strokeLinecap="round" strokeDasharray={`${dash} ${circ}`}
        style={{transition:"stroke-dasharray .8s cubic-bezier(.4,0,.2,1)"}}/>
    </svg>
  );
}

function AchievementsPage() {
  const [data, setData]   = useState(null);
  const [loading, setL]   = useState(true);
  const [catFilter, setCat] = useState("all");
  const [prevUnlock, setPrev] = useState(new Set());
  const [newUnlocks, setNew]  = useState([]);

  useEffect(() => {
    api.get("/logros").then(d => {
      // Detect newly unlocked (first load: show all unlocked as "already had")
      const alreadyUnlocked = new Set(d.logros.filter(l=>l.desbloqueado).map(l=>l.id));
      setPrev(alreadyUnlocked);
      setData(d);
    }).finally(() => setL(false));
  }, []);

  if (loading) return <div className="pg"><Loader/></div>;
  if (!data)   return null;

  const cats = ["all", ...Object.keys(CAT_LABELS)];
  const shown = catFilter === "all"
    ? data.logros
    : data.logros.filter(l => l.cat === catFilter);

  const unlocked  = shown.filter(l =>  l.desbloqueado);
  const locked    = shown.filter(l => !l.desbloqueado);

  return (
    <div className="pg">

      {/* ── Streak hero ────────────────────────────────────────────────── */}
      <div style={{
        background: `linear-gradient(135deg, ${T.card} 0%, #1a2200 100%)`,
        border: `1px solid ${T.accent}44`,
        borderRadius: 16, padding: "20px 18px", marginBottom: 18,
        display: "flex", alignItems: "center", gap: 16,
      }}>
        <div style={{position:"relative",flexShrink:0}}>
          <StreakRing value={data.racha_actual} max={30}/>
          <div style={{
            position:"absolute", inset:0, display:"flex", flexDirection:"column",
            alignItems:"center", justifyContent:"center", transform:"rotate(0deg)",
          }}>
            <span style={{fontFamily:"'Barlow Condensed',sans-serif",fontWeight:900,
              fontSize:"1.7rem",color:T.accent,lineHeight:1}}>{data.racha_actual}</span>
            <span style={{fontSize:".55rem",fontWeight:700,textTransform:"uppercase",
              letterSpacing:".1em",color:T.muted}}>días</span>
          </div>
        </div>
        <div style={{flex:1}}>
          <p style={{fontFamily:"'Barlow Condensed',sans-serif",fontWeight:900,
            fontSize:"1.3rem",textTransform:"uppercase",letterSpacing:".04em",
            color:T.text,lineHeight:1.1}}>
            {data.racha_actual === 0 ? "Sin racha activa"
             : data.racha_actual < 3  ? "¡Empieza la racha!"
             : data.racha_actual < 7  ? "¡Buen arranque! 🔥"
             : data.racha_actual < 14 ? "¡Semana perfecta! 💪"
             : "¡Racha épica! 🦾"}
          </p>
          <p style={{fontSize:".75rem",color:T.muted,marginTop:4}}>
            Racha actual · Récord: <strong style={{color:T.accent}}>{data.racha_maxima} días</strong>
          </p>
          <div style={{display:"flex",gap:12,marginTop:10}}>
            {[
              {val:data.total_sesiones, lbl:"sesiones"},
              {val:data.desbloqueados,  lbl:`/${data.total_logros} logros`},
            ].map(m => (
              <div key={m.lbl}>
                <span style={{fontFamily:"'Barlow Condensed',sans-serif",fontWeight:900,
                  fontSize:"1.1rem",color:T.text}}>{m.val}</span>
                <span style={{fontSize:".68rem",color:T.muted,marginLeft:4}}>{m.lbl}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Progress bar total ─────────────────────────────────────────── */}
      <div style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:12,
        padding:"12px 15px",marginBottom:18}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
          <span style={{fontFamily:"'Barlow Condensed',sans-serif",fontWeight:700,
            fontSize:".78rem",textTransform:"uppercase",letterSpacing:".1em",color:T.muted2}}>
            Progreso total de logros
          </span>
          <span style={{fontFamily:"'Barlow Condensed',sans-serif",fontWeight:900,
            fontSize:".95rem",color:T.accent}}>
            {data.desbloqueados}/{data.total_logros}
          </span>
        </div>
        <div style={{height:6,background:T.border,borderRadius:99,overflow:"hidden"}}>
          <div style={{
            height:"100%", borderRadius:99,
            background:`linear-gradient(90deg, ${T.accent}, ${T.accent2})`,
            width:`${(data.desbloqueados/data.total_logros)*100}%`,
            transition:"width .8s cubic-bezier(.4,0,.2,1)",
          }}/>
        </div>
      </div>

      {/* ── Category filter ─────────────────────────────────────────────── */}
      <div style={{display:"flex",gap:5,overflowX:"auto",paddingBottom:4,marginBottom:16,
        scrollbarWidth:"none",WebkitScrollbarWidth:"none"}}>
        {cats.map(c => {
          const color = c === "all" ? T.accent : CAT_COLORS[c];
          const on    = catFilter === c;
          return (
            <button key={c} onClick={()=>setCat(c)} style={{
              flexShrink:0,
              background: on ? color+"22" : T.surface,
              border: `1px solid ${on ? color : T.border}`,
              borderRadius: 99, color: on ? color : T.muted,
              fontFamily:"'Barlow Condensed',sans-serif",
              fontWeight:700, fontSize:".72rem",
              textTransform:"uppercase", letterSpacing:".08em",
              padding:"5px 12px", cursor:"pointer", transition:"all .18s",
            }}>
              {c === "all" ? "Todos" : CAT_LABELS[c]}
            </button>
          );
        })}
      </div>

      {/* ── Unlocked ────────────────────────────────────────────────────── */}
      {unlocked.length > 0 && (
        <>
          <div className="sttl">Desbloqueados · {unlocked.length}</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:16}}>
            {unlocked.map(l => (
              <AchievementCard key={l.id} logro={l} unlocked/>
            ))}
          </div>
        </>
      )}

      {/* ── Locked ──────────────────────────────────────────────────────── */}
      {locked.length > 0 && (
        <>
          <div className="sttl">Por desbloquear · {locked.length}</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:16}}>
            {locked.map(l => (
              <AchievementCard key={l.id} logro={l} unlocked={false}/>
            ))}
          </div>
        </>
      )}

      <div style={{height:12}}/>
    </div>
  );
}

function AchievementCard({ logro, unlocked }) {
  const color = CAT_COLORS[logro.cat] ?? T.accent;
  return (
    <div style={{
      background: unlocked ? T.card : T.surface,
      border: `1.5px solid ${unlocked ? color+"55" : T.border}`,
      borderRadius: 13, padding: "14px 13px",
      position: "relative", overflow: "hidden",
      transition: "transform .15s, border-color .2s",
    }}>
      {/* Glow on unlocked */}
      {unlocked && (
        <div style={{
          position:"absolute", inset:0,
          background:`radial-gradient(ellipse at top left, ${color}18 0%, transparent 70%)`,
          pointerEvents:"none",
        }}/>
      )}

      {/* Icon */}
      <div style={{
        fontSize:"1.8rem", marginBottom:8, lineHeight:1,
        filter: unlocked ? "none" : "grayscale(1) opacity(.3)",
      }}>{logro.icon}</div>

      {/* Title */}
      <p style={{
        fontFamily:"'Barlow Condensed',sans-serif", fontWeight:800,
        fontSize:".9rem", textTransform:"uppercase", letterSpacing:".04em",
        color: unlocked ? T.text : T.muted, lineHeight:1.1, marginBottom:4,
      }}>{logro.nombre}</p>

      {/* Desc */}
      <p style={{fontSize:".65rem",color:T.muted,lineHeight:1.35,marginBottom:unlocked?0:10}}>
        {logro.desc}
      </p>

      {/* Progress bar for locked */}
      {!unlocked && (
        <div>
          <div style={{
            display:"flex",justifyContent:"space-between",alignItems:"center",
            marginBottom:5,
          }}>
            <span style={{fontSize:".6rem",color:T.muted,fontWeight:600,textTransform:"uppercase",letterSpacing:".08em"}}>
              {logro.cat === "volumen"
                ? `${fmtKg(logro.progreso)} / ${fmtKg(logro.meta)}`
                : `${Math.round(logro.progreso)} / ${logro.meta}`}
            </span>
            <span style={{fontSize:".65rem",fontFamily:"'Barlow Condensed',sans-serif",
              fontWeight:700,color:color}}>{logro.pct}%</span>
          </div>
          <div style={{height:4,background:T.border,borderRadius:99,overflow:"hidden"}}>
            <div style={{
              height:"100%",borderRadius:99,background:color,
              width:`${logro.pct}%`,opacity:0.7,
              transition:"width .8s cubic-bezier(.4,0,.2,1)",
            }}/>
          </div>
        </div>
      )}

      {/* Unlocked checkmark */}
      {unlocked && (
        <div style={{
          position:"absolute",top:9,right:9,
          width:18,height:18,borderRadius:"50%",
          background:color,display:"flex",alignItems:"center",
          justifyContent:"center",fontSize:".6rem",color:"#000",fontWeight:900,
        }}>✓</div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
//  PROFILE
// ════════════════════════════════════════════════════════════════════════════

function ProfilePage({ user, onUpdate, onLogout, showToast }) {
  const [f, setF]       = useState({nombre:user?.nombre??"",objetivo_fisico:user?.objetivo_fisico??"volumen",nivel_experiencia:user?.nivel_experiencia??"principiante"});
  const [saving, setS]  = useState(false);

  const save = async()=>{
    setS(true);
    try{ const u=await api.patch("/usuarios/me",f); onUpdate(u); showToast("✓ Perfil actualizado"); }
    catch(e){ showToast(e.message,true); }
    finally{ setS(false); }
  };

  return(
    <div className="pg">
      <div className="prof-hero">
        <div className="prof-av">{initials(user?.nombre)}</div>
        <p className="prof-name">{user?.nombre}</p>
        <p className="prof-email">{user?.email}</p>
      </div>
      <p className="sttl">Editar perfil</p>
      <div className="fgroup">
        <div className="frow">
          <span className="flbl">Nombre</span>
          <input className="finp" value={f.nombre} onChange={e=>setF(p=>({...p,nombre:e.target.value}))}/>
        </div>
        <div className="frow">
          <span className="flbl">Objetivo</span>
          <select className="fsel" value={f.objetivo_fisico} onChange={e=>setF(p=>({...p,objetivo_fisico:e.target.value}))}>
            <option value="volumen">📈 Volumen</option>
            <option value="definicion">✂️ Definición</option>
            <option value="mantenimiento">⚖️ Mantenimiento</option>
          </select>
        </div>
        <div className="frow">
          <span className="flbl">Nivel</span>
          <select className="fsel" value={f.nivel_experiencia} onChange={e=>setF(p=>({...p,nivel_experiencia:e.target.value}))}>
            <option value="principiante">Principiante</option>
            <option value="intermedio">Intermedio</option>
            <option value="avanzado">Avanzado</option>
          </select>
        </div>
        <div className="frow">
          <span className="flbl">Email</span>
          <span className="fval" style={{color:T.muted}}>{user?.email}</span>
        </div>
      </div>
      <button className="save-btn" onClick={save} disabled={saving}>{saving?"Guardando...":"✓ Guardar Cambios"}</button>

      {/* PWA Install */}
      {window.matchMedia && !window.matchMedia("(display-mode: standalone)").matches && (
        <button onClick={()=>window.dispatchEvent(new Event("pwa-install-request"))}
          style={{width:"100%",background:"none",border:`1px solid ${T.accent}44`,
            borderRadius:12,padding:"13px",fontFamily:"'Barlow Condensed',sans-serif",
            fontSize:".9rem",fontWeight:700,textTransform:"uppercase",letterSpacing:".1em",
            cursor:"pointer",marginTop:8,color:T.accent,transition:"border-color .18s,background .18s",
            display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
          ⚡ Instalar como App
        </button>
      )}

      <button className="logout-btn" onClick={onLogout}>Cerrar sesión</button>
      <div style={{height:10}}/>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
//  ROOT APP
// ════════════════════════════════════════════════════════════════════════════

export default function App() {
  const [user, setUser]   = useState(null);
  const [auth, setAuth]   = useState("login");
  const [checking, setChk]= useState(true);
  const [nav, setNav]     = useState("home");
  const [session, setSes] = useState(null);
  const [toast, setToast] = useState({msg:"",err:false,on:false});
  const [showInstall, setShowInstall] = useState(false);
  const { canInstall, install } = usePWAInstall();

  // Inject CSS
  useEffect(()=>{
    const s=document.createElement("style");
    s.textContent=CSS;
    document.head.appendChild(s);
    return()=>document.head.removeChild(s);
  },[]);

  // Verify token on mount
  useEffect(()=>{
    const t=TokenStore.get();
    if(!t){setChk(false);return;}
    api.get("/auth/me").then(setUser).catch(()=>TokenStore.remove()).finally(()=>setChk(false));
  },[]);

  const showToast=(msg,err=false)=>{
    setToast({msg,err,on:true});
    setTimeout(()=>setToast(p=>({...p,on:false})),2600);
  };

  const handleAuth=(u,screen)=>{
    if(!u){setAuth(screen);return;}
    setUser(u);setNav("home");
    // Show install prompt 3s after login if available
    setTimeout(()=>setShowInstall(true), 3000);
  };
  const handleFinishWorkout = async () => {
    setSes(null);
    setNav("progress");
    // Check for new achievements after workout
    try {
      const d = await api.get("/logros");
      const newOnes = d.logros.filter(l => l.desbloqueado);
      if (newOnes.length > 0) {
        // Find if there's a brand new one (compare with previous count in localStorage)
        const prevCount = parseInt(localStorage.getItem("ironlog_logros") ?? "0");
        if (d.desbloqueados > prevCount) {
          const newest = newOnes[newOnes.length - 1];
          showToast(`🏆 ¡Logro desbloqueado! ${newest.icon} ${newest.nombre}`);
          localStorage.setItem("ironlog_logros", String(d.desbloqueados));
        }
      }
    } catch {}
  };

  const handleLogout = () => { TokenStore.remove(); setUser(null); setNav("home"); setAuth("login"); };
    <div style={{display:"flex",alignItems:"center",justifyContent:"center",minHeight:"100vh",background:T.bg}}>
      <Loader/>
    </div>
  ;

  if(!user) return(
    <div style={{background:T.bg,minHeight:"100vh"}}>
      <div className={`toast${toast.on?" on":""}${toast.err?" err":""}`}>{toast.msg}</div>
      {auth==="login"
        ? <LoginScreen onAuth={handleAuth}/>
        : <RegisterScreen onAuth={handleAuth} showToast={showToast}/>}
    </div>
  );

  return(
    <div className="app">
      <div className={`toast${toast.on?" on":""}${toast.err?" err":""}`}>{toast.msg}</div>

      {canInstall && showInstall && (
        <InstallBanner
          onInstall={()=>{ install(); setShowInstall(false); }}
          onDismiss={()=>setShowInstall(false)}
        />
      )}

      {nav==="session"
        ? <>
            <TopBar user={user} onProfile={()=>setNav("profile")} onBack={()=>{setSes(null);setNav("home");}}/>
            <WorkoutSession grupo={session} onFinish={handleFinishWorkout} showToast={showToast}/>
          </>
        : <>
            <TopBar user={user} onProfile={()=>setNav("profile")}/>
            {nav==="home"     && <Dashboard user={user} onStartWorkout={g=>{setSes(g);setNav("session");}}/>}
            {nav==="progress" && <ProgressPage showToast={showToast}/>}
            {nav==="logros"   && <AchievementsPage/>}
            {nav==="profile"  && <ProfilePage user={user} onUpdate={setUser} onLogout={handleLogout} showToast={showToast}/>}
            <BottomNav active={nav} onChange={setNav}/>
          </>
      }
    </div>
  );
}