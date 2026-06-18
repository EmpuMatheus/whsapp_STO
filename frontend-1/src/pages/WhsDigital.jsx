import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api";
import Navbar from "../components/Navbar";
import InputWhsDigital from "./InputWhsDigital";

const PAGE_SIZE = 100;

export default function WhsDigital() {
  const [searchParams] = useSearchParams();
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState("");
  const [showInput, setShowInput] = useState(false);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);

  /* ================= AUTO-OPEN INPUT MODAL dari URL ?tag=... ================= */
  useEffect(() => {
    const tagFromUrl = searchParams.get("tag");
    if (tagFromUrl) {
      setShowInput(true);
    }
  }, [searchParams]);

  /* ================= LOAD DATA ================= */
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.get("/whs");
      setRows(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Load WHS error:", err);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  /* ================= RESET PAGE ON SEARCH ================= */
  useEffect(() => {
    setPage(1);
  }, [search]);

  /* ================= FILTER ================= */
  const filteredRows = useMemo(() => {
    const q = search.toLowerCase();
    return rows.filter(r =>
      !q ||
      r.tag_qr?.toLowerCase().includes(q) ||
      r.item_code?.toLowerCase().includes(q) ||
      r.description?.toLowerCase().includes(q)
    );
  }, [rows, search]);

  /* ================= PAGINATION ================= */
  const totalPages = Math.ceil(filteredRows.length / PAGE_SIZE);

  const pagedRows = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredRows.slice(start, start + PAGE_SIZE);
  }, [filteredRows, page]);

  return (
    <div>
      <Navbar />

      <div className="p-4 max-w-7xl mx-auto">
        <h2 className="text-2xl font-bold mb-4">WHS Digital</h2>

        {/* ================= ACTION BAR ================= */}
        <div className="flex gap-2 mb-4">
          <input
            type="text"
            placeholder="Search tag QR / item code / description..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="border rounded p-2 flex-1"
          />

          <button
            onClick={() => setShowInput(true)}
            className="bg-blue-600 text-white px-4 rounded"
          >
            + Input WHS Digital
          </button>
        </div>

        {/* ================= INPUT MODAL ================= */}
        {showInput && (
          <InputWhsDigital
            onClose={() => setShowInput(false)}
            onSaved={() => {
              setShowInput(false);
              loadData();
            }}
          />
        )}

        {/* ================= TABLE ================= */}
        <div className="bg-white rounded shadow overflow-x-auto">
          {loading ? (
            <div className="p-6 text-center">Loading...</div>
          ) : (
            <>
              <table className="w-full text-sm">
                <thead className="border-b bg-gray-50">
                  <tr>
                    <th className="p-2">Tag QR</th>
                    <th className="p-2">Warehouse</th>
                    <th className="p-2">Item Code</th>
                    <th className="p-2">Description</th>
                    <th className="p-2 text-right">PCS</th>
                    <th className="p-2">Batch</th>
                    <th className="p-2">Kualitas</th>
                    <th className="p-2">Lokasi</th>
                    <th className="p-2">Remark</th>
                    <th className="p-2">Counter</th>
                    <th className="p-2">Verificator</th>
                    <th className="p-2">Scan At</th>
                  </tr>
                </thead>

                <tbody>
                  {pagedRows.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="p-6 text-center text-gray-500">
                        Tidak ada data
                      </td>
                    </tr>
                  ) : (
                    pagedRows.map(r => (
                      <tr key={r.id} className="border-t hover:bg-gray-50">
                        <td className="p-2">{r.tag_qr}</td>
                        <td className="p-2">{r.whs_code || "-"}</td>
                        <td className="p-2">{r.item_code || "-"}</td>
                        <td className="p-2">{r.description || "-"}</td>
                        <td className="p-2 text-right">{r.count_pcs ?? "-"}</td>
                        <td className="p-2">{r.batch || "-"}</td>
                        <td className="p-2">{r.kualitas || "-"}</td>
                        <td className="p-2">{r.location_name || "-"}</td>
                        <td className="p-2">{r.remark || "-"}</td>
                        <td className="p-2">{r.counter_name || "-"}</td>
                        <td className="p-2">{r.verificator_name || "-"}</td>
                        <td className="p-2 text-xs text-gray-500">
                          {r.created_at
                            ? new Date(r.created_at).toLocaleString("id-ID")
                            : "-"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              {/* ================= PAGINATION ================= */}
              <div className="flex justify-between items-center p-3 text-sm">
                <div>
                  Showing {(page - 1) * PAGE_SIZE + 1}–
                  {Math.min(page * PAGE_SIZE, filteredRows.length)} of{" "}
                  {filteredRows.length}
                </div>

                <div className="flex gap-2">
                  <button
                    disabled={page === 1}
                    onClick={() => setPage(p => p - 1)}
                    className="px-3 py-1 border rounded disabled:opacity-50"
                  >
                    Prev
                  </button>

                  <span>
                    Page {page} / {totalPages || 1}
                  </span>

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
  );
}
