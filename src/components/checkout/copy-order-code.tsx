"use client";

import { Copy } from "lucide-react";
import { useState } from "react";

export function CopyOrderCode({ code }: { code: string }) {
  const [message, setMessage] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setMessage("کد سفارش کپی شد.");
    } catch {
      setMessage("کد را از روی صفحه انتخاب و کپی کن.");
    }
  }
  return <div className="copy-order">
    <span>کد سفارش</span>
    <div><bdi>{code}</bdi><button type="button" className="icon-quiet" onClick={copy} aria-label="کپی کد سفارش"><Copy size={17} aria-hidden="true" /></button></div>
    <p role="status">{message}</p>
  </div>;
}
