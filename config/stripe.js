const Stripe = require("stripe");

const getStripe = () => {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY is not defined in environment variables");
  }
  return new Stripe(key);
};

module.exports = getStripe;
