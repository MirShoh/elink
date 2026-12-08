// Mavjud bo'lmagan manzil — HTTP 404, o'rnida katalog ilovasi (asl server.js shunday qilardi)
import { notFound } from 'next/navigation';

export const dynamicParams = true;

export default function Page() {
  notFound();
}
