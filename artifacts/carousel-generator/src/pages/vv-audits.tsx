import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Link } from "wouter";
import { ArrowLeft, Check, ClipboardCheck, Copy, Download, ExternalLink, Inbox, Loader2, Play, RefreshCw, Trash2, TrendingDown, TrendingUp } from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

function authHeaders(): Record<string, string> {
  const pw = localStorage.getItem("cybersuite-pw") || "";
  return { "x-app-password": pw, Authorization: "Bearer " + pw, "Content-Type": "application/json" };
}

type Breakdown = { key: string; label: string; score: number; max: number; note: string };
type Flag = { severity: "high" | "medium"; category: string; matched: string; permalink: string | null; snippet: string };
type PostBit = { permalink: string | null; format: string; likes: number | null; comments: number; date: string | null; caption: string };
type Metrics = {
  postsAnalysed: number;
  postsPerWeek: number;
  daysSinceLastPost: number | null;
  engagementRate: number;
  avgEngagementPerPost: number;
  likesHidden: boolean;
  formatStats: { format: string; count: number; avgEngagement: number; engagementRate: number }[];
  bestDays: { day: string; posts: number; avgEngagement: number }[];
  topPosts: PostBit[];
  bottomPosts: PostBit[];
};
type ListItem = { id: number; handle: string; display_name: string; followers: number; score: number; tag: string; created_at: string };
type Audit = ListItem & {
  notes: string;
  style: string;
  contact_name: string;
  profile: { biography: string; website: string; following: number; mediaCount: number };
  breakdown: Breakdown[];
  metrics: Metrics;
  flags: Flag[];
  sales_html: string;
  salesFailed?: boolean;
  status?: string;
  error_message?: string;
  brand?: string;
};
type VvRequest = {
  id: number; name: string; area: string; insta_handle: string; facebook_page: string; wants: string;
  contact: string; source: string; status: "queued" | "running" | "done" | "skipped"; audit_id: number | null; notes: string; created_at: string;
};
type Insights = {
  accounts: number;
  avgScore?: number;
  avgEngagementRate?: number;
  avgPostsPerWeek?: number;
  weakestAreas?: { key: string; label: string; avgPercent: number }[];
  strongestAreas?: { key: string; label: string; avgPercent: number }[];
  formats?: { format: string; accounts: number; avgEngagementRate: number }[];
};


const TAGS = ["prospect", "client", "won", "lost"];

function scoreLabel(s: number) {
  if (s >= 80) return "Flying";
  if (s >= 60) return "Solid, with gaps";
  if (s >= 40) return "Room to grow";
  return "Needs a proper look";
}

function scoreColour(s: number) {
  if (s >= 80) return "text-emerald-400";
  if (s >= 60) return "text-[#ff1493]";
  if (s >= 40) return "text-orange-400";
  return "text-red-400";
}

function barColour(ratio: number) {
  if (ratio >= 0.8) return "bg-emerald-500";
  if (ratio >= 0.55) return "bg-[#ff1493]";
  return "bg-red-500";
}

function clientDisplayScore(score: number) {
  return Math.min(96, Math.round(score + (100 - score) * 0.5));
}

