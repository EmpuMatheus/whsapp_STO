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

  /* ================= SCAN (GLOBAL) → redirect ke Input Whs Digital ================= */
  const handleScanResult = async (decodedText) => {
    const qrText = decodedText.trim();
    setShowScanner(false);

    // verifikasi tag exists dulu
    try {
      await api.get(`/sto-tags/by-qr/${qrText}`);
    } catch {
      alert("Tag QR tidak ditemukan atau sudah digunakan");
      return;
    }

    // redirect ke halaman Input Whs Digital dengan data tag
    navigate(`/whs?tag=${encodeURIComponent(qrText)}`);
  };

  /* ================= INPUT ================= */
  const handleInput = async (id) => {
    const qty = prompt("Masukkan qty:");
    if (!qty) return;

    try {
      await api.put(`/sto-tags/${id}/input`, {
        qty: Number(qty)
      });
      load();
    } catch (err) {
      alert(err.response?.data?.error || "Input gagal");
    }
  };

  /* ================= PRINT ================= */
  const handlePrint = async (row) => {
    try {
      const parts = row.tag_qr.split("-");

      await generateTagPDF({
        whs_code: parts[0],
        item_code: parts[1],
        description: row.description,

        start: 1,
        end: 1,

        counter_name: row.counter_name,
        verificator_name: row.verificator_name || "-",
        location_name: row.location_name
      });

    } catch (err) {
      console.error(err);
      alert("Gagal print");
    }
  };

  return (
    <div>
      <Navbar />

      <div className="p-4 max-w-6xl mx-auto">
        <h2 className="text-2xl font-bold mb-4">My STO Tags</h2>

        {/* SEARCH + GLOBAL SCAN BUTTON */}
        <div className="flex gap-2 mb-4">
          <input
            type="text"
            placeholder="Search Tag / Description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border px-3 py-2 rounded flex-1"
          />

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
                </tr>
              </thead>

              <tbody>
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-gray-500">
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

                      <td
                        className={`p-2 font-bold ${
                          r.status === "DONE"
                            ? "text-green-600"
                            : r.status === "SCANNED"
                            ? "text-blue-600"
                            : "text-orange-500"
                        }`}
                      >
                        {r.status}
                      </td>

                      <td className="p-2 text-xs">
                        {r.scanned_at
                          ? new Date(r.scanned_at).toLocaleString("id-ID")
                          : "-"}
                      </td>

                      <td className="p-2 flex gap-2">
                        {r.status === "SCANNED" && (
                          <button
                            onClick={() => handleInput(r.id)}
                            className="bg-green-500 text-white px-2 py-1 rounded text-xs"
                          >
                            Input
                          </button>
                        )}

                        <button
                          onClick={() => handlePrint(r)}
                          className="bg-gray-700 text-white px-2 py-1 rounded text-xs"
                        >
                          🖨 Print
                        </button>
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