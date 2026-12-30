const asyncHandler = require("../middleware/asyncHandler");
const Cart = require("../models/Cart");
const Product = require("../models/Product");

const formatCart = async (cart) => {
  const populated = await cart.populate("items.product", "name price image stock category");
  const items = populated.items
    .filter((item) => item.product) // drop items whose product was deleted
    .map((item) => ({
      product: {
        id: item.product._id,
        name: item.product.name,
        price: item.product.price,
        image: item.product.image,
        stock: item.product.stock,
        category: item.product.category,
      },
      quantity: item.quantity,
      lineTotal: Number((item.product.price * item.quantity).toFixed(2)),
    }));

  const totalPrice = Number(
    items.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2)
  );
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  return { items, totalItems, totalPrice };
};

const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }
  return cart;
};

// @desc    Get current user's cart
// @route   GET /api/cart
// @access  Private
const getCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  const formatted = await formatCart(cart);

  res.status(200).json({
    success: true,
    data: formatted,
  });
});

// @desc    Add item to cart
// @route   POST /api/cart
// @access  Private
const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity = 1 } = req.body;

  if (!productId) {
    res.status(400);
    throw new Error("productId is required");
  }

  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty < 1) {
    res.status(400);
    throw new Error("Quantity must be a positive integer");
  }

  const product = await Product.findById(productId);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }

  if (product.stock < qty) {
    res.status(400);
    throw new Error("Requested quantity exceeds available stock");
  }

  const cart = await getOrCreateCart(req.user._id);
  const existingIndex = cart.items.findIndex(
    (item) => item.product.toString() === productId
  );

  if (existingIndex > -1) {
    const newQty = cart.items[existingIndex].quantity + qty;
    if (newQty > product.stock) {
      res.status(400);
      throw new Error("Requested quantity exceeds available stock");
    }
    cart.items[existingIndex].quantity = newQty;
  } else {
    cart.items.push({ product: productId, quantity: qty });
  }

  await cart.save();
  const formatted = await formatCart(cart);

  res.status(200).json({
    success: true,
    message: "Item added to cart",
    data: formatted,
  });
});

// @desc    Update cart item quantity
// @route   PUT /api/cart/:productId
// @access  Private
const updateCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { quantity } = req.body;

  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty < 1) {
    res.status(400);
    throw new Error("Quantity must be a positive integer");
  }

  const cart = await getOrCreateCart(req.user._id);
  const itemIndex = cart.items.findIndex(
    (item) => item.product.toString() === productId
  );

  if (itemIndex === -1) {
    res.status(404);
    throw new Error("Item not found in cart");
  }

  const product = await Product.findById(productId);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }

  if (qty > product.stock) {
    res.status(400);
    throw new Error("Requested quantity exceeds available stock");
  }

  cart.items[itemIndex].quantity = qty;
  await cart.save();
  const formatted = await formatCart(cart);

  res.status(200).json({
    success: true,
    message: "Cart item updated",
    data: formatted,
  });
});

// @desc    Remove item from cart
// @route   DELETE /api/cart/:productId
// @access  Private
const removeCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  const cart = await getOrCreateCart(req.user._id);
  const before = cart.items.length;
  cart.items = cart.items.filter(
    (item) => item.product.toString() !== productId
  );

  if (cart.items.length === before) {
    res.status(404);
    throw new Error("Item not found in cart");
  }

  await cart.save();
  const formatted = await formatCart(cart);

  res.status(200).json({
    success: true,
    message: "Item removed from cart",
    data: formatted,
  });
});

// @desc    Clear cart
// @route   DELETE /api/cart
// @access  Private
const clearCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  cart.items = [];
  await cart.save();

  res.status(200).json({
    success: true,
    message: "Cart cleared",
    data: { items: [], totalItems: 0, totalPrice: 0 },
  });
});

module.exports = { getCart, addToCart, updateCartItem, removeCartItem, clearCart };
