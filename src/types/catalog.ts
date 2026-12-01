export type Category = {
  id: string;
  title: string;
  subtitle: string;
  tone: string;
};

export type Product = {
  id: string;
  slug: string;
  title: string;
  englishTitle: string;
  category: string;
  categoryId: string;
  size: string;
  price: number;
  oldPrice?: number;
  soldOut?: boolean;
  stock?: number;
  image: string;
  tastingNote: string;
  description?: string;
  highlights?: string[];
  brand?: string;
  origin?: string;
  ingredients?: string;
  allergens?: string;
  expiry?: string;
};
