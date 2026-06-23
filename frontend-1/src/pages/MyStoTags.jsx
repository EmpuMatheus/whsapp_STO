import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import Navbar from "../components/Navbar";
import QRScanner from "../components/QRScanner";
import { generateTagPDF } from "../utils/generateTagPDF";

export default function MyStoTags() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [showScanner, setShowScanner] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [selectAll, setSelectAll] = useState(false);
  const [confirmData, setConfirmData] = useState(null);

  /* ================= LOAD ================= */
  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get("/sto-tags/my");
      setRows(res.data || []);
    } catch (err) {
      console.error(err);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  /* ================= SEARCH ================= */
  const filteredRows = rows.filter((r) => {
    const keyword = search.toLowerCase();
    return (
      r.tag_qr?.toLowerCase().includes(keyword) ||
      r.description?.toLowerCase().includes(keyword)
    );
  });

  /* ================= SELECT ALL (hanya OPEN) ================= */
  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedIds(new Set());
      setSelectAll(false);
    } else {
      const openIds = filteredRows.filter(r => r.status === "OPEN").map(r => r.id);
      setSelectedIds(new Set(openIds));
      setSelectAll(true);
    }
  };

  const toggleSelect = (id, status) => {
    if (status !== "OPEN") return;
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelectedIds(next);
    setSelectAll(false);
  };

  /* ================= SCAN → redirect / warning ================= */
  const handleScanResult = async (decodedText) => {
    const qrText = decodedText.trim();
    setShowScanner(false);
    try {
      const tagRes = await api.get(`/sto-tags/by-qr/${qrText}`);
      const tagStatus = tagRes.data?.status;
      if (tagStatus === "OPEN") {
        navigate(`/whs?tag=${encodeURIComponent(qrText)}`);
        return;
      }
      const whsRes = await api.get(`/whs/by-tag/${qrText}`);
      setConfirmData({ tagQr: qrText, whs: whsRes.data, status: tagStatus, source: "scan" });
    } catch {
      alert("Tag QR tidak ditemukan atau sudah digunakan");
    }
  };

  /* ================= RECOUNT ================= */
  const handleRecount = async (tagQr, status) => {
    if (status === "OPEN") {
      navigate(`/whs?tag=${encodeURIComponent(tagQr)}`);
      return;
    }
    try {
      const res = await api.get(`/whs/by-tag/${tagQr}`);
      setConfirmData({ tagQr, whs: res.data, status });
    } catch {
      navigate(`/whs?tag=${encodeURIComponent(tagQr)}`);
    }
  };

  const handleConfirmRecount = () => {
    if (confirmData) {
      navigate(`/whs?tag=${encodeURIComponent(confirmData.tagQr)}`);
    }
  };

  /* ================= MULTI PRINT ================= */
  const handleMultiPrint = async () => {
    if (selectedIds.size === 0) {
      alert("Silakan pilih minimal 1 tag untuk dicetak.");
      return;
    }
    const currentUser = JSON.parse(localStorage.getItem("user") || "null");
    const loginName = currentUser?.name || "Unknown User";
    const selectedTags = filteredRows.filter(r => selectedIds.has(r.id));
    const tagsData = selectedTags.map(r => ({
      tag_qr: r.tag_qr,
      description: r.description,
      counter_name: r.counter_name,
      location_name: r.location_name
    }));
    await generateTagPDF({ tags: tagsData, user_login: loginName });
  };

  /* ================= DERIVED ================= */
  const isClosed = (status) => status === "CLOSED";
  const isRecount = (status) => status === "RECOUNT";
  const canRecount = (status) => status === "CLOSED" || status === "RECOUNT";
  const getStatusLabel = (status) => {
    if (status === "CLOSED") return "COMPLETED";
    if (status === "RECOUNT") return "RECOUNT";
    return "OPEN";
  };

  return (
    <div>
      <Navbar />

      <div className="p-4 max-w-6xl mx-auto">
        <h2 className="text-2xl font-bold mb-4">My STO Tags</h2>

        {/* HEADER: SEARCH + PRINT TAG + SCAN QR */}
        <div className="flex flex-wrap gap-2 mb-4">
          <input
            type="text"
            placeholder="Search Tag / Description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border px-3 py-2 rounded w-full sm:flex-1 sm:w-auto text-sm"
          />

          <div className="flex gap-2 w-full sm:w-auto">
            <button
              onClick={handleMultiPrint}
              disabled={selectedIds.size === 0}
              className="bg-gray-700 text-white px-3 py-2 rounded whitespace-nowrap disabled:opacity-40 text-sm flex-1 sm:flex-none"
            >
              🖨 Print
            </button>

            <button
              onClick={() => setShowScanner(true)}
              className="bg-blue-600 text-white px-3 py-2 rounded whitespace-nowrap text-sm flex-1 sm:flex-none"
            >
              📷 Scan
            </button>
          </div>
        </div>

        {/* QR SCANNER MODAL */}
        {showScanner && (
          <QRScanner
            onResult={handleScanResult}
            onClose={() => setShowScanner(false)}
          />
        )}

        {loading ? (
          <div className="p-6 text-center">Loading...</div>
        ) : filteredRows.length === 0 ? (
          <div className="bg-white rounded shadow p-6 text-center text-gray-500">
            Tidak ada data
          </div>
        ) : (
          <>
            {/* ================= MOBILE: CARD LAYOUT ================= */}
            <div className="block md:hidden space-y-3">
              {filteredRows.map((r) => (
                <div key={r.id} className="bg-white rounded shadow p-3 border border-gray-100">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-mono text-xs font-bold truncate">{r.tag_qr}</p>
                      <p className="text-xs text-gray-600 mt-0.5">
                        {r.description || <span className="text-red-500 italic">(No Description)</span>}
                      </p>
                    </div>
                    <label className="flex items-center justify-center w-7 h-7 min-w-[28px] border rounded cursor-pointer hover:bg-gray-100">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(r.id)}
                        disabled={r.status !== "OPEN"}
                        onChange={() => toggleSelect(r.id, r.status)}
                        className="w-4 h-4 cursor-pointer"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-gray-500">
                    <span>Counter: {r.counter_name || "-"}</span>
                    <span>
                      Status:{' '}
                      <span className={`px-1.5 py-0.5 rounded text-xs font-bold ${
                        isClosed(r.status) ? "bg-green-100 text-green-700"
                        : isRecount(r.status) ? "bg-purple-100 text-purple-700"
                        : "bg-yellow-100 text-yellow-700"
                      }`}>
                        {getStatusLabel(r.status)}
                      </span>
                    </span>
                  </div>

                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">
                    <span className="text-xs text-gray-400">
                      {r.scanned_at ? new Date(r.scanned_at).toLocaleString("id-ID") : "-"}
                    </span>
                    {canRecount(r.status) ? (
                      <button
                        onClick={() => handleRecount(r.tag_qr, r.status)}
                            className="bg-blue-500 text-white px-3 py-1.5 rounded text-xs font-bold hover:bg-blue-600"
                      >
                        Recount
                      </button>
                    ) : (
                      <span className="text-xs text-gray-400">-</span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* ================= DESKTOP: TABLE ================= */}
            <div className="hidden md:block bg-white rounded shadow overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-gray-50">
                  <tr>
                    <th className="p-2">Tag QR</th>
                    <th className="p-2">Description</th>
                    <th className="p-2">Location</th>
                    <th className="p-2">Counter</th>
                    <th className="p-2">Status</th>
                    <th className="p-2">Scanned At</th>
                    <th className="p-2">Action</th>
                    <th className="p-2 w-12">
                      <input
                        type="checkbox"
                        checked={selectAll && filteredRows.length > 0}
                        onChange={handleSelectAll}
                        className="cursor-pointer w-4 h-4"
                      />
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredRows.map((r) => (
                    <tr key={r.id} className="border-t hover:bg-gray-50">
                      <td className="p-2 font-mono">{r.tag_qr}</td>

                      <td className="p-2">
                        {r.description || (
                          <span className="text-red-500 italic">
                            (No Description)
                          </span>
                        )}
                      </td>

                      <td className="p-2">{r.location_name || "-"}</td>
                      <td className="p-2">{r.counter_name || "-"}</td>

                      <td className="p-2">
                        <span
                          className={`px-2 py-1 rounded text-xs font-bold ${
                            isClosed(r.status)
                              ? "bg-green-100 text-green-700"
                              : isRecount(r.status)
                              ? "bg-purple-100 text-purple-700"
                              : "bg-yellow-100 text-yellow-700"
                          }`}
                        >
                          {getStatusLabel(r.status)}
                        </span>
                      </td>

                      <td className="p-2 text-xs">
                        {r.scanned_at
                          ? new Date(r.scanned_at).toLocaleString("id-ID")
                          : "-"}
                      </td>

                      <td className="p-2">
                        {canRecount(r.status) ? (
                          <button
                            onClick={() => handleRecount(r.tag_qr, r.status)}
                            className="bg-blue-500 text-white px-2 py-1 rounded text-xs font-bold hover:bg-blue-600"
                          >
                            Recount
                          </button>
                        ) : (
                          <span className="text-xs text-gray-400">-</span>
                        )}
                      </td>

                      <td className="p-2 text-center">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(r.id)}
                          disabled={r.status !== "OPEN"}
                          onChange={() => toggleSelect(r.id, r.status)}
                          className="cursor-pointer w-4 h-4"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* ================= RECONFIRM MODAL ================= */}
      {confirmData && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-md rounded shadow-lg p-5">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-2xl">⚠</span>
              <h3 className="font-bold text-lg text-orange-700">
                {confirmData.status === "CLOSED"
                  ? "Tag Sudah Pernah Diinput"
                  : "Tag Sudah Pernah Direcount"}
              </h3>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              {confirmData.status === "CLOSED"
                ? "Tag ini sudah pernah dilakukan stock opname. Jika Anda melanjutkan, hasil count sebelumnya akan diganti dengan data baru."
                : "Tag ini sudah pernah dilakukan Recount sebelumnya. Jika Anda melanjutkan, hasil Recount terakhir akan diganti dengan data baru."}
            </p>
            <p className="text-sm font-semibold mb-3">
              Apakah Anda yakin ingin melanjutkan Recount?
            </p>

            <div className="bg-gray-50 rounded p-3 space-y-1 text-sm mb-4">
              <InfoRow label="Tag QR" value={confirmData.whs.tag_qr} />
              <InfoRow label="Warehouse" value={confirmData.whs.whs_code} />
              <InfoRow label="Item Code" value={confirmData.whs.item_code} />
              <InfoRow label="Description" value={confirmData.whs.description} />
              <InfoRow label="First Count" value={confirmData.whs.first_count_pcs} />
              <InfoRow label="Current Count" value={confirmData.whs.count_pcs} />
              {confirmData.status === "CLOSED" ? (
                <>
                  <InfoRow label="Tanggal Input Terakhir" value={confirmData.whs.created_at ? new Date(confirmData.whs.created_at).toLocaleString("id-ID") : "-"} />
                  <InfoRow label="User Terakhir" value={confirmData.whs.verificator_name || "-"} />
                </>
              ) : (
                <>
                  <InfoRow label="Last Recount Date" value={confirmData.whs.recount_at ? new Date(confirmData.whs.recount_at).toLocaleString("id-ID") : "-"} />
                  <InfoRow label="Last Recount By" value={confirmData.whs.recount_by_name || "-"} />
                </>
              )}
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setConfirmData(null)}
                className="bg-gray-400 text-white flex-1 py-2 rounded font-semibold hover:bg-gray-500"
              >
                Batal
              </button>
              <button
                onClick={handleConfirmRecount}
                className="bg-red-600 text-white flex-1 py-2 rounded font-semibold hover:bg-red-700"
              >
                Lanjut Recount
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-gray-500">{label}</span>
      <span className="font-semibold text-right">{value ?? "-"}</span>
    </div>
  );
}
