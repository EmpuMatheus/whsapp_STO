import React, { useEffect, useState } from "react";
import api from "../api";
import { generateTagPDF } from "../utils/generateTagPDF";

export default function PrintAssignStoTagModal({ open, onClose, item }) {
  const [startTag, setStartTag] = useState(1);
  const [endTag, setEndTag] = useState(1);

  const [verificators, setVerificators] = useState([]);
  const [counters, setCounters] = useState([]);
  const [locations, setLocations] = useState([]);

  const [verificatorId, setVerificatorId] = useState("");
  const [counterId, setCounterId] = useState("");
  const [locatedId, setLocatedId] = useState("");

  const [loading, setLoading] = useState(false);

  /* ================= LOAD MASTER ================= */
  useEffect(() => {
    if (!open) return;

    setVerificatorId("");
    setCounterId("");
    setLocatedId("");

    api.get("/verifiers").then((r) => setVerificators(r.data || []));
    api.get("/counters").then((r) => setCounters(r.data || []));
    api.get("/located").then((r) => setLocations(r.data || []));
  }, [open]);

  /* ================= FILTER COUNTER ================= */
  const filteredCounters = counters.filter(
    (c) => String(c.verificator_id) === String(verificatorId)
  );

  /* ================= GENERATE ================= */
  const generate = async () => {
    if (!item) return alert("Item tidak valid");
    if (!verificatorId || !counterId)
      return alert("Verificator & Counter wajib dipilih");

    const start = Number(startTag);
    const end = Number(endTag);
    if (!start || !end || start > end) return alert("Range tag tidak valid");

    // 🔹 cari nama untuk PDF
    const verificatorName =
      verificators.find((v) => v.id === Number(verificatorId))?.name || "-";

    const counterName =
      counters.find((c) => c.id === Number(counterId))?.name || "-";

    const locatedName =
      locations.find((l) => l.id === Number(locatedId))?.loc_name || "-";

    /* ================= BUILD TAG QR ================= */
    const tags = [];
    for (let i = start; i <= end; i++) {
      const seq = String(i).padStart(3, "0");
      tags.push(`${item.whs_code}-${item.item_code}-${seq}`);
    }

    try {
      setLoading(true);

      /* ================= SAVE STO TAGS ================= */
      await api.post("/sto-tags/generate", {
        whs_code: item.whs_code,
        item_code: item.item_code,
        start_seq: Number(startTag),
        end_seq: Number(endTag),
        verificator_id: Number(verificatorId),
        counter_id: Number(counterId),
        located_id: locatedId ? Number(locatedId) : null,
      });

      /* ================= PRINT PDF ================= */
      await generateTagPDF({
        whs_code: item.whs_code,
        item_code: item.item_code,
        description: item.description,
        startTag: start,
        endTag: end,
        verificator: verificatorName,
        counter: counterName,
        located: locatedName,
        tgl_cetak: new Date().toLocaleDateString("id-ID"),
        tgl_sto: new Date().toLocaleDateString("id-ID"),
      });

      onClose();
    } catch (err) {
      alert(
        err.response?.data?.error || err.response?.data?.detail || err.message
      );
    } finally {
      setLoading(false);
    }
  };

  if (!open || !item) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      <div className="relative bg-white w-full max-w-md rounded shadow p-5">
        <h3 className="text-lg font-bold mb-4">Print & Assign STO Tag</h3>

        {/* RANGE */}
        <div className="grid grid-cols-2 gap-3 mb-3">
          <input
            type="number"
            min="1"
            value={startTag}
            onChange={(e) => setStartTag(e.target.value)}
            className="border p-2 rounded"
          />
          <input
            type="number"
            min="1"
            value={endTag}
            onChange={(e) => setEndTag(e.target.value)}
            className="border p-2 rounded"
          />
        </div>

        {/* VERIFICATOR */}
        <select
          value={verificatorId}
          onChange={(e) => {
            setVerificatorId(e.target.value);
            setCounterId("");
          }}
          className="border p-2 rounded w-full mb-3"
        >
          <option value="">-- Pilih Verificator --</option>
          {verificators.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>

        {/* COUNTER */}
        <select
          value={counterId}
          onChange={(e) => setCounterId(e.target.value)}
          disabled={!verificatorId}
          className="border p-2 rounded w-full mb-3"
        >
          <option value="">
            {verificatorId ? "-- Pilih Counter --" : "Pilih verificator dulu"}
          </option>
          {filteredCounters.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        {/* LOCATED */}
        <select
          value={locatedId}
          onChange={(e) => setLocatedId(e.target.value)}
          className="border p-2 rounded w-full mb-4"
        >
          <option value="">-- Pilih Lokasi --</option>
          {locations.map((l) => (
            <option key={l.id} value={l.id}>
              {l.loc_code} - {l.loc_name}
            </option>
          ))}
        </select>

        {/* ACTION */}
        <div className="flex gap-3">
          <button
            disabled={loading}
            onClick={generate}
            className="flex-1 bg-green-600 text-white py-2 rounded disabled:opacity-50"
          >
            {loading ? "Processing..." : "Generate & Print"}
          </button>
          <button
            onClick={onClose}
            className="flex-1 bg-red-600 text-white py-2 rounded"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
