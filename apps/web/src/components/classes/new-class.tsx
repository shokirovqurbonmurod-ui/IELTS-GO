'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { useI18n } from '@/i18n/client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ClassForm } from './class-form';

export function NewClass() {
  const { t } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <Button className="mt-6" icon={<Plus className="size-4" aria-hidden />} onClick={() => setOpen(true)}>
        {t.classes.mentor.create}
      </Button>
    );
  return (
    <Card className="mt-6">
      <ClassForm id={null} onDone={(id) => (id ? router.push(`/mentor/${id}`) : setOpen(false))} />
      <Button variant="ghost" size="sm" className="mt-2" onClick={() => setOpen(false)}>
        {t.classes.mentor.cancel}
      </Button>
    </Card>
  );
}
