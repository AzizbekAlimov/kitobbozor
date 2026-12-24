import * as db from "./db";

type OrderNotification = {
  orderId: number;
  orderNumber: string;
  phone: string;
  region: string;
  totalAmount: number;
  currency: string;
  paymentMethod: string;
};

type Provider = "eskiz" | "telegram";
type NotificationError = { message?: string; status?: number; code?: string; responseBody?: unknown };

function maskPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 4 ? `***${digits.slice(-4)}` : "***";
}

function logNotification(level: "info" | "error", event: string, data: Record<string, unknown>) {
  const payload = JSON.stringify({ scope: "order_notification", event, at: new Date().toISOString(), ...data });
  if (level === "error") console.error(`[OrderNotification] ${payload}`);
  else console.info(`[OrderNotification] ${payload}`);
}

async function createLog(order: OrderNotification, provider: Provider, status: "PENDING" | "SKIPPED") {
  try {
    const log = await db.createNotificationLog({ orderId: order.orderId, provider, status, recipientMasked: provider === "eskiz" ? maskPhone(order.phone) : "Admin channel" });
    return log?.id ?? null;
  } catch (error) {
    logNotification("error", "persistence_failed", { provider, orderNumber: order.orderNumber, error: error instanceof Error ? error.message : "unknown_error" });
    return null;
  }
}

async function markSent(id: number | null, providerMessageId?: string | null) {
  if (id === null) return;
  try { await db.markNotificationSent(id, providerMessageId); } catch (error) { logNotification("error", "persistence_failed", { event: "mark_sent", error: error instanceof Error ? error.message : "unknown_error" }); }
}

async function markFailed(id: number | null, error: NotificationError) {
  if (id === null) return;
  try { await db.markNotificationFailed(id, { errorCode: error.code ?? null, errorMessage: error.message?.slice(0, 1000) ?? "unknown_error", httpStatus: error.status ?? null }); } catch (persistError) { logNotification("error", "persistence_failed", { event: "mark_failed", error: persistError instanceof Error ? persistError.message : "unknown_error" }); }
}

async function eskizRequest(path: string, init: RequestInit) {
  const response = await fetch(`https://notify.eskiz.uz/api${path}`, init);
  const body = await response.text();
  let parsed: unknown = body;
  try { parsed = JSON.parse(body); } catch { /* keep text for diagnostics */ }
  if (!response.ok) {
    const error = new Error(`Eskiz HTTP ${response.status}`) as Error & { provider?: Provider; status?: number; responseBody?: unknown };
    error.provider = "eskiz";
    error.status = response.status;
    error.responseBody = typeof parsed === "string" ? parsed.slice(0, 300) : parsed;
    throw error;
  }
  return parsed as { data?: { token?: string; id?: string | number } };
}

async function sendEskizSms(order: OrderNotification) {
  const email = process.env.ESKIZ_EMAIL;
  const password = process.env.ESKIZ_PASSWORD;
  if (!email || !password) {
    await createLog(order, "eskiz", "SKIPPED");
    logNotification("info", "skipped", { provider: "eskiz", orderNumber: order.orderNumber, reason: "missing_credentials" });
    return;
  }
  const logId = await createLog(order, "eskiz", "PENDING");
  logNotification("info", "started", { provider: "eskiz", orderNumber: order.orderNumber, phone: maskPhone(order.phone) });
  try {
    const login = new URLSearchParams({ email, password });
    const tokenResponse = await eskizRequest("/auth/login", { method: "POST", body: login });
    const token = tokenResponse.data?.token;
    if (!token) throw Object.assign(new Error("Eskiz token missing in response"), { provider: "eskiz", code: "TOKEN_MISSING" });
    const message = `Booklane: buyurtma ${order.orderNumber} qabul qilindi. Summa: ${order.totalAmount.toLocaleString("en-US")} ${order.currency}.`;
    const body = new URLSearchParams({ mobile_phone: order.phone.replace(/\D/g, ""), message, from: process.env.ESKIZ_SENDER || "4546" });
    const response = await eskizRequest("/message/sms/send", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body });
    await markSent(logId, response.data?.id?.toString() ?? null);
    logNotification("info", "sent", { provider: "eskiz", orderNumber: order.orderNumber, phone: maskPhone(order.phone) });
  } catch (error) {
    await markFailed(logId, error as NotificationError);
    throw error;
  }
}

async function sendTelegramAdminMessage(order: OrderNotification) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID;
  if (!token || !chatId) {
    await createLog(order, "telegram", "SKIPPED");
    logNotification("info", "skipped", { provider: "telegram", orderNumber: order.orderNumber, reason: "missing_credentials" });
    return;
  }
  const logId = await createLog(order, "telegram", "PENDING");
  logNotification("info", "started", { provider: "telegram", orderNumber: order.orderNumber, chatId });
  const text = ["Booklane — yangi buyurtma", `Order: ${order.orderNumber}`, `Summa: ${order.totalAmount.toLocaleString("en-US")} ${order.currency}`, `Hudud: ${order.region}`, `To‘lov: ${order.paymentMethod} (sandbox)`, `Telefon: ${maskPhone(order.phone)}`].join("\n");
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: chatId, text }) });
    const body = await response.text();
    if (!response.ok) throw Object.assign(new Error(`Telegram HTTP ${response.status}`), { provider: "telegram" as Provider, status: response.status, responseBody: body.slice(0, 300) });
    const messageId = (() => { try { return (JSON.parse(body) as { result?: { message_id?: number } }).result?.message_id?.toString() ?? null; } catch { return null; } })();
    await markSent(logId, messageId);
    logNotification("info", "sent", { provider: "telegram", orderNumber: order.orderNumber, chatId });
  } catch (error) {
    await markFailed(logId, error as NotificationError);
    throw error;
  }
}

export async function notifyOrderCreated(order: OrderNotification) {
  const results = await Promise.allSettled([sendEskizSms(order), sendTelegramAdminMessage(order)]);
  results.forEach((result, index) => {
    if (result.status === "rejected") {
      const provider: Provider = index === 0 ? "eskiz" : "telegram";
      const error = result.reason as NotificationError;
      logNotification("error", "failed", { provider, orderNumber: order.orderNumber, phone: provider === "eskiz" ? maskPhone(order.phone) : undefined, error: error?.message || "unknown_error", code: error?.code, status: error?.status, responseBody: error?.responseBody });
    }
  });
}
