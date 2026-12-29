// Fiches techniques des produits de démonstration, par slug. À vérifier avec l'emballage ou le site du fabricant avant la vente.

export const DEMO_SPECS: Record<string, Record<string, string>> = {
  'iphone-16-128-go': {
    'Taille d’écran': '6,1 pouces', 'Type d’écran': 'OLED Super Retina XDR', Définition: '2 556 × 1 179 pixels', Fréquence: '60 Hz',
    Processeur: 'Apple A18', 'Mémoire vive': '8 Go', Stockage: '128 Go', 'Carte mémoire': 'Non',
    'Appareil photo': '48 Mpx + ultra grand-angle 12 Mpx', 'Caméra avant': '12 Mpx',
    Autonomie: 'Jusqu’à 22 h de lecture vidéo', Recharge: 'USB-C, MagSafe et Qi2',
    Réseau: '5G', SIM: 'Nano-SIM et eSIM', Connecteur: 'USB-C', Résistance: 'IP68', Dimensions: '147,6 × 71,6 × 7,8 mm', Poids: '170 g', Système: 'iOS',
  },
  'galaxy-s25-256-go': {
    'Taille d’écran': '6,2 pouces', 'Type d’écran': 'Dynamic AMOLED 2X', Définition: '2 340 × 1 080 pixels', Fréquence: '120 Hz',
    Processeur: 'Snapdragon 8 Elite', 'Mémoire vive': '12 Go', Stockage: '256 Go', 'Carte mémoire': 'Non',
    'Appareil photo': '50 Mpx + 12 Mpx + téléobjectif 10 Mpx', 'Caméra avant': '12 Mpx', Batterie: '4 000 mAh', Recharge: '25 W, compatible sans fil',
    Réseau: '5G', SIM: 'Nano-SIM et eSIM', Connecteur: 'USB-C', Résistance: 'IP68', Dimensions: '146,9 × 70,5 × 7,2 mm', Poids: '162 g', Système: 'Android',
  },
  'galaxy-a16-128-go': {
    'Taille d’écran': '6,7 pouces', 'Type d’écran': 'Super AMOLED', Définition: '2 340 × 1 080 pixels', Fréquence: '90 Hz',
    'Mémoire vive': '4 Go', Stockage: '128 Go', 'Carte mémoire': 'microSD', 'Appareil photo': '50 Mpx + 5 Mpx + 2 Mpx', 'Caméra avant': '13 Mpx',
    Batterie: '5 000 mAh', Recharge: '25 W', SIM: 'Double SIM', Connecteur: 'USB-C', Résistance: 'IP54', Dimensions: '164,4 × 77,9 × 7,9 mm', Système: 'Android',
  },
  'redmi-note-14-256-go': {
    'Taille d’écran': '6,67 pouces', 'Type d’écran': 'AMOLED', Définition: '2 400 × 1 080 pixels', Fréquence: '120 Hz',
    Processeur: 'MediaTek Helio G99-Ultra', 'Mémoire vive': '8 Go', Stockage: '256 Go', 'Carte mémoire': 'microSD', 'Appareil photo': '108 Mpx + 2 Mpx + 2 Mpx', 'Caméra avant': '20 Mpx',
    Batterie: '5 500 mAh', Recharge: '33 W', Réseau: '4G', SIM: 'Double SIM', Connecteur: 'USB-C', Résistance: 'IP54', Système: 'Android avec HyperOS',
  },
  'tecno-camon-40-256-go': {
    'Taille d’écran': '6,78 pouces', 'Type d’écran': 'AMOLED', Fréquence: '120 Hz', Processeur: 'MediaTek Helio G100 Ultimate', 'Mémoire vive': '8 Go', Stockage: '256 Go',
    'Appareil photo': '50 Mpx + 8 Mpx', 'Caméra avant': '32 Mpx', Batterie: '5 200 mAh', Recharge: '45 W', Réseau: '4G', SIM: 'Double SIM', Connecteur: 'USB-C', Système: 'Android',
  },
  'infinix-smart-9-64-go': {
    'Taille d’écran': '6,7 pouces', 'Type d’écran': 'IPS LCD', Définition: '1 600 × 720 pixels', Fréquence: '120 Hz', Processeur: 'MediaTek Helio G81', 'Mémoire vive': '3 Go', Stockage: '64 Go', 'Carte mémoire': 'microSD',
    'Appareil photo': '13 Mpx', 'Caméra avant': '8 Mpx', Batterie: '5 000 mAh', Recharge: '10 W', Réseau: '4G', SIM: 'Double SIM', Connecteur: 'USB-C', Système: 'Android Go',
  },
  'macbook-air-13-m4-256-go': {
    'Taille d’écran': '13,6 pouces', 'Type d’écran': 'Liquid Retina', Définition: '2 560 × 1 664 pixels', Processeur: 'Apple M4', 'Mémoire vive': '16 Go', Stockage: 'SSD 256 Go', 'Carte graphique': 'Intégrée, 8 cœurs',
    Ports: '2 Thunderbolt 4, MagSafe 3, jack', 'Wi-Fi': 'Wi-Fi 6E', Bluetooth: '5.3', Clavier: 'Rétroéclairé avec Touch ID', Webcam: '12 Mpx', Autonomie: 'Jusqu’à 18 h', Dimensions: '304 × 215 × 11 mm', Poids: '1,24 kg', Système: 'macOS',
  },
  'hp-15-core-i5-512-go': {
    'Taille d’écran': '15,6 pouces', Définition: 'Full HD, 1 920 × 1 080 pixels', Processeur: 'Intel Core i5', 'Mémoire vive': '16 Go', Stockage: 'SSD 512 Go', 'Carte graphique': 'Intégrée',
    Clavier: 'AZERTY avec pavé numérique', Webcam: 'Oui', Système: 'Windows 11',
  },
  'lenovo-ideapad-slim-3-ryzen-5': {
    'Taille d’écran': '15,6 pouces', Définition: 'Full HD, 1 920 × 1 080 pixels', Processeur: 'AMD Ryzen 5', 'Mémoire vive': '8 Go', Stockage: 'SSD 512 Go', 'Carte graphique': 'AMD Radeon intégrée',
    Webcam: 'Oui, avec cache coulissant', Poids: '1,62 kg', Système: 'Windows 11',
  },
  'dell-pro-tower-core-i5': {
    'Taille d’écran': 'Vendu sans écran', Processeur: 'Intel Core i5', 'Mémoire vive': '16 Go', Stockage: 'SSD 512 Go', 'Carte graphique': 'Intégrée', Inclus: 'Clavier et souris', Système: 'Windows 11 Pro',
  },
  'ipad-11-pouces-a16-128-go': {
    'Taille d’écran': '11 pouces', 'Type d’écran': 'Liquid Retina IPS', Définition: '2 360 × 1 640 pixels', Fréquence: '60 Hz', Processeur: 'Apple A16', 'Mémoire vive': '6 Go', Stockage: '128 Go', 'Carte mémoire': 'Non',
    'Appareil photo': '12 Mpx', 'Caméra avant': '12 Mpx', Autonomie: 'Jusqu’à 10 h', Recharge: 'USB-C', 'Wi-Fi': 'Wi-Fi 6', Connecteur: 'USB-C', Dimensions: '248,6 × 179,5 × 7 mm', Poids: '477 g', Système: 'iPadOS',
  },
  'galaxy-tab-a9-64-go': {
    'Taille d’écran': '11 pouces', 'Type d’écran': 'TFT LCD', Définition: '1 920 × 1 200 pixels', Fréquence: '90 Hz', Processeur: 'Snapdragon 695', 'Mémoire vive': '4 Go', Stockage: '64 Go', 'Carte mémoire': 'microSD, jusqu’à 1 To',
    'Appareil photo': '8 Mpx', 'Caméra avant': '5 Mpx', Batterie: '7 040 mAh', Recharge: '15 W', 'Wi-Fi': 'Wi-Fi 5', Connecteur: 'USB-C', Dimensions: '257,1 × 168,7 × 6,9 mm', Poids: '480 g', Système: 'Android',
  },
  'sony-wh-1000xm5': {
    Type: 'Casque circum-aural sans fil', 'Réduction de bruit': 'Active', Micro: 'Oui', Autonomie: '30 h avec réduction de bruit', Recharge: 'USB-C, 3 min pour 3 h d’écoute', Bluetooth: '5.2, LDAC', 'Prise jack': '3,5 mm', Poids: '250 g',
  },
  'airpods-pro-2-usb-c': {
    Type: 'Intra-auriculaires sans fil', 'Réduction de bruit': 'Active, avec mode Transparence', Micro: 'Oui', Autonomie: '6 h, 30 h avec le boîtier', Recharge: 'USB-C, MagSafe et Qi', Bluetooth: '5.3', 'Prise jack': 'Non', Résistance: 'IP54', Poids: '5,3 g par écouteur',
  },
  'jbl-flip-6': {
    Type: 'Enceinte portable', Puissance: '30 W', Micro: 'Non', Autonomie: '12 h', Recharge: 'USB-C, 2 h 30', Bluetooth: '5.1', 'Prise jack': 'Non', Résistance: 'IP67', Dimensions: '178 × 68 × 72 mm', Poids: '550 g',
  },
  'apple-watch-se-44-mm': {
    'Taille du boîtier': '44 mm', 'Type d’écran': 'OLED Retina', Définition: '368 × 448 pixels', Processeur: 'Apple S8', Stockage: '32 Go', Compatibilité: 'iPhone uniquement', Capteurs: 'Fréquence cardiaque, détection des chutes', GPS: 'Oui', Autonomie: 'Jusqu’à 18 h', Matière: 'Aluminium', Étanchéité: '50 m',
  },
  'galaxy-watch7-40-mm': {
    'Taille du boîtier': '40 mm', 'Type d’écran': 'Super AMOLED 1,3 pouce', Définition: '432 × 432 pixels', Processeur: 'Exynos W1000', Stockage: '32 Go', Compatibilité: 'Android', Capteurs: 'Fréquence cardiaque, sommeil, composition corporelle', GPS: 'Oui, double fréquence', Batterie: '300 mAh', Matière: 'Aluminium', Étanchéité: '5 ATM et IP68', Poids: '28,8 g',
  },
  'tv-lg-uhd-4k-55-pouces': {
    'Taille d’écran': '55 pouces (139 cm)', Définition: '4K UHD, 3 840 × 2 160 pixels', Ports: '3 HDMI, USB, Ethernet', 'Wi-Fi': 'Oui', Bluetooth: 'Oui', Système: 'webOS', Inclus: 'Télécommande',
  },
  'playstation-5-slim': {
    Définition: 'Jusqu’à 4K', Fréquence: 'Jusqu’à 120 Hz', Processeur: 'AMD Ryzen Zen 2, 8 cœurs', 'Carte graphique': 'AMD RDNA 2', 'Mémoire vive': '16 Go GDDR6', Stockage: 'SSD 1 To', Ports: 'HDMI 2.1, 2 USB-C, 2 USB-A, Ethernet', 'Wi-Fi': 'Wi-Fi 6', Bluetooth: '5.1', Lecteur: 'Blu-ray Ultra HD', Inclus: 'Manette DualSense', Dimensions: '358 × 216 × 96 mm', Poids: '3,2 kg',
  },
  'chargeur-rapide-usb-c-65-w': { Type: 'Chargeur secteur GaN', Compatibilité: 'Téléphones, tablettes et portables USB-C', Puissance: '65 W', Ports: '2 USB-C, 1 USB-A', Alimentation: 'Prise type C / E' },
  'batterie-externe-20-000-mah': { Type: 'Batterie externe', Compatibilité: 'Téléphones, tablettes et accessoires USB', Puissance: '22,5 W', Capacité: '20 000 mAh', Ports: 'USB-C, USB-A', Affichage: 'Niveau de charge en %' },
  'souris-sans-fil-mx-master-3s': { Type: 'Souris sans fil', Compatibilité: 'Windows, macOS, Linux, ChromeOS, iPadOS', Capteur: '8 000 ppp', Connexion: 'Bluetooth et Logi Bolt, 3 appareils', Autonomie: 'Jusqu’à 70 jours', Recharge: 'USB-C', Poids: '141 g' },
  'clavier-sans-fil-k380-azerty': { Type: 'Clavier compact sans fil', Compatibilité: 'Windows, macOS, ChromeOS, Android, iOS', Disposition: 'AZERTY', Connexion: 'Bluetooth, 3 appareils', Alimentation: '2 piles AAA', Autonomie: 'Jusqu’à 24 mois', Dimensions: '279 × 124 × 16 mm', Poids: '423 g' },
};
