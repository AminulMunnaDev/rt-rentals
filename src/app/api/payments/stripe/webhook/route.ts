import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { eq, sql } from "drizzle-orm";
import { payments, refunds } from "@/server/db/schema";
import { getDb } from "@/server/lib/db";
import { CACHE_KEYS, cacheDel } from "@/server/lib/redis";
import { getStripe, getStripeWebhookSecret } from "@/server/lib/stripe";
import {
  markStripeSessionExpired,
  settleStripeCheckoutSession,
} from "@/server/services/stripe-payment";

export async function POST(request: Request) {
  const webhookSecret = getStripeWebhookSecret();
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "STRIPE_WEBHOOK_SECRET is not configured." },
      { status: 503 }
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json(
      { error: "Missing stripe-signature header." },
      { status: 400 }
    );
  }

  let event: Stripe.Event;
  try {
    const rawBody = await request.text();
    const stripe = getStripe();
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    console.error("Stripe webhook signature verification failed:", err);
    return NextResponse.json(
      { error: "Invalid webhook signature." },
      { status: 400 }
    );
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        await settleStripeCheckoutSession(session);
        break;
      }

      case "checkout.session.expired": {
        const session = event.data.object as Stripe.Checkout.Session;
        await markStripeSessionExpired(session.id);
        break;
      }

      case "charge.refunded": {
        const charge = event.data.object as Stripe.Charge;
        const paymentIntentId =
          typeof charge.payment_intent === "string"
            ? charge.payment_intent
            : charge.payment_intent?.id;
        if (paymentIntentId) {
          const db = getDb();
          const [matchedPayment] = await db
            .select({ id: payments.id })
            .from(payments)
            .where(
              sql`${payments.rawResponse}->>'paymentIntentId' = ${paymentIntentId}`
            )
            .limit(1);

          if (matchedPayment) {
            await db
              .update(refunds)
              .set({ status: "processed", updatedAt: new Date() })
              .where(eq(refunds.paymentId, matchedPayment.id));
            await cacheDel(CACHE_KEYS.ADMIN_ANALYTICS);
          }
        }
        break;
      }

      default:
        break;
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error(`Stripe webhook handler failed for ${event.type}:`, err);
    return NextResponse.json(
      { error: "Webhook processing error." },
      { status: 500 }
    );
  }
}
