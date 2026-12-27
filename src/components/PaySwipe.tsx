'use client';
import { useRouter } from 'next/navigation';
import { goToPayment } from '@/lib/fx';

export function PayButton({ href, label, price, primary, disabled }: {
  href: string; label: string; price: string; primary?: boolean; disabled?: boolean;
}) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={`btn btn-sm ${primary ? 'btn-primary' : 'btn-ghost'}`}
      disabled={disabled}
      onClick={() => {
        router.prefetch(href);
        goToPayment(`${label} • ${price}`, () => router.push(href));
      }}
    >
      Pirkti
    </button>
  );
}
