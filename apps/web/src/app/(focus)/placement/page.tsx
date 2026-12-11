import type { Metadata } from 'next';
import type { PlacementState } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { PlacementRunner } from '@/components/placement/placement-runner';

export const metadata: Metadata = { title: 'Placement test' };

export default async function PlacementPage() {
  const state = await apiFetch<PlacementState>('/placement');
  return <PlacementRunner initial={state} />;
}
