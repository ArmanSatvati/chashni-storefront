import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const key = "chashni_admin";
const maxAge = 8 * 60 * 60;

function configuredPassword() {
  const password = process.env.CHASHNI_ADMIN_PASSWORD;
  return password && password.length >= 16 && password.length <= 256 ? password : undefined;
}

export function adminConfigured() {
  return Boolean(configuredPassword());
}

const digest = (value: string) => createHash("sha256").update(value).digest();
const signature = (payload: string, password: string) => createHmac("sha256", digest(password)).update("chashni-admin:" + payload).digest("base64url");
const equal = (left: string, right: string) => timingSafeEqual(digest(left), digest(right));

export async function logInAdmin(attempt: string) {
  const password = configuredPassword();
  if (!password || attempt.length > 256 || !equal(attempt, password)) return false;
  const expiry = Date.now() + maxAge * 1000;
  const payload = expiry + "." + randomBytes(18).toString("base64url");
  (await cookies()).set(key, payload + "." + signature(payload, password), {
    path: "/", httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", maxAge,
  });
  return true;
}

export async function isAdmin() {
  const password = configuredPassword();
  const token = (await cookies()).get(key)?.value;
  if (!password || !token || !/^\d{13}\.[\w-]{24}\.[\w-]{43}$/.test(token)) return false;
  const [expiry, salt, mac] = token.split(".");
  return Number(expiry) > Date.now() && equal(signature(expiry + "." + salt, password), mac);
}

export async function logOutAdmin() {
  (await cookies()).delete(key);
}
