import React, { useState, useEffect, useMemo } from "react";
import { Search, Plus, X, FileText, Calendar, Gavel, User, ChevronRight, Clock, CheckCircle2, PauseCircle, Trash2, ArrowLeft } from "lucide-react";
import { loadCases, saveCases } from "./firebase.js";

const STATUS_STYLES = {
  Pending: { color: "#7A2E2E", bg: "#F3E7E5", icon: Clock },
  Disposed: { color: "#2F5D3A", bg: "#E6EEE7", icon: CheckCircle2 },
  Stayed: { color: "#8A6A1E", bg: "#F5EEDD", icon: PauseCircle },
};

const COURTS = [
  "Delhi High Court",
  "Bombay High Court",
  "District Court, Saket",
  "District Court, Tis Hazari",
  "City Civil Court, Bengaluru",
  "Supreme Court of India",
];

const SEED = [
  {
    id: "c1",
    cnr: "DLND010012342024",
    caseNumber: "CS/1123/2024",
    petitioner: "Rakesh Malhotra",
    respondent: "Sunview Constructions Pvt. Ltd.",
    court: "District Court, Saket",
    judge: "Hon'ble Ms. A. Sharma",
    caseType: "Civil Suit",
    status: "Pending",
    filingDate: "2024-03-11",
    nextHearing: todayPlus(2),
    client: "Rakesh Malhotra",
    orders: [
      { date: "2024-03-11", text: "Case filed. Notice issued to respondent." },
      { date: "2024-05-02", text: "Respondent filed written statement." },
      { date: todayPlus(-14), text: "Arguments on interim application heard. Reserved for orders." },
    ],
  },
  {
    id: "c2",
    cnr: "DLHC010098762023",
    caseNumber: "WP(C)/9821/2023",
    petitioner: "Meera Enterprises",
    respondent: "Union of India & Ors.",
    court: "Delhi High Court",
    judge: "Hon'ble Mr. Justice K. Iyer",
    caseType: "Writ Petition",
    status: "Pending",
    filingDate: "2023-09-04",
    nextHearing: todayPlus(0),
    client: "Meera Enterprises",
    orders: [
      { date: "2023-09-04", text: "Petition admitted." },
      { date: todayPlus(-30), text: "Counter affidavit filed by respondents." },
    ],
  },
  {
    id: "c3",
    cnr: "MHBC020045672022",
    caseNumber: "COMM/442/2022",
    petitioner: "Sunview Constructions Pvt. Ltd.",
    respondent: "Anika Textiles Ltd.",
    court: "Bombay High Court",
    judge: "Hon'ble Ms. Justice R. Deshpande",
    caseType: "Commercial Suit",
    status: "Stayed",
    filingDate: "2022-06-19",
    nextHearing: todayPlus(21),
    client: "Anika Textiles Ltd.",
    orders: [
      { date: "2022-06-19", text: "Suit filed for recovery of dues." },
      { date: todayPlus(-90), text: "Proceedings stayed pending arbitration reference." },
    ],
  },
  {
    id: "c4",
    cnr: "KABC030011232021",
    caseNumber: "OS/778/2021",
    petitioner: "State Bank Trust",
    respondent: "Rakesh Malhotra",
    court: "City Civil Court, Bengaluru",
    judge: "Hon'ble Mr. V. Rao",
    caseType: "Original Suit",
    status: "Disposed",
    filingDate: "2021-01-15",
    nextHearing: null,
    client: "Rakesh Malhotra",
    orders: [
      { date: "2021-01-15", text: "Suit filed." },
      { date: todayPlus(-200), text: "Judgment pronounced in favour of plaintiff." },
    ],
  },
];

function todayPlus(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function fmtDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function daysUntil(iso) {
  if (!iso) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(iso + "T00:00:00");
  return Math.round((target - today) / 86400000);
}

function HearingBadge({ iso }) {
  const d = daysUntil(iso);
  if (d === null) return <span style={{ color: "#8A8578" }}>No hearing listed</span>;
  if (d < 0) return <span style={{ color: "#7A2E2E", fontWeight: 600 }}>Overdue · {fmtDate(iso)}</span>;
  if (d === 0) return <span style={{ color: "#7A2E2E", fontWeight: 700 }}>Today · {fmtDate(iso)}</span>;
  if (d === 1) return <span style={{ color: "#8A6A1E", fontWeight: 600 }}>Tomorrow · {fmtDate(iso)}</span>;
  if (d <= 7) return <span style={{ color: "#8A6A1E" }}>In {d} days · {fmtDate(iso)}</span>;
  return <span style={{ color: "#5B5646" }}>{fmtDate(iso)}</span>;
}

function StatusTag({ status }) {
  const s = STATUS_STYLES[status] || STATUS_STYLES.Pending;
  const Icon = s.icon;
  return (
    <span
      style={{ color: s.color, background: s.bg }}
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium"
    >
      <Icon size={12} strokeWidth={2.5} />
      {status}
    </span>
  );
}

function SealMark() {
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
      <circle cx="17" cy="17" r="15.5" stroke="#B8860B" strokeWidth="1.4" />
      <circle cx="17" cy="17" r="11.5" stroke="#B8860B" strokeWidth="0.8" />
      <path d="M17 8 L19 14 L25 14 L20 18 L22 24 L17 20 L12 24 L14 18 L9 14 L15 14 Z" fill="#B8860B" opacity="0.85" />
    </svg>
  );
}

