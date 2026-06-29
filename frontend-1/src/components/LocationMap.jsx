import React, { useEffect, useState, useRef, useMemo } from "react";
import api from "../api";
import svgRaw from "../assets/layout_location.svg?raw";

/* ================= NORMALISASI ================= */
function normalize(s) {
  return (s || "").toUpperCase().replace(/\s+/g, "").replace(/\./g, "");
}

/* Explicit mapping SVG code → database loc_code (for safety) */
const CODE_MAP = {
  "SATPAM":"SATPAM", "PRM":"PRM", "STAFING":"STAFING", "MUSHOLA":"MUSHOLA",
  "RISTIRAHAT":"RISTIRAHAT", "BEACUKAI":"BEACUKAI",
  "KEDIA":"KEDIA", "KEDIB":"KEDIB", "BOILER":"BOILER", "KM":"KM",
  "LOGISTIK":"LOGISTIK", "PSM":"PSM",
  "TEKNIK":"TEKNIK", "INCOMING":"INCOMING", "P4":"P4",
  "PROD2":"PROD2", "PROD3":"PROD3", "PROD4":"PROD4", "PROD5":"PROD5",
  "GUDANGWHS":"GUDANGWHS", "GUDANGP5":"GUDANGP5",
  "KOLAM":"KOLAM", "REVISIVENEER":"REVISIVENEER", "TEPUNG":"TEPUNG",
  "FINISHING":"FINISHING", "QC":"QC", "RMP":"RMP",
};

/* ================= WARNA ================= */
function getStyle(pct, hasTags) {
  if (!hasTags) return { f: "rgba(156,163,175,0.20)", s: "rgba(156,163,175,0.5)",  pc: "#9ca3af" };
  if (pct === 100) return { f: "rgba(34,197,94,0.25)",   s: "rgba(34,197,94,0.8)",   pc: "#16a34a" };
  if (pct >= 1)    return { f: "rgba(234,179,8,0.25)",   s: "rgba(234,179,8,0.8)",   pc: "#ca8a04" };
  return                 { f: "rgba(239,68,68,0.25)",    s: "rgba(239,68,68,0.8)",    pc: "#dc2626" };
}

const hiddenPctStyle = ` 
  #location-areas text.loc-pct { display: none !important; }
  #location-areas text:not(.loc-name) { fill: #ffffff !important; }
  #location-areas text.loc-name { opacity: 0 !important; }
`; 

