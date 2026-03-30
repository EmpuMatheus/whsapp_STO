import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import QRCode from "qrcode";

export async function generateTagPDF({
  whs_code,
  item_code,
  description,
  tgl_cetak,
  tgl_sto,
  startTag,
  endTag,

  // ⬇️ DATA DARI STO_TAGS
  counter_name = "",
  verificator_name = "",
  located_name = ""
}) {
  for (let i = startTag; i <= endTag; i++) {
    const seq = String(i).padStart(3, "0");
    const tagQr = `${whs_code}-${item_code}-${seq}`;

    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4"
    });

    /* ================= HEADER ================= */
    doc.setFont("courier", "bold");
    doc.setFontSize(14);
    doc.text(`NO TAG : ${tagQr}`, 10, 15);
    doc.text("Form Tag Stock Opname", 60, 25);

    doc.setFontSize(11);
    doc.setFont("courier", "normal");

    doc.text(`Gudang     : ${whs_code}`, 10, 40);
    doc.text(`Tgl Cetak  : ${tgl_cetak}`, 10, 48);
    doc.text(`Tgl STO    : ${tgl_sto}`, 10, 56);
    doc.text(`QR         : ${tagQr}`, 10, 64);
    doc.text(`Item Code  : ${item_code}`, 10, 72);
    doc.text(`Description: ${description}`, 10, 80);

    /* ================= QR CODE ================= */
    const qrDataUrl = await QRCode.toDataURL(tagQr, { margin: 1, width: 120 });
    doc.addImage(qrDataUrl, "PNG", 150, 35, 40, 40);

    /* ================= TABLE ================= */
    autoTable(doc, {
      startY: 95,
      theme: "grid",
      styles: {
        font: "courier",
        fontSize: 11,
        cellPadding: 8,
        minCellHeight: 25
      },
      head: [
        ["Counter", "Verificator", "Located"],
        ["1st Count", "Recount", "Batch"]
      ],
      body: [
        [
          counter_name || " ",
          verificator_name || " ",
          located_name || " "
        ],
        [" ", " ", " "]
      ]
    });

    /* ================= SAVE ================= */
    doc.save(`TAG-${tagQr}.pdf`);
  }
}
