export type Book = {
  slug: string;
  title: string;
  author: string;
  price: number;
  oldPrice: number;
  tag: string;
  rating: string;
  cover: string;
  tone: string;
  description: string;
  condition: string;
  seller: string;
  sellerLocation: string;
  stock: number;
};

export const books: Book[] = [
  { slug: "the-midnight-library", title: "The Midnight Library", author: "Matt Haig", price: 89000, oldPrice: 110000, tag: "Bestseller", rating: "4.9", cover: "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&w=600&q=90", tone: "#c8d7d2", description: "Between life and death there is a library, and within that library, the shelves go on forever. A moving story about regret, hope and the infinite possibilities of what comes next.", condition: "Like new", seller: "Sahifa Books", sellerLocation: "Tashkent city", stock: 8 },
  { slug: "otkan-kunlar", title: "O'tkan kunlar", author: "Abdulla Qodiriy", price: 42000, oldPrice: 55000, tag: "Uzbek classic", rating: "4.8", cover: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=600&q=90", tone: "#d9c9b4", description: "Abdulla Qodiriyning o‘zbek adabiyotidagi ilk romanlaridan biri. Otabek va Kumush taqdiri orqali muhabbat, sadoqat va jamiyat hayoti tasvirlanadi.", condition: "Good", seller: "Qodiriy merosi", sellerLocation: "Tashkent region", stock: 12 },
  { slug: "atomic-habits", title: "Atomic Habits", author: "James Clear", price: 119000, oldPrice: 140000, tag: "Popular", rating: "4.9", cover: "https://images.unsplash.com/photo-1589998059171-988d887df646?auto=format&fit=crop&w=600&q=90", tone: "#ded6c7", description: "An easy and proven way to build good habits and break bad ones. James Clear explains how tiny changes can deliver remarkable results every day.", condition: "New", seller: "Read & Grow", sellerLocation: "Samarkand region", stock: 5 },
  { slug: "the-creative-act", title: "The Creative Act", author: "Rick Rubin", price: 145000, oldPrice: 170000, tag: "New arrival", rating: "4.7", cover: "https://images.unsplash.com/photo-1511108690759-009324a90311?auto=format&fit=crop&w=600&q=90", tone: "#d0d6df", description: "A beautiful, generous meditation on creativity from one of the world’s most celebrated music producers. Make art, live creatively and trust your instincts.", condition: "New", seller: "Studio Shelf", sellerLocation: "Bukhara region", stock: 4 },
];

export function formatPrice(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

export function getBook(slug: string) {
  return books.find(book => book.slug === slug);
}
