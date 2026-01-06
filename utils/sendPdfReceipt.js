


const nodemailer = require("nodemailer");
const generateReceipt = require("./generateReceipt");

const sendPdfReceipt = async (data) => {

  // Generate PDF
  const pdfPath = await generateReceipt(data);

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });

  await transporter.sendMail({
    from: `"EduVault ERP" <${process.env.EMAIL_USER}>`,
    to: data.studentEmail,
    subject: "📄 EduVault Payment Receipt",
    html: `
      <p>Hello <b>${data.studentName}</b>,</p>
      <p>Thank you for your payment. Please find the attached receipt.</p>
      <p>Regards,<br><b>EduVault ERP</b></p>
    `,
    attachments: [
      {
        filename: `EduVault-Receipt-${data.paymentId || Date.now()}.pdf`,
        path: pdfPath
      }
    ]
  });

  console.log("📎 PDF Receipt Sent!");
};

module.exports = sendPdfReceipt;





