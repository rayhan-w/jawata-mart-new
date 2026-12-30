import { Empty } from '../components/store';
export default function NotFound() {
  return (<main className="container"><Empty icon="search" title="Page not found" text="This page may have moved, or the product is no longer available." href="/" cta="Back to Homepage" /></main>);
}
