"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";

interface Personalization {
  element: string;
  original: string;
  personalized: string;
  reason: string;
}

interface AnalysisResult {
  adAnalysis: { mainMessage: string; targetAudience: string; offer: string; tone: string; keyVisuals: string; cta: string; };
  pageAnalysis: { currentHeadline: string; currentCta: string; messagingMatch: string; gaps: string[]; };
  personalizations: Personalization[];
  croScore: { before: number; after: number; improvements: string[] };
  personalizedHtml: string;
}

interface HistoryItem {
  id: string; url: string; timestamp: string;
  score: { before: number; after: number }; result: AnalysisResult;
}

type Step = "idle" | "scraping" | "analyzing" | "done" | "error";
type OutputTab = "preview" | "changes" | "insights" | "code";
type AdInputMode = "url" | "upload";

const DEMO_AD = "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/Culinary_fruits_front_view.jpg/1200px-Culinary_fruits_front_view.jpg";
const DEMO_URL = "https://example.com";

const s = {
  page: { minHeight: "100vh", background: "#0a0a0f", color: "#fff", fontFamily: "'Inter', sans-serif" } as React.CSSProperties,
  ambientA: { position: "fixed", top: "-10%", left: "20%", width: 500, height: 500, borderRadius: "50%", background: "radial-gradient(circle, rgba(99,102,241,0.07) 0%, transparent 70%)", pointerEvents: "none" } as React.CSSProperties,
  ambientB: { position: "fixed", bottom: "-10%", right: "20%", width: 500, height: 500, borderRadius: "50%", background: "radial-gradient(circle, rgba(168,85,247,0.07) 0%, transparent 70%)", pointerEvents: "none" } as React.CSSProperties,
  nav: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 40px", borderBottom: "1px solid rgba(255,255,255,0.06)", position: "relative", zIndex: 10 } as React.CSSProperties,
  navLogo: { display: "flex", alignItems: "center", gap: 10 } as React.CSSProperties,
  logoIcon: { width: 32, height: 32, borderRadius: 10, background: "linear-gradient(135deg, #6366f1, #a855f7)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 } as React.CSSProperties,
  logoText: { fontSize: 16, fontWeight: 700, letterSpacing: "-0.5px" } as React.CSSProperties,
  badge: { display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "rgba(255,255,255,0.3)", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)", padding: "6px 14px", borderRadius: 20 } as React.CSSProperties,
  dot: { width: 6, height: 6, borderRadius: "50%", background: "#4ade80" } as React.CSSProperties,
  main: { maxWidth: 960, margin: "0 auto", padding: "48px 20px", position: "relative", zIndex: 10 } as React.CSSProperties,
  heroTag: { display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 500, color: "rgba(167,139,250,0.9)", background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.18)", padding: "7px 16px", borderRadius: 20, marginBottom: 20 } as React.CSSProperties,
  h1: { fontSize: "clamp(36px, 5vw, 54px)", fontWeight: 800, lineHeight: 1.1, letterSpacing: "-1.5px", marginBottom: 16, fontFamily: "'Space Grotesk', sans-serif" } as React.CSSProperties,
  gradText: { background: "linear-gradient(135deg, #6366f1, #a855f7, #ec4899)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" } as React.CSSProperties,
  subtitle: { fontSize: 16, color: "rgba(255,255,255,0.4)", maxWidth: 480, margin: "0 auto 48px", lineHeight: 1.7 } as React.CSSProperties,
  grid2: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16, marginBottom: 16 } as React.CSSProperties,
  card: { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 20, padding: 24 } as React.CSSProperties,
  cardLabel: { display: "flex", alignItems: "center", gap: 8, marginBottom: 16 } as React.CSSProperties,
  iconBox: (color: string) => ({ width: 26, height: 26, borderRadius: 8, background: color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12 }) as React.CSSProperties,
  labelText: { fontSize: 13, fontWeight: 500, color: "rgba(255,255,255,0.6)" } as React.CSSProperties,
  mono: { fontSize: 10, color: "rgba(255,255,255,0.15)", fontFamily: "monospace", marginLeft: "auto" } as React.CSSProperties,
  tabRow: { display: "flex", gap: 8, marginBottom: 16 } as React.CSSProperties,
  tab: (active: boolean) => ({ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "8px 0", borderRadius: 10, fontSize: 12, fontWeight: 500, border: active ? "1px solid rgba(99,102,241,0.45)" : "1px solid rgba(255,255,255,0.08)", background: active ? "rgba(99,102,241,0.15)" : "transparent", color: active ? "#a5b4fc" : "rgba(255,255,255,0.3)", cursor: "pointer" }) as React.CSSProperties,
  input: { width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.09)", borderRadius: 12, padding: "11px 16px", fontSize: 13, color: "#fff", outline: "none", boxSizing: "border-box" } as React.CSSProperties,
  dropzone: (active: boolean) => ({ border: `2px dashed ${active ? "rgba(99,102,241,0.7)" : "rgba(255,255,255,0.1)"}`, borderRadius: 12, padding: "24px 16px", textAlign: "center" as const, cursor: "pointer", background: active ? "rgba(99,102,241,0.05)" : "transparent" }),
  previewImg: { width: "100%", height: 110, objectFit: "cover" as const, borderRadius: 10, marginTop: 12, border: "1px solid rgba(255,255,255,0.07)" },
  featureRow: { display: "flex", flexDirection: "column" as const, gap: 10, marginTop: 8 },
  featureItem: { display: "flex", alignItems: "center", gap: 10, fontSize: 12, color: "rgba(255,255,255,0.35)" } as React.CSSProperties,
  errorBox: { display: "flex", alignItems: "center", gap: 8, padding: "12px 16px", background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 12, fontSize: 13, color: "#f87171", marginBottom: 16 } as React.CSSProperties,
  btnRow: { display: "flex", gap: 12 } as React.CSSProperties,
  btnMain: { flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "15px 24px", borderRadius: 14, fontWeight: 600, fontSize: 14, background: "linear-gradient(135deg, #6366f1, #a855f7)", color: "#fff", border: "none", cursor: "pointer" } as React.CSSProperties,
  btnSecondary: { padding: "15px 20px", borderRadius: 14, fontSize: 13, border: "1px solid rgba(255,255,255,0.09)", background: "transparent", color: "rgba(255,255,255,0.35)", cursor: "pointer" } as React.CSSProperties,
  statsRow: { display: "flex", justifyContent: "center", gap: 40, marginTop: 24 } as React.CSSProperties,
  statItem: { textAlign: "center" as const },
  statVal: { fontSize: 13, fontWeight: 700, background: "linear-gradient(135deg, #6366f1, #a855f7)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" } as React.CSSProperties,
  statLabel: { fontSize: 10, color: "rgba(255,255,255,0.2)", marginTop: 2 } as React.CSSProperties,
  processingBox: { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 20, padding: "60px 40px", textAlign: "center" as const },
  spinnerWrap: { width: 56, height: 56, borderRadius: 16, background: "linear-gradient(135deg, #6366f1, #a855f7)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 24px", fontSize: 28 } as React.CSSProperties,
  stepRow: { display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 28 } as React.CSSProperties,
  stepPill: (state: "active" | "done" | "idle") => ({ display: "flex", alignItems: "center", gap: 6, padding: "7px 14px", borderRadius: 20, fontSize: 11, fontWeight: 500, border: state === "active" ? "1px solid rgba(99,102,241,0.45)" : state === "done" ? "1px solid rgba(74,222,128,0.3)" : "1px solid rgba(255,255,255,0.07)", background: state === "active" ? "rgba(99,102,241,0.15)" : state === "done" ? "rgba(74,222,128,0.08)" : "rgba(255,255,255,0.02)", color: state === "active" ? "#a5b4fc" : state === "done" ? "#4ade80" : "rgba(255,255,255,0.2)" }),
  resultsTopBar: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 } as React.CSSProperties,
  smallBtn: (color?: string) => ({ display: "flex", alignItems: "center", gap: 6, padding: "7px 14px", borderRadius: 10, fontSize: 11, border: color ? `1px solid ${color}` : "1px solid rgba(255,255,255,0.08)", background: color ? `${color}18` : "transparent", color: color || "rgba(255,255,255,0.35)", cursor: "pointer" }) as React.CSSProperties,
  scoreCard: { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 20, padding: 20, marginBottom: 16 } as React.CSSProperties,
  scoreRow: { display: "flex", alignItems: "center", gap: 16, marginBottom: 16 } as React.CSSProperties,
  scoreNum: (color: string) => ({ fontSize: 36, fontWeight: 800, color, lineHeight: 1 }) as React.CSSProperties,
  progressBar: { flex: 1, height: 6, background: "rgba(255,255,255,0.07)", borderRadius: 3, overflow: "hidden" } as React.CSSProperties,
  tagRow: { display: "flex", flexWrap: "wrap" as const, gap: 6 },
  tag: { fontSize: 11, padding: "4px 12px", borderRadius: 20, background: "rgba(74,222,128,0.07)", border: "1px solid rgba(74,222,128,0.2)", color: "#4ade80" } as React.CSSProperties,
  tabsRow: { display: "flex", gap: 8, marginBottom: 16 } as React.CSSProperties,
  outputTab: (active: boolean) => ({ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", borderRadius: 12, fontSize: 12, fontWeight: 500, border: active ? "1px solid rgba(99,102,241,0.4)" : "1px solid rgba(255,255,255,0.08)", background: active ? "rgba(99,102,241,0.12)" : "rgba(255,255,255,0.02)", color: active ? "#a5b4fc" : "rgba(255,255,255,0.3)", cursor: "pointer" }) as React.CSSProperties,
  previewWrap: { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 20, overflow: "hidden" } as React.CSSProperties,
  previewBar: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)" } as React.CSSProperties,
  trafficLights: { display: "flex", gap: 6 } as React.CSSProperties,
  changeCard: { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, overflow: "hidden", marginBottom: 10 } as React.CSSProperties,
  changeHeader: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 18px", cursor: "pointer" } as React.CSSProperties,
  changeHeaderLeft: { display: "flex", alignItems: "center", gap: 12 } as React.CSSProperties,
  numBadge: { width: 26, height: 26, borderRadius: 8, background: "rgba(99,102,241,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700, color: "#a5b4fc" } as React.CSSProperties,
  diffGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, padding: "0 18px 18px" } as React.CSSProperties,
  diffBox: (type: "old" | "new") => ({ padding: 12, borderRadius: 12, background: type === "old" ? "rgba(239,68,68,0.05)" : "rgba(74,222,128,0.05)", border: `1px solid ${type === "old" ? "rgba(239,68,68,0.15)" : "rgba(74,222,128,0.15)"}` }),
  diffLabel: (type: "old" | "new") => ({ fontSize: 10, fontWeight: 600, color: type === "old" ? "#f87171" : "#4ade80", marginBottom: 6, textTransform: "uppercase" as const, letterSpacing: "0.05em" }),
  insightGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 } as React.CSSProperties,
  insightCard: { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 20, padding: 20 } as React.CSSProperties,
  insightTitle: { fontSize: 11, fontWeight: 600, color: "rgba(255,255,255,0.35)", textTransform: "uppercase" as const, letterSpacing: "0.08em", marginBottom: 16, display: "flex", alignItems: "center", gap: 6 } as React.CSSProperties,
  insightField: { marginBottom: 12 } as React.CSSProperties,
  insightFieldLabel: { fontSize: 10, color: "rgba(255,255,255,0.25)", textTransform: "uppercase" as const, letterSpacing: "0.06em", marginBottom: 3 } as React.CSSProperties,
  insightFieldValue: { fontSize: 13, color: "rgba(255,255,255,0.7)" } as React.CSSProperties,
  codeWrap: { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 20, overflow: "hidden" } as React.CSSProperties,
  codeBar: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)" } as React.CSSProperties,
  pre: { padding: 20, fontSize: 11, color: "rgba(255,255,255,0.4)", overflow: "auto", maxHeight: 460, lineHeight: 1.6, fontFamily: "monospace", margin: 0 } as React.CSSProperties,
  footer: { borderTop: "1px solid rgba(255,255,255,0.04)", padding: "20px 40px", textAlign: "center" as const, fontSize: 11, color: "rgba(255,255,255,0.15)", marginTop: 60, position: "relative", zIndex: 10 } as React.CSSProperties,
  historyWrap: { margin: "16px 40px", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 16, padding: 20, position: "relative", zIndex: 10 } as React.CSSProperties,
  historyGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 10, marginTop: 12 } as React.CSSProperties,
  histItem: { padding: 12, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 12, cursor: "pointer", textAlign: "left" as const } as React.CSSProperties,
};

