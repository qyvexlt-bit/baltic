export function Emoji({ name, size = 24, className = '' }: { name: string; size?: number; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/emojis/${name}.png`} width={size} height={size} alt="" className={`emoji ${className}`} />;
}
