import "server-only";
import Stripe from "stripe";
import { serverEnv } from "@/lib/env";

export function createStripe() {
  const base = process.env.STRIPE_API_BASE;
  const url = base ? new URL(base) : null;
  return new Stripe(
    serverEnv("STRIPE_SECRET_KEY"),
    url ? { host: url.hostname, port: Number(url.port), protocol: url.protocol === "http:" ? "http" : "https" } : {},
  );
}
