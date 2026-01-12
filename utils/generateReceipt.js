
const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");

const generateReceipt = (data) => {
  return new Promise((resolve, reject) => {

    const receiptsDir = path.join(__dirname, "../receipts");
    if (!fs.existsSync(receiptsDir)) {
      fs.mkdirSync(receiptsDir, { recursive: true });
    }

    const filePath = path.join(receiptsDir, `receipt-${data.paymentId}.pdf`);
    const doc = new PDFDocument({ size: "A4", margin: 40 });

    // 🔒 Prevent unwanted extra pages
    doc.addPage = () => {};

    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    /* =====================================================
       1️⃣ HEADER BAR (CLEAN & PROFESSIONAL)
    ===================================================== */
    doc.rect(0, 0, 600, 110).fill("#0b214c");

    doc.fillColor("#ffffff")
      .fontSize(30)
      .text("EduVault ERP", 50, 38);

    doc.fontSize(12)
      .fillColor("#d1d5db")
      .text("Smart Education Management System", 50, 75);

    doc.moveDown(4);

    /* =====================================================
       2️⃣ RECEIPT TITLE
    ===================================================== */
    doc.fontSize(26)
      .fillColor("#0b214c")
      .text("PAYMENT RECEIPT", { align: "center" });

    doc.moveDown(0.5);

    doc.fontSize(12)
      .fillColor("#000")
      .text(`Receipt No : REC-${Date.now()}`)
      .text(`Date        : ${new Date().toLocaleDateString()}`);

    doc.moveDown(1.5);

    /* =====================================================
       3️⃣ STUDENT DETAILS
    ===================================================== */
    doc.fontSize(18)
      .fillColor("#0b214c")
      .text("Student Information");

    doc.moveTo(40, doc.y + 5)
      .lineTo(555, doc.y + 5)
      .strokeColor("#0b214c")
      .stroke();

    doc.moveDown(1);

    doc.fontSize(12)
      .fillColor("#333")
      .text(`Student Name : ${data.studentName}`)
      .moveDown(0.4)
      .text(`Student ID   : ${data.studentId}`)
      .moveDown(0.4)
      .text(`Email        : ${data.studentEmail}`)
      .moveDown(0.4)
      .text(`Phone        : ${data.studentPhone}`);

    doc.moveDown(1.5);

    /* =====================================================
       4️⃣ PAYMENT DETAILS BOX
    ===================================================== */
    const boxTop = doc.y;
    const boxHeight = 170;

    doc.roundedRect(40, boxTop, 515, boxHeight, 12)
      .fill("#f1f5ff");

    doc.fontSize(17)
      .fillColor("#0b214c")
      .text("Payment Details", 55, boxTop + 15);

    const rowY = boxTop + 55;

    doc.fontSize(12).fillColor("#000");
    doc.text("Fee Type", 55, rowY);
    doc.text(data.feeType, 250, rowY);

    doc.moveTo(40, rowY + 22).lineTo(555, rowY + 22).stroke("#cbd5e1");

    doc.text("Amount Paid", 55, rowY + 38);
    doc.font("Helvetica-Bold")
      .fillColor("#0b214c")
      .text(`₹ ${data.amount}`, 250, rowY + 38);

    doc.font("Helvetica").fillColor("#000");
    doc.moveTo(40, rowY + 60).lineTo(555, rowY + 60).stroke("#cbd5e1");

    doc.text("Transaction ID", 55, rowY + 75);
    doc.text(data.paymentId, 250, rowY + 75);

    doc.rect(40, boxTop + boxHeight - 38, 515, 38)
      .fill("#0b214c");

    doc.fillColor("#ffffff")
      .fontSize(15)
      .text(`Total Paid : ₹ ${data.amount}`, 55, boxTop + boxHeight - 28);

    doc.y = boxTop + boxHeight + 30;

    /* =====================================================
       5️⃣ THANK YOU MESSAGE
    ===================================================== */
    doc.fontSize(20)
      .fillColor("#0b214c")
      .text("Thank You!", { align: "center" });

    doc.moveDown(0.6);

    doc.fontSize(13)
      .fillColor("#444")
      .text(
        "We sincerely appreciate your payment and trust in EduVault ERP.\n\n" +
        "Your contribution helps us continue delivering reliable and innovative educational services.",
        { align: "center", lineGap: 4 }
      );

    doc.moveDown(1.2);

    /* =====================================================
       6️⃣ SIGNATURE
    ===================================================== */
    const sigY = doc.y + 10;

    doc.rect(350, sigY, 180, 60)
      .strokeColor("#0b214c")
      .stroke();

    doc.fontSize(12)
      .fillColor("#000")
      .text("Authorized Signature", 360, sigY + 42);

    doc.moveDown(4);

    /* =====================================================
       7️⃣ FOOTER
    ===================================================== */
    const footerY = 760;

    doc.moveTo(40, footerY)
      .lineTo(555, footerY)
      .strokeColor("#0b214c")
      .stroke();

    doc.fontSize(11)
      .fillColor("#0b214c")
      .text(
        "EduVault ERP • Empowering Education with Technology",
        40,
        footerY + 10,
        { align: "center" }
      )
      .text(
        "Website: www.eduvault.com  |  Email: support@eduvault.com",
        { align: "center" }
      );

    doc.end();

    stream.on("finish", () => {
      console.log("✔ Premium PDF receipt generated:", filePath);
      resolve(filePath);
    });

    stream.on("error", reject);
  });
};

module.exports = generateReceipt;



