import React, { useEffect, useState } from "react";
import api from "../api";
import Navbar from "../components/Navbar";

export default function StoTags() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get("/list-tags");
      setRows(res.data || []);
    } catch {
      alert("Gagal load STO Tags");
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

      <div className="p-4 max-w-7xl mx-auto">
        <h2 className="text-2xl font-bold mb-4">STO Tags</h2>

        <div className="bg-white rounded shadow overflow-x-auto">
          {loading ? (
            <div className="p-6 text-center">Loading...</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-100 border-b">
                <tr>
                  <th className="p-2">Tag</th>
                  <th className="p-2">Warehouse</th>
                  <th className="p-2">Item Code</th>
                  <th className="p-2">Verificator</th>
                  <th className="p-2">Counter</th>
                  <th className="p-2 text-center">Status</th>
                  <th className="p-2">Created</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-gray-500">
                      Tidak ada data
                    </td>
                  </tr>
                ) : (
                  rows.map(r => (
                    <tr key={r.id} className="border-t hover:bg-gray-50">
                      <td className="p-2 font-mono">{r.tag_no}</td>
                      <td className="p-2">{r.whs_code}</td>
                      <td className="p-2">{r.item_code}</td>
                      <td className="p-2">{r.verificator_name}</td>
                      <td className="p-2">{r.counter_name}</td>
                      <td className="p-2 text-center">
                        <span
                          className={`px-2 py-1 rounded text-xs font-bold ${
                            r.status === "OPEN"
                              ? "bg-yellow-100 text-yellow-700"
                              : "bg-green-100 text-green-700"
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="p-2 text-xs">
                        {new Date(r.created_at).toLocaleString("id-ID")}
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
