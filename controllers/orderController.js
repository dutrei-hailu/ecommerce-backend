const mongoose = require("mongoose");
const asyncHandler = require("../middleware/asyncHandler");
const Cart = require("../models/Cart");
const Order = require("../models/Order");
const Product = require("../models/Product");
const getStripe = require("../config/stripe");

const VALID_STATUSES = ["pending", "processing", "shipped", "delivered", "cancelled"];

const buildOrderItemsFromCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId }).populate("items.product");
  if (!cart || cart.items.length === 0) {
    const err = new Error("Cart is empty");
    err.statusCode = 400;
    throw err;
  }

  // Validate stock and build snapshot items using current DB prices
  const items = [];
  for (const item of cart.items) {
    const product = item.product;
    if (!product) {
      const err = new Error("One or more products in cart no longer exist");
      err.statusCode = 400;
      throw err;
    }
    if (product.stock < item.quantity) {
      const err = new Error(`Insufficient stock for ${product.name}`);
      err.statusCode = 400;
      throw err;
    }
    items.push({
      product: product._id,
      name: product.name,
      price: product.price,
      quantity: item.quantity,
      image: product.image || "",
    });
  }

  const totalAmount = Number(
    items.reduce((sum, i) => sum + i.price * i.quantity, 0).toFixed(2)
  );

  return { cart, items, totalAmount };
};

// @desc    Create order from cart
// @route   POST /api/orders
// @access  Private
const createOrder = asyncHandler(async (req, res) => {
  const { items, totalAmount } = await buildOrderItemsFromCart(req.user._id);

  let order;

  // Try a transaction first (requires replica set). Fallback for standalone MongoDB.
  const session = await mongoose.startSession();
  let usedTransaction = false;
  try {
    await session.withTransaction(async () => {
      usedTransaction = true;
      for (const item of items) {
        const updated = await Product.findOneAndUpdate(
          { _id: item.product, stock: { $gte: item.quantity } },
          { $inc: { stock: -item.quantity } },
          { new: true, session }
        );
        if (!updated) {
          const err = new Error(`Insufficient stock for ${item.name}`);
          err.statusCode = 400;
          throw err;
        }
      }

      const created = await Order.create(
        [
          {
            user: req.user._id,
            items,
            totalAmount,
            status: "pending",
            paymentStatus: "unpaid",
            paymentMethod: "stripe",
          },
        ],
        { session }
      );
      order = created[0];

      await Cart.findOneAndUpdate(
        { user: req.user._id },
        { $set: { items: [] } },
        { session }
      );
    });
  } catch (err) {
    // Fallback when transactions are not supported (e.g. standalone MongoDB)
    const msg = String(err.message || "");
    const unsupported =
      msg.includes("Transaction numbers are only allowed") ||
      msg.includes("replica set") ||
      msg.includes("mongos");

    if (usedTransaction || !unsupported) {
      throw err;
    }

    // Sequential fallback with manual compensation
    const decremented = [];
    try {
      for (const item of items) {
        const updated = await Product.findOneAndUpdate(
          { _id: item.product, stock: { $gte: item.quantity } },
          { $inc: { stock: -item.quantity } },
          { new: true }
        );
        if (!updated) {
          const err = new Error(`Insufficient stock for ${item.name}`);
          err.statusCode = 400;
          throw err;
        }
        decremented.push(item);
      }

      order = await Order.create({
        user: req.user._id,
        items,
        totalAmount,
        status: "pending",
        paymentStatus: "unpaid",
        paymentMethod: "stripe",
      });

      await Cart.findOneAndUpdate({ user: req.user._id }, { $set: { items: [] } });
    } catch (fallbackErr) {
      // compensate stock decrements
      for (const item of decremented) {
        await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });
      }
      throw fallbackErr;
    }
  } finally {
    session.endSession();
  }

  res.status(201).json({
    success: true,
    message: "Order created successfully",
    data: order,
  });
});

// @desc    Get logged-in user's orders
// @route   GET /api/orders/myorders
// @access  Private
const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.status(200).json({ success: true, count: orders.length, data: orders });
});

