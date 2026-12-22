import Link from 'next/link';

/** Paprasta GET forma: paieška lieka adrese ir veikia be JavaScript. */
export function AdminSearch({ path, q, placeholder }: { path: string; q: string; placeholder: string }) {
  return (
    <form action={path} className="filters" role="search">
      <input key={q} className="input grow" type="search" name="q" defaultValue={q} placeholder={placeholder} aria-label="Paieška" maxLength={60} />
      <button className="btn btn-primary btn-sm" type="submit">Ieškoti</button>
      {q && <Link className="btn btn-ghost btn-sm" href={path}>Rodyti viską</Link>}
    </form>
  );
}
