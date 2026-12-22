import { redirect } from 'next/navigation';

/** Senos kategorijų nuorodos veikia toliau. */
export default function Category({ params }: { params: { slug: string } }) {
  redirect(`/panel/shop?cat=${encodeURIComponent(params.slug)}`);
}
