// Tarif narxi: aksiya paytida (<html class="sale">) eski narx chizilgan, yonida chegirmali narx. Server ham, brauzer ham ishlatadi.
import '@/styles/sale.css';
import { priceLabel, salePriceLabel, type ListingPlan } from '@/lib/listing-plans';
import type { Lang } from '@/lib/i18n/core';

/** old=false — faqat amaldagi narx (tugma kabi tor joylar uchun) */
export default function Price({ plan, lang, old = true }: { plan: ListingPlan; lang: Lang; old?: boolean }) {
  return <>
    <span className="sale-off">{priceLabel(plan, lang)}</span>
    <span className="sale-on">{old ? <><s>{priceLabel(plan, lang)}</s> </> : null}{salePriceLabel(plan, lang)}</span>
  </>;
}
