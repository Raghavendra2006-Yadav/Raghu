const mongoose = require("mongoose");

const feeSchema = new mongoose.Schema({
  studentId: {
    type: String,
    required: true
  },

  feeType: {
    type: String,
    required: true   // Tuition / Exam / Hostel etc.
  },

  amount: {
    type: Number,
    required: true
  },

  status: {
    type: String,
    enum: ["Paid", "Due"],
    default: "Due"
  },

  date: {
    type: Date
  },

  receiptPdf: {
    type: String   // PDF path (for download)
  },

  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model("Fee", feeSchema);
