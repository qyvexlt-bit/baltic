import { Icon } from './Icon';

export function Emoji({ name, size = 24, className = '' }: { name: string; size?: number; className?: string }) {
  return <span className={`emoji ibox ${className}`}><Icon name={name} size={Math.round(size * 0.6)} /></span>;
}
