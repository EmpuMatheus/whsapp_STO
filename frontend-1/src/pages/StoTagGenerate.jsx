import React, { useEffect, useState } from "react";
import api from "../api";
import Navbar from "../components/Navbar";

export default function StoTagGenerate() {
  const [form, setForm] = useState({
    whs_code: "",
    item_code: "",
    start_tag: "",
    end_tag: "",
    verifier_id: ""
  });

  const [verifiers, setVerifiers] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get("/verifiers").then(res => setVerifiers(res.data || []));
  }, []);

  const submit = async () => {
    const { whs_code, item_code, start_tag, end_tag, verifier_id } = form;
    if (!whs_code || !item_code || !start_tag || !end_tag || !verifier_id) {
      return alert("Semua field wajib diisi");
    }

    setLoading(true);
    try {
      const res = await api.post("/sto-tags/generate", {
        whs_code,
        item_code,
        start_tag: Number(start_tag),
        end_tag: Number(end_tag),
        verifier_id
      });

      alert(
        `Berhasil generate\nInserted: ${res.data.inserted}\nSkipped: ${res.data.skipped}`
      );
    } catch (e) {
      alert(e.response?.data?.error || "Gagal generate tag");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Navbar />
      <div className="p-4 max-w-xl mx-auto">
        <h2 className="text-2xl font-bold mb-4">Generate STO Tags</h2>

        {[
          ["Warehouse", "whs_code"],
          ["Item Code", "item_code"],
          ["Start Tag", "start_tag"],
          ["End Tag", "end_tag"]
        ].map(([label, key]) => (
          <input
            key={key}
            placeholder={label}
            value={form[key]}
            onChange={e => setForm({ ...form, [key]: e.target.value })}
            className="border p-2 w-full mb-2"
          />
        ))}

        <select
          value={form.verifier_id}
          onChange={e => setForm({ ...form, verifier_id: e.target.value })}
          className="border p-2 w-full mb-3"
        >
          <option value="">-- pilih verifikator --</option>
          {verifiers.map(v => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>

        <button
          disabled={loading}
          onClick={submit}
          className="bg-blue-600 text-white w-full py-2 rounded"
        >
          {loading ? "Processing..." : "Generate Tags"}
        </button>
      </div>
    </div>
  );
}
