import "server-only";

import type { Tables } from "@/lib/supabase";
import { ALERT_RENDER_VERSION } from "./alert.schemas";

export type RenderedAlertEmail = {
  subject: string;
  html: string;
  renderVersion: string;
};

export function renderNotificationEmail(
  notification: Tables<"notifications">
): RenderedAlertEmail {
  return renderNotificationEmailContent(notification);
}

export function renderNotificationEmailContent(input: {
  title: string;
  summary: string;
  reason: string;
}): RenderedAlertEmail {
  const subject = `[YTM Veille] ${input.title}`;

  return {
    subject,
    html: renderShell({
      title: input.title,
      eyebrow: "Smart Alert",
      body: `
        <p>${escapeHtml(input.summary)}</p>
        <p><strong>Pourquoi cette alerte:</strong> ${escapeHtml(input.reason)}</p>
      `,
    }),
    renderVersion: ALERT_RENDER_VERSION,
  };
}

export function renderDigestEmail(input: {
  frequency: "daily" | "weekly";
  notifications: Tables<"notifications">[];
}): RenderedAlertEmail {
  const label = input.frequency === "daily" ? "quotidien" : "hebdomadaire";
  const subject = `[YTM Veille] Digest alertes ${label}`;
  const items = input.notifications
    .map(
      (notification) => `
        <li style="margin-bottom:16px">
          <strong>${escapeHtml(notification.title)}</strong>
          <p style="margin:6px 0 0;color:#475569">${escapeHtml(notification.summary)}</p>
          <p style="margin:6px 0 0;color:#64748b;font-size:13px">${escapeHtml(notification.reason)}</p>
        </li>
      `
    )
    .join("");

  return {
    subject,
    html: renderShell({
      title: `Digest alertes ${label}`,
      eyebrow: "Smart Alerts",
      body: `<ul style="padding-left:20px">${items}</ul>`,
    }),
    renderVersion: ALERT_RENDER_VERSION,
  };
}

function renderShell(input: { eyebrow: string; title: string; body: string }) {
  return `
    <!doctype html>
    <html>
      <body style="margin:0;background:#f8fafc;font-family:Inter,Arial,sans-serif;color:#0f172a">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;padding:24px">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:28px">
                <tr><td style="font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#64748b">${escapeHtml(input.eyebrow)}</td></tr>
                <tr><td><h1 style="font-size:24px;line-height:1.25;margin:10px 0 18px">${escapeHtml(input.title)}</h1></td></tr>
                <tr><td style="font-size:15px;line-height:1.6;color:#334155">${input.body}</td></tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
