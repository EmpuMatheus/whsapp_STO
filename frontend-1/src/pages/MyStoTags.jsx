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
      const openIds = filteredRows.filter(r => r.status !== "CLOSED").map(r => r.id);
      setSelectedIds(new Set(openIds));
      setSelectAll(true);
    }
  };

  const toggleSelect = (id, status) => {
    if (status === "CLOSED") return;
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelectedIds(next);
    setSelectAll(false);
  };

  /* ================= SCAN → redirect ke Input Whs Digital ================= */
  const handleScanResult = async (decodedText) => {
    const qrText = decodedText.trim();
    setShowScanner(false);
    try {
      await api.get(`/sto-tags/by-qr/${qrText}`);
    } catch {
      alert("Tag QR tidak ditemukan atau sudah digunakan");
      return;
    }
    navigate(`/whs?tag=${encodeURIComponent(qrText)}`);
  };

  /* ================= RECOUNT ================= */
  const handleRecount = (tagQr) => {
    navigate(`/whs?tag=${encodeURIComponent(tagQr)}`);
  };

  /* ================= MULTI PRINT ================= */
  const handleMultiPrint = async () => {
    if (selectedIds.size === 0) {
      alert("Silakan pilih minimal 1 tag untuk dicetak.");
      return;
    }
    const selectedTags = filteredRows.filter(r => selectedIds.has(r.id));
    const tagsData = selectedTags.map(r => ({
      tag_qr: r.tag_qr,
      description: r.description,
      counter_name: r.counter_name,
      verificator_name: r.verificator_name || "-",
      location_name: r.location_name
    }));
    await generateTagPDF({ tags: tagsData });
  };

  /* ================= DERIVED ================= */
  const isClosed = (status) => status === "CLOSED";

  return (
    <div>
      <Navbar />

      <div className="p-4 max-w-6xl mx-auto">
        <h2 className="text-2xl font-bold mb-4">My STO Tags</h2>

        {/* HEADER: SEARCH + PRINT TAG + SCAN QR */}
        <div className="flex gap-2 mb-4">
          <input
            type="text"
            placeholder="Search Tag / Description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border px-3 py-2 rounded flex-1"
          />

          <button
            onClick={handleMultiPrint}
            disabled={selectedIds.size === 0}
            className="bg-gray-700 text-white px-4 py-2 rounded whitespace-nowrap disabled:opacity-40"
          >
            🖨 Print Tag
          </button>

          <button
            onClick={() => setShowScanner(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded whitespace-nowrap"
          >
            📷 Scan QR
          </button>
        </div>

        {/* QR SCANNER MODAL */}
        {showScanner && (
          <QRScanner
            onResult={handleScanResult}
            onClose={() => setShowScanner(false)}
          />
        )}

        <div className="bg-white rounded shadow overflow-x-auto">
          {loading ? (
            <div className="p-6 text-center">Loading...</div>
          ) : (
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
                  <th className="p-2 w-10">
                    <input
                      type="checkbox"
                      checked={selectAll && filteredRows.length > 0}
                      onChange={handleSelectAll}
                      className="cursor-pointer"
                    />
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-6 text-center text-gray-500">
                      Tidak ada data
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((r) => (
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
                              : "bg-yellow-100 text-yellow-700"
                          }`}
                        >
                          {isClosed(r.status) ? "COMPLETED" : "OPEN"}
                        </span>
                      </td>

                      <td className="p-2 text-xs">
                        {r.scanned_at
                          ? new Date(r.scanned_at).toLocaleString("id-ID")
                          : "-"}
                      </td>

                      <td className="p-2">
                        <button
                          onClick={() => handleRecount(r.tag_qr)}
                          disabled={!isClosed(r.status)}
                          className={`px-2 py-1 rounded text-xs font-bold ${
                            isClosed(r.status)
                              ? "bg-blue-500 text-white hover:bg-blue-600"
                              : "bg-gray-200 text-gray-400 cursor-not-allowed"
                          }`}
                        >
                          Recount
                        </button>
                      </td>

                      <td className="p-2 text-center">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(r.id)}
                          disabled={isClosed(r.status)}
                          onChange={() => toggleSelect(r.id, r.status)}
                          className="cursor-pointer"
                        />
                      </td>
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
