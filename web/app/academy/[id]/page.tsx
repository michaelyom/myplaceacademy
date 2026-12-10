import { notFound } from 'next/navigation';
import { supabase, type Academy } from '@/lib/supabase';
import { SourceNotice } from '@/app/source';
import { KakaoMap, type MapPoint } from '@/components/KakaoMap';
import { SavedActions } from '@/components/SavedActions';

export const revalidate = 3600;

type Params = Promise<{ id: string }>;

// "기타 초급반:140000, 기타 중급반:160000" → 과정별 줄 (14만원 형식)
function TuitionLines({ raw }: { raw: string }) {
  const items = raw.split(',').map(x => x.trim()).filter(Boolean).map(x => {
    const i = x.lastIndexOf(':');
    const name = i > 0 ? x.slice(0, i).trim() : x;
    const won = i > 0 ? Number(x.slice(i + 1).replace(/[^\d]/g, '')) : NaN;
    return { name, won };
  });
  return (
    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 2 }}>
      {items.map((it, k) => (
        <li key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-3)', fontSize: 14 }}>
          <span>{it.name}</span>
          <span style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--primary-dark)', fontWeight: 600 }}>
            {Number.isFinite(it.won) && it.won > 0 ? `${Math.round((it.won / 10000) * 10) / 10}만원` : '–'}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default async function AcademyDetail({ params }: { params: Params }) {
  const { id } = await params;
  const academyId = decodeURIComponent(id);
  const { data } = await supabase
    .from('academies')
    .select('academy_id,aca_nm,admst_zone_nm,aca_insti_sc_nm,fa_rdnma,fa_rdnda,fa_telno,tofor_smtot,reg_ymd,estbl_ymd,reg_sttus_nm,synced_at,brhs_aca_yn')
    .eq('academy_id', academyId)
    .maybeSingle();
  if (!data) notFound();
  const a = data as unknown as Academy;

  const { data: courses } = await supabase
    .from('academy_courses')
    .select('le_crse_nm,realm_sc_nm,le_ord_nm,tuition_raw,tuition_min_won,thcc_othbc_yn')
    .eq('academy_id', academyId)
    .limit(100);

  const { data: loc } = await supabase
    .from('academy_locations')
    .select('lat,lng,status')
    .eq('academy_id', academyId)
    .maybeSingle();
  const points: MapPoint[] = loc && loc.status === 'ok' && loc.lat != null && loc.lng != null
    ? [{ id: academyId, name: a.aca_nm, lat: loc.lat, lng: loc.lng }]
    : [];

  const target = {
    id: academyId,
    name: a.aca_nm,
    address: a.fa_rdnma,
    lat: points[0]?.lat ?? null,
    lng: points[0]?.lng ?? null,
  };
  const tel = a.fa_telno ? `tel:${a.fa_telno.replace(/-/g, '')}` : null;
  const shortest = (courses ?? []).find(c => c.tuition_min_won != null);

  return (
    <div className="wrap">
      <div className="detail-layout" style={{ paddingBottom: 80 }}>
        <div>
          <p className="muted" style={{ marginTop: 'var(--space-6)' }}>{a.admst_zone_nm} · {a.aca_insti_sc_nm ?? '학원'}</p>
          <h1 className="h2" style={{ marginBottom: 'var(--space-3)' }}>{a.aca_nm}</h1>
          <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
            <span className={a.reg_sttus_nm === '개원' ? 'badge badge-open' : 'badge badge-closed'}>{a.reg_sttus_nm ?? '상태 미확인'}</span>
            {shortest?.tuition_min_won ? <span className="badge badge-tuition">인당 {Math.round(shortest.tuition_min_won / 10000 * 10) / 10}만원~</span> : null}
          </div>

          <h2 className="h3">학원 정보</h2>
          <dl className="info">
            <dt>주소</dt><dd>{a.fa_rdnma ?? '–'} {a.fa_rdnda ?? ''}</dd>
            {a.fa_telno && (<><dt>전화</dt><dd>{a.fa_telno}</dd></>)}
            {a.tofor_smtot ? (<><dt>정원</dt><dd>{a.tofor_smtot}명</dd></>) : null}
            {a.reg_ymd ? (<><dt>등록일</dt><dd>{a.reg_ymd}</dd></>) : null}
            {a.brhs_aca_yn ? (<><dt>기숙사</dt><dd>있음</dd></>) : null}
          </dl>

          <h2 className="h3">수업·수강료</h2>
          {(courses ?? []).length === 0 ? (
            <p className="muted">등록된 교습과정이 없어요.</p>
          ) : (
            <ul style={{ paddingLeft: 0, listStyle: 'none', margin: 0, display: 'grid', gap: 'var(--space-2)' }}>
              {(courses ?? []).map((c, i) => (
                <li key={i} className="card" style={{ padding: 'var(--space-3) var(--space-4)' }}>
                  <div style={{ fontWeight: 600 }}>{c.le_crse_nm ?? c.realm_sc_nm}</div>
                  <div className="muted">{c.realm_sc_nm}{c.le_ord_nm ? ` · ${c.le_ord_nm}` : ''}</div>
                  <div style={{ marginTop: 'var(--space-1)' }}>
                    {c.thcc_othbc_yn === false || (c.thcc_othbc_yn == null && c.tuition_raw == null)
                      ? <span className="badge badge-closed">수강료 비공개</span>
                      : c.tuition_raw ? <TuitionLines raw={c.tuition_raw} /> : <span className="muted">수강료 정보 없음</span>}
                  </div>
                </li>
              ))}
            </ul>
          )}

          <h2 className="h3">위치</h2>
          {points.length > 0
            ? <KakaoMap points={points} height={260} single />
            : <div className="map-box" style={{ minHeight: 160 }}>위치를 확인하지 못해 지도에 표시하지 않았어요.</div>}

          <SourceNotice updatedAt={a.synced_at} />
        </div>

        <aside className="side-panel" aria-label="학원 바로가기">
          <div style={{ fontWeight: 700, fontSize: 20, marginBottom: 'var(--space-3)' }}>{a.aca_nm}</div>
          <div className="muted" style={{ marginBottom: 'var(--space-4)' }}>{a.fa_rdnma ?? '위치 미확인'}</div>
          <div style={{ display: 'grid', gap: 'var(--space-2)' }}>
            {tel ? <a className="btn btn-primary" href={tel}>전화하기</a> : <button className="btn btn-primary" disabled>전화번호 없음</button>}
            <SavedActions target={target} />
          </div>
        </aside>
      </div>

      <div className="fixed-bar">
        {tel ? <a className="btn btn-primary" href={tel}>전화하기</a> : <button className="btn btn-primary" disabled>전화번호 없음</button>}
        <SavedActions target={target} layout="bar" />
      </div>
    </div>
  );
}
