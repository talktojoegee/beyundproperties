import type { Metadata } from 'next';
import { HomesPage } from '../../components/desk/homes-page';

export const metadata: Metadata = {
  title: 'The book — Beyund',
};

export default function Page() {
  return <HomesPage />;
}
