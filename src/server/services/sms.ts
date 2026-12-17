export interface SmsSendResult {
  delivered: boolean;
  provider: "live" | "dev_console";
}

/**
 * Sends an SMS via the configured Bangladesh SMS provider when SMS_API_KEY
 * and SMS_API_URL are set; otherwise logs cleanly in local/demo mode.
 */
export async function sendSms(
  phone: string,
  message: string
): Promise<SmsSendResult> {
  const apiKey = process.env.SMS_API_KEY?.trim();
  const apiUrl = process.env.SMS_API_URL?.trim();

  if (!apiKey || !apiUrl) {
    console.info(`[DEV SMS -> ${phone}] ${message}`);
    return { delivered: true, provider: "dev_console" };
  }

  try {
    const res = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        to: phone,
        message,
        senderId: process.env.SMS_SENDER_ID?.trim() || "RTRentals",
      }),
    });

    if (!res.ok) {
      console.error(`[SMS ERROR] Provider returned HTTP ${res.status} for ${phone}`);
      return { delivered: false, provider: "live" };
    }
    return { delivered: true, provider: "live" };
  } catch (err) {
    console.error("[SMS ERROR] Network failure:", err);
    return { delivered: false, provider: "live" };
  }
}

export async function sendOtpSms(phone: string, code: string, ttlMinutes: number) {
  return sendSms(
    phone,
    `RT Rentals: Your login OTP is ${code}. Valid for ${ttlMinutes} minutes. Do not share this code.`
  );
}

export async function sendBookingConfirmedSms(params: {
  phone: string;
  bookingCode: string;
  amountTaka: number;
}) {
  return sendSms(
    params.phone,
    `RT Rentals: Booking ${params.bookingCode} is CONFIRMED (Paid BDT ${params.amountTaka}). Thank you for riding with us!`
  );
}

export async function sendDriverAssignedSms(params: {
  phone: string;
  bookingCode: string;
  driverName: string;
  driverPhone: string;
}) {
  return sendSms(
    params.phone,
    `RT Rentals: Driver ${params.driverName} (${params.driverPhone}) has been assigned to booking ${params.bookingCode}.`
  );
}

export async function sendDocumentReviewSms(params: {
  phone: string;
  docType: "nid" | "driving_licence";
  status: "approved" | "rejected";
}) {
  const label = params.docType === "nid" ? "NID" : "Driving Licence";
  const msg =
    params.status === "approved"
      ? `RT Rentals: Your ${label} has been approved for self-drive rentals.`
      : `RT Rentals: Your ${label} could not be verified. Please re-upload a clear copy in My Bookings.`;
  return sendSms(params.phone, msg);
}
