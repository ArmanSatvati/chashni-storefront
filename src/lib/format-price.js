/** @param {number} value */
export function formatPrice(value) {
  return new Intl.NumberFormat("fa-IR").format(value);
}
