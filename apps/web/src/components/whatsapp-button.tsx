import { MessageCircle } from 'lucide-react';
import { whatsappLink } from '@/lib/whatsapp';

export function WhatsAppButton({ text, label, className = 'btn-green' }: { text: string; label: string; className?: string }) {
  const href = whatsappLink(text);
  if (!href) return null;
  return <a href={href} target="_blank" rel="noopener noreferrer" className={className}><MessageCircle className="size-5" aria-hidden />{label}</a>;
}
