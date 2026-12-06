import { Category, MenuSheet, Product, RestaurantSettings } from '../types/burgerizz';

export const OFFICIAL_LOGO_URL = '/assets/aistudio/Screenshot_20261206-172830_95411868.jpg';

export interface VerifiedBranch {
  id: string;
  name: string;
  area: string;
  address: string;
  note?: string;
}

export const VERIFIED_BRANCHES: VerifiedBranch[] = [
  {
    id: 'um-uthaina-hq',
    name: 'BURGERIZZ — Um Uthaina (HQ)',
    area: 'Um Uthaina, Amman',
    address: 'Complex No. 24, Shatt Al-Arab Street, Um Uthaina, Amman, Jordan',
    note: 'Headquarters & Flagship',
  },
  {
    id: 'khalda',
    name: 'BURGERIZZ — Khalda',
    area: 'Khalda, Amman',
    address: 'Wasfi Al-Tal Street, Building 217, Khalda, Amman, Jordan',
  },
  {
    id: 'abdoun',
    name: 'BURGERIZZ — Abdoun & Taj Mall',
    area: 'Abdoun, Amman',
    address: 'Prince Hashem Bin Al Hussein Street, Abdoun, Amman, Jordan',
  },
  {
    id: 'seventh-circle',
    name: 'BURGERIZZ — 7th Circle',
    area: '7th Circle, Amman',
    address: 'Al-Mawaddah Street, 7th Circle, Amman, Jordan',
  },
  {
    id: 'city-mall',
    name: 'BURGERIZZ — City Mall',
    area: 'Dabouq, Amman',
    address: '3rd Floor, City Mall, King Abdulla II Street, Amman, Jordan',
  },
  {
    id: 'mecca-mall',
    name: 'BURGERIZZ — Mecca Mall',
    area: 'Al-Hussein Gardens, Amman',
    address: 'Mecca Mall, Mecca Al-Mukarramah Street, Amman, Jordan',
  },
  {
    id: 'al-hashmi',
    name: 'BURGERIZZ — Al-Hashmi Al-Shamali',
    area: 'Al-Hashmi Al-Shamali, Amman',
    address: 'Al-Batha Street, Al-Hashmi Al-Shamali, Amman, Jordan',
  },
  {
    id: 'jubeiha',
    name: 'BURGERIZZ — Jubeiha',
    area: 'Jubeiha, Amman',
    address: 'Yajouz Street, Jubeiha, Amman, Jordan',
  },
  {
    id: 'marj-al-hamam',
    name: 'BURGERIZZ — Marj Al-Hamam',
    area: 'Marj Al-Hamam, Amman',
    address: 'Yahya Al-Dajaa Street, Marj Al-Hamam, Amman, Jordan',
  },
  {
    id: 'istiklal-mall',
    name: 'BURGERIZZ — Istiklal Mall',
    area: 'Al-Istiklal, Amman',
    address: 'Istiklal Mall, Al-Istiklal Street, Amman, Jordan',
  },
  {
    id: 'qaia',
    name: 'BURGERIZZ — Queen Alia International Airport',
    area: 'Airport Road, Amman',
    address: 'Queen Alia International Airport Terminal, Amman, Jordan',
  },
];

export const VERIFIED_EXTERNAL_LINKS = {
  website: 'https://burgerizz.com',
  linktree: 'https://linktr.ee/burgerizz',
  googleMapsShare: 'https://share.google/1lYvjc3QketmPpmDH',
  googleMapsSearchEmbed:
    'https://www.google.com/maps?q=Burgerizz+Amman+Jordan&output=embed',
};

export const DEFAULT_RESTAURANT_SETTINGS: RestaurantSettings = {
  name: 'BURGERIZZ',
  tagline: 'Amman’s Bold Burger House — Crafted Since 2016',
  storyHeadline: 'CRAFTED IN AMMAN SINCE 2016.',
  storyBody:
    'Founded in 2016 in Amman, Jordan and operated by FEFFS (Food Experts for Food Systems), BURGERIZZ built its reputation on unapologetically bold beef and chicken burgers, crispy sides, and BCafe specialty drinks across Amman.',
  phone: '+962 6 590 0333',
  address: 'Complex No. 24, Shatt Al-Arab Street, Um Uthaina, Amman, Jordan',
  branchName: 'Um Uthaina HQ & Amman Branches',
  openingHours: '',
  mapsUrl: 'https://share.google/1lYvjc3QketmPpmDH',
  instagramUrl: '',
  facebookUrl: '',
  logoUrl: OFFICIAL_LOGO_URL,
  pickupEnabled: true,
  deliveryEnabled: true,
};

import {
  EXTRACTED_CATEGORIES,
  EXTRACTED_PRODUCTS,
  OFFICIAL_SOURCE_MENU_SHEETS,
} from './extractedMenuCatalog';

export const OFFICIAL_MENU_SHEETS: MenuSheet[] = OFFICIAL_SOURCE_MENU_SHEETS;
export const OFFICIAL_CATEGORIES: Category[] = EXTRACTED_CATEGORIES;
export const OFFICIAL_PRODUCTS_FROM_SHEETS: Product[] = EXTRACTED_PRODUCTS;

