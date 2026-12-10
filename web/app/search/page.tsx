import Link from 'next/link';
import { supabase, type Academy } from '@/lib/supabase';
import { SourceNotice } from '@/app/source';
import { KakaoMap, type MapPoint } from '@/components/KakaoMap';

export const revalidate = 3600;
export const metadata = { title: '학원 검색' };

type SP = Promise<{ q?: string; realm?: string }>;

export default async function Search({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  let query = supabase
    .from('academies')
    .select('academy_id,aca_nm,admst_zone_nm,fa_rdnma,tofor_smtot,reg_ymd,reg_sttus_nm,synced_at')
    .eq('admst_zone_nm', '파주시')
    .eq('is_listed', true)
    .eq('reg_sttus_nm', '개원')
    .order('aca_nm')
    .limit(60);
  if (sp.q) query = query.ilike('aca_nm', `%${sp.q}%`);
  if (sp.realm) {
    const { data: ids } = await supabase.from('academy_courses').select('academy_id').eq('realm_sc_nm', sp.realm).limit(5000);
    const unique = [...new Set((ids ?? []).map(r => r.academy_id as string))];
    query = query.in('academy_id', unique.length ? unique : ['none']);
  }
  const { data } = await query;
  const list = (data ?? []) as Academy[];

  const ids = list.map(a => a.academy_id);
  const { data: locs } = ids.length
    ? await supabase.from('academy_locations').select('academy_id,lat,lng').eq('status', 'ok').in('academy_id', ids)
    : { data: [] as { academy_id: string; lat: number; lng: number }[] };
  const points: MapPoint[] = (locs ?? []).map(l => {
    const a = list.find(x => x.academy_id === l.academy_id);
    return { id: l.academy_id, name: a?.aca_nm ?? '학원', lat: l.lat, lng: l.lng, href: `/academy/${encodeURIComponent(l.academy_id)}` };
  });

  return (
    <div className="wrap">
      <h1 className="h1">학원 검색</h1>
      <form className="search-box" role="search" action="/search">
        <input name="q" defaultValue={sp.q ?? ''} placeholder="학원명으로 검색" aria-label="학원명 검색" />
        {sp.realm && <input type="hidden" name="realm" value={sp.realm} />}
        <button className="btn btn-primary" type="submit" style={{ minHeight: 36, padding: '0 var(--space-4)' }}>검색</button>
      </form>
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
                {a.tofor_smtot ? <div className="muted">정원 {a.tofor_smtot}명</div> : null}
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
