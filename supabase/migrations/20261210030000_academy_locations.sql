-- 마이아카: 학원 주소 → 좌표 (카카오 로컬 API로 변환)
-- academies 는 NEIS 동기화가 덮어쓰므로 좌표는 별도 테이블에 둔다.
create table public.academy_locations (
  academy_id   text primary key references public.academies (academy_id) on delete cascade,
  address      text,                 -- 변환에 쓴 주소(도로명). 주소가 바뀌면 다시 변환
  lat          double precision,
  lng          double precision,
  status       text not null,        -- ok / not_found / error
  geocoded_at  timestamptz not null default now()
);
comment on table public.academy_locations is '학원 좌표. 카카오 로컬 주소 검색 결과. 서비스 롤만 쓰기.';

alter table public.academy_locations enable row level security;
create policy "public read" on public.academy_locations for select to anon, authenticated using (true);
revoke all on public.academy_locations from anon, authenticated;
grant select on public.academy_locations to anon, authenticated;
grant all on public.academy_locations to service_role;
