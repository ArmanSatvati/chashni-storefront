import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { createCommerce, OrderError } from "../src/lib/commerce-db.ts";
import { makeCatalogImage } from "../src/lib/catalog-image.ts";
import { daysRange, feeInTomans, profileFrom, validateProfile } from "../src/lib/shop-profile.ts";

const address = { name:"Sample",phone:"09120000000",city:"Tehran",address:"Test street, number 1",postalCode:"1234567890" };

test("opposite product price changes with the same grand total are rejected", (t)=>{
  const db = createCommerce(":memory:", [
    {slug:"a",title:"A",price:170000,stock:2}, {slug:"b",title:"B",price:130000,stock:2},
  ]);
  t.after(()=>db.close());
  const input={ key:"checkout",customer:address,shippingCost:65000,shippingLabel:"Courier",
    expectedTotal:365000,paymentMode:"cash-on-delivery",
    lines:[{slug:"a",quantity:1,expectedPrice:160000},{slug:"b",quantity:1,expectedPrice:140000}],
  };
  assert.throws(()=>db.placeOrder(input), OrderError);
  assert.deepEqual(db.inventoryList().map(({stock})=>stock), [2,2]);
  assert.equal(db.listOrders(10,0).length,0);
  const code=db.placeOrder({...input, lines:[{slug:"a",quantity:1,expectedPrice:170000},{slug:"b",quantity:1,expectedPrice:130000}]});
  assert.equal(db.getOrder(code).total,365000);
});

test("environment defaults, portable shop settings, validation and zero shipping fee", (t)=>{
  const db=createCommerce(":memory:",[]);
  t.after(()=>db.close());
  const fallback={CHASHNI_SUPPORT_EMAIL:"seller@example.com",CHASHNI_POST_SHIPPING_TOMAN:"12345"};
  assert.equal(profileFrom(db.settings(),fallback).postRate,"12345");
  db.saveSettings(JSON.stringify({postRate:"0",postDays:"2-5",phone:"09120000000"}));
  const profile=profileFrom(db.settings(),fallback);
  assert.equal(feeInTomans(profile.postRate),0);
  assert.equal(daysRange(profile.postDays),"2-5");
  assert.equal(profile.email,"seller@example.com");
  assert.equal(validateProfile(profile),undefined);
  assert.ok(validateProfile({...profile,postDays:"5-2"}));
  assert.ok(validateProfile({...profile,email:"wrong"}));
});

test("an uploaded photo is decoded, resized and served only after its product is published",async(t)=>{
  const db=createCommerce(":memory:",[]);
  t.after(()=>db.close());
  const content = await readFile(new URL("../public/images/products/dark-pistachio-chocolate.webp", import.meta.url));
  const file = new File([content],"chocolate.webp",{type:"image/webp"});
  const image = await makeCatalogImage(file);
  assert.match(image.id,/^[a-f0-9]{64}$/);
  assert.equal(Buffer.from(image.bytes).toString("ascii",8,12), "WEBP");
  assert.equal(await makeCatalogImage(new File(["<html>test</html>"],"fake.webp",{type:"image/webp"})),undefined);
  const details=JSON.stringify({image:"/catalog-media/"+image.id});
  assert.ok(db.saveProduct("new","Product",details,false,150000,image));
  assert.equal(db.catalogImage(image.id),undefined);
  assert.ok(db.catalogImage(image.id,false));
  assert.ok(db.saveProduct("new","Product",details,true));
  assert.deepEqual(db.catalogImage(image.id),Uint8Array.from(image.bytes));
});
