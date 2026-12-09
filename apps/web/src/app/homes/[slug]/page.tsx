import type { Metadata } from 'next';
import { HomeDetail } from '../../../components/desk/home-detail';
import { getListing } from '../../../components/desk/catalog';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const listing = getListing(slug);
  return { title: listing ? `${listing.title} — Beyund` : 'Beyund' };
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <HomeDetail slug={slug} />;
}
