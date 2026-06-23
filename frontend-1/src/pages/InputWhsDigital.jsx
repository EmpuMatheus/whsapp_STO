import React, { useEffect, useState } from "react";
import api from "../api";
import { Html5QrcodeScanner } from "html5-qrcode";
import { useSearchParams } from "react-router-dom";

export default function InputWhsDigital({ onClose, onSaved }) {
  const [searchParams] = useSearchParams();
  const tagFromUrl = searchParams.get("tag");

  const emptyForm = {
    tag_qr: "",
    whs_code: "",
    item_code: "",
    item_group: "",
    description: "",
    qty_pcs: "",
    batch: "",
    remark: "",
    kualitas: "",
    counter_id: "",
    counter_name: "",
    located_id: "",
    located_name: "",
    verificator_name: ""
  };

  const [form, setForm] = useState(emptyForm);
  const [showScanner, setShowScanner] = useState(false);
  const [loadingScan, setLoadingScan] = useState(false);
  const [isRecount, setIsRecount] = useState(false);

  /* ================= LOAD DATA BY QR ================= */
  const loadByQR = async (qrText) => {
    setLoadingScan(true);

    try {
      const stoRes = await api.get(`/sto-tags/by-qr/${qrText}`);
      const sto = stoRes.data;

      const itemRes = await api.get(
        `/item-on-hand/by-qr/${sto.whs_code}/${sto.item_code}`
      );

      // 🔥 RESET FORM TOTAL (ANTI BUG)
      setForm(emptyForm);

      // 🔥 CEK APAKAH INI RECOUNT
      let existingData = {};
      if (sto.status === "CLOSED" || sto.status === "RECOUNT") {
        try {
          const whsRes = await api.get(`/whs/by-tag/${qrText}`);
          existingData = whsRes.data || {};
        } catch {
          // belum ada data whs_digital
        }
      }

      setIsRecount(sto.status === "CLOSED" || sto.status === "RECOUNT");

      // 🔥 SET DATA BARU (QTY TETAP KOSONG)
      setForm({
        tag_qr: qrText,
        whs_code: sto.whs_code,
        item_code: sto.item_code,
        item_group: itemRes.data.item_group,
        description: itemRes.data.description,

        qty_pcs: "", // ❗ WAJIB KOSONG

        batch: existingData.batch || "",
        remark: existingData.remark || "",
        kualitas: existingData.kualitas || "",

        counter_id: sto.counter_id,
        counter_name: sto.counter_name,
        located_id: sto.located_id,
        located_name: sto.loc_name || "-",
        verificator_name: sto.verificator_name
      });

    } catch (err) {
      alert(
        err.response?.data?.error ||
        "Tag QR tidak terdaftar / sudah dipakai"
      );
    } finally {
      setLoadingScan(false);
    }
  };

  /* ================= AUTO LOAD DARI URL ================= */
  useEffect(() => {
    if (tagFromUrl) {
      loadByQR(tagFromUrl);
    }
  }, [tagFromUrl]);

  /* ================= QR SCANNER ================= */
  useEffect(() => {
    if (!showScanner) return;

    const scanner = new Html5QrcodeScanner(
      "qr-reader",
      { fps: 10, qrbox: { width: 250, height: 250 } },
      false
    );

    scanner.render(
      async (text) => {
        scanner.clear();
        setShowScanner(false);

        const qrText = text.trim();
        loadByQR(qrText);
      },
      () => {}
    );

    return () => {
      scanner.clear().catch(() => {});
    };
  }, [showScanner]);

  /* ================= SAVE ================= */
  const save = async () => {
    if (!form.tag_qr) return alert("QR belum discan");

    if (!form.qty_pcs) {
      return alert("Qty PCS wajib diisi");
    }

    if (!form.kualitas) {
      return alert("Kualitas wajib dipilih");
    }

    try {
      await api.post("/whs", {
        tag_qr: form.tag_qr,
        whs_code: form.whs_code,
        item_code: form.item_code,
        count_pcs: Number(form.qty_pcs),
        batch: form.batch || "",
        remark: form.remark || "",
        kualitas: form.kualitas,
        counter_id: form.counter_id,
        located_id: form.located_id
      });

      alert("Berhasil disimpan");

      onSaved && onSaved();
      onClose && onClose();

    } catch (err) {
      alert(err.response?.data?.error || err.message);
    }
  };

  /* ================= UI ================= */
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white w-full max-w-md p-4 rounded shadow">
        <h3 className="font-bold text-lg mb-3">
          {isRecount ? "Recount WHS Digital" : "Input WHS Digital"}
          {isRecount && (
            <span className="ml-2 text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded font-bold">
              RECOUNT
            </span>
          )}
        </h3>

        {/* SCAN BUTTON */}
        <button
          onClick={() => setShowScanner(true)}
          className="w-full bg-blue-700 text-white py-2 rounded mb-3"
        >
          📷 Scan QR
        </button>

        {showScanner && <div id="qr-reader" className="mb-3" />}

        {loadingScan && (
          <div className="text-sm text-blue-600 mb-2">
            Memuat data...
          </div>
        )}

        {/* AUTO FIELDS */}
        {[
          ["Tag QR", "tag_qr"],
          ["Warehouse", "whs_code"],
          ["Item Code", "item_code"],
          ["Item Group", "item_group"],
          ["Description", "description"],
          ["Verificator", "verificator_name"],
          ["Counter", "counter_name"],
          ["Lokasi", "located_name"]
        ].map(([label, key]) => (
          <input
            key={key}
            value={form[key] || ""}
            disabled
            placeholder={label}
            className="border p-2 w-full mb-2 bg-gray-100"
          />
        ))}

        {/* QTY (MANUAL INPUT) */}
        <input
          type="number"
          placeholder="Masukkan Qty PCS"
          value={form.qty_pcs}
          onChange={(e) =>
            setForm({ ...form, qty_pcs: e.target.value })
          }
          className="border p-2 w-full mb-2"
        />

        {/* BATCH */}
        <input
          placeholder="Batch"
          value={form.batch}
          onChange={(e) =>
            setForm({ ...form, batch: e.target.value })
          }
          className="border p-2 w-full mb-2"
        />

        {/* KUALITAS */}
        <select
          value={form.kualitas}
          onChange={(e) =>
            setForm({ ...form, kualitas: e.target.value })
          }
          className="border p-2 w-full mb-2"
        >
          <option value="">-- pilih kualitas --</option>
          <option value="OK">OK</option>
          <option value="REVISI">REVISI</option>
          <option value="REJECT">REJECT</option>
        </select>

        {/* REMARK */}
        <textarea
          placeholder="Remark"
          value={form.remark}
          onChange={(e) =>
            setForm({ ...form, remark: e.target.value })
          }
          className="border p-2 w-full mb-3"
        />

        {/* BUTTON */}
        <div className="flex gap-2">
          <button
            onClick={save}
            className="bg-green-600 text-white flex-1 py-2 rounded"
          >
            Simpan
          </button>

          <button
            onClick={onClose}
            className="bg-red-600 text-white flex-1 py-2 rounded"
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}