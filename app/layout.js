import './globals.css';
import { CartProvider } from '../components/store';
import { getSettings, getCategories } from '../lib/data';
export const metadata = { title: 'Jawata Mart | Trusted Multi-Category Shopping Platform in Bangladesh',
  description: 'Jawata Mart — baby items, winter collection, bags, kitchen and organic products with cash on delivery all over Bangladesh.',
  icons: { icon: '/favicon.ico' }, robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';
export default async function RootLayout({ children }) {
  const [settings, categories] = await Promise.all([getSettings(), getCategories()]);
  return (<html lang="en"><body>
    <CartProvider settings={settings} categories={categories}>{children}</CartProvider>
  </body></html>);
}
