// Catalogue de démonstration : prix, stocks et textes sont des exemples à remplacer.

export const CATEGORIES = [
  { slug: 'telephones', name: 'Téléphones', illustration: 'phone' },
  { slug: 'ordinateurs', name: 'Ordinateurs', illustration: 'laptop' },
  { slug: 'tablettes', name: 'Tablettes', illustration: 'tablet' },
  { slug: 'audio', name: 'Audio', illustration: 'headphones' },
  { slug: 'montres', name: 'Montres connectées', illustration: 'watch' },
  { slug: 'tv-gaming', name: 'TV & gaming', illustration: 'tv' },
  { slug: 'accessoires', name: 'Accessoires', illustration: 'charger' },
];

interface DemoProduct {
  name: string;
  brand: string;
  category: string;
  illustration: string;
  color: string;
  price: number;
  oldPrice?: number;
  stock: number;
  featured?: boolean;
  description: string;
}

export const PRODUCTS: DemoProduct[] = [
  {
    name: 'iPhone 16 128 Go', brand: 'Apple', category: 'telephones', illustration: 'phone', color: '#5B7FD6', price: 595000, oldPrice: 640000, stock: 8, featured: true,
    description: 'Un iPhone compact et rapide, avec un double appareil photo de 48 Mpx et un bouton dédié pour déclencher sans chercher. Il se recharge en USB-C, comme la plupart de vos appareils.',
  },
  {
    name: 'Galaxy S25 256 Go', brand: 'Samsung', category: 'telephones', illustration: 'phone', color: '#8FB3C9', price: 565000, stock: 6, featured: true,
    description: 'Le haut de gamme de Samsung dans un format qui tient dans une main. Écran fluide à 120 Hz, zoom optique ×3 et 12 Go de mémoire pour passer d’une application à l’autre sans attendre.',
  },
  {
    name: 'Galaxy A16 128 Go', brand: 'Samsung', category: 'telephones', illustration: 'phone', color: '#2F3A45', price: 109000, oldPrice: 125000, stock: 22, featured: true,
    description: 'Grand écran AMOLED et batterie de 5 000 mAh : l’essentiel pour une journée complète, à prix raisonnable.',
  },
  {
    name: 'Redmi Note 14 256 Go', brand: 'Xiaomi', category: 'telephones', illustration: 'phone', color: '#6C5B9E', price: 135000, stock: 15,
    description: 'Un capteur de 108 Mpx, un écran AMOLED à 120 Hz et 256 Go pour garder toutes vos photos et vidéos.',
  },
  {
    name: 'Tecno Camon 40 256 Go', brand: 'Tecno', category: 'telephones', illustration: 'phone', color: '#2D8C79', price: 149000, stock: 11,
    description: 'Pensé pour la photo de portrait, de jour comme de nuit, avec une batterie qui tient la longueur.',
  },
  {
    name: 'Infinix Smart 9 64 Go', brand: 'Infinix', category: 'telephones', illustration: 'phone', color: '#D9A441', price: 59000, stock: 30,
    description: 'Un premier smartphone simple et endurant : WhatsApp, appels, photos et une batterie de 5 000 mAh.',
  },
  {
    name: 'MacBook Air 13 M4 256 Go', brand: 'Apple', category: 'ordinateurs', illustration: 'laptop', color: '#A9BCD0', price: 795000, stock: 5, featured: true,
    description: 'Fin, silencieux et sans ventilateur. La puce M4 et 16 Go de mémoire suffisent pour les études, le bureau et le montage vidéo léger.',
  },
  {
    name: 'HP 15 Core i5 512 Go', brand: 'HP', category: 'ordinateurs', illustration: 'laptop', color: '#9AA3AB', price: 385000, oldPrice: 425000, stock: 9, featured: true,
    description: 'Un portable polyvalent avec pavé numérique, pour la bureautique, les cours en ligne et la comptabilité.',
  },
  {
    name: 'Lenovo IdeaPad Slim 3 Ryzen 5', brand: 'Lenovo', category: 'ordinateurs', illustration: 'laptop', color: '#6E7F8D', price: 345000, stock: 7,
    description: 'Léger et confortable au clavier, avec un cache coulissant sur la webcam. Un bon compagnon d’études.',
  },
  {
    name: 'Dell Pro Tower Core i5', brand: 'Dell', category: 'ordinateurs', illustration: 'desktop', color: '#2B2F33', price: 420000, stock: 4,
    description: 'Une unité centrale de bureau facile à ouvrir et à faire évoluer. Clavier et souris fournis.',
  },
  {
    name: 'iPad 11 pouces A16 128 Go', brand: 'Apple', category: 'tablettes', illustration: 'tablet', color: '#E08A9B', price: 295000, stock: 7, featured: true,
    description: 'La tablette familiale : dessins animés, cours, appels vidéo et prise de notes avec l’Apple Pencil, vendu séparément.',
  },
  {
    name: 'Galaxy Tab A9+ 64 Go', brand: 'Samsung', category: 'tablettes', illustration: 'tablet', color: '#51606D', price: 145000, oldPrice: 165000, stock: 10,
    description: 'Un grand écran à 90 Hz et quatre haut-parleurs pour les films et la révision des leçons.',
  },
  {
    name: 'Sony WH-1000XM5', brand: 'Sony', category: 'audio', illustration: 'headphones', color: '#23272B', price: 215000, oldPrice: 245000, stock: 5, featured: true,
    description: 'Un casque à réduction de bruit très efficace dans les transports et au bureau, avec jusqu’à 30 heures d’écoute.',
  },
  {
    name: 'AirPods Pro 2 USB-C', brand: 'Apple', category: 'audio', illustration: 'earbuds', color: '#F4F6F7', price: 165000, stock: 12, featured: true,
    description: 'Réduction de bruit active et mode Transparence pour entendre ce qui vous entoure quand il le faut.',
  },
  {
    name: 'JBL Flip 6', brand: 'JBL', category: 'audio', illustration: 'speaker', color: '#C8423B', price: 79000, stock: 14,
    description: 'Une enceinte qui ne craint ni la plage ni la poussière, et qui tient dans un sac.',
  },
  {
    name: 'Apple Watch SE 44 mm', brand: 'Apple', category: 'montres', illustration: 'watch', color: '#2C3A4B', price: 189000, stock: 6,
    description: 'Notifications, appels, suivi du sport et du sommeil au poignet. Nécessite un iPhone.',
  },
  {
    name: 'Galaxy Watch7 40 mm', brand: 'Samsung', category: 'montres', illustration: 'watch', color: '#7C8F6A', price: 159000, oldPrice: 179000, stock: 5,
    description: 'Suivi du sommeil, du cœur et des entraînements, avec le GPS intégré pour courir sans téléphone.',
  },
  {
    name: 'TV LG UHD 4K 55 pouces', brand: 'LG', category: 'tv-gaming', illustration: 'tv', color: '#1E6F8F', price: 325000, oldPrice: 369000, stock: 4, featured: true,
    description: 'Une image 4K nette pour les matchs et les séries, avec les applications de streaming intégrées.',
  },
  {
    name: 'PlayStation 5 Slim', brand: 'Sony', category: 'tv-gaming', illustration: 'console', color: '#F4F6F7', price: 395000, stock: 3,
    description: 'La PS5 dans son format affiné, avec lecteur de disques et manette DualSense.',
  },
  {
    name: 'Chargeur rapide USB-C 65 W', brand: 'Anker', category: 'accessoires', illustration: 'charger', color: '#F4F6F7', price: 22000, stock: 40,
    description: 'Un seul chargeur pour le téléphone, la tablette et la plupart des portables USB-C.',
  },
  {
    name: 'Batterie externe 20 000 mAh', brand: 'Anker', category: 'accessoires', illustration: 'powerbank', color: '#1F2A33', price: 27500, oldPrice: 32000, stock: 25, featured: true,
    description: 'De quoi recharger un téléphone environ quatre fois. À garder sous la main pour les coupures et les longs trajets.',
  },
  {
    name: 'Souris sans fil MX Master 3S', brand: 'Logitech', category: 'accessoires', illustration: 'mouse', color: '#3A4147', price: 62000, stock: 9,
    description: 'Une souris confortable et silencieuse, qui passe d’un ordinateur à l’autre d’une simple pression.',
  },
  {
    name: 'Clavier sans fil K380 AZERTY', brand: 'Logitech', category: 'accessoires', illustration: 'keyboard', color: '#D98FA0', price: 29000, stock: 0,
    description: 'Un clavier compact qui se connecte à trois appareils : ordinateur, tablette et téléphone.',
  },
];
