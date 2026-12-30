import './globals.css';
import localFont from 'next/font/local';
import { CartProvider } from '../components/store';
import Footer from '../components/footer';
import { getSettings, getCategories } from '../lib/data';
import { publicSettings, toNavCategories } from '../lib/catalog';
const openSans = localFont({ src: './fonts/open-sans-latin.woff2', weight: '300 800', display: 'swap', variable: '--font-sans', adjustFontFallback: 'Arial' });
export const metadata = { title: { default: 'Jawata Mart | Trusted Multi-Category Shopping Platform in Bangladesh', template: '%s | Jawata Mart' },
  description: 'Jawata Mart — baby items, winter collection, bags, kitchen and organic products with cash on delivery all over Bangladesh.',
  icons: { icon: '/favicon.ico' }, robots: { index: false, follow: false } };
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#111111' };
export const dynamic = 'force-dynamic';
export default async function RootLayout({ children }) {
  const [settings, all] = await Promise.all([getSettings(), getCategories()]);
  const categories = toNavCategories(all);
  return (<html lang="en" className={openSans.variable}><body id="top">
    <CartProvider settings={publicSettings(settings)} categories={categories}
      footer={<Footer settings={settings} categories={categories} />}>{children}</CartProvider>
  </body></html>);
}
