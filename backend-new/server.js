// ===== FIX TIMEZONE WIB =====
process.env.TZ = "Asia/Jakarta";

const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/auth");
const verRoutes = require("./routes/verifiers");
const whsRoutes = require("./routes/whsDigital");
const warehouseRoutes = require("./routes/warehouses");
const itemOnHandRoutes = require("./routes/itemOnHand");
const counterRoutes = require("./routes/counters");
const myStoTagsRoutes = require("./routes/myStoTags");
const stoTagsRoutes = require("./routes/stoTags");
const ListTagsRoutes = require("./routes/listTags");
const locatedRoutes = require("./routes/located");
const dashboardRoutes = require("./routes/dashboard");

const app = express();
app.set("trust proxy", true);

/* ======= LIMIT BODY (PENTING) ======= */
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

/* ======= CORS (PENTING) ======= */
app.use(cors({
  origin: true,
  credentials: true
}));
app.use("/api/auth", authRoutes);
app.use("/api/verifiers", verRoutes);
app.use("/api/warehouses", warehouseRoutes);
app.use("/api/whs", whsRoutes);
app.use("/api/item-on-hand", itemOnHandRoutes);
app.use("/api/counters", counterRoutes);
app.use("/api/my-sto-tags", myStoTagsRoutes);
app.use("/api/sto-tags", stoTagsRoutes);
app.use("/api/list-tags", ListTagsRoutes);
app.use("/api/located", locatedRoutes);
app.use("/api/dashboard", dashboardRoutes);
/* ======= KEEP ALIVE ======= */
const server = app.listen(3000, "0.0.0.0", () => {
  console.log("Server running on http://0.0.0.0:3000");
  console.log("Timezone:", new Date().toString()); // 🔍 TEST WIB
});

server.keepAliveTimeout = 120000;
server.headersTimeout = 120000;
