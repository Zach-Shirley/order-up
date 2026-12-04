export type Category = 'bread' | 'meat' | 'cheese' | 'topping' | 'sauce';

export interface Ingredient {
  id: string;
  name: string;
  category: Category;
  /** First day this ingredient can appear in orders and on the counter. */
  day: number;
  color: string;
  accent: string;
}

export const INGREDIENTS: readonly Ingredient[] = [
  { id: 'white', name: 'white', category: 'bread', day: 1, color: '#f3dfb4', accent: '#d9a85f' },
  { id: 'wheat', name: 'wheat', category: 'bread', day: 1, color: '#c98c4f', accent: '#8f5a2a' },
  { id: 'rye', name: 'rye', category: 'bread', day: 1, color: '#8a5a3b', accent: '#4e2f1b' },
  { id: 'sourdough', name: 'sourdough', category: 'bread', day: 9, color: '#e8c78f', accent: '#b07b3b' },

  { id: 'turkey', name: 'turkey', category: 'meat', day: 1, color: '#e9c2a0', accent: '#c48e66' },
  { id: 'ham', name: 'ham', category: 'meat', day: 1, color: '#f29aa6', accent: '#d0657a' },
  { id: 'roastbeef', name: 'roast beef', category: 'meat', day: 1, color: '#9b3d3a', accent: '#6a2422' },
  { id: 'salami', name: 'salami', category: 'meat', day: 8, color: '#c0434d', accent: '#f1c3c3' },
  { id: 'chicken', name: 'chicken', category: 'meat', day: 9, color: '#f0d9a8', accent: '#c9a466' },

  { id: 'swiss', name: 'swiss', category: 'cheese', day: 1, color: '#fbf0b6', accent: '#e2cf6e' },
  { id: 'cheddar', name: 'cheddar', category: 'cheese', day: 1, color: '#f6a531', accent: '#d07d10' },
  { id: 'provolone', name: 'provolone', category: 'cheese', day: 8, color: '#fff6dc', accent: '#e7d39c' },
  { id: 'pepperjack', name: 'pepper jack', category: 'cheese', day: 9, color: '#fbeab0', accent: '#d9502f' },

  { id: 'lettuce', name: 'lettuce', category: 'topping', day: 1, color: '#8fd16a', accent: '#4e9a33' },
  { id: 'tomato', name: 'tomato', category: 'topping', day: 1, color: '#ef5a43', accent: '#b12f22' },
  { id: 'pickle', name: 'pickle', category: 'topping', day: 1, color: '#7aa83a', accent: '#c7e08d' },
  { id: 'onion', name: 'onion', category: 'topping', day: 8, color: '#e9d3f0', accent: '#a77cc0' },
  { id: 'peppers', name: 'peppers', category: 'topping', day: 9, color: '#ffcf3a', accent: '#3fa34d' },
  { id: 'avocado', name: 'avocado', category: 'topping', day: 10, color: '#a6cf5a', accent: '#5f8a24' },

  { id: 'mayo', name: 'mayo', category: 'sauce', day: 4, color: '#fbf6e4', accent: '#e4dcbc' },
  { id: 'mustard', name: 'mustard', category: 'sauce', day: 4, color: '#f2c618', accent: '#b8930b' },
  { id: 'chipotle', name: 'chipotle', category: 'sauce', day: 9, color: '#d9622b', accent: '#a03d13' },
];

const BY_ID = new Map(INGREDIENTS.map((i) => [i.id, i]));

export function ingredient(id: string): Ingredient {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`Unknown ingredient: ${id}`);
  return found;
}

export function available(category: Category, day: number): Ingredient[] {
  return INGREDIENTS.filter((i) => i.category === category && i.day <= day);
}

export const CATEGORY_ORDER: readonly Category[] = ['bread', 'meat', 'cheese', 'topping', 'sauce'];
