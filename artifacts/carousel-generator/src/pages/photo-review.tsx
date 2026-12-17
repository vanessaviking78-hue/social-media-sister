import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { Loader2, Check, X } from "lucide-react";
import { toast } from "sonner";
import { authHeaders } from "@/lib/use-approval";
import { uploadPngs } from "@/lib/month-engine";

const BASE = import.meta.env.BASE_URL;

type Row = { id: number; imageUrl: string; status: string; batchName: string; clientName: string; token?: string; expiresAt?: string | null };
type Tab = "approved" | "rejected" | "pending";

const TABS: { key: Tab; label: string }[] = [
  { key: "approved", label: "Approved bank" },
  { key: "rejected", label: "Rejected" },
  { key: "pending", label: "Waiting" },
];

export default function PhotoReview() {
  const [tab, setTab] = useState<Tab>("approved");
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [client, setClient] = useState("");
  const [big, setBig] = useState<Row | null>(null);
  const [adding, setAdding] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async (t: Tab) => {
    setLoading(true);
    try {
      const r = await fetch(`${BASE}api/approval/review-images?status=${t}`, { headers: authHeaders() });
      if (!r.ok) throw new Error();
      setRows(await r.json());
    } catch {
      toast.error("Could not load the photos");
    }
    setLoading(false);
  }, []);

  useEffect(() => { void load(tab); }, [tab, load]);

  const set = async (row: Row, status: "approved" | "rejected") => {
    try {
      const r = await fetch(`${BASE}api/approval/images/${row.id}/status`, { method: "PATCH", headers: authHeaders(), body: JSON.stringify({ status }) });
      if (!r.ok) throw new Error();
      setRows((prev) => prev.filter((x) => x.id !== row.id));
      setBig((b) => (b && b.id === row.id ? null : b));
      toast.success(status === "approved" ? "Approved, it is in the bank" : "Rejected, it is out of the bank");
    } catch {
      toast.error("That did not save, try again");
    }
  };

  // Files photos straight into the chosen client's approved bank, already approved.
  const addPhotos = async (files: File[]) => {
    if (!client || !files.length) return;
    setAdding(true);
    try {
      const dataUrls: string[] = [];
      for (const f of files) {
        const bmp = await createImageBitmap(f);
        const sc = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
        const c = document.createElement("canvas");
        c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
        c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
        bmp.close();
        dataUrls.push(c.toDataURL("image/jpeg", 0.92));
      }
      const urls = await uploadPngs(dataUrls, files.map((_, i) => `approved-add-${Date.now()}-${i + 1}.jpg`));
      const r = await fetch(`${BASE}api/approval/batches`, { method: "POST", headers: authHeaders(), body: JSON.stringify({ name: `Added photos ${new Date().toLocaleDateString("en-GB")}`, clientName: client, imageUrls: urls, alreadyApproved: true }) });
      if (!r.ok) throw new Error();
      toast.success(`Added ${files.length} photo${files.length !== 1 ? "s" : ""} to ${client}`);
      await load(tab);
    } catch {
      toast.error("Could not add the photos, try again");
    }
    setAdding(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  // Clients with no photos yet are listed here so photos can be added to them (the list otherwise only shows clients that already have rows).
const NEW_CLIENTS = ["Oneela Protects"];
  const clients = useMemo(() => Array.from(new Set([...rows.map((r) => r.clientName || "No client"), ...NEW_CLIENTS])).sort((a, b) => a.localeCompare(b)), [rows]);
  const shown = rows.filter((r) => !client || (r.clientName || "No client") === client);
  const groups = useMemo(() => {
    const m = new Map<string, Row[]>();
    for (const r of shown) { const k = r.clientName || "No client"; m.set(k, [...(m.get(k) || []), r]); }
    return Array.from(m.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [shown]);

  const pink = "#ff1f8f";
  return (
    <div style={{ background: "#fff", color: "#000", minHeight: "100vh", padding: "24px 16px 40px" }}>
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        <h1 style={{ fontSize: 34, fontWeight: 900, color: pink, margin: 0 }}>Photo Review</h1>
        <p style={{ margin: "4px 0 16px", fontSize: 15 }}>Reject any photo that does not look like the client and it leaves their bank straight away. Approve brings one back.</p>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
          {TABS.map((t) => (
            <button key={t.key} onClick={() => { setTab(t.key); setClient(""); }} style={{ padding: "8px 16px", borderRadius: 999, border: `2px solid ${pink}`, fontWeight: 800, background: tab === t.key ? pink : "#fff", color: tab === t.key ? "#fff" : "#000", cursor: "pointer" }}>{t.label}</button>
          ))}
          <select value={client} onChange={(e) => setClient(e.target.value)} style={{ padding: "8px 12px", borderRadius: 10, border: "2px solid #000", background: "#fff", color: "#000", fontWeight: 700 }}>
            <option value="">All clients ({rows.length})</option>
            {clients.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          {tab === "approved" && client && (
            <>
              <input ref={fileRef} type="file" accept="image/*" multiple style={{ display: "none" }} onChange={(e) => void addPhotos(Array.from(e.target.files || []))} />
              <button onClick={() => fileRef.current?.click()} disabled={adding} style={{ padding: "8px 16px", borderRadius: 999, border: "2px solid #000", background: "#000", color: "#fff", fontWeight: 800, cursor: "pointer" }}>{adding ? "Adding..." : `Add photos to ${client}`}</button>
            </>
          )}
        </div>

        {loading ? <div style={{ padding: 40, textAlign: "center" }}><Loader2 className="animate-spin" style={{ display: "inline" }} /></div> : groups.length === 0 ? <p style={{ padding: 30 }}>Nothing here.</p> : groups.map(([name, list]) => (
          <div key={name} style={{ marginBottom: 28 }}>
            <h2 style={{ fontSize: 20, fontWeight: 900, borderBottom: `3px solid ${pink}`, paddingBottom: 4, marginBottom: 10 }}>{name} <span style={{ fontWeight: 600, fontSize: 14 }}>({list.length})</span></h2>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
              {(() => {
                const withTok = list.filter((x) => x.token).sort((x, y) => String(y.expiresAt || "9999").localeCompare(String(x.expiresAt || "9999")));
                const tok = withTok[0]?.token;
                if (!tok) return null;
                return <button onClick={() => { void navigator.clipboard.writeText(`${window.location.origin}${BASE}approve/${tok}?all=1`); toast.success("Client link copied"); }} style={{ padding: "6px 14px", borderRadius: 999, border: "2px solid #000", background: "#fff", color: "#000", fontWeight: 800, fontSize: 12, cursor: "pointer" }}>Copy client link (all their photos)</button>;
              })()}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 12 }}>
              {list.map((r) => (
                <div key={r.id} style={{ border: "2px solid #000", borderRadius: 10, overflow: "hidden", background: "#fff" }}>
                  <img src={r.imageUrl} alt="" loading="lazy" onClick={() => setBig(r)} style={{ width: "100%", aspectRatio: "3/4", objectFit: "cover", display: "block", cursor: "zoom-in", background: "#eee" }} />
                  <div style={{ display: "flex" }}>
                    <button onClick={() => set(r, "rejected")} style={{ flex: 1, padding: "10px 0", background: "#000", color: "#fff", fontWeight: 800, border: "none", cursor: "pointer", display: "flex", justifyContent: "center", gap: 4, alignItems: "center" }}><X size={16} /> Reject</button>
                    <button onClick={() => set(r, "approved")} style={{ flex: 1, padding: "10px 0", background: pink, color: "#fff", fontWeight: 800, border: "none", cursor: "pointer", display: "flex", justifyContent: "center", gap: 4, alignItems: "center" }}><Check size={16} /> {r.status === "approved" ? "Approved" : "Approve"}</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
        <p style={{ textAlign: "center", fontSize: 13, marginTop: 30 }}>© 2026 Very Vanessa Media Group Ltd. All rights reserved.</p>
      </div>

      {big && (
        <div onClick={() => setBig(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.85)", zIndex: 50, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 16, gap: 12 }}>
          <img src={big.imageUrl} alt="" style={{ maxHeight: "80vh", maxWidth: "95vw", objectFit: "contain" }} />
          <div style={{ display: "flex", gap: 12 }} onClick={(e) => e.stopPropagation()}>
            <button onClick={() => set(big, "rejected")} style={{ padding: "12px 28px", background: "#000", color: "#fff", border: "2px solid #fff", borderRadius: 10, fontWeight: 800 }}>Reject</button>
            <button onClick={() => set(big, "approved")} style={{ padding: "12px 28px", background: pink, color: "#fff", border: "none", borderRadius: 10, fontWeight: 800 }}>Approve</button>
          </div>
        </div>
      )}
    </div>
  );
}
