// ================== REQUIREMENTS ==================
require("dotenv").config();
const express = require("express");
const app = express();
const mongoose = require("mongoose");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const path = require("path");
const Razorpay = require("razorpay");
const crypto = require("crypto");
const Models = require("./models");
  

//for upload photo 
app.use("/uploads", express.static("uploads"));

//for test('should first', () => { second })
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


// 📌 Only calling the function, not writing email code here
const sendContactMail = require("./utils/sendContactMail");
const sendPdfReceipt = require("./utils/sendPdfReceipt");


// const teacherRoutes = require("./routes/teacherRoutes");
const teacherRoutes = require("./routes/teacherRoutes");

// teacher routes FIRST
app.use("/admin/teacher", teacherRoutes);
app.use("/teacher", teacherRoutes);

// teacher attendance NEXT
const teacherAttendance = require("./routes/teacherAttendance");
app.use("/teacher", teacherAttendance);



//for inside student login
const studentPortal = require("./routes/studentPortal");
app.use("/student", studentPortal);


// const teacherAttendance = require("./routes/teacherAttendance");
// app.use("/teacher", teacherAttendance);




const Student = Models.Student;        // from Student.js (rename student.js → Student.js recommended)
const Attendance = Models.Attendance;
const Fee = Models.Fee;
const Notice = Models.Notice;
const Course = Models.Course;
const Department = Models.Department;
const Result = Models.Result;
const Teacher = Models.Teacher;

// ================== MIDDLEWARE ==================

app.use(methodOverride("_method"));
app.engine("ejs", ejsMate);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));

// 🔥 FIX: GLOBAL DEFAULT active VARIABLE (must be before all routes)
app.use((req, res, next) => {
  res.locals.active = "";  
  next();
});

// student routes BELOW middleware
// app.use("/admin/teacher", teacherRoutes);


// ================== DATABASE ==================
mongoose
  .connect("mongodb://127.0.0.1:27017/eduvault")
  .then(() => console.log("✅ Connected to MongoDB"))
  .catch(err => console.log("❌ DB Error:", err));

// ================== UI PAGES ==================
app.get("/", (req, res) => res.render("listings/home", { active: "home" }));
app.get("/mission", (req, res) => res.render("listings/mission", { active: "mission" }));
app.get("/features", (req, res) => res.render("listings/features", { active: "features" }));
app.get("/about", (req, res) => res.render("listings/about", { active: "about" }));
app.get("/faq", (req, res) => res.render("listings/faq", { active: "faq" }));
app.get("/payment", (req, res) => res.render("listings/payment", { active: "payment" }));
app.get("/contact", (req, res) => res.render("listings/contact", { active: "contact" }));

// ================== LOGIN PAGE ==================
app.get("/login", (req, res) => {
  res.render("auth/chooseLogin", { active: "login" });
});

// 🔥 FIX ADDED BELOW (ONLY THIS WAS THE BUG)
app.get("/login/:role", (req, res) => {
  res.render("auth/login", { 
    role: req.params.role,
    active: "login"   // <-- FIXED! login page now works
  });
});



//for  admin login 
app.get("/admin/dashboard", (req, res) => {
  res.render("admin/dashboard", { active: "admin" });
});

app.post("/login", async (req, res) => {
  const { user, password, role } = req.body;

  // ---------- STUDENT LOGIN ----------
  if (role === "student") {
    const student = await Student.findOne({
      $or: [
        { email: user.trim() },
        { roll: user.trim() },
        { studentId: user.trim() }
      ]
    });

    if (!student) return res.send("Student not found!");

    return res.redirect(`/student/dashboard/${student._id}`);
  }

  // ---------- ADMIN / TEACHER LOGIN ----------
  if ((role === "admin" || role === "teacher") &&
      user === "admin@gmail.com" &&
      password === "admin123") {
    return res.redirect("/admin/dashboard");
  }

  // ---------- INVALID LOGIN ----------
  return res.send("Invalid Login!");
});



// ================== CONTACT ==================
app.post("/contact", async (req, res) => {
  console.log("📩 Contact Form:", req.body);
  const sent = await sendContactMail(req.body);
  res.send(sent ? "📬 Email Sent!" : "⚠️ Email Failed!");
});

// ================== PAYMENT WORKFLOW ==================

// 1️⃣ Collect form data and pass to checkout screen
app.post("/payment/checkout", async (req, res) => {
  try {
    const { studentId, studentName, studentEmail, studentPhone, feeType, amount } = req.body;

    const instance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET
    });

    const order = await instance.orders.create({
      amount: Number(amount) * 100,
      currency: "INR",
      receipt: "EDUV_" + Date.now()
    });

    res.render("listings/paymentCheckout", {
      order,
      key_id: process.env.RAZORPAY_KEY_ID,
      studentId,
      studentName,
      studentEmail,
      studentPhone,
      feeType,
      amount
    });

  } catch (err) {
    console.log(err);
    res.send("❌ Payment Order Failed!");
  }
});

// 2️⃣ Create Razorpay order API
app.post("/create-order", async (req, res) => {
  try {
    const instance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET
    });

    const order = await instance.orders.create({
      amount: req.body.amount * 100,
      currency: "INR"
    });

    res.json({ success: true, order });

  } catch (error) {
    console.log(error);
    res.json({ success: false });
  }
});

// 3️⃣ Verified Payment + Call External Receipt Email Function
app.post("/payment-success", async (req, res) => {
  try {
    const { 
      razorpay_payment_id,
      razorpay_order_id,
      razorpay_signature,
      studentId,
      studentName,
      studentEmail,
      studentPhone,
      feeType,
      amount
    } = req.body;

    // Verify Razorpay Signature
    const sign = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(razorpay_order_id + "|" + razorpay_payment_id)
      .digest("hex");

    if (sign !== razorpay_signature) {
      return res.status(400).json({ success: false, message: "⚠ Payment verification failed!" });
    }

    // Send PDF Receipt
    await sendPdfReceipt({
      paymentId: razorpay_payment_id,
      orderId: razorpay_order_id,
      studentId,
      studentName,
      studentEmail,
      studentPhone,
      feeType,
      amount
    });

    return res.status(200).json({
      success: true,
      message: "📄 Verified & receipt sent!"
    });

  } catch (err) {
    console.error("❌ Error sending receipt:", err);
    return res.status(500).json({
      success: false,
      message: "⚠ Verified but receipt email failed!"
    });
  }
});

// ================== SERVER ==================
app.listen(8080, () => {
  console.log("🔥 Server running at http://localhost:8080");
});   


