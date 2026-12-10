import Link from 'next/link';
import { supabase, type Academy } from '@/lib/supabase';
import { SourceNotice } from '@/app/source';
import { KakaoMap, type MapPoint } from '@/components/KakaoMap';
import { SearchBox } from '@/components/SearchBox';

export const revalidate = 3600;
export const metadata = { title: '학원 검색' };

// 종류 칩: 누르면 그 단어로 학원명·과정명을 검색합니다.
const quickKeywords = ['실용음악', '피아노', '보컬', '기타', '드럼'];

type SP = Promise<{ q?: string; realm?: string }>;

export default async function Search({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  // 검색 함수 한 번으로 조건, 좌표, 최저 수강료를 함께 받습니다.
  const { data } = await supabase.rpc('search_academies', {
    p_zone: '파주시',
    p_realm: sp.realm || null,
    p_name: sp.q || null,
    p_limit: 60,
  });
  const list = (data ?? []) as (Academy & { lat: number | null; lng: number | null; min_tuition_won: number | null })[];
  const points: MapPoint[] = list
    .filter(a => a.lat != null && a.lng != null)
    .map(a => ({ id: a.academy_id, name: a.aca_nm, lat: a.lat as number, lng: a.lng as number, href: `/academy/${encodeURIComponent(a.academy_id)}` }));

  return (
    <div className="wrap">
      <h1 className="h1">학원 검색</h1>
      <SearchBox defaultQ={sp.q ?? ''} realm={sp.realm} placeholder="학원명으로 검색" label="학원명 검색" />
      <div className="chips" role="group" aria-label="자주 찾는 학원 종류" style={{ marginTop: 'var(--space-3)' }}>
        {quickKeywords.map(k => (
          <Link
            key={k}
            href={`/search?q=${encodeURIComponent(k)}`}
            className="chip"
            aria-pressed={sp.q === k}
          >
            {k}
          </Link>
        ))}
      </div>
      <p className="muted" style={{ margin: 'var(--space-4) 0' }}>
        파주시 운영 중 학원 {list.length}곳{list.length === 60 ? ' (처음 60곳)' : ''}
      </p>

      <div className="search-layout">
        <div>
          <div className="grid-cards">
            {list.map(a => (
              <Link key={a.academy_id} href={`/academy/${encodeURIComponent(a.academy_id)}`} className="card">
                <div style={{ fontWeight: 600 }}>{a.aca_nm}</div>
                <div className="muted" style={{ marginTop: 'var(--space-1)' }}>{a.fa_rdnma ?? '위치 미확인'}</div>
                <div style={{ marginTop: 'var(--space-2)', display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                  {a.min_tuition_won ? <span className="badge badge-tuition">인당 {Math.round((a.min_tuition_won / 10000) * 10) / 10}만원~</span> : null}
                  {a.tofor_smtot ? <span className="badge badge-closed">정원 {a.tofor_smtot}명</span> : null}
                </div>
              </Link>
            ))}
          </div>
          {list.length === 0 && <p className="muted">조건에 맞는 학원이 없어요.</p>}
          <SourceNotice updatedAt={list[0]?.synced_at ?? null} />
        </div>
        <div>
          <KakaoMap points={points} height={640} />
          <p className="muted" style={{ marginTop: 'var(--space-2)' }}>좌표가 있는 {points.length}곳을 표시해요.</p>
        </div>
      </div>
    </div>
  );
}
