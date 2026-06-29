import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import api from "../api";
import Navbar from "../components/Navbar";
import LocationMap from "../components/LocationMap";

const PAGE_SIZE = 100;

/* ================= HELPER COMPONENTS ================= */

function StatCard({ label, value, color, icon }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-white text-xl ${color}`}>
        {icon}
      </div>
      <div>
        <p className="text-xs text-gray-500 uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold mt-0.5">{value}</p>
      </div>
    </div>
  );
}

function ProgressBar({ value, label }) {
  const color = value >= 80 ? "bg-green-500" : value >= 50 ? "bg-yellow-500" : "bg-red-500";
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-gray-600 w-32 truncate">{label}</span>
      <div className="flex-1 bg-gray-200 rounded-full h-3 overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${value}%` }} />
      </div>
      <span className="text-sm font-semibold w-14 text-right">{value}%</span>
    </div>
  );
}

function DoughnutChart({ completed, open }) {
  const total = completed + open || 1;
  const pct = Math.round((completed / total) * 100);
  const conic = `conic-gradient(#10b981 0% ${pct}%, #f59e0b ${pct}% 100%)`;
  return (
    <div className="flex items-center gap-6">
      <div className="relative w-28 h-28">
        <div className="w-28 h-28 rounded-full" style={{ background: conic }} />
        <div className="absolute inset-3 bg-white rounded-full flex items-center justify-center">
          <span className="text-lg font-bold">{pct}%</span>
        </div>
      </div>
      <div className="space-y-2 text-sm">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-sm bg-green-500" />
          <span>Completed ({completed})</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-sm bg-amber-500" />
          <span>Open ({open})</span>
        </div>
      </div>
    </div>
  );
}

