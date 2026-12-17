import { z } from "zod";

export const rentalModeSchema = z.enum(["with_driver", "self_drive"]);

export const searchQuerySchema = z.object({
  routeId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  mode: rentalModeSchema,
});

export const dummyPaymentSchema = z.object({
  pickupAddress: z.string().trim().min(6, "Pickup address is required"),
  contactPhone: z
    .string()
    .trim()
    .regex(/^(\+?88)?01[3-9]\d{8}$/, "Valid Bangladesh mobile number required"),
  wallet: z.enum(["bkash", "nagad", "rocket"]),
  walletNumber: z
    .string()
    .trim()
    .regex(/^(\+?88)?01[3-9]\d{8}$/, "Valid wallet mobile number required"),
  walletPin: z.string().trim().min(4).max(6),
  acceptedTerms: z.literal(true),
});

export type DummyPaymentInput = z.infer<typeof dummyPaymentSchema>;
