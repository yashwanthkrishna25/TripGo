import express from "express";
import nodemailer from "nodemailer";

const router = express.Router();

export async function sendAutomatedNotifications(payload = {}) {
  const results = { whatsappSent: false, emailSent: false, errors: [] };
  const {
    customerPhone,
    customerEmail,
    customerName = "Traveler",
    itemTitle = "TripGo Reservation",
    destination = "",
    pnr = "",
    orderId = "",
    amount = 0,
    currency = "INR",
    seatPreference = "",
    tripUrl = "",
    summaryText = "",
  } = payload;

  const qrImageUrl = tripUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(
        tripUrl
      )}`
    : "";

  // 1. Meta WhatsApp Cloud API automated delivery
  const waToken = process.env.WHATSAPP_CLOUD_TOKEN;
  const waPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const cleanDigits = String(customerPhone || "").replace(/[^\d]/g, "");

  if (waToken && waPhoneId && cleanDigits.length >= 10) {
    try {
      const messageText =
        summaryText ||
        `TripGo. Confirmed Ticket (${pnr || orderId})\nItem: ${itemTitle}\nDestination: ${destination}${
          seatPreference ? `\nSeat/Room: ${seatPreference}` : ""
        }\nPaid: ${currency} ${amount}${tripUrl ? `\nScan QR / Trip Pass: ${tripUrl}` : ""}`;

      const waResp = await fetch(
        `https://graph.facebook.com/v20.0/${waPhoneId}/messages`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${waToken}`,
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: cleanDigits,
            type: "text",
            text: { body: messageText.slice(0, 4000) },
          }),
        }
      );
      if (waResp.ok) {
        results.whatsappSent = true;
      } else {
        const err = await waResp.text().catch(() => "");
        results.errors.push(`WhatsApp API: ${err.slice(0, 120)}`);
      }
    } catch (err) {
      results.errors.push(`WhatsApp error: ${err?.message}`);
    }
  }

  // 2. Nodemailer Gmail SMTP automated delivery with embedded QR code
  const smtpHost = process.env.SMTP_HOST || "smtp.gmail.com";
  const smtpUser = process.env.SMTP_USER;
  const rawSmtpPass = process.env.SMTP_PASS || "";
  const smtpPass = smtpHost.includes("gmail")
    ? rawSmtpPass.replace(/\s+/g, "")
    : rawSmtpPass;
  if (smtpUser && smtpPass && customerEmail) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number(process.env.SMTP_PORT) || 465,
        secure: true,
        auth: { user: smtpUser, pass: smtpPass },
      });

      const htmlBody = `
        <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;background:#F4EFEA;padding:24px;border-radius:16px;color:#232620;">
          <div style="background:#232620;color:#fff;padding:18px 22px;border-radius:12px;">
            <h2 style="margin:0;font-size:20px;">TripGo<span style="color:#F25C6E;">.</span> Official Ticket &amp; QR Pass</h2>
            <p style="margin:4px 0 0;font-size:12px;color:#ccc;">Order ${orderId} • Pass ${pnr || "CONFIRMED"}</p>
          </div>
          <div style="background:#fff;margin-top:16px;padding:18px;border-radius:12px;">
            <p style="margin:0 0 8px;">Hi <strong>${customerName}</strong>,</p>
            <p style="margin:0 0 12px;font-size:14px;">Your TripGo reservation is confirmed:</p>
            <ul style="font-size:13px;line-height:1.7;padding-left:18px;">
              <li><strong>Item:</strong> ${itemTitle}</li>
              <li><strong>Destination:</strong> ${destination}</li>
              ${seatPreference ? `<li><strong>Seat / Room:</strong> ${seatPreference}</li>` : ""}
              <li><strong>Total Paid:</strong> ${currency} ${amount}</li>
            </ul>
            ${
              qrImageUrl
                ? `<div style="text-align:center;margin-top:16px;"><img src="${qrImageUrl}" alt="TripGo QR Pass" style="width:180px;height:180px;border:1px solid #ddd;border-radius:10px;padding:6px;" /><p style="font-size:11px;color:#555;">Scan to view your full itinerary &amp; ticket</p></div>`
                : ""
            }
            ${
              summaryText
                ? `<pre style="white-space:pre-wrap;font-size:11px;background:#f8f7f4;padding:12px;border-radius:8px;margin-top:12px;">${summaryText.replace(/</g, "&lt;")}</pre>`
                : ""
            }
          </div>
        </div>
      `;

      await transporter.sendMail({
        from: `"TripGo. Travel Companion" <${smtpUser}>`,
        to: customerEmail,
        subject: `TripGo Ticket (${pnr || orderId}) — ${itemTitle}`,
        text: summaryText || `TripGo Ticket ${pnr} for ${itemTitle} (${currency} ${amount})`,
        html: htmlBody,
      });
      results.emailSent = true;
    } catch (err) {
      results.errors.push(`SMTP error: ${err?.message}`);
    }
  }

  return results;
}

router.post("/dispatch", async (req, res) => {
  try {
    const outcome = await sendAutomatedNotifications(req.body || {});
    return res.json({ ok: true, ...outcome });
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Notification dispatch failed" });
  }
});

export default router;
