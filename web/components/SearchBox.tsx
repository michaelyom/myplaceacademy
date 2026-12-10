'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

// 검색어를 넣고 누르면 화면을 바꾸지 않고 주소만 바꿔서, 검색 중 표시(loading)가 바로 뜨게 합니다.
export function SearchBox({ defaultQ, realm, placeholder, label }: { defaultQ: string; realm?: string; placeholder: string; label: string }) {
  const router = useRouter();
  const [q, setQ] = useState(defaultQ);
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (realm) params.set('realm', realm);
    const qs = params.toString();
    startTransition(() => router.push(qs ? `/search?${qs}` : '/search'));
  }

  return (
    <form className="search-box" role="search" onSubmit={submit}>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder={placeholder} aria-label={label} />
      <button className="btn btn-primary" type="submit" disabled={pending} style={{ minHeight: 36, padding: '0 var(--space-4)' }}>
        {pending ? '검색 중' : '검색'}
      </button>
    </form>
  );
}
