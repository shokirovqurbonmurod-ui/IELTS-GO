import type { Metadata } from 'next';
import { PracticeList } from '@/components/practice/practice-list';

export const metadata: Metadata = { title: 'Reading practice' };

export default async function ReadingPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  return <PracticeList kind="reading" searchParams={await searchParams} />;
}