function ConditionBadge({ type }) {
  const styles = {
    PASS: "bg-green-600 text-white",
    OVER: "bg-red-600 text-white",
    MINUS: "bg-yellow-400 text-black"
  };
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-bold ${styles[type] || "bg-gray-200"}`}>
      {type}
    </span>
  );
}

/* ================= MAIN PAGE ================= */

export default function WhsDigital() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);

  const [summary, setSummary] = useState(null);
  const [perUser, setPerUser] = useState([]);
  const [perWarehouse, setPerWarehouse] = useState([]);
  const [locationProgress, setLocationProgress] = useState([]);
  const [recent, setRecent] = useState([]);
  const [verifiers, setVerifiers] = useState([]);
  const [loadingSummary, setLoadingSummary] = useState(true);

  /* ================= RECENT ACTIVITY FILTERS ================= */
  const [activitySearch, setActivitySearch] = useState("");
  const [activityUser, setActivityUser] = useState("");
  const [activityType, setActivityType] = useState("");
  const [activityDateFrom, setActivityDateFrom] = useState("");
  const [activityDateTo, setActivityDateTo] = useState("");

  useEffect(() => {
    const tagFromUrl = searchParams.get("tag");
    if (tagFromUrl) {
      navigate(`/input-whs-digital?tag=${encodeURIComponent(tagFromUrl)}`, { state: { from: '/whs' } });
    }
  }, [searchParams, navigate]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.get("/whs/summary");
      setRows(Array.isArray(res.data) ? res.data : []);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const loadDashboard = async () => {
    setLoadingSummary(true);
    try {
      const params = new URLSearchParams();
      if (activitySearch) params.set("search", activitySearch);
      if (activityUser) params.set("user", activityUser);
      if (activityType) params.set("activity_type", activityType);
      if (activityDateFrom) params.set("date_from", activityDateFrom);
      if (activityDateTo) params.set("date_to", activityDateTo);
      const qs = params.toString();
      const [sumRes, locRes] = await Promise.all([
        api.get(`/dashboard/summary${qs ? "?" + qs : ""}`),
        api.get("/dashboard/location-progress")
      ]);
      const d = sumRes.data || {};
      setSummary(d.stats || null);
      setPerUser(d.per_user || []);
      setPerWarehouse(d.per_warehouse || []);
      setVerifiers(d.verifiers || []);
      setRecent(d.recent || []);
      setLocationProgress(Array.isArray(locRes.data) ? locRes.data : []);
    } catch (e) {
      console.error("Dashboard load error:", e);
    } finally {
      setLoadingSummary(false);
    }
  };

  useEffect(() => {
    loadDashboard();
    loadData();
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [activitySearch, activityUser, activityType, activityDateFrom, activityDateTo]);

  useEffect(() => { setPage(1); }, [search]);

  const filteredRows = useMemo(() => {
    const q = search.toLowerCase();
    return rows.filter(r =>
      !q ||
      r.whs_code?.toLowerCase().includes(q) ||
      r.item_code?.toLowerCase().includes(q) ||
      r.description?.toLowerCase().includes(q)
    );
  }, [rows, search]);

  const totalPages = Math.ceil(filteredRows.length / PAGE_SIZE);
  const pagedRows = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredRows.slice(start, start + PAGE_SIZE);
  }, [filteredRows, page]);

  const stats = summary || {};

  /* condition logic */
  const getCondition = (selisih) => {
    if (selisih === 0) return "PASS";
    if (selisih < 0) return "MINUS";
    return "OVER";
  };

  const condColor = (selisih) => {
    if (selisih === 0) return "text-green-600 bg-green-50";
    if (selisih < 0) return "text-yellow-700 bg-yellow-50";
    return "text-red-600 bg-red-50";
  };

  const exportExcel = () => {
    if (filteredRows.length === 0) { alert("Tidak ada data untuk diexport"); return; }
    const data = filteredRows.map(r => {
      const selisih = (r.total_pcs_input || 0) - (r.on_hand_pcs || 0);
      return {
        Warehouse: r.whs_code,
        "Item Code": r.item_code,
        Description: r.description,
        "Total PCS Input": r.total_pcs_input,
        "On Hand PCS": r.on_hand_pcs,
        Selisih: selisih,
        Condition: getCondition(selisih)
      };
    });
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Stock Summary");
    XLSX.writeFile(wb, `Stock_Summary_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  return (
    <div>
      <Navbar />
      <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6">

        {/* ================= HEADER + QUICK ACTIONS ================= */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <h2 className="text-2xl font-bold">Dashboard STO BBP</h2>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => navigate("/onhand")}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm px-4 py-2 rounded-lg transition-colors"
            >
              Generate Tag
            </button>
            <button
              onClick={exportExcel}
              className="bg-green-600 hover:bg-green-700 text-white text-sm px-4 py-2 rounded-lg transition-colors"
            >
              Export Excel
            </button>
          </div>
        </div>

        {/* ================= 6 SUMMARY CARDS ================= */}
        {loadingSummary ? (
          <div className="text-center py-4 text-gray-400">Loading dashboard...</div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
            <StatCard label="Total Tags" value={stats.total_tags} color="bg-blue-500" icon="🏷" />
            <StatCard label="Open Tags" value={stats.open_tags} color="bg-amber-500" icon="📂" />
            <StatCard label="Completed Tags" value={stats.completed_tags} color="bg-green-500" icon="✅" />
            <StatCard label="Recount Tags" value={stats.recount_tags} color="bg-purple-500" icon="🔄" />
            <StatCard label="Progress" value={`${stats.progress_pct}%`} color="bg-purple-500" icon="📊" />
            <StatCard label="Total User" value={stats.total_users} color="bg-cyan-500" icon="👥" />
            <StatCard label="Total Warehouse" value={stats.total_warehouses} color="bg-rose-500" icon="🏭" />
          </div>
        )}

        {/* ================= DOUGHNUT CHART ================= */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h3 className="font-semibold text-gray-800 mb-4">Completion Status</h3>
          <DoughnutChart completed={stats.completed_tags || 0} open={stats.open_tags || 0} />
        </div>

        {/* ================= PROGRESS PER USER ================= */}
        {!loadingSummary && perUser.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <h3 className="font-semibold text-gray-800 mb-4">Progress Per User</h3>
            <div className="space-y-3">
              {perUser.map(u => (
                <ProgressBar key={u.user_id} label={u.user_name} value={u.progress_pct} />
              ))}
            </div>
          </div>
        )}

        {/* ================= PETA PROGRESS LOCATION ================= */}
        <LocationMap />

        {/* ================= PROGRESS PER LOCATION ================= */}
        {!loadingSummary && locationProgress.filter(l => l.total_tags > 0).length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <h3 className="font-semibold text-gray-800 mb-4">Progress Per Location</h3>
            <div className="space-y-2">
              {locationProgress
                .filter(l => l.total_tags > 0)
                .sort((a, b) => {
                  const pA = Math.round((a.completed_tags / a.total_tags) * 100);
                  const pB = Math.round((b.completed_tags / b.total_tags) * 100);
                  return pB - pA;
                })
                .map(l => (
                  <ProgressBar key={l.located_id} label={l.loc_name} value={Math.round((l.completed_tags / l.total_tags) * 100)} />
                ))}
            </div>
          </div>
        )}

        {/* ================= PROGRESS PER WAREHOUSE ================= */}
        {!loadingSummary && perWarehouse.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <h3 className="font-semibold text-gray-800 mb-4">Progress Per Warehouse</h3>
            <div className="space-y-2">
              {perWarehouse
                .sort((a, b) => b.progress_pct - a.progress_pct)
                .map(w => (
                  <ProgressBar key={w.whs_code} label={w.whs_code} value={w.progress_pct} />
                ))}
            </div>
          </div>
        )}

        {/* ================= RECENT ACTIVITY ================= */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
            <h3 className="font-semibold text-gray-800">Recent Activity</h3>
            {(activitySearch || activityUser || activityType || activityDateFrom || activityDateTo) && (
              <button
                onClick={() => { setActivitySearch(""); setActivityUser(""); setActivityType(""); setActivityDateFrom(""); setActivityDateTo(""); }}
                className="text-xs text-red-600 hover:text-red-800 border border-red-300 px-3 py-1 rounded"
              >
                ✕ Reset Filter
              </button>
            )}
          </div>

          {/* ================= FILTER ROW ================= */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 mb-4">
            <input
              type="text"
              placeholder="Cari Tag QR / Item / Deskripsi / User..."
              value={activitySearch}
              onChange={e => setActivitySearch(e.target.value)}
              className="border rounded px-3 py-2 text-xs w-full"
            />
            <select
              value={activityUser}
              onChange={e => setActivityUser(e.target.value)}
              className="border rounded px-3 py-2 text-xs w-full bg-white"
            >
              <option value="">Semua User</option>
              {verifiers.map(v => (
                <option key={v.id} value={v.name}>{v.name}</option>
              ))}
            </select>
            <select
              value={activityType}
              onChange={e => setActivityType(e.target.value)}
              className="border rounded px-3 py-2 text-xs w-full bg-white"
            >
              <option value="">Semua Aktivitas</option>
              <option value="FIRST COUNT">First Count</option>
              <option value="RECOUNT">Recount</option>
            </select>
            <input
              type="date"
              value={activityDateFrom}
              onChange={e => setActivityDateFrom(e.target.value)}
              className="border rounded px-3 py-2 text-xs w-full"
              placeholder="Dari Tanggal"
            />
            <input
              type="date"
              value={activityDateTo}
              onChange={e => setActivityDateTo(e.target.value)}
              className="border rounded px-3 py-2 text-xs w-full"
              placeholder="Sampai Tanggal"
            />
          </div>

          {loadingSummary ? (
            <div className="text-center py-6 text-gray-400">Memuat...</div>
          ) : recent.length === 0 ? (
            <p className="text-center text-gray-400 py-6">Tidak ada aktivitas ditemukan.</p>
          ) : (
            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 border-b sticky top-0">
                  <tr>
                    <th className="p-2 text-left whitespace-nowrap">Waktu</th>
                    <th className="p-2 text-left">User</th>
                    <th className="p-2 text-left">Aktivitas</th>
                    <th className="p-2 text-left">Tag QR</th>
                    <th className="p-2 text-left">WH</th>
                    <th className="p-2 text-left">Item Code</th>
                    <th className="p-2 text-left max-w-[150px]">Description</th>
                    <th className="p-2 text-right">PCS</th>
                    <th className="p-2 text-left">Batch</th>
                    <th className="p-2 text-left">Lokasi</th>
                    <th className="p-2 text-left max-w-[120px]">Remark</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map(r => (
                    <tr key={r.id} className="border-t hover:bg-gray-50">
                      <td className="p-2 whitespace-nowrap">{new Date(r.created_at).toLocaleString("id-ID")}</td>
                      <td className="p-2">{r.verificator_name || "-"}</td>
                      <td className="p-2">
                        <span className={`px-1.5 py-0.5 rounded text-xs font-bold ${
                          r.activity_type === "FIRST COUNT"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-purple-100 text-purple-700"
                        }`}>
                          {r.activity_type || "-"}
                        </span>
                      </td>
                      <td className="p-2 font-mono">{r.tag_qr}</td>
                      <td className="p-2">{r.whs_code || "-"}</td>
                      <td className="p-2">{r.item_code}</td>
                      <td className="p-2 max-w-[150px] truncate">{r.description || "-"}</td>
                      <td className="p-2 text-right font-semibold">{r.pcs ?? "-"}</td>
                      <td className="p-2">{r.batch || "-"}</td>
                      <td className="p-2">{r.location_name || "-"}</td>
                      <td className="p-2 max-w-[120px] truncate">{r.remark || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ================= STOCK OPNAME SUMMARY ================= */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h3 className="font-semibold text-gray-800 mb-4">Stock Opname Summary</h3>

          {/* SEARCH BAR */}
          <div className="flex flex-col sm:flex-row gap-2 mb-4">
            <input
              type="text"
              placeholder="Search warehouse / item code / description..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="border rounded-lg p-2 flex-1 text-sm"
            />
            <button
              onClick={() => navigate('/input-whs-digital', { state: { from: '/whs' } })}
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded-lg transition-colors whitespace-nowrap"
            >
              + Input WHS Digital
            </button>
          </div>

          {/* TABLE */}
          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-6 text-center text-gray-400">Loading...</div>
            ) : (
              <>
                <table className="w-full text-xs">
                  <thead className="border-b bg-gray-50">
                    <tr>
                      <th className="p-2 text-left">Warehouse</th>
                      <th className="p-2 text-left">Item Code</th>
                      <th className="p-2 text-left">Description</th>
                      <th className="p-2 text-right">Total PCS Input</th>
                      <th className="p-2 text-right">On Hand PCS</th>
                      <th className="p-2 text-right">Selisih</th>
                      <th className="p-2 text-center">Condition</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedRows.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-6 text-center text-gray-500">Tidak ada data</td>
                      </tr>
                    ) : (
                      pagedRows.map((r, i) => {
                        const totalPcs = r.total_pcs_input || 0;
                        const onHand = r.on_hand_pcs || 0;
                        const selisih = totalPcs - onHand;
                        const condition = getCondition(selisih);
                        const colorClass = condColor(selisih);
                        return (
                          <tr key={i} className="border-t hover:bg-gray-50">
                            <td className="p-2">{r.whs_code}</td>
                            <td className="p-2">{r.item_code}</td>
                            <td className="p-2 max-w-[200px] truncate">{r.description || "-"}</td>
                            <td className="p-2 text-right font-semibold">{totalPcs}</td>
                            <td className="p-2 text-right">{onHand}</td>
                            <td className={`p-2 text-right font-bold ${colorClass}`}>{selisih}</td>
                            <td className="p-2 text-center"><ConditionBadge type={condition} /></td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>

                {/* PAGINATION */}
                <div className="flex justify-between items-center p-3 text-sm">
                  <div className="text-gray-500">
                    Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filteredRows.length)} of {filteredRows.length}
                  </div>
                  <div className="flex gap-2">
                    <button
                      disabled={page === 1}
                      onClick={() => setPage(p => p - 1)}
                      className="px-3 py-1 border rounded disabled:opacity-50"
                    >
                      Prev
                    </button>
                    <span className="px-2 py-1">Page {page} / {totalPages || 1}</span>
                    <button
                      disabled={page === totalPages}
                      onClick={() => setPage(p => p + 1)}
                      className="px-3 py-1 border rounded disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
