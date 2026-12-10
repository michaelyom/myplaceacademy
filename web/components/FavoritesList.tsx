'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { supabase, type Academy } from '@/lib/supabase';
import { FAV_KEY, CMP_KEY, COMPARE_MAX, readList, writeList, useSavedList } from '@/lib/saved';

export function FavoritesList() {
  const ids = useSavedList(FAV_KEY);
  const cmp = useSavedList(CMP_KEY);
  const [rows, setRows] = useState<Academy[] | null>(null);

  useEffect(() => {
    if (ids.length === 0) { setRows([]); return; }
    let cancelled = false;
    supabase
      .from('academies')
      .select('academy_id,aca_nm,admst_zone_nm,fa_rdnma,tofor_smtot,reg_sttus_nm,synced_at')
      .in('academy_id', ids)
      .then(({ data }) => {
        if (!cancelled) setRows((data ?? []) as Academy[]);
      });
    return () => { cancelled = true; };
  }, [ids.join('|')]);

  function remove(id: string) {
    writeList(FAV_KEY, readList(FAV_KEY).filter(x => x !== id));
  }
  function toggleCmp(id: string) {
    const list = readList(CMP_KEY);
    if (list.includes(id)) writeList(CMP_KEY, list.filter(x => x !== id));
    else if (list.length < COMPARE_MAX) writeList(CMP_KEY, [...list, id]);
  }

  if (ids.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 'var(--space-8)' }}>
        <p style={{ margin: 0 }}>저장한 학원이 없어요. 학원 상세에서 "관심 저장"을 눌러 주세요.</p>
        <Link className="btn btn-primary" href="/search" style={{ marginTop: 'var(--space-4)' }}>학원 찾으러 가기</Link>
      </div>
    );
  }
  if (rows === null) return <p className="muted">불러오는 중이에요…</p>;

  return (
    <div className="grid-cards">
      {rows.map(a => {
        const inCmp = cmp.includes(a.academy_id);
        const full = !inCmp && cmp.length >= COMPARE_MAX;
        return (
          <div key={a.academy_id} className="card">
            <Link href={`/academy/${encodeURIComponent(a.academy_id)}`} style={{ display: 'block' }}>
              <div style={{ fontWeight: 600 }}>{a.aca_nm}</div>
              <div className="muted" style={{ marginTop: 'var(--space-1)' }}>{a.fa_rdnma ?? '위치 미확인'}</div>
            </Link>
            <div style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'var(--space-3)', flexWrap: 'wrap' }}>
              <button className="btn btn-secondary" type="button" style={{ minHeight: 36 }} onClick={() => toggleCmp(a.academy_id)} disabled={full} aria-pressed={inCmp}>
                {inCmp ? '비교에서 빼기' : full ? '비교 3곳 가득' : '비교에 담기'}
              </button>
              <button className="btn btn-line" type="button" style={{ minHeight: 36 }} onClick={() => remove(a.academy_id)}>관심 해제</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