export default function Home() {
  const [adInputMode, setAdInputMode] = useState<AdInputMode>("url");
  const [adImageUrl, setAdImageUrl] = useState("");
  const [adImageFile, setAdImageFile] = useState<File | null>(null);
  const [adPreviewUrl, setAdPreviewUrl] = useState("");
  const [landingPageUrl, setLandingPageUrl] = useState("");
  const [step, setStep] = useState<Step>("idle");
  const [error, setError] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [activeTab, setActiveTab] = useState<OutputTab>("preview");
  const [expandedCard, setExpandedCard] = useState<number | null>(0);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [copied, setCopied] = useState(false);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) { setAdImageFile(file); setAdPreviewUrl(URL.createObjectURL(file)); }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { "image/*": [] }, maxFiles: 1,
  });

  const toBase64 = (file: File): Promise<string> =>
    new Promise((res, rej) => {
      const r = new FileReader();
      r.readAsDataURL(file);
      r.onload = () => res((r.result as string).split(",")[1]);
      r.onerror = rej;
    });

  const handleAnalyze = async (demo = false) => {
    const adUrl = demo ? DEMO_AD : adImageUrl;
    const pageUrl = demo ? DEMO_URL : landingPageUrl;
    if (!pageUrl) { setError("Please enter a landing page URL"); return; }
    if (adInputMode === "url" && !adUrl && !demo) { setError("Please enter an ad image URL"); return; }
    if (adInputMode === "upload" && !adImageFile && !demo) { setError("Please upload an ad image"); return; }
    setError(""); setResult(null); setStep("scraping");
    try {
      const scrapeRes = await fetch("/api/scrape", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: pageUrl }) });
      const scrapeData = await scrapeRes.json();
      if (!scrapeData.success) throw new Error(scrapeData.error);
      setStep("analyzing");
      let body: Record<string, unknown> = { pageData: scrapeData, landingPageUrl: pageUrl };
      if (!demo && adInputMode === "upload" && adImageFile) {
        body = { ...body, adImageBase64: await toBase64(adImageFile), adImageMimeType: adImageFile.type };
      } else { body = { ...body, adImageUrl: demo ? DEMO_AD : adUrl }; }
      const analyzeRes = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const analyzeData = await analyzeRes.json();
      if (!analyzeData.success) throw new Error(analyzeData.error);
      setResult(analyzeData.data); setStep("done"); setActiveTab("preview");
      setHistory(prev => [{ id: Date.now().toString(), url: pageUrl, timestamp: new Date().toLocaleTimeString(), score: analyzeData.data.croScore, result: analyzeData.data }, ...prev.slice(0, 4)]);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Something went wrong"); setStep("error"); }
  };

  const reset = () => { setStep("idle"); setResult(null); setError(""); setAdImageUrl(""); setAdImageFile(null); setAdPreviewUrl(""); setLandingPageUrl(""); };
  const downloadHtml = () => { if (!result) return; const b = new Blob([result.personalizedHtml], { type: "text/html" }); const u = URL.createObjectURL(b); const a = document.createElement("a"); a.href = u; a.download = "personalized-page.html"; a.click(); URL.revokeObjectURL(u); };
  const copyHtml = () => { if (!result) return; navigator.clipboard.writeText(result.personalizedHtml); setCopied(true); setTimeout(() => setCopied(false), 2000); };

  const isProcessing = step === "scraping" || step === "analyzing";
  const stepStates = ["scraping", "analyzing", "done"];

  return (
    <div style={s.page}>
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Space+Grotesk:wght@600;700;800&display=swap" rel="stylesheet" />
      <div style={s.ambientA} />
      <div style={s.ambientB} />

      {/* Nav */}
      <nav style={s.nav}>
        <div style={s.navLogo}>
          <div style={s.logoIcon}>⚡</div>
          <span style={s.logoText}>AdSync <span style={{ background: "linear-gradient(135deg,#6366f1,#a855f7)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>AI</span></span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {history.length > 0 && (
            <button onClick={() => setShowHistory(!showHistory)} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.35)", fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
              🕐 History ({history.length})
            </button>
          )}
          <div style={s.badge}><div style={s.dot} /> Gemini 1.5 Flash</div>
        </div>
      </nav>

      {/* History */}
      {showHistory && history.length > 0 && (
        <div style={s.historyWrap}>
          <p style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", textTransform: "uppercase", letterSpacing: "0.08em", margin: 0 }}>Recent Analyses</p>
          <div style={s.historyGrid}>
            {history.map(item => (
              <button key={item.id} onClick={() => { setResult(item.result); setStep("done"); setShowHistory(false); }} style={s.histItem}>
                <p style={{ fontSize: 12, color: "rgba(255,255,255,0.55)", margin: "0 0 6px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.url}</p>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 11, color: "rgba(255,255,255,0.25)" }}>{item.timestamp}</span>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#4ade80" }}>+{item.score.after - item.score.before} CRO</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      <div style={s.main}>
        {/* Hero */}
        <div style={{ textAlign: "center" }}>
          <div style={s.heroTag}>✦ AI-Native CRO Engine</div>
          <h1 style={s.h1}>
            Turn Ad Clicks into<br />
            <span style={s.gradText}>Real Conversions.</span>
          </h1>
          <p style={s.subtitle}>Paste your ad creative and landing page URL. Get a fully personalized, CRO-optimized page in under 30 seconds.</p>
        </div>

        {/* Inputs */}
        {!isProcessing && step !== "done" && (
          <>
            <div style={s.grid2}>
              {/* Ad Creative */}
              <div style={{ ...s.card, borderColor: "rgba(99,102,241,0.15)" }}>
                <div style={s.cardLabel}>
                  <div style={s.iconBox("rgba(99,102,241,0.2)")}>🎯</div>
                  <span style={s.labelText}>Ad Creative</span>
                  <span style={s.mono}>01</span>
                </div>
                <div style={s.tabRow}>
                  {(["url", "upload"] as AdInputMode[]).map(mode => (
                    <button key={mode} onClick={() => setAdInputMode(mode)} style={s.tab(adInputMode === mode)}>
                      {mode === "url" ? "🔗 Image URL" : "⬆ Upload"}
                    </button>
                  ))}
                </div>
                {adInputMode === "url" ? (
                  <input style={s.input} type="url" value={adImageUrl} onChange={e => { setAdImageUrl(e.target.value); setAdPreviewUrl(e.target.value); }} placeholder="https://example.com/ad-creative.jpg" />
                ) : (
                  <div {...getRootProps()} style={s.dropzone(isDragActive)}>
                    <input {...getInputProps()} />
                    {adImageFile
                      ? <p style={{ color: "#4ade80", fontSize: 13, margin: 0 }}>✓ {adImageFile.name}</p>
                      : <><p style={{ color: "rgba(255,255,255,0.25)", fontSize: 13, margin: "0 0 4px" }}>{isDragActive ? "Drop it!" : "Drag & drop or click"}</p><p style={{ color: "rgba(255,255,255,0.15)", fontSize: 11, margin: 0 }}>PNG, JPG, WebP</p></>}
                  </div>
                )}
                {adPreviewUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={adPreviewUrl} alt="Ad preview" style={s.previewImg} onError={() => setAdPreviewUrl("")} />
                )}
              </div>

              {/* Landing Page */}
              <div style={{ ...s.card, borderColor: "rgba(168,85,247,0.15)" }}>
                <div style={s.cardLabel}>
                  <div style={s.iconBox("rgba(168,85,247,0.2)")}>🌐</div>
                  <span style={s.labelText}>Landing Page URL</span>
                  <span style={s.mono}>02</span>
                </div>
                <input style={{ ...s.input, marginBottom: 16 }} type="url" value={landingPageUrl} onChange={e => setLandingPageUrl(e.target.value)} placeholder="https://yourwebsite.com/landing-page" />
                <div style={s.featureRow}>
                  {[
                    ["🤖", "#6366f1", "AI vision reads your ad creative"],
                    ["🌐", "#a855f7", "Scrapes & analyzes your landing page"],
                    ["📈", "#ec4899", "Detects messaging gaps automatically"],
                    ["🛡", "#4ade80", "Applies CRO best practices"],
                  ].map(([icon, , text]) => (
                    <div key={text} style={s.featureItem}><span>{icon}</span>{text}</div>
                  ))}
                </div>
              </div>
            </div>

            {error && <div style={s.errorBox}>⚠ {error}</div>}

            <div style={s.btnRow}>
              <button onClick={() => handleAnalyze(false)} style={s.btnMain}>✦ Personalize Landing Page →</button>
              <button onClick={() => handleAnalyze(true)} style={s.btnSecondary}>Try Demo</button>
            </div>

            <div style={s.statsRow}>
              {[["34%", "Avg CRO Lift"], ["<30s", "Analysis Time"], ["5+", "Elements Optimized"]].map(([v, l]) => (
                <div key={l} style={s.statItem}>
                  <div style={s.statVal}>{v}</div>
                  <div style={s.statLabel}>{l}</div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Processing */}
        {isProcessing && (
          <div style={s.processingBox}>
            <div style={s.spinnerWrap}>⚙</div>
            <p style={{ fontSize: 20, fontWeight: 700, margin: "0 0 8px", fontFamily: "'Space Grotesk', sans-serif" }}>
              {step === "scraping" ? "Scraping your landing page..." : "AI is analyzing..."}
            </p>
            <p style={{ fontSize: 13, color: "rgba(255,255,255,0.3)", margin: 0 }}>
              {step === "scraping" ? "Reading page structure, headings, CTAs & copy" : "Gemini Vision is analyzing your ad and detecting gaps"}
            </p>
            <div style={s.stepRow}>
              {[["scraping", "Scraping page"], ["analyzing", "AI analyzing"], ["done", "Complete"]].map(([id, label], i) => {
                const idx = stepStates.indexOf(step);
                const state = id === step ? "active" : i < idx ? "done" : "idle";
                return (
                  <span key={id} style={s.stepPill(state as "active" | "done" | "idle")}>
                    {state === "active" ? "⟳" : state === "done" ? "✓" : "○"} {label}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {/* Results */}
        {result && step === "done" && (
          <div>
            <div style={s.resultsTopBar}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 13, color: "#4ade80", fontWeight: 500 }}>✓ Analysis complete</span>
                <span style={{ fontSize: 12, color: "rgba(255,255,255,0.2)" }}>· {result.personalizations.length} elements personalized</span>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={reset} style={s.smallBtn()}>↺ New</button>
                <button onClick={downloadHtml} style={s.smallBtn("rgba(99,102,241,0.6)")}>⬇ Export HTML</button>
              </div>
            </div>

            {/* Score */}
            <div style={s.scoreCard}>
              <div style={s.scoreRow}>
                <div style={{ textAlign: "center" }}>
                  <p style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", margin: "0 0 4px" }}>Before</p>
                  <p style={s.scoreNum("#f87171")}>{result.croScore.before}</p>
                </div>
                <div style={s.progressBar}><div style={{ height: "100%", width: `${result.croScore.before}%`, background: "rgba(248,113,113,0.6)", borderRadius: 3 }} /></div>
                <span style={{ fontSize: 18 }}>📈</span>
                <div style={s.progressBar}><div style={{ height: "100%", width: `${result.croScore.after}%`, background: "linear-gradient(90deg,#6366f1,#a855f7)", borderRadius: 3 }} /></div>
                <div style={{ textAlign: "center" }}>
                  <p style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", margin: "0 0 4px" }}>After</p>
                  <p style={{ ...s.scoreNum("#a855f7"), background: "linear-gradient(135deg,#6366f1,#a855f7)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>{result.croScore.after}</p>
                </div>
                <div style={{ paddingLeft: 16, borderLeft: "1px solid rgba(255,255,255,0.07)" }}>
                  <p style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", margin: "0 0 4px" }}>Lift</p>
                  <p style={s.scoreNum("#4ade80")}>+{result.croScore.after - result.croScore.before}</p>
                </div>
              </div>
              <div style={s.tagRow}>{result.croScore.improvements.map((imp, i) => <span key={i} style={s.tag}>✓ {imp}</span>)}</div>
            </div>

            {/* Output Tabs */}
            <div style={s.tabsRow}>
              {([["preview", "👁 Preview"], ["changes", "✦ Changes"], ["insights", "📊 Insights"], ["code", "⟨/⟩ HTML"]] as [OutputTab, string][]).map(([id, label]) => (
                <button key={id} onClick={() => setActiveTab(id)} style={s.outputTab(activeTab === id)}>{label}</button>
              ))}
            </div>

            {activeTab === "preview" && (
              <div style={s.previewWrap}>
                <div style={s.previewBar}>
                  <div style={s.trafficLights}>
                    <div style={{ width: 10, height: 10, borderRadius: "50%", background: "rgba(239,68,68,0.5)" }} />
                    <div style={{ width: 10, height: 10, borderRadius: "50%", background: "rgba(234,179,8,0.5)" }} />
                    <div style={{ width: 10, height: 10, borderRadius: "50%", background: "rgba(74,222,128,0.5)" }} />
                  </div>
                  <span style={{ fontSize: 11, color: "rgba(255,255,255,0.25)" }}>Personalized Preview</span>
                  <span style={{ fontSize: 10, color: "rgba(255,255,255,0.15)" }}>sandboxed</span>
                </div>
                <iframe srcDoc={result.personalizedHtml} style={{ width: "100%", height: 560, border: "none", background: "#fff" }} title="Preview" sandbox="allow-same-origin" />
              </div>
            )}

            {activeTab === "changes" && (
              <div>
                {result.personalizations.map((p, i) => (
                  <div key={i} style={s.changeCard}>
                    <div style={s.changeHeader} onClick={() => setExpandedCard(expandedCard === i ? null : i)}>
                      <div style={s.changeHeaderLeft}>
                        <div style={s.numBadge}>{i + 1}</div>
                        <div>
                          <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: "rgba(255,255,255,0.8)" }}>{p.element}</p>
                          <p style={{ margin: "2px 0 0", fontSize: 11, color: "rgba(255,255,255,0.3)" }}>{p.reason}</p>
                        </div>
                      </div>
                      <span style={{ color: "rgba(255,255,255,0.2)", fontSize: 12 }}>{expandedCard === i ? "▲" : "▼"}</span>
                    </div>
                    {expandedCard === i && (
                      <div style={s.diffGrid}>
                        <div style={s.diffBox("old")}>
                          <p style={s.diffLabel("old")}>Original</p>
                          <p style={{ margin: 0, fontSize: 12, color: "rgba(255,255,255,0.5)", lineHeight: 1.5 }}>{p.original}</p>
                        </div>
                        <div style={s.diffBox("new")}>
                          <p style={s.diffLabel("new")}>Personalized</p>
                          <p style={{ margin: 0, fontSize: 12, color: "rgba(255,255,255,0.8)", lineHeight: 1.5 }}>{p.personalized}</p>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {activeTab === "insights" && (
              <div style={s.insightGrid}>
                <div style={s.insightCard}>
                  <p style={s.insightTitle}>🎯 Ad Analysis</p>
                  {[["Main Message", result.adAnalysis.mainMessage], ["Target Audience", result.adAnalysis.targetAudience], ["Offer", result.adAnalysis.offer], ["Tone", result.adAnalysis.tone], ["Ad CTA", result.adAnalysis.cta]].map(([label, value]) => (
                    <div key={label} style={s.insightField}>
                      <p style={s.insightFieldLabel}>{label}</p>
                      <p style={{ ...s.insightFieldValue, margin: 0 }}>{value}</p>
                    </div>
                  ))}
                </div>
                <div style={s.insightCard}>
                  <p style={s.insightTitle}>🌐 Page Analysis</p>
                  {[["Current Headline", result.pageAnalysis.currentHeadline], ["Current CTA", result.pageAnalysis.currentCta], ["Messaging Match", result.pageAnalysis.messagingMatch]].map(([label, value]) => (
                    <div key={label} style={s.insightField}>
                      <p style={s.insightFieldLabel}>{label}</p>
                      <p style={{ ...s.insightFieldValue, margin: 0, color: label === "Messaging Match" ? (value === "good" ? "#4ade80" : value === "fair" ? "#facc15" : "#f87171") : "rgba(255,255,255,0.7)" }}>{value}</p>
                    </div>
                  ))}
                  <p style={{ ...s.insightFieldLabel, marginTop: 8 }}>Gaps Found</p>
                  {result.pageAnalysis.gaps.map((g, i) => (
                    <p key={i} style={{ margin: "4px 0", fontSize: 12, color: "rgba(255,255,255,0.5)", display: "flex", alignItems: "flex-start", gap: 6 }}>⚠ {g}</p>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "code" && (
              <div style={s.codeWrap}>
                <div style={s.codeBar}>
                  <span style={{ fontSize: 12, color: "rgba(255,255,255,0.3)" }}>⟨/⟩ Generated HTML</span>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={copyHtml} style={s.smallBtn()}>{copied ? "✓ Copied!" : "Copy"}</button>
                    <button onClick={downloadHtml} style={s.smallBtn("rgba(99,102,241,0.6)")}>Download</button>
                  </div>
                </div>
                <pre style={s.pre}><code>{result.personalizedHtml}</code></pre>
              </div>
            )}
          </div>
        )}
      </div>

      <footer style={s.footer}>AdSync AI · Built for Troopod · Powered by Gemini 1.5 Flash</footer>
    </div>
  );
}