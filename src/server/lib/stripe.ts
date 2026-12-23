import Stripe from "stripe";

const globalForStripe = globalThis as unknown as {
  __rtRentalsStripe?: Stripe;
  __rtRentalsStripeKey?: string;
};

export function isStripeConfigured(): boolean {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  return Boolean(key && key.length > 10);
}

export function getStripeWebhookSecret(): string | null {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  return secret && secret.length > 5 ? secret : null;
}

export function getStripe(): Stripe {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    throw new Error("STRIPE_SECRET_KEY is not configured in environment.");
  }

  if (
    globalForStripe.__rtRentalsStripe &&
    globalForStripe.__rtRentalsStripeKey === secretKey
  ) {
    return globalForStripe.__rtRentalsStripe;
  }

  const client = new Stripe(secretKey);
  globalForStripe.__rtRentalsStripe = client;
  globalForStripe.__rtRentalsStripeKey = secretKey;
  return client;
}