const emptyForm = {
  cnr: "",
  caseNumber: "",
  petitioner: "",
  respondent: "",
  court: COURTS[0],
  judge: "",
  caseType: "",
  status: "Pending",
  filingDate: new Date().toISOString().slice(0, 10),
  nextHearing: "",
  client: "",
};

const OFFICE_PASSCODE = "court1"; // change this to whatever your office wants to use

function PasscodeGate({ onUnlock }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);
  const fontStack = { display: "'Source Serif 4', 'Georgia', serif", body: "'IBM Plex Sans', 'Inter', system-ui, sans-serif" };
  function submit() {
    if (value.trim().toLowerCase() === OFFICE_PASSCODE.toLowerCase()) {
      onUnlock();
    } else {
      setError(true);
    }
  }
  return (
    <div style={{ background: "#F6F3EC", minHeight: "100vh", fontFamily: fontStack.body, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Source+Serif+4:wght@500;600;700&family=IBM+Plex+Sans:wght@400;500;600&display=swap');`}</style>
      <div style={{ background: "#fff", border: "1px solid #E4DECD", borderRadius: 4, padding: 28, maxWidth: 340, width: "100%" }}>
        <div style={{ textAlign: "center", marginBottom: 16 }}>
          <div style={{ fontFamily: fontStack.display, fontWeight: 700, fontSize: 22, color: "#1B2A4A" }}>COURT</div>
          <div style={{ fontSize: 12, color: "#8A8578" }}>Office access only</div>
        </div>
        <div>
          <input
            type="password"
            value={value}
            onChange={(e) => { setValue(e.target.value); setError(false); }}
            onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
            placeholder="Enter office passcode"
            style={{ border: error ? "1px solid #7A2E2E" : "1px solid #E4DECD", background: "#fff", width: "100%" }}
            className="px-3 py-2 rounded text-sm outline-none mb-2"
            autoFocus
          />
          {error && <div style={{ color: "#7A2E2E", fontSize: 12, marginBottom: 8 }}>Incorrect passcode. Try again.</div>}
          <button type="button" onClick={submit} style={{ background: "#1B2A4A", color: "#fff", width: "100%" }} className="px-4 py-2 rounded text-sm font-semibold mt-2">
            Enter
          </button>
        </div>
      </div>
    </div>
  );
}

function PeshiApp() {
  const [cases, setCases] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState("dashboard"); // dashboard | causelist | all | detail | add
  const [activeId, setActiveId] = useState(null);
  const [activeClient, setActiveClient] = useState(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [form, setForm] = useState(emptyForm);
  const [orderNote, setOrderNote] = useState("");
  const [saveState, setSaveState] = useState("idle");

  useEffect(() => {
    (async () => {
      try {
        const value = await loadCases();
        if (value) {
          setCases(JSON.parse(value));
        } else {
          setCases(SEED);
        }
      } catch (e) {
        setCases(SEED);
      }
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    setSaveState("saving");
    const t = setTimeout(async () => {
      try {
        await saveCases(JSON.stringify(cases));
        setSaveState("saved");
      } catch (e) {
        setSaveState("error");
      }
    }, 300);
    return () => clearTimeout(t);
  }, [cases, loaded]);

  const active = useMemo(() => cases.find((c) => c.id === activeId) || null, [cases, activeId]);

  const filtered = useMemo(() => {
    let list = [...cases];
    if (statusFilter !== "All") list = list.filter((c) => c.status === statusFilter);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (c) =>
          c.cnr.toLowerCase().includes(q) ||
          c.caseNumber.toLowerCase().includes(q) ||
          c.petitioner.toLowerCase().includes(q) ||
          c.respondent.toLowerCase().includes(q) ||
          c.client.toLowerCase().includes(q) ||
          c.court.toLowerCase().includes(q)
      );
    }
    return list.sort((a, b) => {
      if (!a.nextHearing) return 1;
      if (!b.nextHearing) return -1;
      return new Date(a.nextHearing) - new Date(b.nextHearing);
    });
  }, [cases, query, statusFilter]);

  const upcoming = useMemo(
    () =>
      cases
        .filter((c) => c.nextHearing && c.status !== "Disposed")
        .sort((a, b) => new Date(a.nextHearing) - new Date(b.nextHearing)),
    [cases]
  );

  const causeListToday = useMemo(() => {
    const t = todayPlus(0);
    return cases.filter((c) => c.nextHearing === t);
  }, [cases]);

  const causeListWeek = useMemo(
    () => upcoming.filter((c) => { const d = daysUntil(c.nextHearing); return d > 0 && d <= 7; }),
    [upcoming]
  );

  const stats = useMemo(() => {
    const pending = cases.filter((c) => c.status === "Pending").length;
    const disposed = cases.filter((c) => c.status === "Disposed").length;
    const stayed = cases.filter((c) => c.status === "Stayed").length;
    return { total: cases.length, pending, disposed, stayed };
  }, [cases]);

  const clientGroups = useMemo(() => {
    const map = {};
    cases.forEach((c) => {
      const key = (c.client || "Unassigned").trim() || "Unassigned";
      if (!map[key]) map[key] = [];
      map[key].push(c);
    });
    return Object.entries(map)
      .map(([client, list]) => ({
        client,
        cases: list,
        pending: list.filter((c) => c.status === "Pending").length,
        nextHearing: list
          .filter((c) => c.nextHearing && c.status !== "Disposed")
          .sort((a, b) => new Date(a.nextHearing) - new Date(b.nextHearing))[0]?.nextHearing || null,
      }))
      .sort((a, b) => a.client.localeCompare(b.client));
  }, [cases]);

  function openAdd() {
    setForm(emptyForm);
    setView("add");
  }

  function saveNewCase(e) {
    e.preventDefault();
    if (!form.caseNumber || !form.petitioner || !form.respondent) return;
    const newCase = {
      ...form,
      id: "c" + Date.now(),
      orders: [{ date: new Date().toISOString().slice(0, 10), text: "Case added to tracker." }],
    };
    setCases((prev) => [newCase, ...prev]);
    setView("detail");
    setActiveId(newCase.id);
  }

  function addOrder() {
    if (!orderNote.trim() || !active) return;
    setCases((prev) =>
      prev.map((c) =>
        c.id === active.id
          ? { ...c, orders: [...c.orders, { date: new Date().toISOString().slice(0, 10), text: orderNote.trim() }] }
          : c
      )
    );
    setOrderNote("");
  }

  function updateActive(field, value) {
    setCases((prev) => prev.map((c) => (c.id === active.id ? { ...c, [field]: value } : c)));
  }

  function deleteCase(id) {
    setCases((prev) => prev.filter((c) => c.id !== id));
    setView("all");
    setActiveId(null);
  }

  const fontStack = {
    display: "'Source Serif 4', 'Georgia', serif",
    body: "'IBM Plex Sans', 'Inter', system-ui, sans-serif",
  };

  const NAV = [
    { key: "dashboard", label: "Dashboard" },
    { key: "causelist", label: "Cause List" },
    { key: "calendar", label: "Calendar" },
    { key: "all", label: "All Cases" },
    { key: "clients", label: "Clients" },
  ];

  return (
    <div
      style={{ background: "#F6F3EC", minHeight: "100vh", fontFamily: fontStack.body, color: "#2B2B28" }}
      className="w-full"
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Source+Serif+4:wght@500;600;700&family=IBM+Plex+Sans:wght@400;500;600&display=swap');
        * { box-sizing: border-box; }
        input, select, textarea { font-family: inherit; }
        ::placeholder { color: #A69F8C; }
      `}</style>

      {/* Header */}
      <div style={{ background: "#1B2A4A", borderBottom: "3px solid #B8860B" }} className="px-4 sm:px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <SealMark />
            <div>
              <div style={{ fontFamily: fontStack.display, fontWeight: 700, fontSize: 22, color: "#FFFFFF", letterSpacing: 0.2, textShadow: "0 1px 3px rgba(0,0,0,0.45)" }}>
                COURT
              </div>
              <div style={{ fontSize: 11, color: "#B9C2D6" }}>Case tracker for advocates</div>
            </div>
          </div>
          <button
            onClick={openAdd}
            style={{ background: "#B8860B", color: "#1B2A4A" }}
            className="flex items-center gap-1.5 px-3 py-2 rounded font-semibold text-sm hover:opacity-90 transition"
          >
            <Plus size={16} strokeWidth={2.5} /> Add Case
          </button>
        </div>
        {/* folder-tab nav */}
        <div className="max-w-5xl mx-auto flex gap-1 mt-4">
          {NAV.map((n) => {
            const isActive = view === n.key || (n.key === "all" && view === "detail") || (n.key === "clients" && view === "clientDetail");
            return (
              <button
                key={n.key}
                onClick={() => { setView(n.key); setActiveId(null); }}
                style={{
                  background: isActive ? "#F6F3EC" : "transparent",
                  color: isActive ? "#1B2A4A" : "#D8DCE8",
                  borderTopLeftRadius: 6,
                  borderTopRightRadius: 6,
                  fontWeight: isActive ? 600 : 500,
                }}
                className="px-4 py-2 text-sm transition"
              >
                {n.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
        {view === "dashboard" && (
          <Dashboard
            stats={stats}
            upcoming={upcoming}
            todayHearings={causeListToday}
            onOpen={(id) => { setActiveId(id); setView("detail"); }}
            fontStack={fontStack}
          />
        )}

        {view === "causelist" && (
          <CauseList
            today={causeListToday}
            week={causeListWeek}
            onOpen={(id) => { setActiveId(id); setView("detail"); }}
            fontStack={fontStack}
          />
        )}

        {view === "calendar" && (
          <CalendarView
            cases={cases}
            onOpen={(id) => { setActiveId(id); setView("detail"); }}
            fontStack={fontStack}
          />
        )}

        {view === "all" && (
          <AllCases
            cases={filtered}
            query={query}
            setQuery={setQuery}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            onOpen={(id) => { setActiveId(id); setView("detail"); }}
            fontStack={fontStack}
          />
        )}

        {view === "detail" && active && (
          <CaseDetail
            c={active}
            onBack={() => setView("all")}
            onDelete={deleteCase}
            onUpdate={updateActive}
            orderNote={orderNote}
            setOrderNote={setOrderNote}
            addOrder={addOrder}
            fontStack={fontStack}
          />
        )}

        {view === "clients" && (
          <ClientsList
            groups={clientGroups}
            onOpen={(client) => { setActiveClient(client); setView("clientDetail"); }}
            fontStack={fontStack}
          />
        )}

        {view === "clientDetail" && (
          <ClientDetail
            client={activeClient}
            cases={cases.filter((c) => ((c.client || "Unassigned").trim() || "Unassigned") === activeClient)}
            allCases={cases}
            onBack={() => setView("clients")}
            onOpenCase={(id) => { setActiveId(id); setView("detail"); }}
            fontStack={fontStack}
          />
        )}

        {view === "add" && (
          <AddCaseForm form={form} setForm={setForm} onSave={saveNewCase} onCancel={() => setView("all")} fontStack={fontStack} />
        )}
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-6 text-xs" style={{ color: "#A69F8C" }}>
        {saveState === "saving" && "Saving…"}
        {saveState === "saved" && "All changes saved · shared with your office"}
        {saveState === "error" && "Could not save — changes may be lost"}
      </div>
    </div>
  );
}

export default function Peshi() {
  const [unlocked, setUnlocked] = useState(false);
  if (!unlocked) return <PasscodeGate onUnlock={() => setUnlocked(true)} />;
  return <PeshiApp />;
}

function Card({ children, style }) {
  return (
    <div style={{ background: "#FFFFFF", border: "1px solid #E4DECD", borderRadius: 4, ...style }}>{children}</div>
  );
}

function Dashboard({ stats, upcoming, todayHearings, onOpen, fontStack }) {
  const nextFive = upcoming.slice(0, 5);
  return (
    <div className="space-y-6">
      <div>
        <h1 style={{ fontFamily: fontStack.display, fontSize: 26, fontWeight: 700, color: "#1B2A4A" }}>
          Good day, Counsel.
        </h1>
        <p style={{ color: "#5B5646", fontSize: 14 }}>Here is where your docket stands today.</p>
      </div>

      {todayHearings && todayHearings.length > 0 && (
        <div
          style={{ background: "#F3E7E5", border: "1px solid #D9B9B6", borderRadius: 4, padding: 14 }}
          className="flex items-start gap-3"
        >
          <Clock size={18} color="#7A2E2E" style={{ marginTop: 2, flexShrink: 0 }} />
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, color: "#7A2E2E" }}>
              {todayHearings.length} {todayHearings.length === 1 ? "hearing" : "hearings"} today
            </div>
            <div className="mt-1 space-y-1">
              {todayHearings.map((c) => (
                <div
                  key={c.id}
                  onClick={() => onOpen(c.id)}
                  style={{ fontSize: 13, color: "#5B3030", cursor: "pointer" }}
                  className="hover:underline"
                >
                  {c.petitioner} vs {c.respondent} — {c.court}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatBlock label="Total cases" value={stats.total} />
        <StatBlock label="Pending" value={stats.pending} color="#7A2E2E" />
        <StatBlock label="Stayed" value={stats.stayed} color="#8A6A1E" />
        <StatBlock label="Disposed" value={stats.disposed} color="#2F5D3A" />
      </div>

      <div>
        <div className="flex items-center gap-2 mb-2">
          <Calendar size={16} color="#1B2A4A" />
          <h2 style={{ fontFamily: fontStack.display, fontWeight: 600, fontSize: 17, color: "#1B2A4A" }}>
            Upcoming hearings
          </h2>
        </div>
        <Card>
          {nextFive.length === 0 && <div className="p-4 text-sm" style={{ color: "#8A8578" }}>No hearings scheduled.</div>}
          {nextFive.map((c, i) => (
            <div
              key={c.id}
              onClick={() => onOpen(c.id)}
              style={{ borderTop: i === 0 ? "none" : "1px solid #EEE9DC", cursor: "pointer" }}
              className="p-3.5 flex items-center justify-between hover:bg-[#FAF8F2] transition"
            >
              <div className="min-w-0">
                <div style={{ fontWeight: 600, fontSize: 14 }} className="truncate">
                  {c.petitioner} vs {c.respondent}
                </div>
                <div style={{ fontSize: 12, color: "#8A8578" }}>{c.court} · {c.caseNumber}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-3">
                <div style={{ fontSize: 12 }}><HearingBadge iso={c.nextHearing} /></div>
                <ChevronRight size={16} color="#B8AF98" />
              </div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

function StatBlock({ label, value, color = "#1B2A4A" }) {
  return (
    <Card style={{ padding: 14 }}>
      <div style={{ fontSize: 26, fontWeight: 700, color, fontFamily: "'Source Serif 4', serif" }}>{value}</div>
      <div style={{ fontSize: 12, color: "#8A8578" }}>{label}</div>
    </Card>
  );
}

function CalendarView({ cases, onOpen, fontStack }) {
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d;
  });
  const [selectedDate, setSelectedDate] = useState(null);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const monthLabel = cursor.toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  const hearingsByDate = useMemo(() => {
    const map = {};
    cases.forEach((c) => {
      if (!c.nextHearing) return;
      if (!map[c.nextHearing]) map[c.nextHearing] = [];
      map[c.nextHearing].push(c);
    });
    return map;
  }, [cases]);

  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  function isoFor(day) {
    return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  const todayIso = todayPlus(0);
  const selectedCases = selectedDate ? hearingsByDate[selectedDate] || [] : [];

  return (
    <div className="space-y-4">
      <div>
        <h1 style={{ fontFamily: fontStack.display, fontSize: 24, fontWeight: 700, color: "#1B2A4A" }}>Calendar</h1>
        <p style={{ color: "#5B5646", fontSize: 14 }}>Tap a date to see what's listed.</p>
      </div>

      <Card style={{ padding: 16 }}>
        <div className="flex items-center justify-between mb-3">
          <button
            onClick={() => setCursor(new Date(year, month - 1, 1))}
            style={{ color: "#1B2A4A" }}
            className="px-2 py-1 text-sm font-medium"
          >
            ‹ Prev
          </button>
          <div style={{ fontWeight: 600, fontSize: 15, color: "#1B2A4A" }}>{monthLabel}</div>
          <button
            onClick={() => setCursor(new Date(year, month + 1, 1))}
            style={{ color: "#1B2A4A" }}
            className="px-2 py-1 text-sm font-medium"
          >
            Next ›
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center mb-1">
          {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
            <div key={i} style={{ fontSize: 11, color: "#8A8578", fontWeight: 600 }}>{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, i) => {
            if (day === null) return <div key={i} />;
            const iso = isoFor(day);
            const count = (hearingsByDate[iso] || []).length;
            const isToday = iso === todayIso;
            const isSelected = iso === selectedDate;
            return (
              <button
                key={i}
                onClick={() => setSelectedDate(count > 0 ? iso : null)}
                style={{
                  aspectRatio: "1",
                  borderRadius: 4,
                  border: isToday ? "1.5px solid #B8860B" : "1px solid transparent",
                  background: isSelected ? "#1B2A4A" : count > 0 ? "#F3E7E5" : "transparent",
                  color: isSelected ? "#fff" : count > 0 ? "#7A2E2E" : "#2B2B28",
                  fontSize: 13,
                  fontWeight: count > 0 ? 700 : 400,
                  cursor: count > 0 ? "pointer" : "default",
                  position: "relative",
                }}
                className="flex items-center justify-center"
              >
                {day}
                {count > 0 && (
                  <span
                    style={{
                      position: "absolute",
                      bottom: 2,
                      right: 3,
                      fontSize: 8,
                      background: isSelected ? "#B8860B" : "#7A2E2E",
                      color: "#fff",
                      borderRadius: 6,
                      minWidth: 10,
                      padding: "0 2px",
                      lineHeight: "10px",
                    }}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </Card>

      {selectedDate && (
        <div>
          <h2 style={{ fontWeight: 600, fontSize: 14, color: "#1B2A4A", marginBottom: 8 }}>
            {fmtDate(selectedDate)}
          </h2>
          <Card>
            {selectedCases.map((c, i) => (
              <div
                key={c.id}
                onClick={() => onOpen(c.id)}
                style={{ borderTop: i === 0 ? "none" : "1px solid #EEE9DC", cursor: "pointer" }}
                className="p-3.5 flex items-center justify-between hover:bg-[#FAF8F2] transition"
              >
                <div className="min-w-0">
                  <div style={{ fontWeight: 600, fontSize: 14 }} className="truncate">{c.petitioner} vs {c.respondent}</div>
                  <div style={{ fontSize: 12, color: "#8A8578" }}>{c.court} · Before {c.judge}</div>
                </div>
                <StatusTag status={c.status} />
              </div>
            ))}
          </Card>
        </div>
      )}
    </div>
  );
}

function CauseList({ today, week, onOpen, fontStack }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 style={{ fontFamily: fontStack.display, fontSize: 24, fontWeight: 700, color: "#1B2A4A" }}>Cause List</h1>
        <p style={{ color: "#5B5646", fontSize: 14 }}>Matters listed today and in the coming week.</p>
      </div>

      <ListSection title={`Today · ${fmtDate(todayPlus(0))}`} items={today} onOpen={onOpen} emptyText="Nothing listed for today." />
      <ListSection title="Next 7 days" items={week} onOpen={onOpen} emptyText="No hearings in the coming week." />
    </div>
  );
}

function ListSection({ title, items, onOpen, emptyText }) {
  return (
    <div>
      <h2 style={{ fontWeight: 600, fontSize: 14, color: "#1B2A4A", marginBottom: 8 }}>{title}</h2>
      <Card>
        {items.length === 0 && <div className="p-4 text-sm" style={{ color: "#8A8578" }}>{emptyText}</div>}
        {items.map((c, i) => (
          <div
            key={c.id}
            onClick={() => onOpen(c.id)}
            style={{ borderTop: i === 0 ? "none" : "1px solid #EEE9DC", cursor: "pointer" }}
            className="p-3.5 flex items-center justify-between hover:bg-[#FAF8F2] transition"
          >
            <div className="min-w-0">
              <div style={{ fontWeight: 600, fontSize: 14 }} className="truncate">{c.petitioner} vs {c.respondent}</div>
              <div style={{ fontSize: 12, color: "#8A8578" }}>{c.court} · Before {c.judge}</div>
            </div>
            <StatusTag status={c.status} />
          </div>
        ))}
      </Card>
    </div>
  );
}

function AllCases({ cases, query, setQuery, statusFilter, setStatusFilter, onOpen, fontStack }) {
  return (
    <div className="space-y-4">
      <h1 style={{ fontFamily: fontStack.display, fontSize: 24, fontWeight: 700, color: "#1B2A4A" }}>All Cases</h1>

      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search size={15} style={{ position: "absolute", left: 10, top: 11 }} color="#A69F8C" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by CNR, case number, party, or client"
            style={{ border: "1px solid #E4DECD", background: "#fff" }}
            className="w-full pl-8 pr-3 py-2 rounded text-sm outline-none focus:ring-1"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ border: "1px solid #E4DECD", background: "#fff" }}
          className="px-3 py-2 rounded text-sm outline-none"
        >
          {["All", "Pending", "Stayed", "Disposed"].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <Card>
        {cases.length === 0 && <div className="p-4 text-sm" style={{ color: "#8A8578" }}>No matching cases.</div>}
        {cases.map((c, i) => (
          <div
            key={c.id}
            onClick={() => onOpen(c.id)}
            style={{ borderTop: i === 0 ? "none" : "1px solid #EEE9DC", cursor: "pointer" }}
            className="p-3.5 hover:bg-[#FAF8F2] transition"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div style={{ fontWeight: 600, fontSize: 14 }} className="truncate">{c.petitioner} vs {c.respondent}</div>
                <div style={{ fontSize: 12, color: "#8A8578" }}>{c.caseNumber} · {c.court}</div>
              </div>
              <div className="text-right shrink-0">
                <StatusTag status={c.status} />
                <div style={{ fontSize: 11, marginTop: 4 }}><HearingBadge iso={c.nextHearing} /></div>
              </div>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

function ClientsList({ groups, onOpen, fontStack }) {
  return (
    <div className="space-y-4">
      <div>
        <h1 style={{ fontFamily: fontStack.display, fontSize: 24, fontWeight: 700, color: "#1B2A4A" }}>Clients</h1>
        <p style={{ color: "#5B5646", fontSize: 14 }}>All matters, grouped by client.</p>
      </div>
      <Card>
        {groups.length === 0 && <div className="p-4 text-sm" style={{ color: "#8A8578" }}>No clients yet.</div>}
        {groups.map((g, i) => (
          <div
            key={g.client}
            onClick={() => onOpen(g.client)}
            style={{ borderTop: i === 0 ? "none" : "1px solid #EEE9DC", cursor: "pointer" }}
            className="p-3.5 flex items-center justify-between hover:bg-[#FAF8F2] transition"
          >
            <div className="min-w-0">
              <div style={{ fontWeight: 600, fontSize: 14 }} className="truncate">{g.client}</div>
              <div style={{ fontSize: 12, color: "#8A8578" }}>
                {g.cases.length} {g.cases.length === 1 ? "matter" : "matters"} · {g.pending} pending
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 ml-3">
              <div style={{ fontSize: 12 }}><HearingBadge iso={g.nextHearing} /></div>
              <ChevronRight size={16} color="#B8AF98" />
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

function ClientDetail({ client, cases, onBack, onOpenCase, fontStack }) {
  const sorted = [...cases].sort((a, b) => {
    if (!a.nextHearing) return 1;
    if (!b.nextHearing) return -1;
    return new Date(a.nextHearing) - new Date(b.nextHearing);
  });
  return (
    <div className="space-y-4">
      <button onClick={onBack} style={{ color: "#5B5646" }} className="flex items-center gap-1 text-sm">
        <ArrowLeft size={15} /> Clients
      </button>
      <div className="flex items-center gap-2">
        <User size={18} color="#1B2A4A" />
        <h1 style={{ fontFamily: fontStack.display, fontSize: 22, fontWeight: 700, color: "#1B2A4A" }}>{client}</h1>
      </div>
      <Card>
        {sorted.length === 0 && <div className="p-4 text-sm" style={{ color: "#8A8578" }}>No matters found for this client.</div>}
        {sorted.map((c, i) => (
          <div
            key={c.id}
            onClick={() => onOpenCase(c.id)}
            style={{ borderTop: i === 0 ? "none" : "1px solid #EEE9DC", cursor: "pointer" }}
            className="p-3.5 hover:bg-[#FAF8F2] transition"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div style={{ fontWeight: 600, fontSize: 14 }} className="truncate">{c.petitioner} vs {c.respondent}</div>
                <div style={{ fontSize: 12, color: "#8A8578" }}>{c.caseNumber} · {c.court}</div>
              </div>
              <div className="text-right shrink-0">
                <StatusTag status={c.status} />
                <div style={{ fontSize: 11, marginTop: 4 }}><HearingBadge iso={c.nextHearing} /></div>
              </div>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <div style={{ fontSize: 12, color: "#5B5646", marginBottom: 4, fontWeight: 500 }}>{label}</div>
      {children}
    </label>
  );
}

const inputStyle = { border: "1px solid #E4DECD", background: "#fff", width: "100%" };
const inputClass = "px-3 py-2 rounded text-sm outline-none";

function AddCaseForm({ form, setForm, onSave, onCancel, fontStack }) {
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <button onClick={onCancel} style={{ color: "#5B5646" }} className="flex items-center gap-1 text-sm">
          <ArrowLeft size={15} /> Back
        </button>
      </div>
      <h1 style={{ fontFamily: fontStack.display, fontSize: 24, fontWeight: 700, color: "#1B2A4A" }} className="mb-4">
        Add a Case
      </h1>
      <Card style={{ padding: 20 }}>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="CNR Number"><input style={inputStyle} className={inputClass} value={form.cnr} onChange={set("cnr")} placeholder="e.g. DLND010012342024" /></Field>
          <Field label="Case Number *"><input required style={inputStyle} className={inputClass} value={form.caseNumber} onChange={set("caseNumber")} placeholder="e.g. CS/1123/2024" /></Field>
          <Field label="Petitioner *"><input required style={inputStyle} className={inputClass} value={form.petitioner} onChange={set("petitioner")} /></Field>
          <Field label="Respondent *"><input required style={inputStyle} className={inputClass} value={form.respondent} onChange={set("respondent")} /></Field>
          <Field label="Court">
            <select style={inputStyle} className={inputClass} value={form.court} onChange={set("court")}>
              {COURTS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Judge / Bench"><input style={inputStyle} className={inputClass} value={form.judge} onChange={set("judge")} placeholder="e.g. Hon'ble Ms. A. Sharma" /></Field>
          <Field label="Case Type"><input style={inputStyle} className={inputClass} value={form.caseType} onChange={set("caseType")} placeholder="e.g. Civil Suit, Writ Petition" /></Field>
          <Field label="Client"><input style={inputStyle} className={inputClass} value={form.client} onChange={set("client")} /></Field>
          <Field label="Filing Date"><input type="date" style={inputStyle} className={inputClass} value={form.filingDate} onChange={set("filingDate")} /></Field>
          <Field label="Next Hearing Date"><input type="date" style={inputStyle} className={inputClass} value={form.nextHearing} onChange={set("nextHearing")} /></Field>
          <Field label="Status">
            <select style={inputStyle} className={inputClass} value={form.status} onChange={set("status")}>
              {["Pending", "Stayed", "Disposed"].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <div className="sm:col-span-2 flex justify-end gap-2 mt-2">
            <button type="button" onClick={onCancel} style={{ color: "#5B5646", border: "1px solid #E4DECD" }} className="px-4 py-2 rounded text-sm font-medium">
              Cancel
            </button>
            <button type="button" onClick={onSave} style={{ background: "#1B2A4A", color: "#fff" }} className="px-4 py-2 rounded text-sm font-semibold">
              Save Case
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}

function CaseDetail({ c, onBack, onDelete, onUpdate, orderNote, setOrderNote, addOrder, fontStack }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <button onClick={onBack} style={{ color: "#5B5646" }} className="flex items-center gap-1 text-sm">
          <ArrowLeft size={15} /> All Cases
        </button>
        {!confirmDelete ? (
          <button onClick={() => setConfirmDelete(true)} style={{ color: "#7A2E2E" }} className="flex items-center gap-1 text-xs">
            <Trash2 size={13} /> Remove case
          </button>
        ) : (
          <div className="flex items-center gap-2 text-xs">
            <span style={{ color: "#5B5646" }}>Remove permanently?</span>
            <button onClick={() => onDelete(c.id)} style={{ color: "#7A2E2E", fontWeight: 700 }}>Yes</button>
            <button onClick={() => setConfirmDelete(false)} style={{ color: "#5B5646" }}>No</button>
          </div>
        )}
      </div>

      <Card style={{ padding: 20 }}>
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <div style={{ fontSize: 12, color: "#8A8578" }}>{c.caseNumber} {c.cnr && `· CNR ${c.cnr}`}</div>
            <h1 style={{ fontFamily: fontStack.display, fontSize: 21, fontWeight: 700, color: "#1B2A4A" }}>
              {c.petitioner} vs {c.respondent}
            </h1>
          </div>
          <StatusTag status={c.status} />
        </div>

        <div className="grid sm:grid-cols-2 gap-x-6 gap-y-3 mt-5">
          <Detail icon={Gavel} label="Court" value={c.court} />
          <Detail icon={User} label="Judge / Bench" value={c.judge || "—"} />
          <Detail icon={FileText} label="Case type" value={c.caseType || "—"} />
          <Detail icon={User} label="Client" value={c.client || "—"} />
          <Detail icon={Calendar} label="Filing date" value={fmtDate(c.filingDate)} />
          <div>
            <div style={{ fontSize: 12, color: "#8A8578", display: "flex", alignItems: "center", gap: 5 }}>
              <Calendar size={13} /> Next hearing
            </div>
            <div style={{ fontSize: 14, marginTop: 2 }}><HearingBadge iso={c.nextHearing} /></div>
          </div>
        </div>

        <div className="mt-4 grid sm:grid-cols-2 gap-3">
          <Field label="Update status">
            <select style={inputStyle} className={inputClass} value={c.status} onChange={(e) => onUpdate("status", e.target.value)}>
              {["Pending", "Stayed", "Disposed"].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Update next hearing date">
            <input type="date" style={inputStyle} className={inputClass} value={c.nextHearing || ""} onChange={(e) => onUpdate("nextHearing", e.target.value)} />
          </Field>
        </div>
      </Card>

      <div>
        <h2 style={{ fontFamily: fontStack.display, fontWeight: 600, fontSize: 16, color: "#1B2A4A" }} className="mb-2">
          Order sheet
        </h2>
        <Card style={{ padding: 16 }}>
          <div className="space-y-3 mb-4">
            {[...c.orders].reverse().map((o, i) => (
              <div key={i} style={{ borderLeft: "2px solid #D8CFA9", paddingLeft: 12 }}>
                <div style={{ fontSize: 11, color: "#8A8578" }}>{fmtDate(o.date)}</div>
                <div style={{ fontSize: 13.5 }}>{o.text}</div>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={orderNote}
              onChange={(e) => setOrderNote(e.target.value)}
              placeholder="Add a new order or note…"
              style={inputStyle}
              className={inputClass + " flex-1"}
              onKeyDown={(e) => e.key === "Enter" && addOrder()}
            />
            <button onClick={addOrder} style={{ background: "#1B2A4A", color: "#fff" }} className="px-4 py-2 rounded text-sm font-medium">
              Add
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}

function Detail({ icon: Icon, label, value }) {
  return (
    <div>
      <div style={{ fontSize: 12, color: "#8A8578", display: "flex", alignItems: "center", gap: 5 }}>
        <Icon size={13} /> {label}
      </div>
      <div style={{ fontSize: 14, marginTop: 2, fontWeight: 500 }}>{value}</div>
    </div>
  );
}