export default function LocationMap() {
  const [dbLocations, setDbLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tip, setTip] = useState(null);
  const wrapRef = useRef(null);
  const tipRef = useRef(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await api.get("/dashboard/location-progress");
        const data = Array.isArray(res.data) ? res.data : [];
        console.log("=== LOCATION API ===");
        data.forEach(d => console.log(`  loc_code="${d.loc_code}" loc_name="${d.loc_name}" total_tags=${d.total_tags}`));
        setDbLocations(data);
      } catch { setDbLocations([]); }
      setLoading(false);
    })();
  }, []);

  /* ================= BUILD SVG ================= */
  const svgHtml = useMemo(() => {
    /* Build lookup: primary by loc_code, fallback by normalized loc_name */
    const byCode = {};
    const byNorm = {};
    for (const loc of dbLocations) {
      if (loc.loc_code) byCode[loc.loc_code.toUpperCase()] = loc;
      byNorm[normalize(loc.loc_name)] = loc;
    }

    console.log("=== LOOKUP MAP ===");
    console.log("byCode keys:", Object.keys(byCode));
    console.log("byNorm keys:", Object.keys(byNorm));

    const findLoc = (svgId) => {
      const mapped = CODE_MAP[svgId.toUpperCase()];
      if (mapped && byCode[mapped]) return byCode[mapped];
      const id = svgId.toUpperCase();
      return byCode[id] || byNorm[normalize(id)] || null;
    };

    let html = svgRaw
      .replace("viewBox=\"0 0 1402 1122\"", "viewBox=\"0 0 1402 1122\" preserveAspectRatio=\"xMidYMid meet\"")
      .replace("<svg", "<svg style=\"width:100%;height:auto\"");

    /* Replace rect fill/stroke */
    html = html.replace(
      /<rect\s+([^>]*id="([^"]+)"[^>]*)\/>/g,
      (m, attrs, id) => {
        const loc = findLoc(id);
        console.log(`  SVG rect id="${id}" -> ${loc ? `FOUND (${loc.loc_name})` : "NOT FOUND"}`);
        const total = loc?.total_tags || 0;
        const completed = loc?.completed_tags || 0;
        const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
        const s = getStyle(pct, total > 0);
        return `<rect ${attrs} fill="${s.f}" stroke="${s.s}" stroke-width="2" class="loc-area" data-code="${id}" />`;
      }
    );

    return html;
  }, [dbLocations]);

  /* ================= NATIVE EVENTS ================= */
  useEffect(() => {
    const root = wrapRef.current;
    if (!root) return;
    const rects = root.querySelectorAll(".loc-area");
    const handlers = [];

    const findLoc = (id) => {
      const byCode = dbLocations.find(l => l.loc_code?.toUpperCase() === id.toUpperCase());
      if (byCode) return byCode;
      return dbLocations.find(l => normalize(l.loc_name) === normalize(id)) || null;
    };

    for (const rect of rects) {
      const id = rect.getAttribute("data-code");
      if (!id) continue;

      const onEnter = (e) => {
        const loc = findLoc(id);
        console.log("HOVER SVG:", id, "→", loc ? loc.loc_name : "NOT IN DB");
        const total = loc?.total_tags || 0;
        const completed = loc?.completed_tags || 0;
        const open = loc?.open_tags || 0;
        const recount = loc?.recount_tags || 0;
        const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
        rect.setAttribute("stroke-width", "3.5");
        rect.setAttribute("stroke-opacity", "1");
        const d = {
          name: loc?.loc_name || id, total, completed, open, recount, pct, hasData: !!loc,
          assignments: loc?.assignments || [],
          x: e.clientX, y: e.clientY
        };
        tipRef.current = d;
        setTip(d);
      };

      const onMove = (e) => {
        if (!tipRef.current) return;
        setTip(t => t ? { ...t, x: e.clientX, y: e.clientY } : t);
      };

      const onLeave = () => {
        tipRef.current = null; setTip(null);
        rect.setAttribute("stroke-width", "2");
        rect.setAttribute("stroke-opacity", "0.8");
      };

      rect.addEventListener("mouseenter", onEnter);
      rect.addEventListener("mousemove", onMove);
      rect.addEventListener("mouseleave", onLeave);
      handlers.push({ rect, onEnter, onMove, onLeave });
    }
    return () => { for (const h of handlers) h.rect.removeEventListener("mouseenter", h.onEnter), h.rect.removeEventListener("mousemove", h.onMove), h.rect.removeEventListener("mouseleave", h.onLeave); };
  }, [svgHtml, dbLocations]);

  /* ================= TOOLTIP POS ================= */
  const tipStyle = useMemo(() => {
    if (!tip) return {};
    let l = tip.x + 14, t = tip.y + 14;
    if (l + 260 > innerWidth - 10) l = tip.x - 270;
    if (t + 200 > innerHeight - 10) t = tip.y - 210;
    if (l < 10) l = 10; if (t < 10) t = 10;
    return { left: l, top: t };
  }, [tip]);

  /* ================= RENDER ================= */
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
      <style>{hiddenPctStyle}</style>
      <h3 className="font-semibold text-gray-800 mb-4">Peta Progress Location</h3>
      {loading ? (
        <div className="text-center py-8 text-gray-400">Memuat data location...</div>
      ) : (
        <div ref={wrapRef} className="overflow-auto" style={{ width: "100%" }}
             dangerouslySetInnerHTML={{ __html: svgHtml }} />
      )}
      {tip && (
        <div className="fixed z-[9999] bg-white text-gray-800 text-xs rounded-lg shadow-xl border border-gray-200 p-3 pointer-events-none"
             style={{ left: tipStyle.left, top: tipStyle.top, minWidth: 190 }}>
          <div className="font-bold text-sm mb-1 border-b border-gray-100 pb-1">{tip.name}</div>
          {tip.hasData ? (
            <React.Fragment>
              <div className="space-y-0.5">
                <div className="flex justify-between gap-4"><span className="text-gray-500">Progress</span><span className="font-bold">{tip.pct}%</span></div>
                <div className="flex justify-between gap-4"><span className="text-gray-500">Total Tag</span><span className="font-semibold">{tip.total}</span></div>
                <div className="flex justify-between gap-4"><span className="text-gray-500">Open</span><span className="font-semibold text-amber-600">{tip.open}</span></div>
                <div className="flex justify-between gap-4"><span className="text-gray-500">Completed</span><span className="font-semibold text-green-600">{tip.completed}</span></div>
                <div className="flex justify-between gap-4"><span className="text-gray-500">Recount</span><span className="font-semibold text-purple-600">{tip.recount}</span></div>
              </div>
              <div className="mt-2 pt-2 border-t border-gray-100">
                <div className="text-gray-500 font-medium mb-1">Assigned To</div>
                {tip.assignments.length > 0 ? (
                  <div className="space-y-0.5">
                    {tip.assignments.map(a => (
                      <div key={a.verificator_id} className="flex justify-between gap-4 text-[11px]">
                        <span className="text-gray-700">{a.verificator_name}</span>
                        <span className="font-semibold text-blue-600">({a.tag_count})</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-gray-400 italic">-</div>
                )}
              </div>
            </React.Fragment>
          ) : (
            <div className="text-gray-400 italic py-1">Belum ada tag pada location ini.</div>
          )}
        </div>
      )}
    </div>
  );
}