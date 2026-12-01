"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { CreditCard, MapPin, Truck } from "lucide-react";
import { beginCheckout } from "@/app/checkout/actions";
import { useCart } from "@/lib/cart-store";
import { formatPrice } from "@/lib/format-price";
import { maxCartLines, maxDeliveryNoteLength, provinces, shippingOptions, validateContact } from "@/lib/order-rules";
import type { Contact, ContactErrors, ContactField, PaymentMode, ShippingRates } from "@/lib/order-rules";

type Item = { slug: string; title: string; size: string; price: number; stock: number };
const blank: Contact = { name: "", phone: "", province: "", city: "", address: "", postalCode: "" };
const paymentLabels: Record<PaymentMode, string> = {
  demo: "پرداخت آزمایشی", "cash-on-delivery": "پرداخت هنگام تحویل", zarinpal: "پرداخت آنلاین",
};

export function CheckoutForm({ items, checkoutKey, mode, rates, minimum }: {
  items: Item[]; checkoutKey: string; mode: PaymentMode; rates: ShippingRates; minimum: number;
}) {
  const cart = useCart();
  const router = useRouter();
  const [state, action, pending] = useActionState(beginCheckout, {});
  const [contact, setContact] = useState(blank);
  const [deliveryNote, setDeliveryNote] = useState("");
  const [selected, setSelected] = useState("");
  const [review, setReview] = useState(false);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [seenError, setSeenError] = useState<typeof state | null>(null);
  const [displayError, setDisplayError] = useState(true);
  const latestError = state !== seenError ? state : {};
  const fieldErrors = { ...latestError.fields, ...errors };
  const reviewing = review && !latestError.fields;
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (reviewing) reviewHeading.current?.focus(); }, [reviewing]);
  const bySlug = new Map(items.map((item) => [item.slug, item]));
  const lines = Object.entries(cart).flatMap(([slug, quantity]) => {
    const item = bySlug.get(slug);
    return item ? [{ ...item, quantity }] : [];
  });
  const choices = shippingOptions(contact.province, contact.city, rates);
  const shipping = choices.find((option) => option.id === selected) ?? choices[0];
  const subtotal = lines.reduce((amount, item) => amount + item.price * item.quantity, 0);
  const total = subtotal + (shipping?.cost ?? 0);
  const belowMinimum = subtotal < minimum;
  const tooManyLines = lines.length > maxCartLines;
  const unavailable = lines.some((item) => item.quantity > item.stock) || lines.length !== Object.keys(cart).length;

  function change(field: ContactField, value: string) {
    setContact((current) => ({ ...current, [field]: value }));
    if (latestError.fields) {
      setSeenError(state);
      setReview(false);
      setErrors({ ...fieldErrors, [field]: undefined });
    } else {
      setErrors((current) => ({ ...current, [field]: undefined }));
    }
    setDisplayError(false);
  }

  function goToReview() {
    const { clean, errors: issues } = validateContact(contact);
    setSeenError(state);
    setErrors(issues);
    setDisplayError(false);
    const first = Object.keys(issues)[0];
    if (first) {
      document.getElementById("customer-" + first)?.focus();
      return;
    }
    if (!shipping || unavailable || tooManyLines || belowMinimum) return;
    setContact(clean);
    setReview(true);
  }

  if (!Object.keys(cart).length) {
    return <section className="empty-panel"><h2>سبد خریدت خالی است.</h2><Link className="button button--primary" href="/products">دیدن فروشگاه</Link></section>;
  }

  function errorFor(name: ContactField) {
    return fieldErrors[name] && <small className="commerce-error" id={"error-" + name}>{fieldErrors[name]}</small>;
  }

  const fieldProps = (name: ContactField) => ({
    id: "customer-" + name,
    name,
    value: contact[name],
    "aria-invalid": Boolean(fieldErrors[name]),
    "aria-describedby": fieldErrors[name] ? "error-" + name : undefined,
  });

  return (
    <>
      <ol className="checkout-steps" aria-label="مراحل خرید">
        <li><Link href="/cart">سبد خرید</Link></li>
        <li aria-current={!reviewing ? "step" : undefined}>اطلاعات و ارسال</li>
        <li aria-current={reviewing ? "step" : undefined}>بازبینی و پرداخت</li>
      </ol>
      <form className="commerce-grid" action={action} noValidate onSubmit={(event) => {
        if (!reviewing) {
          event.preventDefault();
          goToReview();
          return;
        }
        setDisplayError(true);
        try { sessionStorage.setItem("chashni-checkout:" + checkoutKey, "pending"); } catch { /* Optional cart cleanup. */ }
      }}>
        <input type="hidden" name="checkoutKey" value={checkoutKey} />
        <input type="hidden" name="total" value={total} />
        <input type="hidden" name="shippingMethod" value={shipping?.id ?? ""} />
        <input type="hidden" name="shippingQuote" value={shipping ? JSON.stringify([shipping.cost, shipping.days ?? ""]) : ""} />
        <input type="hidden" name="lines" value={JSON.stringify(lines.map(({ slug, quantity, price }) => ({ slug, quantity, expectedPrice: price })))} />
        <section className="commerce-panel" aria-labelledby="shipping-heading">
          <h2 id="shipping-heading" tabIndex={-1} ref={reviewHeading}><MapPin size={20} aria-hidden="true" /> {reviewing ? "بازبینی اطلاعات تحویل" : "اطلاعات تحویل"}</h2>
          {mode === "demo" && <p className="commerce-hint">برای سفارش آزمایشی از اطلاعات نمونه استفاده کن.</p>}
          <div className="commerce-fields" hidden={reviewing}>
            <label>نام و نام خانوادگی<input {...fieldProps("name")} required maxLength={90} autoComplete="name" onChange={(e) => change("name", e.target.value)} />{errorFor("name")}</label>
            <label>شماره موبایل<input {...fieldProps("phone")} type="tel" dir="ltr" required placeholder="09120000000" maxLength={24} autoComplete="tel" onChange={(e) => change("phone", e.target.value)} />{errorFor("phone")}</label>
            <label>استان<select {...fieldProps("province")} required autoComplete="address-level1" onChange={(e) => change("province", e.target.value)}><option value="">انتخاب استان</option>{provinces.map((province) => <option key={province}>{province}</option>)}</select>{errorFor("province")}</label>
            <label>شهر<input {...fieldProps("city")} required maxLength={64} autoComplete="address-level2" onChange={(e) => change("city", e.target.value)} />{errorFor("city")}</label>
            <label className="commerce-fields__wide">نشانی تحویل<textarea {...fieldProps("address")} required maxLength={400} rows={3} autoComplete="street-address" onChange={(e) => change("address", e.target.value)} />{errorFor("address")}</label>
            <label>کد پستی<input {...fieldProps("postalCode")} dir="ltr" required maxLength={14} inputMode="numeric" autoComplete="postal-code" onChange={(e) => change("postalCode", e.target.value)} />{errorFor("postalCode")}</label>
            <label className="commerce-fields__wide">یادداشت تحویل (اختیاری)<textarea name="deliveryNote" rows={2} maxLength={maxDeliveryNoteLength} value={deliveryNote} onChange={(event) => setDeliveryNote(event.target.value)} /></label>
          </div>
          {reviewing ? (
            <div className="review-address">
              <strong>{contact.name}</strong>
              <p>{contact.province}، {contact.city}، {contact.address}</p>
              <p><bdi>{contact.phone}</bdi> · کد پستی <bdi>{contact.postalCode}</bdi></p>
              {deliveryNote.trim() && <p className="preserve-lines"><strong>یادداشت تحویل</strong> {deliveryNote.trim()}</p>}
              <button type="button" className="text-link inline-button" onClick={() => setReview(false)}>ویرایش نشانی و ارسال</button>
            </div>
          ) : choices.length > 0 && (
            <fieldset className="delivery-options">
              <legend><Truck size={19} aria-hidden="true" /> روش ارسال</legend>
              {choices.map((option) => (
                <label key={option.id} className={option.id === shipping?.id ? "is-selected" : undefined}>
                  <input type="radio" name="deliveryChoice" value={option.id} checked={option.id === shipping?.id} onChange={() => { setSelected(option.id); setDisplayError(false); }} />
                  <span><strong>{option.label}</strong>{option.days && <small>{option.days} روز کاری</small>}</span>
                  <span>{option.cost ? formatPrice(option.cost) + " تومان" : "رایگان"}</span>
                </label>
              ))}
            </fieldset>
          )}
        </section>

        <section className="commerce-panel checkout-summary" aria-labelledby="checkout-summary">
          <h2 id="checkout-summary">خلاصهٔ سفارش</h2>
          <ul className="receipt-lines">
            {lines.map((item) => <li key={item.slug}><span>{item.title} × {formatPrice(item.quantity)}</span><strong>{formatPrice(item.price * item.quantity)} تومان</strong></li>)}
          </ul>
          <dl className="receipt-totals">
            <div><dt>جمع کالاها</dt><dd>{formatPrice(subtotal)} تومان</dd></div>
            <div><dt>{shipping?.label ?? "ارسال"}</dt><dd>{shipping ? formatPrice(shipping.cost) + " تومان" : "پس از انتخاب استان و شهر"}</dd></div>
            <div className="checkout-total"><dt>مبلغ نهایی</dt><dd>{shipping ? formatPrice(total) + " تومان" : "در انتظار مقصد"}</dd></div>
          </dl>
          {reviewing && <Link className="text-link" href="/policies" target="_blank" rel="noopener">شرایط خرید و حریم خصوصی (پنجرهٔ جدید)</Link>}
          {reviewing && <p className="order-payment-method"><CreditCard size={19} aria-hidden="true" /> {paymentLabels[mode]}{shipping?.days && " · تحویل تقریبی " + shipping.days + " روز کاری"}</p>}
          {latestError.error && displayError && <p className="commerce-error" role="alert">{latestError.error}</p>}
          {unavailable && <p className="commerce-error" role="alert">موجودی یکی از کالاها تغییر کرده است. سبد را بازبینی کن.</p>}
          {tooManyLines && <p className="commerce-error" role="alert">تعداد کالاهای متفاوت سبد از {formatPrice(maxCartLines)} بیشتر است.</p>}
          {belowMinimum && <p className="commerce-error" role="alert">جمع کالاها باید دست‌کم {formatPrice(minimum)} تومان باشد. {formatPrice(minimum - subtotal)} تومان تا حداقل خرید مانده است.</p>}
          {reviewing && latestError.error && displayError && <button type="button" className="button button--outline" onClick={() => { setDisplayError(false); setReview(false); router.refresh(); }}>تازه‌سازی مبلغ و موجودی</button>}
          <button className="button button--primary" disabled={pending || unavailable || tooManyLines || belowMinimum} type="submit">
            {pending ? "در حال ثبت…" : !reviewing ? "بازبینی سفارش" : mode === "cash-on-delivery" ? "ثبت نهایی سفارش" : "ثبت و ادامه به پرداخت"}
          </button>
          <Link className="text-link" href="/cart">ویرایش سبد خرید</Link>
        </section>
      </form>
    </>
  );
}
