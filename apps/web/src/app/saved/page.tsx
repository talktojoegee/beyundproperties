import type { Metadata } from 'next';
import { SavedPage } from '../../components/desk/saved-page';

export const metadata: Metadata = { title: 'Saved homes — Beyund' };

export default function Page() {
  return <SavedPage />;
}
