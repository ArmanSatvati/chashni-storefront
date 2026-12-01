import { getCommerce } from "@/lib/commerce";
import { gatewayKey, gatewaySettings, paymentDisposition, validAuthority, verifyPayment } from "@/lib/zarinpal";

export async function checkOnlinePayment(code: string, receivedAuthority?: string) {
  const config = gatewaySettings();
  const store = getCommerce();
  const order = store.getOrder(code);
  const payment = order?.payment_mode === "zarinpal" ? store.paymentInfo(code) : null;
  if (!config || !order || !payment?.authority || !validAuthority(payment.authority) ||
      payment.gateway_key !== gatewayKey(config) || (receivedAuthority && receivedAuthority !== payment.authority)) return false;
  if (payment.reference) return true;
  if (order.status !== "awaiting_payment") return false;
  try {
    const reference = await verifyPayment(config, payment.authority, order.total);
    if (reference) return store.recordVerifiedPayment(code, gatewayKey(config), payment.authority, reference);
    const disposition = await paymentDisposition(config, payment.authority);
    if (disposition === "REVERSED") store.releaseReversedPayment(code, gatewayKey(config), payment.authority);
  } catch { /* Leave uncertain transactions reserved until the gateway can be checked again. */ }
  return false;
}
