/* BalticRP ženklai: kazino žetonas (kreditai) ir krepšys, abu su logotipu */
function Art({ src, size }: { src: string; size: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="ico art" src={src} alt="" width={size} height={size} />;
}

export function CreditArt({ size = 20 }: { size?: number }) {
  return <Art src="/brp_zetonas.png" size={size} />;
}

export function CartArt({ size = 20 }: { size?: number }) {
  return <Art src="/brp_krepselis.png" size={size} />;
}
