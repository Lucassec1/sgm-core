'use client';

import { use } from 'react';
import { MontagemConselho } from '@/components/conselho/montagem-conselho';

export default function ConselhoMontagemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <MontagemConselho id={id} />;
}
