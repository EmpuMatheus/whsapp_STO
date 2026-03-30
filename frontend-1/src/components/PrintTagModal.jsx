import React, { useEffect, useState } from "react";
import api from "../api";
import { generateTagPDF } from "../utils/generateTagPDF";

export default function PrintAssignStoTagModal({
  open,
  onClose,
  item
}) {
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

    api.get("/verifiers")
      .then(r => setVerificators(Array.isArray(r.data) ? r.data : []))
      .catch(() => setVerificators([]));

    api.get("/counters")
      .then(r => setCounters(Array.isArray(r.data) ? r.data : []))
      .catch(() => setCounters([]));

    api.get("/located")
      .then(r => setLocations(Array.isArray(r.data) ? r.data : []))
      .catch(() => setLocations([]));
  }, [open]);

  /* ================= FILTER COUNTERS ================= */
  const filteredCounters = counters.filter(
    c => String(c.verificator_id) === String(verificatorId)
  );

  /* ================= GENERATE ================= */
  const generate = async () => {
    if (!item) {
      alert("Item tidak valid");
      return;
    }

    if (!verificatorId || !counterId) {
      alert("Verificator & Counter wajib dipilih");
      return;
    }

    const start = Number(startTag);
    const end = Number(endTag);

    if (!start || !end || start > end) {
      alert("Range tag tidak valid");
      return;
    }

    /* ================= BUILD TAG_QR ================= */
    const tags = [];
    for (let i = start; i <= end; i++) {
      const seq = String(i).padStart(3, "0");
      tags.push(`${item.whs_code}-${item.item_code}-${seq}`);
    }

    try {
      setLoading(true);

      /* ================= SAVE STO TAGS ================= */
      await api.post("/sto-tags/generate", {
        tags, // ⬅️ HANYA tag_qr
        verificator_id: Number(verificatorId),
        counter_id: Number(counterId),
        located_id: locatedId ? Number(locatedId) : null
      });

      /* ================= PRINT PDF ================= */
      await generateTagPDF({
        whs_code: item.whs_code,
        item_code: item.item_code,
        description: item.description,
        tgl_cetak: new Date().toLocaleDateString("id-ID"),
        tgl_sto: new Date().toLocaleDateString("id-ID"),
        startTag: start,
        endTag: end
      });

      onClose();

    } catch (err) {
      alert(
        err.response?.data?.error ||
        err.response?.data?.detail ||
        err.message
      );
    } finally {
      setLoading(false);
    }
  };

  if (!open || !item) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* BACKDROP */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* MODAL */}
      <div className="relative bg-white w-full max-w-md rounded shadow p-5">
        <h3 className="text-lg font-bold mb-4">
          Print & Assign STO Tag
        </h3>

        {/* RANGE */}
        <div className="grid grid-cols-2 gap-3 mb-3">
          <input
            type="number"
            min="1"
            value={startTag}
            onChange={e => setStartTag(e.target.value)}
            className="border p-2 rounded"
            placeholder="Start Tag"
          />
          <input
            type="number"
            min="1"
            value={endTag}
            onChange={e => setEndTag(e.target.value)}
            className="border p-2 rounded"
            placeholder="End Tag"
          />
        </div>

        {/* VERIFICATOR */}
        <select
          value={verificatorId}
          onChange={e => {
            setVerificatorId(e.target.value);
            setCounterId("");
          }}
          className="border p-2 rounded w-full mb-3 bg-white"
        >
          <option value="">-- Pilih Verificator --</option>
          {verificators.map(v => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>

        {/* COUNTER */}
        <select
          value={counterId}
          onChange={e => setCounterId(e.target.value)}
          disabled={!verificatorId}
          className="border p-2 rounded w-full mb-3 bg-white disabled:bg-gray-100"
        >
          <option value="">
            {verificatorId
              ? "-- Pilih Counter --"
              : "Pilih verificator dulu"}
          </option>
          {filteredCounters.map(c => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        {/* LOCATED */}
        <select
          value={locatedId}
          onChange={e => setLocatedId(e.target.value)}
          className="border p-2 rounded w-full mb-4 bg-white"
        >
          <option value="">-- Pilih Lokasi (Opsional) --</option>
          {locations.map(l => (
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
