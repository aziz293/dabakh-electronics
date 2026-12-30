import { conditionLabel, warrantyLabel } from './condition.js';
import type { Product, Spec } from '../entities/product.entity.js';

type Template = Record<string, string[]>;

const MOBILE: Template = {
  Écran: ['Taille d’écran', 'Type d’écran', 'Définition', 'Fréquence'],
  Performances: ['Processeur', 'Mémoire vive', 'Stockage', 'Carte mémoire'],
  Photo: ['Appareil photo', 'Caméra avant'],
  Batterie: ['Batterie', 'Autonomie', 'Recharge'],
  Connexion: ['Réseau', 'SIM', 'Wi-Fi', 'Connecteur'],
  Boîtier: ['Résistance', 'Dimensions', 'Poids'],
  Logiciel: ['Système'],
};

/** Rubriques et champs de la fiche technique, par rayon (slug de la catégorie). */
export const SPEC_TEMPLATES: Record<string, Template> = {
  telephones: MOBILE,
  tablettes: MOBILE,
  ordinateurs: {
    Écran: ['Taille d’écran', 'Type d’écran', 'Définition'],
    Performances: ['Processeur', 'Mémoire vive', 'Stockage', 'Carte graphique'],
    Connexion: ['Ports', 'Wi-Fi', 'Bluetooth'],
    'Au quotidien': ['Clavier', 'Webcam', 'Autonomie', 'Inclus'],
    Boîtier: ['Dimensions', 'Poids'],
    Logiciel: ['Système'],
  },
  audio: {
    Son: ['Type', 'Puissance', 'Réduction de bruit', 'Micro'],
    Batterie: ['Autonomie', 'Recharge'],
    Connexion: ['Bluetooth', 'Prise jack'],
    Boîtier: ['Résistance', 'Dimensions', 'Poids'],
  },
  montres: {
    Écran: ['Taille du boîtier', 'Type d’écran', 'Définition'],
    Performances: ['Processeur', 'Stockage', 'Compatibilité'],
    'Santé et sport': ['Capteurs', 'GPS'],
    Batterie: ['Batterie', 'Autonomie'],
    Boîtier: ['Matière', 'Étanchéité', 'Poids'],
  },
  'tv-gaming': {
    Image: ['Taille d’écran', 'Définition', 'Fréquence'],
    Performances: ['Processeur', 'Carte graphique', 'Mémoire vive', 'Stockage'],
    Connexion: ['Ports', 'Wi-Fi', 'Bluetooth'],
    'Au quotidien': ['Lecteur', 'Système', 'Inclus'],
    Boîtier: ['Dimensions', 'Poids'],
  },
  accessoires: {
    Général: ['Type', 'Compatibilité', 'Puissance', 'Capacité', 'Disposition', 'Capteur'],
    Connexion: ['Ports', 'Connexion'],
    Batterie: ['Alimentation', 'Autonomie', 'Recharge'],
    Boîtier: ['Dimensions', 'Poids'],
  },
};

export interface SpecGroup {
  title: string;
  specs: Spec[];
}

const key = (label: string) => label.trim().toLowerCase().replace(/'/g, '’');

const names = (entries: { name: string }[]) => entries.map(({ name }) => name).join(', ');

/** Range les caractéristiques d'un produit par rubrique. Les champs hors modèle vont dans « Autres informations ». */
export function specSheet({ specs, category, colors, capacities, ...terms }: Pick<Product, 'specs' | 'category' | 'colors' | 'capacities' | 'condition' | 'warrantyMonths'>): SpecGroup[] {
  const template = SPEC_TEMPLATES[category.slug] ?? {};
  const offer = [{ label: 'État', value: conditionLabel(terms) }, { label: 'Garantie', value: warrantyLabel(terms) }].filter((spec): spec is Spec => !!spec.value);
  const options = [{ label: 'Capacités', value: names(capacities) }, { label: 'Couleurs', value: names(colors) }].filter(({ value }) => value);
  // Quand la capacité est au choix, une ligne « Stockage » unique serait fausse.
  if (capacities.length) specs = specs.filter(({ label }) => key(label) !== 'stockage');
  const left = new Set(specs);
  const groups = Object.entries(template).map(([title, labels]) => ({
    title,
    specs: labels.flatMap((label) => {
      const found = specs.filter((spec) => key(spec.label) === key(label));
      found.forEach((spec) => left.delete(spec));
      return found;
    }),
  }));
  return [{ title: 'État et garantie', specs: offer }, { title: 'Au choix', specs: options }, ...groups, { title: 'Autres informations', specs: [...left] }].filter((group) => group.specs.length);
}
