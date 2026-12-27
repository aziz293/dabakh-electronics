export const site = {
  name: 'Dabakh Electronics',
  url: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  phone: process.env.NEXT_PUBLIC_PHONE || '',
  whatsapp: (process.env.NEXT_PUBLIC_WHATSAPP || '').replace(/\D/g, ''),
  email: process.env.NEXT_PUBLIC_EMAIL || '',
  address: process.env.NEXT_PUBLIC_ADDRESS || '',
};
