import type { Metadata } from 'next';
import { PracticeList } from '@/components/practice/practice-list';

export const metadata: Metadata = { title: 'Listening practice' };

export default async function ListeningPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  return <PracticeList kind="listening" searchParams={await searchParams} />;
}
