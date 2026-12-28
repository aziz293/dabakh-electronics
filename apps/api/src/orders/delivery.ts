/** Identifiant du retrait sur place : seul cas où l'on peut payer sur place. */
export const PICKUP = 'retrait';

/** Zones et tarifs de livraison (F CFA). À adapter à votre activité. */
export const DELIVERY_ZONES = [
  { id: 'dakar', name: 'Dakar', fee: 2000, delay: '24 h après paiement', pickup: false },
  { id: 'banlieue', name: 'Pikine, Guédiawaye, Rufisque', fee: 3000, delay: '24 à 48 h après paiement', pickup: false },
  { id: 'regions', name: 'Autres régions du Sénégal', fee: 5000, delay: '2 à 4 jours après paiement', pickup: false },
  { id: PICKUP, name: 'Retrait sur place', fee: 0, delay: 'Sur rendez-vous WhatsApp', pickup: true },
];
