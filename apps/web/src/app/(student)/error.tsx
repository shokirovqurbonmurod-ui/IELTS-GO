'use client';

import { AlertTriangle } from 'lucide-react';
import { useI18n } from '@/i18n/client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function StudentError({ reset }: { error: Error; reset: () => void }) {
  const { t } = useI18n();
  return (
    <Card className="mx-auto mt-10 max-w-md text-center">
      <AlertTriangle className="mx-auto mb-3 size-8 text-warning" />
      <h1 className="font-display text-lg font-semibold">{t.errors.dashboardFailed}</h1>
      <p className="mt-1 text-sm text-ink-soft">{t.errors.network}</p>
      <Button className="mt-5" onClick={reset}>
        {t.common.retry}
      </Button>
    </Card>
  );
}
