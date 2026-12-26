import { redirect } from 'next/navigation';

/** Susiejimas vyksta automatiškai; senos nuorodos veda į panelę. */
export default function LinkPage() {
  redirect('/panel');
}
