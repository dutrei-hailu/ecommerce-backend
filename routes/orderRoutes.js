const express = require("express");
const {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  createCheckoutSession,
} = require("../controllers/orderController");
const { protect } = require("../middleware/authMiddleware");
const { admin } = require("../middleware/adminMiddleware");

const router = express.Router();

router.use(protect);

router.route("/").post(createOrder).get(admin, getAllOrders);
router.get("/myorders", getMyOrders);
router.get("/:id", getOrderById);
router.put("/:id/status", admin, updateOrderStatus);
router.post("/:id/pay", createCheckoutSession);

module.exports = router;
