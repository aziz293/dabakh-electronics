/** « 77 123 45 67 » ou « +221 77 123 45 67 » → 221771234567. */
function whatsappNumber(raw: string) {
  const digits = raw.replace(/\D/g, '').replace(/^00/, '');
  return digits.length === 9 ? `221${digits}` : digits;
}

export const site = {
  name: 'Dabakh Electronics',
  url: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  phone: process.env.NEXT_PUBLIC_PHONE || '',
  whatsapp: whatsappNumber(process.env.NEXT_PUBLIC_WHATSAPP || ''),
  email: process.env.NEXT_PUBLIC_EMAIL || '',
  address: process.env.NEXT_PUBLIC_ADDRESS || '',
};
