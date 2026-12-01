import assert from "node:assert/strict";
import { test } from "node:test";
import { createCommerce, OrderError } from "../src/lib/commerce-db.ts";
import { validateContact } from "../src/lib/order-rules.ts";
import { checkoutUrl, gatewayKey, gatewaySettings, paymentDisposition, requestPayment, verifyPayment } from "../src/lib/zarinpal.ts";

const merchant = "d8ff672d-0bce-4b9b-a3cc-066dccf4dc81";
const authority = "A" + "0".repeat(34) + "1";
const code = "ABCABCABCABCABCABCAB";
const config = { merchant, origin: "https://shop.example.com", sandbox: true };
const contact = {name:"خریدار نمونه", city:"تهران", province:"تهران", address:"نشانی نمونهٔ تست، پلاک ۱", phone:"۰۰۹۸۹۱۲۰۰۰۰۰۰۰", postalCode:"۱۲۳۴۵۶۷۸۹۰"};
const input = {
  key:"example-checkout", customer: validateContact(contact).clean, lines:[{slug:"chocolate",quantity:1}],
  shippingCost:65000,shippingLabel:"پیک تهران",expectedTotal:254000,paymentMode:"zarinpal",
};

test("contact validation handles international Iranian mobile and Persian digits", () => {
  const {clean, errors} = validateContact(contact);
  assert.deepEqual(errors,{});
  assert.equal(clean.phone, "09120000000");
  assert.equal(clean.postalCode, "1234567890");
  assert.ok(validateContact({...contact,province:"bad", city:"12345"}).errors.province);
  assert.ok(validateContact({...contact,province:"bad", city:"12345"}).errors.city);
});

test("Zarinpal configuration requires an HTTPS origin and binds authority to environment", () => {
  assert.equal(gatewaySettings({CHASHNI_ZARINPAL_MERCHANT_ID:merchant, CHASHNI_SITE_URL:"http://example.com"}),null);
  assert.equal(gatewaySettings({CHASHNI_ZARINPAL_MERCHANT_ID:merchant, CHASHNI_SITE_URL:"https://example.com/path"}), null);
  assert.deepEqual(gatewaySettings({CHASHNI_ZARINPAL_MERCHANT_ID:merchant, CHASHNI_SITE_URL:config.origin, CHASHNI_ZARINPAL_SANDBOX:"1"}),config);
  assert.notEqual(gatewayKey(config),gatewayKey({...config,sandbox:false}));
  assert.throws(() => checkoutUrl(config, "https://example.com/"));
});

test("payment request and verify use the exact server total in rials and only accept verified responses", async () => {
  const calls = [];
  const simulate = (data) => async (url, init) => {
    calls.push({url, data:JSON.parse(init.body), redirect:init.redirect});
    return new Response(JSON.stringify({data}));
  };
  assert.equal(await requestPayment(config, code, 254000, simulate({code:100,authority})),authority);
  assert.equal(calls[0].url,"https://sandbox.zarinpal.com/pg/v4/payment/request.json");
  assert.equal(calls[0].data.amount,2540000);
  assert.equal(calls[0].data.callback_url, config.origin + "/order/" + code + "/callback");
  assert.equal(calls[0].redirect,"error");
  assert.equal(await verifyPayment(config, authority, 254000, simulate({code:101,ref_id:725811})), "725811");
  assert.equal(calls[1].data.amount,2540000);
  assert.equal(await verifyPayment(config, authority, 254000, simulate({code:-51,ref_id:725811})), null);
});

test("online reservation creates one authority, stays held during an uncertain payment and settles once", (t) => {
  let now=Date.now();
  const store=createCommerce(":memory:",[{slug:"chocolate",title:"نمونه",price:189000,stock:1}],()=>now);
  t.after(()=>store.close());
  const ref=store.placeOrder(input);
  const channel=gatewayKey(config);
  const attempt=store.claimOnlinePayment(ref,input.key,channel);
  assert.ok(attempt.lease);
  assert.equal(store.claimOnlinePayment(ref,input.key,channel),null);
  assert.equal(store.storeOnlineAuthority(attempt.orderId,attempt.lease,authority),true);
  assert.equal(store.claimOnlinePayment(ref,input.key,channel).authority,authority);
  assert.equal(store.claimOnlinePayment(ref,input.key,gatewayKey({...config,sandbox:false})),null);
  now += 60*60*1000;
  assert.equal(store.getOrder(ref).status,"awaiting_payment");
  assert.equal(store.inventoryList()[0].stock,0);
  assert.equal(store.recordVerifiedPayment(ref,channel,authority.replace(/1$/,"2"),"1001"),false);
  assert.equal(store.recordVerifiedPayment(ref,channel,authority,"1001"),true);
  assert.equal(store.recordVerifiedPayment(ref,channel,authority,"1001"),true);
  assert.equal(store.recordVerifiedPayment(ref,channel,authority,"1002"),false);
  assert.equal(store.updateOrder(ref,"cancelled"),false);
  assert.equal(store.getOrder(ref).status,"placed");
});

test("unissued gateway lease expires and unpublished or expired stock cannot be purchased", (t) => {
  let now=Date.now();
  const store=createCommerce(":memory:",[{slug:"chocolate",title:"نمونه",price:189000,stock:1}],()=>now);
  t.after(()=>store.close());
  const ref=store.placeOrder(input);
  store.claimOnlinePayment(ref,input.key,gatewayKey(config));
  now += 21*60*1000;
  assert.equal(store.inventoryList()[0].stock,1);
  assert.equal(store.getOrder(ref).status,"cancelled");
  assert.equal(store.saveProduct("chocolate","شکلات",JSON.stringify({expiry:"2020-01-01"}),true),true);
  assert.throws(()=>store.placeOrder({...input,key:"second"}), OrderError);
  assert.equal(store.saveProduct("chocolate","شکلات","{}",false),true);
  assert.throws(()=>store.placeOrder({...input,key:"third"}), OrderError);
  assert.equal(store.saveProduct("new-chocolate","مدل جدید","{}",false,200000),true);
  assert.equal(store.saveProduct("new-chocolate","تکراری","{}",true,200000),false);
  assert.equal(store.inventoryList().find(i=>i.slug==="new-chocolate").stock,0);
});

test("authoritative reversal releases a pending reservation once", async (t) => {
  const store=createCommerce(":memory:",[{slug:"chocolate",title:"نمونه",price:189000,stock:1}]);
  t.after(()=>store.close());
  const ref = store.placeOrder(input);
  const channel=gatewayKey(config);
  const attempt=store.claimOnlinePayment(ref,input.key,channel);
  assert.ok(store.storeOnlineAuthority(attempt.orderId,attempt.lease,authority));
  const status=await paymentDisposition(config,authority,async (url, init)=>{
    assert.ok(url.endsWith("/inquiry.json"));
    assert.equal(JSON.parse(init.body).authority,authority);
    return new Response(JSON.stringify({data:{code:100,status:"REVERSED"}}));
  });
  assert.equal(status,"REVERSED");
  assert.equal(store.releaseReversedPayment(ref,channel,authority),true);
  assert.equal(store.releaseReversedPayment(ref,channel,authority),false);
  assert.equal(store.inventoryList()[0].stock,1);
});
