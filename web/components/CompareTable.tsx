'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { CMP_KEY, COMPARE_MAX, readList, writeList, useSavedList } from '@/lib/saved';

type Row = {
  academy_id: string; aca_nm: string; fa_rdnma: string | null; fa_telno: string | null;
  tofor_smtot: number | null; reg_ymd: string | null; reg_sttus_nm: string | null; brhs_aca_yn: boolean | null;
};

const fmtWon = (w: number | null | undefined) => (w ? `${Math.round((w / 10000) * 10) / 10}만원` : '–');

export function CompareTable() {
  const ids = useSavedList(CMP_KEY);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [minFee, setMinFee] = useState<Record<string, number>>({});

  useEffect(() => {
    if (ids.length === 0) { setRows([]); setMinFee({}); return; }
    let cancelled = false;
    (async () => {
      const [a, c] = await Promise.all([
        supabase.from('academies').select('academy_id,aca_nm,fa_rdnma,fa_telno,tofor_smtot,reg_ymd,reg_sttus_nm,brhs_aca_yn').in('academy_id', ids),
        supabase.from('academy_courses').select('academy_id,tuition_min_won').in('academy_id', ids),
      ]);
      if (cancelled) return;
      const fee: Record<string, number> = {};
      (c.data ?? []).forEach((r: { academy_id: string; tuition_min_won: number | null }) => {
        if (r.tuition_min_won != null && (fee[r.academy_id] == null || r.tuition_min_won < fee[r.academy_id])) fee[r.academy_id] = r.tuition_min_won;
      });
      setMinFee(fee);
      setRows((a.data ?? []) as Row[]);
    })();
    return () => { cancelled = true; };
  }, [ids.join('|')]);

  function remove(id: string) {
    writeList(CMP_KEY, readList(CMP_KEY).filter(x => x !== id));
  }

  if (ids.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 'var(--space-8)' }}>
        <p style={{ margin: 0 }}>비교할 학원이 없어요. 학원 상세에서 "비교에 담기"를 눌러 주세요.</p>
        <Link className="btn btn-primary" href="/search" style={{ marginTop: 'var(--space-4)' }}>학원 찾으러 가기</Link>
      </div>
    );
  }
  if (rows === null) return <p className="muted">불러오는 중이에요…</p>;

  // 가장 낮은 수강료와 가장 가까운 정원은 강조하지 않고, 값만 나란히 보여줍니다.
  const cols = rows.map(r => r.academy_id);
  const items: { label: string; get: (r: Row) => string }[] = [
    { label: '주소', get: r => r.fa_rdnma ?? '–' },
    { label: '최저 수강료', get: r => fmtWon(minFee[r.academy_id]) },
    { label: '정원', get: r => (r.tofor_smtot ? `${r.tofor_smtot}명` : '–') },
    { label: '등록일', get: r => (r.reg_ymd ?? '–').replace(/-/g, '.') },
    { label: '운영 상태', get: r => r.reg_sttus_nm ?? '–' },
    { label: '기숙사', get: r => (r.brhs_aca_yn ? '있음' : '없음') },
    { label: '전화', get: r => r.fa_telno ?? '–' },
  ];

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', background: 'var(--surface)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
        <thead>
          <tr>
            <th style={{ textAlign: 'left', padding: 'var(--space-3)', width: 120, fontSize: 14, color: 'var(--text-secondary)' }}>항목</th>
            {rows.map(r => (
              <th key={r.academy_id} style={{ textAlign: 'left', padding: 'var(--space-3)', borderLeft: '1px solid var(--border)', verticalAlign: 'top', minWidth: 180 }}>
                <Link href={`/academy/${encodeURIComponent(r.academy_id)}`} style={{ fontWeight: 700 }}>{r.aca_nm}</Link>
                <div><button className="btn btn-line" type="button" style={{ minHeight: 32, marginTop: 'var(--space-2)', padding: '0 var(--space-3)', fontSize: 14 }} onClick={() => remove(r.academy_id)}>빼기</button></div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map(it => (
            <tr key={it.label} style={{ borderTop: '1px solid var(--border)' }}>
              <td style={{ padding: 'var(--space-3)', fontSize: 14, color: 'var(--text-secondary)' }}>{it.label}</td>
              {rows.map(r => (
                <td key={r.academy_id} style={{ padding: 'var(--space-3)', borderLeft: '1px solid var(--border)', fontVariantNumeric: 'tabular-nums' }}>{it.get(r)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted" style={{ marginTop: 'var(--space-2)' }}>최대 {COMPARE_MAX}곳까지 담을 수 있어요. 최저 수강료는 공개된 학원만 보여요.</p>
    </div>
  );
}