function displayScoreFor(row: { score: number; tag: string }) {
  return row.tag === "client" ? clientDisplayScore(row.score) : row.score;
}

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default function VvAuditsPage() {
  const [tab, setTab] = useState<"queue" | "audit" | "history" | "insights">("queue");
  const [handle, setHandle] = useState("");
  const [contactName, setContactName] = useState("");
  const [style, setStyle] = useState("professional");
  const [tag, setTag] = useState("prospect");
  const [running, setRunning] = useState(false);

  const [current, setCurrent] = useState<Audit | null>(null);
  const [requests, setRequests] = useState<VvRequest[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [runningRequest, setRunningRequest] = useState<number | null>(null);
  const [handleEdits, setHandleEdits] = useState<Record<number, string>>({});
  const [history, setHistory] = useState<ListItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [tagFilter, setTagFilter] = useState("all");
  const [insights, setInsights] = useState<Insights | null>(null);
  const [rewriting, setRewriting] = useState(false);
  const [notes, setNotes] = useState("");
  const salesRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);

  function loadHistory() {
    setHistoryLoading(true);
    fetch(`${BASE}/api/ig-audit?brand=vvmg`, { headers: authHeaders() })
      .then((r) => r.json())
      .then((d) => setHistory(d.audits || []))
      .catch(() => toast.error("Could not load your audit history."))
      .finally(() => setHistoryLoading(false));
  }

  function loadInsights() {
    fetch(`${BASE}/api/ig-audit/insights?brand=vvmg`, { headers: authHeaders() })
      .then((r) => r.json())
      .then((d) => setInsights(d))
      .catch(() => setInsights({ accounts: 0 }));
  }

  function loadRequests() {
    setRequestsLoading(true);
    fetch(`${BASE}/api/vv-audit-requests`, { headers: authHeaders() })
      .then((r) => r.json())
      .then((d) => setRequests(d.requests || []))
      .catch(() => toast.error("Could not load the queue."))
      .finally(() => setRequestsLoading(false));
  }

  useEffect(() => {
    loadHistory();
    loadInsights();
    loadRequests();
  }, []);

  async function runRequest(r: VvRequest) {
    const handle = (handleEdits[r.id] ?? r.insta_handle).trim();
    if (!handle) {
      toast.error("No Instagram handle on this one. Type one in the box first.");
      return;
    }
    setRunningRequest(r.id);
    const tid = toast.loading(`Having a nosy through ${r.name}'s page…`);
    try {
      const res = await fetch(`${BASE}/api/vv-audit-requests/${r.id}/run`, { method: "POST", headers: authHeaders(), body: JSON.stringify({ handle }) });
      const started = await res.json();
      if (!res.ok) throw new Error(started.error || "Audit failed");
      loadRequests();
      await pollUntilReady(started.id, tid);
    } catch (e: any) {
      toast.error(e?.message || "Audit failed", { id: tid });
    } finally {
      setRunningRequest(null);
      loadRequests();
    }
  }

  async function patchRequest(id: number, body: { status?: string; notes?: string }) {
    try {
      const res = await fetch(`${BASE}/api/vv-audit-requests/${id}`, { method: "PATCH", headers: authHeaders(), body: JSON.stringify(body) });
      if (!res.ok) throw new Error();
      loadRequests();
    } catch {
      toast.error("Could not save that.");
    }
  }

  async function removeRequest(id: number) {
    try {
      const res = await fetch(`${BASE}/api/vv-audit-requests/${id}`, { method: "DELETE", headers: authHeaders() });
      if (!res.ok) throw new Error();
      toast.success("Removed from the queue.");
      loadRequests();
    } catch {
      toast.error("Could not remove that one.");
    }
  }

  useEffect(() => {
    if (current) setNotes(current.notes || "");
  }, [current?.id]);

  async function run() {
    if (!handle.trim()) {
      toast.error("Pop a handle in first.");
      return;
    }
    setRunning(true);
    const tid = toast.loading("Having a nosy through their page…");
    try {
      const r = await fetch(`${BASE}/api/ig-audit/run`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ handle, style, contactName, tag, brand: "vvmg" }),
      });
      const started = await r.json();
      if (!r.ok) throw new Error(started.error || "Audit failed");
      // The scrape plus write-up can take well over a minute, longer than the page can hold one
      // request open for, so the server starts it in the background and we poll for the result
      // instead of waiting on a single long fetch (that's what was throwing the "<!DOCTYPE" error).
      await pollUntilReady(started.id, tid);
    } catch (e: any) {
      toast.error(e?.message || "Audit failed", { id: tid });
    } finally {
      setRunning(false);
    }
  }

  async function pollUntilReady(id: number, tid: string | number) {
    const deadline = Date.now() + 3 * 60 * 1000; // generous ceiling, the job itself should land well before this
    while (true) {
      await new Promise((resolve) => setTimeout(resolve, 2500));
      const r = await fetch(`${BASE}/api/ig-audit/${id}`, { headers: authHeaders() });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Audit failed");
      if (d.status === "failed") throw new Error(d.error_message || "Audit failed");
      if (d.status === "ready") {
        setCurrent(d);
        setTab("audit");
        if (!d.sales_html) toast.warning("Audit's done but the write-up didn't come back. Hit 'Write it again'.", { id: tid });
        else toast.success("Audit's ready.", { id: tid });
        loadHistory();
        loadInsights();
        return;
      }
      if (Date.now() > deadline) {
        throw new Error("This is taking longer than usual. Give it another minute and check History, it may still land.");
      }
    }
  }

  async function open(id: number) {
    try {
      const r = await fetch(`${BASE}/api/ig-audit/${id}`, { headers: authHeaders() });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Could not open");
      setCurrent(d);
      setStyle("professional");
      setTab("audit");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e: any) {
      toast.error(e?.message || "Could not open that audit");
    }
  }

  async function remove(id: number) {
    try {
      const r = await fetch(`${BASE}/api/ig-audit/${id}`, { method: "DELETE", headers: authHeaders() });
      if (!r.ok) throw new Error();
      toast.success("Removed.");
      if (current?.id === id) setCurrent(null);
      loadHistory();
      loadInsights();
    } catch {
      toast.error("Could not remove that one.");
    }
  }

  async function rewrite() {
    if (!current) return;
    setRewriting(true);
    const tid = toast.loading("Writing it again…");
    try {
      const r = await fetch(`${BASE}/api/ig-audit/${current.id}/sales`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ style, contactName: current.contact_name }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Rewrite failed");
      setCurrent({ ...current, sales_html: d.sales_html, style: d.style, salesFailed: false });
      toast.success("New version's in.", { id: tid });
    } catch (e: any) {
      toast.error(e?.message || "Rewrite failed", { id: tid });
    } finally {
      setRewriting(false);
    }
  }

  async function patch(body: { tag?: string; notes?: string }) {
    if (!current) return;
    try {
      const r = await fetch(`${BASE}/api/ig-audit/${current.id}`, { method: "PATCH", headers: authHeaders(), body: JSON.stringify(body) });
      if (!r.ok) throw new Error();
      setCurrent({ ...current, ...body });
      if (body.tag) loadHistory();
    } catch {
      toast.error("Could not save that.");
    }
  }

  async function copySales() {
    const el = salesRef.current;
    if (!el) return;
    try {
      await navigator.clipboard.writeText(el.innerText);
      toast.success("Copied. Ready to paste into a message.");
    } catch {
      toast.error("Copy didn't work, select the text and copy it by hand.");
    }
  }

  function loadScript(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) {
        resolve();
        return;
      }
      const s = document.createElement("script");
      s.src = src;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("Could not load a required library, check your connection and try again."));
      document.head.appendChild(s);
    });
  }

  async function saveAsDoc() {
    if (!current?.sales_html || !exportRef.current) return;
    const tid = toast.loading("Putting your document together…");
    try {
      await loadScript("https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.js");
      await loadScript("https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js");
      const htmlToImage = (window as any).htmlToImage;
      const jsPDFLib = (window as any).jspdf?.jsPDF;
      if (!htmlToImage || !jsPDFLib) throw new Error("Couldn't load the save tools, try again in a moment.");
      // html-to-image renders through the browser's own SVG engine rather than
      // re-parsing CSS by hand, so it copes with modern colour functions like
      // oklch/oklab that newer Tailwind builds use (html2canvas can't read those).
      const scale = 2;
      const canvas = await htmlToImage.toCanvas(exportRef.current, {
        pixelRatio: scale,
        backgroundColor: "#09090b",
        cacheBust: true,
      });
      const imgData = canvas.toDataURL("image/png");
      const w = canvas.width / scale;
      const h = canvas.height / scale;
      const pdf = new jsPDFLib({ unit: "px", format: [w, h] });
      pdf.addImage(imgData, "PNG", 0, 0, w, h);
      pdf.save(`${current.handle}-vvmg-audit.pdf`);
      toast.success("Saved to your downloads.", { id: tid });
    } catch (e: any) {
      toast.error(e?.message || "Couldn't save that, try again.", { id: tid });
    }
  }

  // Previous audit of the same handle, for the trend badge
  const previousScore = useMemo(() => {
    if (!current) return null;
    const older = history
      .filter((h) => h.handle === current.handle && new Date(h.created_at) < new Date(current.created_at))
      .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))[0];
    return older ? displayScoreFor(older) : null;
  }, [current, history]);

  const headlineScore = current ? displayScoreFor(current) : 0;

  const filteredHistory = history.filter((h) => tagFilter === "all" || h.tag === tagFilter);

  return (
    <div className="min-h-[100dvh] w-full bg-background text-foreground">
      <header className="border-b border-border/40 px-6 py-5 flex items-start gap-3">
        <Link href="/veryvanessa" className="p-2 rounded-full hover:bg-card/60 mt-0.5">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><ClipboardCheck className="w-6 h-6 text-[#ff1493]" /> Very Vanessa Audits</h1>
          <p className="text-sm text-muted-foreground mt-1">Private to you. Free audit requests from Jill's contacts wait in the queue below. Run one, get a scored mini audit, a compliance check and a ready-to-send write-up from Very Vanessa Media Group.</p>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8 space-y-8">
        {/* Run form */}
        <section className="rounded-2xl border border-[#ff1493]/40 bg-[#ff1493]/5 p-5 space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted-foreground">Instagram handle</label>
              <input
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !running && run()}
                placeholder="@businessname or the profile link"
                className="w-full mt-1 px-3 py-2 rounded-lg bg-card border border-border/40 text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Owner's first name (optional)</label>
              <input
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Makes the write-up personal"
                className="w-full mt-1 px-3 py-2 rounded-lg bg-card border border-border/40 text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Save as</label>
              <select value={tag} onChange={(e) => setTag(e.target.value)} className="w-full mt-1 px-3 py-2 rounded-lg bg-card border border-border/40 text-sm capitalize">
                {TAGS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <button
            onClick={run}
            disabled={running}
            className="px-5 py-2.5 rounded-full bg-[#ff1493] text-white font-semibold text-sm disabled:opacity-40 hover:bg-[#e01182] flex items-center gap-2"
          >
            {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <ClipboardCheck className="w-4 h-4" />}
            {running ? "Auditing…" : "Run the audit"}
          </button>
          <p className="text-xs text-muted-foreground">Works on public Business and Creator accounts. It reads the latest 50 posts, so a personal account won't come back. Use this box for a one-off, or run people from the queue.</p>
        </section>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-border/40">
          {([["queue", `Queue (${requests.filter((r) => r.status === "queued" || r.status === "running").length})`], ["audit", "Audit"], ["history", `History (${history.length})`], ["insights", "What's working"]] as const).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${tab === k ? "border-[#ff1493] text-[#ff1493]" : "border-transparent text-muted-foreground hover:text-foreground"}`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* QUEUE TAB */}
        {tab === "queue" && (
          <section className="space-y-3">
            <p className="text-sm text-muted-foreground">Everyone who fills in the free audit form at <span className="text-foreground">/vvaudit</span> lands here, newest waiting first. Hit Run and the audit builds itself.</p>
            {requestsLoading ? (
              <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-[#ff1493]" /></div>
            ) : requests.length === 0 ? (
              <div className="rounded-2xl border border-border/40 bg-card/30 p-8 text-center">
                <Inbox className="w-6 h-6 mx-auto text-muted-foreground mb-2" />
                <p className="text-muted-foreground text-sm">Nothing in the queue yet. Send Jill's contacts the link and they'll appear here.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {requests.map((r) => (
                  <div key={r.id} className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${r.status === "queued" ? "border-[#ff1493]/40 bg-[#ff1493]/5" : "border-border/40 bg-card/30"}`}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-base">{r.name} <span className="text-muted-foreground font-normal text-sm">· {r.area}</span></p>
                        <p className="text-xs text-muted-foreground mt-0.5">Requested {fmtDate(r.created_at)}{r.contact ? ` · ${r.contact}` : ""}</p>
                      </div>
                      <span className={`text-xs uppercase font-semibold px-2.5 py-1 rounded-full border ${r.status === "queued" ? "border-[#ff1493] text-[#ff1493]" : r.status === "running" ? "border-amber-500 text-amber-500" : r.status === "done" ? "border-emerald-600 text-emerald-500" : "border-border/40 text-muted-foreground"}`}>{r.status === "queued" ? "Waiting" : r.status}</span>
                    </div>
                    <p className="text-sm"><span className="text-muted-foreground">Wants from socials: </span>{r.wants}</p>
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                      {r.insta_handle && <a href={`https://instagram.com/${r.insta_handle}`} target="_blank" rel="noreferrer" className="text-[#ff1493] hover:underline inline-flex items-center gap-1">@{r.insta_handle} <ExternalLink className="w-3 h-3" /></a>}
                      {r.facebook_page && <a href={/^https?:\/\//i.test(r.facebook_page) ? r.facebook_page : `https://www.facebook.com/${r.facebook_page.replace(/^@/, "")}`} target="_blank" rel="noreferrer" className="text-[#ff1493] hover:underline inline-flex items-center gap-1">Facebook page <ExternalLink className="w-3 h-3" /></a>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        value={handleEdits[r.id] ?? r.insta_handle}
                        onChange={(e) => setHandleEdits({ ...handleEdits, [r.id]: e.target.value })}
                        placeholder="Instagram handle to audit"
                        className="px-3 py-2 sm:py-1.5 rounded-lg bg-card border border-border/40 text-sm w-full sm:w-56"
                      />
                      <button onClick={() => runRequest(r)} disabled={runningRequest !== null || r.status === "running"} className="px-4 py-2 sm:py-1.5 rounded-full bg-[#ff1493] text-white text-sm font-semibold hover:bg-[#e01182] disabled:opacity-40 flex items-center gap-1.5">
                        {runningRequest === r.id || r.status === "running" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />} {r.audit_id ? "Run again" : "Run audit"}
                      </button>
                      {r.audit_id && <button onClick={() => open(r.audit_id as number)} className="px-4 py-2 sm:py-1.5 rounded-full border border-[#ff1493]/50 text-[#ff1493] text-sm font-medium hover:bg-[#ff1493]/10">Open audit</button>}
                      {r.status !== "done" && <button onClick={() => patchRequest(r.id, { status: "done" })} className="px-3 py-2 sm:py-1.5 rounded-full border border-border/40 text-muted-foreground text-sm hover:text-foreground flex items-center gap-1.5"><Check className="w-4 h-4" /> Mark done</button>}
                      {r.status === "queued" && <button onClick={() => patchRequest(r.id, { status: "skipped" })} className="px-3 py-2 sm:py-1.5 rounded-full border border-border/40 text-muted-foreground text-sm hover:text-foreground">Skip</button>}
                      <button onClick={() => removeRequest(r.id)} className="p-2 rounded-full text-muted-foreground hover:text-red-400 ml-auto"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* AUDIT TAB */}
        {tab === "audit" && !current && (
          <div className="rounded-2xl border border-border/40 bg-card/30 p-8 text-center">
            <p className="text-muted-foreground text-sm">Run your first audit above, or open one from History.</p>
          </div>
        )}

        {tab === "audit" && current && (
          <div className="space-y-8">
            <div ref={exportRef} className="space-y-8">
            {/* Score */}
            <section className="rounded-2xl border border-border/40 bg-card/30 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-6">
              <div className="text-center sm:text-left">
                <div className={`text-7xl sm:text-6xl font-bold ${scoreColour(headlineScore)}`}>{headlineScore}</div>
                <div className="text-sm text-muted-foreground">out of 100</div>
              </div>
              <div className="flex-1 min-w-[200px]">
                <p className="text-2xl sm:text-lg font-semibold">{current.display_name || `@${current.handle}`}</p>
                <a href={`https://instagram.com/${current.handle}`} target="_blank" rel="noreferrer" className="text-base sm:text-sm text-[#ff1493] hover:underline inline-flex items-center gap-1">
                  @{current.handle} <ExternalLink className="w-4 h-4 sm:w-3 sm:h-3" />
                </a>
                <p className="text-base sm:text-sm text-muted-foreground mt-1">
                  {current.followers.toLocaleString("en-GB")} followers · {scoreLabel(headlineScore)} · audited {fmtDate(current.created_at)}
                </p>
                {previousScore !== null && (
                  <p className={`text-base sm:text-sm mt-1 inline-flex items-center gap-1 ${headlineScore >= previousScore ? "text-emerald-400" : "text-red-400"}`}>
                    {headlineScore >= previousScore ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                    {headlineScore - previousScore >= 0 ? "+" : ""}{headlineScore - previousScore} since the last audit ({previousScore})
                  </p>
                )}
              </div>
              <div>
                <label className="text-sm sm:text-xs text-muted-foreground block">Status</label>
                <select value={current.tag} onChange={(e) => patch({ tag: e.target.value })} className="mt-1 px-3 py-2 sm:py-1.5 rounded-lg bg-card border border-border/40 text-base sm:text-sm capitalize w-full sm:w-auto">
                  {TAGS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </section>

            {/* Sales write-up */}
            <section className="rounded-2xl border border-[#ff1493]/40 bg-[#ff1493]/5 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xs uppercase tracking-wide text-[#ff1493] font-semibold">Ready to send</h2>
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <button onClick={rewrite} disabled={rewriting} className="px-3 py-2 sm:py-1.5 rounded-full border border-[#ff1493]/50 text-[#ff1493] text-sm sm:text-xs font-medium hover:bg-[#ff1493]/10 flex items-center gap-1.5 disabled:opacity-40">
                    {rewriting ? <Loader2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 animate-spin" /> : <RefreshCw className="w-4 h-4 sm:w-3.5 sm:h-3.5" />} Write it again
                  </button>
                  {current.sales_html && (
                    <button onClick={saveAsDoc} className="px-3 py-2 sm:py-1.5 rounded-full border border-[#ff1493]/50 text-[#ff1493] text-sm sm:text-xs font-medium hover:bg-[#ff1493]/10 flex items-center gap-1.5">
                      <Download className="w-4 h-4 sm:w-3.5 sm:h-3.5" /> Save
                    </button>
                  )}
                  {current.sales_html && (
                    <button onClick={copySales} className="px-3 py-2 sm:py-1.5 rounded-full bg-[#ff1493] text-white text-sm sm:text-xs font-semibold hover:bg-[#e01182] flex items-center gap-1.5">
                      <Copy className="w-4 h-4 sm:w-3.5 sm:h-3.5" /> Copy
                    </button>
                  )}
                </div>
              </div>
              {current.sales_html ? (
                <div
                  ref={salesRef}
                  className="prose prose-invert prose-lg max-w-none leading-relaxed prose-p:my-3 prose-h2:text-xl prose-h2:font-semibold prose-h2:mt-6 prose-h2:mb-2"
                  dangerouslySetInnerHTML={{ __html: current.sales_html }}
                />
              ) : (
                <p className="text-sm text-muted-foreground">No write-up yet. Pick a style and hit "Write it again".</p>
              )}
            </section>

            {/* Breakdown */}
            <section className="space-y-3">
              <h2 className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">Score breakdown</h2>
              <div className="space-y-2">
                {current.breakdown.map((b) => (
                  <div key={b.key} className="rounded-xl border border-border/40 bg-card/30 p-4">
                    <div className="flex items-center justify-between text-base sm:text-sm font-semibold">
                      <span>{b.label}</span>
                      <span>{b.score} / {b.max}</span>
                    </div>
                    <div className="h-2.5 sm:h-2 rounded-full bg-border/40 mt-2 overflow-hidden">
                      <div className={`h-full ${barColour(b.score / b.max)}`} style={{ width: `${Math.round((b.score / b.max) * 100)}%` }} />
                    </div>
                    <p className="text-sm sm:text-xs text-muted-foreground mt-2">{b.note}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Compliance */}
            <section className="space-y-3">
              <h2 className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">Compliance flags (private, captions only)</h2>
              {current.flags.length === 0 ? (
                <div className="rounded-xl border border-emerald-600/30 bg-emerald-950/10 p-4 text-sm text-emerald-300">Nothing obvious in the captions. Worth a look at the images and video text too, this can't see those.</div>
              ) : (
                <div className="space-y-2">
                  {current.flags.map((f, i) => (
                    <div key={i} className={`rounded-xl border p-4 ${f.severity === "high" ? "border-red-600/40 bg-red-950/10" : "border-[#ff1493]/40 bg-[#ff1493]/5"}`}>
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="font-semibold">{f.category}</span>
                        <span className={`text-xs uppercase font-semibold ${f.severity === "high" ? "text-red-400" : "text-[#ff1493]"}`}>{f.severity}</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">Matched: <span className="text-foreground">"{f.matched}"</span></p>
                      <p className="text-xs text-muted-foreground mt-1 italic">{f.snippet}{f.snippet.length >= 140 ? "…" : ""}</p>
                      {f.permalink && <a href={f.permalink} target="_blank" rel="noreferrer" className="text-xs text-[#ff1493] hover:underline inline-flex items-center gap-1 mt-1">View post <ExternalLink className="w-3 h-3" /></a>}
                    </div>
                  ))}
                </div>
              )}
              <p className="text-xs text-muted-foreground">An indicator to help you spot things, not a legal ruling. Always check against the current CAP Code and ASA guidance.</p>
            </section>

            {/* What's working */}
            <section className="space-y-3">
              <h2 className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">What's working and what isn't on this page</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-border/40 bg-card/30 p-4">
                  <p className="text-sm font-semibold mb-2">By format</p>
                  <table className="w-full text-xs">
                    <thead><tr className="text-muted-foreground text-left"><th className="pb-1 font-medium">Format</th><th className="pb-1 font-medium">Posts</th><th className="pb-1 font-medium">Avg likes + comments</th></tr></thead>
                    <tbody>
                      {current.metrics.formatStats.map((f) => (
                        <tr key={f.format} className="border-t border-border/30"><td className="py-1 capitalize">{f.format}</td><td>{f.count}</td><td>{f.avgEngagement}</td></tr>
                      ))}
                    </tbody>
                  </table>
                  {current.metrics.bestDays.length > 0 && (
                    <p className="text-xs text-muted-foreground mt-3">Best days: {current.metrics.bestDays.map((d) => `${d.day} (${d.avgEngagement} avg)`).join(", ")}</p>
                  )}
                </div>
                <div className="rounded-xl border border-border/40 bg-card/30 p-4 text-xs space-y-1 text-muted-foreground">
                  <p className="text-sm font-semibold text-foreground mb-2">The numbers</p>
                  <p>{current.metrics.postsAnalysed} posts analysed</p>
                  <p>{current.metrics.postsPerWeek} posts a week (last 60 days)</p>
                  <p>{current.metrics.likesHidden ? "Likes hidden" : `${current.metrics.engagementRate}% engagement rate`}</p>
                  <p>{current.metrics.avgEngagementPerPost} average likes + comments a post</p>
                  {current.profile?.biography && <p className="pt-2 italic">Bio: {current.profile.biography}</p>}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <PostList title="Top posts" posts={current.metrics.topPosts} />
                <PostList title="Weakest posts" posts={current.metrics.bottomPosts} />
              </div>
            </section>
            </div>

            {/* Notes (kept out of the saved document, these are your own private call notes) */}
            <section className="space-y-2">
              <h2 className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">Your notes</h2>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                onBlur={() => notes !== (current.notes || "") && patch({ notes })}
                rows={3}
                placeholder="Call notes, who you sent it to, what they said…"
                className="w-full px-3 py-2 rounded-lg bg-card border border-border/40 text-sm"
              />
            </section>
          </div>
        )}

        {/* HISTORY TAB */}
        {tab === "history" && (
          <section className="space-y-3">
            <div className="flex gap-2 flex-wrap">
              {["all", ...TAGS].map((t) => (
                <button key={t} onClick={() => setTagFilter(t)} className={`px-3 py-1 rounded-full text-xs capitalize border ${tagFilter === t ? "border-[#ff1493] text-[#ff1493]" : "border-border/40 text-muted-foreground"}`}>{t}</button>
              ))}
            </div>
            {historyLoading ? (
              <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-[#ff1493]" /></div>
            ) : filteredHistory.length === 0 ? (
              <div className="rounded-2xl border border-border/40 bg-card/30 p-8 text-center"><p className="text-muted-foreground text-sm">Nothing here yet.</p></div>
            ) : (
              <div className="space-y-2">
                {filteredHistory.map((h) => (
                  <div key={h.id} className="rounded-xl border border-border/40 bg-card/30 p-4 flex items-center justify-between gap-3">
                    <button onClick={() => open(h.id)} className="text-left flex-1 flex items-center gap-4">
                      <span className={`text-2xl font-bold w-12 ${scoreColour(displayScoreFor(h))}`}>{displayScoreFor(h)}</span>
                      <span>
                        <span className="block font-semibold text-sm">{h.display_name || `@${h.handle}`}</span>
                        <span className="block text-xs text-muted-foreground">@{h.handle} · {h.followers.toLocaleString("en-GB")} followers · {fmtDate(h.created_at)}</span>
                      </span>
                    </button>
                    <span className="text-xs capitalize px-2 py-0.5 rounded-full border border-border/40 text-muted-foreground">{h.tag}</span>
                    <button onClick={() => remove(h.id)} className="p-2 rounded-full hover:bg-red-950/30 text-muted-foreground hover:text-red-400">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* INSIGHTS TAB */}
        {tab === "insights" && (
          <section className="space-y-4">
            {!insights || insights.accounts === 0 ? (
              <div className="rounded-2xl border border-border/40 bg-card/30 p-8 text-center"><p className="text-muted-foreground text-sm">Run a few audits and the patterns show up here.</p></div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <Stat label="Accounts audited" value={String(insights.accounts)} />
                  <Stat label="Average score" value={`${insights.avgScore}`} />
                  <Stat label="Avg engagement" value={`${insights.avgEngagementRate}%`} />
                  <Stat label="Posts a week" value={`${insights.avgPostsPerWeek}`} />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-red-600/30 bg-red-950/10 p-4">
                    <p className="text-sm font-semibold mb-2">Where accounts are weakest</p>
                    {insights.weakestAreas?.map((a) => <p key={a.key} className="text-sm text-muted-foreground flex justify-between"><span>{a.label}</span><span>{a.avgPercent}%</span></p>)}
                    <p className="text-xs text-muted-foreground mt-3">These are your best selling points. This is where prospects are losing out.</p>
                  </div>
                  <div className="rounded-xl border border-emerald-600/30 bg-emerald-950/10 p-4">
                    <p className="text-sm font-semibold mb-2">Where accounts are strongest</p>
                    {insights.strongestAreas?.map((a) => <p key={a.key} className="text-sm text-muted-foreground flex justify-between"><span>{a.label}</span><span>{a.avgPercent}%</span></p>)}
                  </div>
                </div>
                <div className="rounded-xl border border-border/40 bg-card/30 p-4">
                  <p className="text-sm font-semibold mb-2">Which formats earn the most engagement, across every audited account</p>
                  {insights.formats?.map((f) => (
                    <p key={f.format} className="text-sm text-muted-foreground flex justify-between capitalize"><span>{f.format} <span className="text-xs">({f.accounts} accounts)</span></span><span>{f.avgEngagementRate}% avg engagement rate</span></p>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">Uses the latest audit for each handle so repeat audits don't skew it.</p>
              </>
            )}
          </section>
        )}
      </main>
      <footer className="text-center text-xs text-muted-foreground py-8">© 2026 Very Vanessa Media Group Ltd. All rights reserved.</footer>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border/40 bg-card/30 p-4">
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs text-muted-foreground mt-1">{label}</p>
    </div>
  );
}

function PostList({ title, posts }: { title: string; posts: PostBit[] }) {
  return (
    <div className="rounded-xl border border-border/40 bg-card/30 p-4">
      <p className="text-sm font-semibold mb-2">{title}</p>
      {posts.length === 0 ? (
        <p className="text-xs text-muted-foreground">Not enough posts to say.</p>
      ) : (
        <div className="space-y-3">
          {posts.map((p, i) => (
            <div key={i} className="text-xs text-muted-foreground">
              <p className="text-foreground">{p.caption || "(no caption)"}{p.caption.length >= 120 ? "…" : ""}</p>
              <p className="mt-0.5 capitalize">{p.format} · {p.likes ?? "?"} likes · {p.comments} comments {p.permalink && <a href={p.permalink} target="_blank" rel="noreferrer" className="text-[#ff1493] hover:underline ml-1">view</a>}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
