import { getDictionary } from '@/i18n';
import { LinkButton } from '@/components/ui/button';

export default async function NotFound() {
  const { t } = await getDictionary();
  return (
    <div className="grid min-h-[60dvh] place-items-center text-center">
      <div>
        <p className="font-display text-7xl font-extrabold text-gradient">404</p>
        <LinkButton href="/dashboard" variant="secondary" className="mt-6">
          {t.comingSoon.back}
        </LinkButton>
      </div>
    </div>
  );
}
