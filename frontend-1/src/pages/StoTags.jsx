import React, { useEffect, useState } from "react";
import api from "../api";
import Navbar from "../components/Navbar";
import { generateTagPDF } from "../utils/generateTagPDF";

export default function StoTags() {
  const currentUser = JSON.parse(localStorage.getItem("user") || "null");
  const isAdmin = currentUser?.role === "admin";

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({ total: 0, completed: 0, pending: 0, percentage: 0 });
  const [users, setUsers] = useState([]);
  const [locations, setLocations] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState(isAdmin ? "" : String(currentUser?.id || ""));
  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedLocationId, setSelectedLocationId] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [selectAll, setSelectAll] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      api.get("/verifiers").then(res => setUsers(res.data || [])).catch(() => {});
    }
    api.get("/located").then(res => setLocations(res.data || [])).catch(() => {});
  }, [isAdmin]);

  const buildUrl = () => {
    const params = new URLSearchParams();
    if (selectedUserId) params.set("verificator_id", selectedUserId);
    if (selectedStatus) params.set("status", selectedStatus);
    if (selectedLocationId) params.set("located_id", selectedLocationId);
    const qs = params.toString();
    return qs ? `/list-tags?${qs}` : "/list-tags";
  };

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get(buildUrl());
      const data = res.data || {};
      setRows(Array.isArray(data.tags) ? data.tags : []);
      setSummary(data.summary || { total: 0, completed: 0, pending: 0, percentage: 0 });
    } catch {
      setRows([]);
      setSummary({ total: 0, completed: 0, pending: 0, percentage: 0 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [selectedUserId, selectedStatus, selectedLocationId]);

  /* ================= SELECT ALL ================= */
  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedIds(new Set());
      setSelectAll(false);
    } else {
      const allIds = filteredRows.map(r => r.id);
      setSelectedIds(new Set(allIds));
      setSelectAll(true);
    }
  };

  const toggleSelect = (id) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelectedIds(next);
    setSelectAll(false);
  };

  /* ================= MULTI PRINT (Admin Only) ================= */
  const handleMultiPrint = async () => {
    if (selectedIds.size === 0) {
      alert("Silakan pilih minimal 1 tag untuk dicetak.");
      return;
    }
    const selectedTags = rows.filter(r => selectedIds.has(r.id));
    const tagsData = selectedTags.map(r => ({
      tag_qr: r.tag_qr,
      whs_code: r.whs_code,
      item_code: r.item_code,
      description: r.description,
      counter_name: r.counter_name,
      verificator_name: r.verificator_name,
      location_name: r.location_name
    }));
    await generateTagPDF({ tags: tagsData });
  };

  const filteredRows = rows;

  const total = summary.total || 0;
  const completed = summary.completed || 0;
  const pending = summary.pending || 0;
  const pct = summary.percentage || 0;

  return (
    <div>
      <Navbar />
      <div className="p-4 max-w-7xl mx-auto">
        <h2 className="text-2xl font-bold mb-4">
          {isAdmin ? "Monitoring Tags" : `List Tags — ${currentUser?.name || ""}`}
        </h2>

        {/* ================= FILTER ROW ================= */}
        <div className="bg-white p-4 rounded shadow mb-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* USER FILTER */}
            <div className="flex items-center gap-2">
              <label className="font-semibold text-sm whitespace-nowrap">User :</label>
              {isAdmin ? (
                <select
                  value={selectedUserId}
                  onChange={e => setSelectedUserId(e.target.value)}
                  className="border p-2 rounded w-full bg-white"
                >
                  <option value="">Semua User</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>{u.name}</option>
                  ))}
                </select>
              ) : (
                <span className="text-sm font-semibold text-gray-700">{currentUser?.name || "-"}</span>
              )}
            </div>

            {/* STATUS FILTER */}
            <div className="flex items-center gap-2">
              <label className="font-semibold text-sm whitespace-nowrap">Status :</label>
              <select
                value={selectedStatus}
                onChange={e => setSelectedStatus(e.target.value)}
                className="border p-2 rounded w-full bg-white"
              >
              <option value="">Semua Status</option>
              <option value="OPEN">OPEN</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="RECOUNT_REQUEST">RECOUNT REQUEST</option>
              <option value="APPROVAL_SUCCESS">APPROVAL SUCCESS</option>
              <option value="RECOUNT">RECOUNT</option>
              </select>
            </div>

            {/* LOCATION FILTER */}
            <div className="flex items-center gap-2">
              <label className="font-semibold text-sm whitespace-nowrap">Location :</label>
              <select
                value={selectedLocationId}
                onChange={e => setSelectedLocationId(e.target.value)}
                className="border p-2 rounded w-full bg-white"
              >
                <option value="">Semua Location</option>
                {locations.map(l => (
                  <option key={l.id} value={l.id}>{l.loc_name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* ================= DASHBOARD CARDS ================= */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-4 mb-6">
          <div className="bg-white rounded shadow p-5 border-l-4 border-blue-500">
            <p className="text-sm text-gray-500 uppercase tracking-wide">Total Tags</p>
            <p className="text-3xl font-bold text-blue-600 mt-1">{total}</p>
          </div>
          <div className="bg-white rounded shadow p-5 border-l-4 border-green-500">
            <p className="text-sm text-gray-500 uppercase tracking-wide">Completed Tags</p>
            <p className="text-3xl font-bold text-green-600 mt-1">{completed}</p>
          </div>
          <div className="bg-white rounded shadow p-5 border-l-4 border-amber-500">
            <p className="text-sm text-gray-500 uppercase tracking-wide">Pending Tags</p>
            <p className="text-3xl font-bold text-amber-600 mt-1">{pending}</p>
          </div>
          <div className="bg-white rounded shadow p-5 border-l-4 border-orange-500">
            <p className="text-sm text-gray-500 uppercase tracking-wide">Recount Request</p>
            <p className="text-3xl font-bold text-orange-600 mt-1">{summary.recountRequest || 0}</p>
          </div>
          <div className="bg-white rounded shadow p-5 border-l-4 border-purple-500">
            <p className="text-sm text-gray-500 uppercase tracking-wide">Recount Tags</p>
            <p className="text-3xl font-bold text-purple-600 mt-1">{summary.recount || 0}</p>
          </div>
          <div className="bg-white rounded shadow p-5 border-l-4 border-purple-500">
            <p className="text-sm text-gray-500 uppercase tracking-wide">Completion %</p>
            <p className="text-3xl font-bold text-purple-600 mt-1">{pct}%</p>
          </div>
        </div>

        {/* ================= MULTI PRINT (Admin Only) ================= */}
        {isAdmin && (
          <div className="flex justify-end mb-3">
            <button
              onClick={handleMultiPrint}
              disabled={selectedIds.size === 0}
              className="bg-gray-700 text-white px-4 py-2 rounded whitespace-nowrap disabled:opacity-40 text-sm font-semibold"
            >
              🖨 Print Tag ({selectedIds.size})
            </button>
          </div>
        )}

        {/* ================= TABLE ================= */}
        <div className="bg-white rounded shadow overflow-x-auto">
          {loading ? (
            <div className="p-6 text-center">Loading...</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-100 border-b">
                  <tr>
                    <th className="p-2 text-left">#</th>
                    <th className="p-2 text-left">Tag QR</th>
                    <th className="p-2 text-left">Description</th>
                    <th className="p-2 text-left">Counter</th>
                    <th className="p-2 text-left">Location</th>
                    <th className="p-2 text-left">User</th>
                    <th className="p-2 text-center">Status</th>
                    <th className="p-2 text-left">Scanned At</th>
                    {isAdmin && <th className="p-2 text-center">Action</th>}
                    {isAdmin && (
                      <th className="p-2 w-12 text-center">
                        <input
                          type="checkbox"
                          checked={selectAll && rows.length > 0}
                          onChange={handleSelectAll}
                          className="cursor-pointer w-4 h-4"
                        />
                      </th>
                    )}
                  </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 10 : 8} className="p-6 text-center text-gray-500">
                      Tidak ada data
                    </td>
                  </tr>
                ) : (
                  rows.map((r, i) => (
                    <tr key={r.id} className="border-t hover:bg-gray-50">
                      <td className="p-2 text-xs text-gray-400">{r.id}</td>
                      <td className="p-2 font-mono text-xs">{r.tag_qr}</td>
                      <td className="p-2">{r.description || "-"}</td>
                      <td className="p-2">{r.counter_name || "-"}</td>
                      <td className="p-2">{r.location_name || "-"}</td>
                      <td className="p-2">{r.verificator_name || "-"}</td>
                      <td className="p-2 text-center">
                        <span
                          className={`px-2 py-1 rounded text-xs font-bold ${
                            r.status === "COMPLETED"
                              ? "bg-green-100 text-green-700"
                              : r.status === "RECOUNT_REQUEST"
                              ? "bg-orange-100 text-orange-700"
                              : r.status === "APPROVAL_SUCCESS"
                              ? "bg-blue-100 text-blue-700"
                              : r.status === "RECOUNT"
                              ? "bg-purple-100 text-purple-700"
                              : "bg-yellow-100 text-yellow-700"
                          }`}
                        >
                          {r.status === "APPROVAL_SUCCESS" ? "APPROVAL SUCCESS" : r.status}
                        </span>
                        {r.approval_status === "PENDING" && (
                          <span className="block text-xs text-orange-600 mt-0.5">Menunggu Approval</span>
                        )}
                      </td>
                      <td className="p-2 text-xs">
                        {r.scanned_at
                          ? new Date(r.scanned_at).toLocaleString("id-ID")
                          : "-"}
                      </td>
                      {isAdmin && (
                        <td className="p-2 text-center">
                          {r.status === "RECOUNT_REQUEST" && r.approval_status === "PENDING" ? (
                            <div className="flex gap-1 justify-center">
                              <button
                                onClick={async () => {
                                  if (!confirm(`Approve recount untuk tag ${r.tag_qr}?`)) return;
                                  try {
                                    await api.post("/sto-tags/approve-recount", { tag_qr: r.tag_qr });
                                    alert("Recount disetujui");
                                    load();
                                  } catch (err) {
                                    alert(err.response?.data?.error || "Gagal approve");
                                  }
                                }}
                                className="bg-green-600 text-white px-2 py-1 rounded text-xs font-bold hover:bg-green-700"
                              >
                                Approve
                              </button>
                              <button
                                onClick={async () => {
                                  if (!confirm(`Tolak recount untuk tag ${r.tag_qr}?`)) return;
                                  try {
                                    await api.post("/sto-tags/reject-recount", { tag_qr: r.tag_qr });
                                    alert("Permintaan recount ditolak");
                                    load();
                                  } catch (err) {
                                    alert(err.response?.data?.error || "Gagal reject");
                                  }
                                }}
                                className="bg-red-600 text-white px-2 py-1 rounded text-xs font-bold hover:bg-red-700"
                              >
                                Reject
                              </button>
                            </div>
                          ) : r.status === "APPROVAL_SUCCESS" ? (
                            <span className="text-xs text-blue-600 font-semibold">Approved</span>
                          ) : r.status === "RECOUNT" && r.approval_status === "APPROVED" ? (
                            <span className="text-xs text-green-600 font-semibold">Approved</span>
                          ) : r.approval_status === "REJECTED" ? (
                            <span className="text-xs text-red-600 font-semibold">Rejected</span>
                          ) : (
                            <span className="text-xs text-gray-400">-</span>
                          )}
                        </td>
                      )}
                      {isAdmin && (
                        <td className="p-2 text-center">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(r.id)}
                            onChange={() => toggleSelect(r.id)}
                            className="cursor-pointer w-4 h-4"
                          />
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
