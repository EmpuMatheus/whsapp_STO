import React, { useEffect, useState } from "react";
import api from "../api";
import Navbar from "../components/Navbar";

export default function MyStoTags() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get("/sto-tags/my");
      setRows(res.data || []);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div>
      <Navbar />

      <div className="p-4 max-w-6xl mx-auto">
        <h2 className="text-2xl font-bold mb-4">My STO Tags</h2>

        <div className="bg-white rounded shadow overflow-x-auto">
          {loading ? (
            <div className="p-6 text-center">Loading...</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="border-b bg-gray-50">
                <tr>
                  <th className="p-2">Tag QR</th>
                  <th className="p-2">Warehouse</th>
                  <th className="p-2">Item Code</th>
                  <th className="p-2">Status</th>
                  <th className="p-2">Scanned At</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-gray-500">
                      Tidak ada tag
                    </td>
                  </tr>
                ) : (
                  rows.map(r => (
                    <tr key={r.id} className="border-t">
                      <td className="p-2 font-mono">{r.tag_qr}</td>
                      <td className="p-2">{r.whs_code}</td>
                      <td className="p-2">{r.item_code}</td>
                      <td
                        className={`p-2 font-bold ${
                          r.status === "SCANNED"
                            ? "text-green-600"
                            : "text-orange-600"
                        }`}
                      >
                        {r.status}
                      </td>
                      <td className="p-2 text-xs">
                        {r.scanned_at
                          ? new Date(r.scanned_at).toLocaleString("id-ID")
                          : "-"}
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
