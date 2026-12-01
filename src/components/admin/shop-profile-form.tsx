"use client";

import { useActionState, useState } from "react";
import { saveShopProfile } from "@/app/admin/settings/actions";
import type { ShopProfile } from "@/lib/shop-profile";

export function ShopProfileForm({ profile }: {profile: ShopProfile}) {
  const [state, action, pending] = useActionState(saveShopProfile, {});
  const [values, setValues] = useState(profile);
  const fields: {key: keyof ShopProfile; label: string; max: number; wide?: boolean; multiline?: boolean; ltr?: boolean}[] = [
    {key:"seller", label:"نام فروشنده", max:120},
    {key:"phone", label:"تلفن پشتیبانی", max:30, ltr:true},
    {key:"email", label:"ایمیل پشتیبانی", max:120, ltr:true},
    {key:"address", label:"نشانی کسب‌وکار", max:400, multiline:true, wide:true},
    {key:"tehranRate", label:"هزینهٔ پیک تهران (تومان)", max:12, ltr:true},
    {key:"postRate", label:"هزینهٔ پست (تومان)", max:12, ltr:true},
    {key:"courierDays", label:"برآورد روز کاری پیک", max:6, ltr:true},
    {key:"postDays", label:"برآورد روز کاری پست", max:6, ltr:true},
    {key:"minimumOrder", label:"حداقل جمع کالاها (تومان، صفر یعنی بدون حداقل)", max:12, ltr:true},
    {key:"terms", label:"شرایط خرید", max:5000, wide:true, multiline:true},
    {key:"returns", label:"شرایط بازگشت کالا", max:5000, wide:true, multiline:true},
    {key:"privacy", label:"توضیحات تکمیلی حریم خصوصی", max:5000, wide:true, multiline:true},
  ];

  return <form className="commerce-fields" action={action}>
    {fields.map(({key, label, max, wide, multiline, ltr}) => {
      const props = { name:key, maxLength:max, value:values[key],
        onChange:(event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValues((current) => ({...current,[key]:event.target.value})),
      };
      return <label key={key} className={wide ? "commerce-fields__wide" : undefined}>
        {label}{multiline ? <textarea {...props} rows={3} /> : <input {...props} dir={ltr ? "ltr" : undefined} />}
      </label>;
    })}
    {state.error && <p className="commerce-error commerce-fields__wide" role="alert">{state.error}</p>}
    <button className="button button--primary commerce-fields__wide" type="submit" disabled={pending}>{pending ? "در حال ذخیره…" : "ذخیرهٔ تنظیمات"}</button>
  </form>;
}
