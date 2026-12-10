-- 마이아카 검색: 분야·이름 조건과 좌표, 최저 수강료를 한 번에 돌려주는 함수 (읽기 전용)
create or replace function public.search_academies(
  p_zone text default '파주시',
  p_realm text default null,
  p_name text default null,
  p_limit int default 60
)
returns table (
  academy_id text, aca_nm text, admst_zone_nm text, fa_rdnma text, fa_rdnda text, fa_telno text,
  tofor_smtot integer, reg_ymd date, reg_sttus_nm text, synced_at timestamptz,
  lat double precision, lng double precision, min_tuition_won integer
)
language sql stable security invoker set search_path = public
as $$
  select a.academy_id, a.aca_nm, a.admst_zone_nm, a.fa_rdnma, a.fa_rdnda, a.fa_telno,
    a.tofor_smtot, a.reg_ymd, a.reg_sttus_nm, a.synced_at, l.lat, l.lng,
    (select min(c.tuition_min_won) from academy_courses c where c.academy_id = a.academy_id) as min_tuition_won
  from academies a
  left join academy_locations l on l.academy_id = a.academy_id and l.status = 'ok'
  where a.is_listed = true and a.reg_sttus_nm = '개원'
    and (p_zone is null or a.admst_zone_nm = p_zone)
    and (p_name is null or a.aca_nm ilike '%' || p_name || '%')
    and (p_realm is null or exists (
      select 1 from academy_courses c where c.academy_id = a.academy_id and c.realm_sc_nm = p_realm))
  order by a.aca_nm
  limit p_limit;
$$;
grant execute on function public.search_academies(text, text, text, int) to anon, authenticated;
