const express = require("express");
const router = express.Router();
const { ordersRepo } = require("../db/database");

// POST /api/orders - Record a customer order
router.post("/", (req, res) => {
  try {
    const orderData = req.body;
    if (!orderData) {
      return res.status(400).json({ error: "Order payload is empty" });
    }

    const orderId = orderData.orderId || orderData.id || ("ord-" + Date.now());
    orderData.orderId = orderId;
    const customer = orderData.customer || {};
    const customerName = (customer.name || customer.fullName || orderData.customer_name || "").trim();
    const customerPhone = (customer.phone || orderData.customer_phone || "").trim();

    if (!customerName || !customerPhone) {
      return res.status(400).json({ error: "Customer name and phone are required" });
    }

    const savedOrder = ordersRepo.insert(orderData);
    res.status(201).json({
      success: true,
      orderId: savedOrder.id,
      order: savedOrder
    });
  } catch (err) {
    console.error("[API] Error saving order:", err);
    res.status(500).json({ error: "Failed to record order: " + err.message });
  }
});

module.exports = router;
