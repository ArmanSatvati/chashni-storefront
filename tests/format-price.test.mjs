import test from "node:test";
import assert from "node:assert/strict";
import { formatPrice } from "../src/lib/format-price.js";

test("formats prices with Persian digits and thousands separators", () => {
  assert.equal(formatPrice(189000), "۱۸۹٬۰۰۰");
});
