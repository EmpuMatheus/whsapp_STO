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

    loadMaster();
  }, [open]);

  const loadMaster = async () => {
    try {
      const [vRes, cRes, lRes] = await Promise.all([
        api.get("/verifiers"),
        api.get("/counters"),
        api.get("/located"),
      ]);

      setVerificators(vRes.data || []);
      setCounters(cRes.data || []);
      setLocations(lRes.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  /* ================= GENERATE ================= */
  const handleGenerate = async () => {
    try {
      setLoading(true);

      if (!verificatorId || !counterId) {
        alert("Verificator & Counter wajib");
        return;
      }

      if (startTag > endTag) {
        alert("Range tidak valid");
        return;
      }

      /* ================= INSERT KE DB ================= */
      await api.post("/sto-tags/generate", {
        whs_code: item.whs_code,
        item_code: item.item_code,
        start_seq: startTag,
        end_seq: endTag,
        verificator_id: verificatorId,
        counter_id: counterId,
        located_id: locatedId || null,
      });

      /* ================= AMBIL NAMA ================= */
      const verificatorName =
        verificators.find((v) => v.id == verificatorId)?.name || "-";

      const counterName =
        counters.find((c) => c.id == counterId)?.name || "-";

      const locationName =
        locations.find((l) => l.id == locatedId)?.loc_name || "-";

      /* ================= GENERATE PDF ================= */
      generateTagPDF({
        whs_code: item.whs_code,
        item_code: item.item_code,
        description: item.description,

        start: startTag,
        end: endTag,

        verificator_name: verificatorName,
        counter_name: counterName,
        location_name: locationName,
      });

      onClose();
    } catch (err) {
      console.error(err);
      alert("Failed generate tag");
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center">
      <div className="bg-white p-6 rounded shadow w-[500px]">
        <h2 className="text-xl font-bold mb-4">Print & Assign STO Tag</h2>

        {/* RANGE */}
        <div className="flex gap-2 mb-3">
          <input
            type="number"
            value={startTag}
            onChange={(e) => setStartTag(Number(e.target.value))}
            className="border p-2 w-full"
            placeholder="Start"
          />
          <input
            type="number"
            value={endTag}
            onChange={(e) => setEndTag(Number(e.target.value))}
            className="border p-2 w-full"
            placeholder="End"
          />
        </div>

        {/* VERIFICATOR */}
        <select
          value={verificatorId}
          onChange={(e) => setVerificatorId(e.target.value)}
          className="border p-2 w-full mb-3"
        >
          <option value="">Pilih Verificator</option>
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
          className="border p-2 w-full mb-3"
        >
          <option value="">Pilih Counter</option>
          {counters.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        {/* LOCATION */}
        <select
          value={locatedId}
          onChange={(e) => setLocatedId(e.target.value)}
          className="border p-2 w-full mb-4"
        >
          <option value="">Pilih Location</option>
          {locations.map((l) => (
            <option key={l.id} value={l.id}>
              {l.loc_name}
            </option>
          ))}
        </select>

        {/* BUTTON */}
        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            className="bg-red-500 text-white px-4 py-2 rounded"
          >
            Cancel
          </button>

          <button
            onClick={handleGenerate}
            disabled={loading}
            className="bg-green-500 text-white px-4 py-2 rounded"
          >
            {loading ? "Processing..." : "Generate & Print"}
          </button>
        </div>
      </div>
    </div>
  );
}