// @desc    Get order by ID
// @route   GET /api/orders/:id
// @access  Private
const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate("user", "name email");
  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }

  const isOwner = order.user._id.toString() === req.user._id.toString();
  const isAdmin = req.user.role === "admin";
  if (!isOwner && !isAdmin) {
    res.status(403);
    throw new Error("Not authorized to view this order");
  }

  res.status(200).json({ success: true, data: order });
});

// @desc    Get all orders (admin)
// @route   GET /api/orders
// @access  Private/Admin
const getAllOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({})
    .populate("user", "name email")
    .sort({ createdAt: -1 });
  res.status(200).json({ success: true, count: orders.length, data: orders });
});

// @desc    Update order status (admin)
// @route   PUT /api/orders/:id/status
// @access  Private/Admin
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!status || !VALID_STATUSES.includes(status)) {
    res.status(400);
    throw new Error(`Status must be one of: ${VALID_STATUSES.join(", ")}`);
  }

  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }

  // If cancelling a paid/unpaid order that hasn't been shipped, restock items
  if (status === "cancelled" && order.status !== "cancelled") {
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity },
      });
    }
  }

  order.status = status;
  const updated = await order.save();

  res.status(200).json({
    success: true,
    message: "Order status updated",
    data: updated,
  });
});

// @desc    Create Stripe Checkout Session for an order
// @route   POST /api/orders/:id/pay
// @access  Private
const createCheckoutSession = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }

  if (order.user.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error("Not authorized to pay for this order");
  }

  if (order.paymentStatus === "paid") {
    res.status(400);
    throw new Error("Order is already paid");
  }

  if (order.status === "cancelled") {
    res.status(400);
    throw new Error("Cannot pay for a cancelled order");
  }

  const stripe = getStripe();
  const clientUrl = process.env.CLIENT_URL || "http://localhost:3000";

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    customer_email: req.user.email,
    line_items: order.items.map((item) => ({
      price_data: {
        currency: "usd",
        product_data: {
          name: item.name,
          ...(item.image ? { images: [item.image] } : {}),
        },
        unit_amount: Math.round(item.price * 100),
      },
      quantity: item.quantity,
    })),
    metadata: {
      orderId: order._id.toString(),
      userId: req.user._id.toString(),
    },
    success_url: `${clientUrl}/payment-success?session_id={CHECKOUT_SESSION_ID}&order_id=${order._id}`,
    cancel_url: `${clientUrl}/payment-cancel?order_id=${order._id}`,
  });

  order.stripeSessionId = session.id;
  await order.save();

  res.status(200).json({
    success: true,
    message: "Stripe checkout session created",
    data: {
      sessionId: session.id,
      url: session.url,
    },
  });
});

// @desc    Stripe webhook handler
// @route   POST /api/orders/webhook
// @access  Public (Stripe signature verified)
const stripeWebhook = asyncHandler(async (req, res) => {
  const stripe = getStripe();
  const signature = req.headers["stripe-signature"];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    res.status(500);
    throw new Error("STRIPE_WEBHOOK_SECRET is not configured");
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, signature, webhookSecret);
  } catch (err) {
    res.status(400);
    throw new Error(`Webhook signature verification failed: ${err.message}`);
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const orderId = session.metadata && session.metadata.orderId;

    if (orderId) {
      const order = await Order.findById(orderId);
      if (order && order.paymentStatus !== "paid") {
        order.paymentStatus = "paid";
        order.status = "processing";
        order.paidAt = new Date();
        order.stripePaymentIntentId = session.payment_intent || "";
        order.stripeSessionId = session.id;
        await order.save();
      }
    }
  }

  if (event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed") {
    const session = event.data.object;
    const orderId = session.metadata && session.metadata.orderId;
    if (orderId) {
      const order = await Order.findById(orderId);
      if (order && order.paymentStatus !== "paid") {
        order.paymentStatus = "failed";
        await order.save();
      }
    }
  }

  res.status(200).json({ received: true });
});

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  createCheckoutSession,
  stripeWebhook,
};
