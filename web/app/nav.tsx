'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const top = [
  { href: '/search', label: '학원 검색' },
  { href: '/compare', label: '학원 비교' },
  { href: '/favorites', label: '관심 학원' },
];

const bottom = [
  { href: '/', label: '홈', icon: '/icons/home.svg' },
  { href: '/search', label: '검색', icon: '/icons/search.svg' },
  { href: '/compare', label: '비교', icon: '/icons/compare.svg' },
  { href: '/favorites', label: '관심', icon: '/icons/heart.svg' },
  { href: '/me', label: '내정보', icon: '/icons/user.svg' },
];

export function TopNav() {
  const path = usePathname();
  return (
    <header className="topnav">
      <div className="wrap">
        <Link href="/" aria-label="마이아카 홈">
          <img src="/brand/logo-horizontal.svg" alt="마이아카" />
        </Link>
        <nav aria-label="주 메뉴">
          {top.map(t => (
            <Link key={t.href} href={t.href} aria-current={path.startsWith(t.href) ? 'page' : undefined}>
              {t.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="bottomnav" aria-label="하단 메뉴">
      {bottom.map(b => (
        <Link key={b.href} href={b.href} aria-current={b.href === '/' ? (path === '/' ? 'page' : undefined) : path.startsWith(b.href) ? 'page' : undefined}>
          <img src={b.icon} alt="" />
          {b.label}
        </Link>
      ))}
    </nav>
  );
}
