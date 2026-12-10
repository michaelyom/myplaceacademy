import Link from 'next/link';
import { supabase, type Academy } from '@/lib/supabase';
import { SourceNotice } from '@/app/source';

export const revalidate = 3600;

// 홈의 분야 칩: 검색 화면의 종류 칩과 같은 키워드로 검색합니다.
const categories = [
  { label: '실용음악', q: '실용음악' },
  { label: '피아노', q: '피아노' },
  { label: '보컬', q: '보컬' },
  { label: '기타', q: '기타' },
  { label: '드럼', q: '드럼' },
  { label: '전체', q: '' },
];

async function nearby(): Promise<Academy[]> {
  const { data } = await supabase
    .from('academies')
    .select('academy_id,aca_nm,admst_zone_nm,fa_rdnma,tofor_smtot,reg_ymd,reg_sttus_nm,fa_telno,synced_at,load_dtm,aca_insti_sc_nm')
    .eq('admst_zone_nm', '파주시')
    .eq('is_listed', true)
    .order('reg_ymd', { ascending: false, nullsFirst: false })
    .limit(8);
  return (data ?? []) as Academy[];
}

export default async function Home() {
  const list = await nearby();
  return (
    <div className="wrap">
      <section style={{ padding: 'var(--space-10) 0 var(--space-6)' }}>
        <h1 className="h1">우리 동네 학원 찾기</h1>
        <form action="/search" className="search-box" role="search">
          <input name="q" placeholder="지역, 학원명, 과목으로 검색" aria-label="학원 검색" />
          <button className="btn btn-primary" type="submit" style={{ minHeight: 36, padding: '0 var(--space-4)' }}>검색</button>
        </form>
      </section>

      <h2 className="h3">분야로 찾기</h2>
      <div className="chips" role="list">
        {categories.map(c => (
          <Link key={c.label} className="chip" role="listitem" href={c.q ? `/search?q=${encodeURIComponent(c.q)}` : '/search'}>{c.label}</Link>
        ))}
      </div>

      <h2 className="h3">파주시 새로 등록된 학원</h2>
      <div className="grid-cards">
        {list.map(a => (
          <Link key={a.academy_id} href={`/academy/${encodeURIComponent(a.academy_id)}`} className="card">
            <div style={{ fontWeight: 600 }}>{a.aca_nm}</div>
            <div className="muted" style={{ marginTop: 'var(--space-1)' }}>{a.fa_rdnma}</div>
            <div style={{ marginTop: 'var(--space-2)', display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
              <span className={a.reg_sttus_nm === '개원' ? 'badge badge-open' : 'badge badge-closed'}>{a.reg_sttus_nm ?? '상태 미확인'}</span>
              {a.tofor_smtot ? <span className="badge badge-closed">정원 {a.tofor_smtot}명</span> : null}
            </div>
          </Link>
        ))}
        {list.length === 0 && <p className="muted">표시할 학원이 없어요.</p>}
      </div>

      <SourceNotice updatedAt={list[0]?.synced_at ?? null} />
    </div>
  );
}
