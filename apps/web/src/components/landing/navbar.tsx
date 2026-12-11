'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { useI18n } from '@/i18n/client';
import { cn } from '@/lib/cn';
import { Logo } from '@/components/ui/misc';
import { LinkButton } from '@/components/ui/button';
import { LocaleSwitcher, ThemeToggle } from '@/components/shell/preferences-controls';

export function LandingNavbar() {
  const { t } = useI18n();
  const n = t.landing.nav;
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const links = [
    { href: '#features', label: n.features },
    { href: '#roadmap', label: n.roadmap },
    { href: '#ai', label: n.ai },
    { href: '#pricing', label: n.pricing },
    { href: '#faq', label: n.faq },
  ];

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5">
      <div
        className={cn(
          'mx-auto flex h-16 max-w-6xl items-center gap-3 rounded-2xl px-3 transition-all duration-300 sm:px-5',
          scrolled ? 'glass' : 'border border-transparent',
        )}
      >
        <Link href="/" aria-label="IELTS GO" className="shrink-0">
          <Logo className="[&_img]:h-9" />
        </Link>
        <nav aria-label="Landing" className="mx-auto hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-sm font-medium text-ink-soft transition-colors hover:bg-surface-muted hover:text-ink">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1 lg:ml-0">
          <div className="hidden md:block">
            <LocaleSwitcher authenticated={false} />
          </div>
          <ThemeToggle authenticated={false} />
          <div className="hidden items-center gap-1 sm:flex">
            <LinkButton href="/login" variant="ghost" size="sm">
              {n.login}
            </LinkButton>
            <LinkButton href="/register" size="sm">
              {n.start}
            </LinkButton>
          </div>
          <button
            className="grid size-10 place-items-center rounded-xl text-ink-soft hover:bg-surface-muted lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? t.nav.closeMenu : t.nav.openMenu}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="glass mx-auto mt-2 max-w-6xl rounded-2xl p-3 lg:hidden"
          >
            {links.map((l) => (
              <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="block rounded-xl px-3 py-2.5 font-medium text-ink hover:bg-surface-muted">
                {l.label}
              </a>
            ))}
            <div className="mt-2 flex items-center gap-2 border-t border-line pt-3">
              <LocaleSwitcher authenticated={false} />
              <LinkButton href="/login" variant="secondary" size="sm" className="ml-auto">
                {n.login}
              </LinkButton>
              <LinkButton href="/register" size="sm">
                {n.start}
              </LinkButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
