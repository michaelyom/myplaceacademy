-- 우리동네학원: NEIS 학원교습소정보(acaInsTiInfo) 저장 테이블
-- 공개 읽기 전용, 쓰기는 서비스 키(동기화 작업)만.

create table public.academies (
  academy_id                  text generated always as (atpt_ofcdc_sc_code || '-' || aca_asnum) stored primary key, -- 예: B10-3000040501
  atpt_ofcdc_sc_code          text not null,                  -- 시도교육청코드
  aca_asnum                   text not null,                  -- 학원지정번호 (교육청마다 따로 매겨져 겹칠 수 있음)
  atpt_ofcdc_sc_nm            text,                           -- 시도교육청명
  admst_zone_nm               text,                           -- 행정구역명(시군구)
  aca_insti_sc_nm             text,                           -- 학원/교습소 구분
  aca_nm                      text not null,                  -- 학원명
  estbl_ymd                   date,                           -- 개설일자
  reg_ymd                     date,                           -- 등록일자
  reg_sttus_nm                text,                           -- 등록상태명(개원/휴원 등)
  caa_begin_ymd               date,                           -- 휴원시작일자
  caa_end_ymd                 date,                           -- 휴원종료일자
  tofor_smtot                 integer,                        -- 정원합계
  dtm_rcptn_ablty_nmpr_smtot  integer,                        -- 일시수용능력인원합계
  brhs_aca_yn                 boolean,                        -- 기숙사학원여부
  fa_rdnma                    text,                           -- 도로명주소
  fa_rdnda                    text,                           -- 도로명상세주소
  fa_rdnzc                    text,                           -- 우편번호
  fa_telno                    text,                           -- 전화번호
  load_dtm                    date,                           -- 원천 수정일자
  is_listed                   boolean not null default true,  -- 최근 동기화 때 목록에 있었는지
  first_seen_at               timestamptz not null default now(),
  synced_at                   timestamptz not null default now(),
  sync_run_id                 bigint,
  unique (atpt_ofcdc_sc_code, aca_asnum)
);
comment on table public.academies is 'NEIS 학원교습소정보 학원 단위. 출처 나이스 교육정보 개방 포털(단순 참고용). 서비스 롤만 쓰기.';

create index academies_region_idx on public.academies (atpt_ofcdc_sc_code, admst_zone_nm);
create index academies_name_idx   on public.academies (aca_nm);

create table public.academy_courses (
  academy_id        text generated always as (atpt_ofcdc_sc_code || '-' || aca_asnum) stored
                    references public.academies (academy_id) on delete cascade,
  atpt_ofcdc_sc_code text not null,
  aca_asnum         text not null,
  course_key        text not null,                 -- 분야|계열|과정목록|과정 의 md5 (동기화 스크립트가 계산)
  realm_sc_nm       text,                          -- 분야명
  le_ord_nm         text,                          -- 교습계열명
  le_crse_list_nm   text,                          -- 교습과정목록명
  le_crse_nm        text,                          -- 교습과정명
  thcc_othbc_yn     boolean,                       -- 수강료공개여부
  tuition_raw       text,                          -- 인당수강료 원문 (공개 학원만 저장)
  tuition_items     jsonb,                         -- [{"subject":"수학","won":540000}, ...] (공개 학원만)
  tuition_min_won   integer,
  tuition_max_won   integer,
  synced_at         timestamptz not null default now(),
  sync_run_id       bigint,
  primary key (academy_id, course_key)
);
comment on table public.academy_courses is '학원별 교습과정·인당수강료. 수강료는 수강료공개여부=Y 일 때만 저장.';

create index academy_courses_realm_idx on public.academy_courses (realm_sc_nm, le_crse_nm);

create table public.sync_runs (
  id            bigint generated always as identity primary key,
  started_at    timestamptz not null default now(),
  finished_at   timestamptz,
  status        text not null default 'running',   -- running / success / partial / failed
  regions       text[],
  rows_fetched  integer default 0,
  academies     integer default 0,
  courses       integer default 0,
  message       text
);
comment on table public.sync_runs is 'NEIS 동기화 기록. 서비스 롤만 접근.';

alter table public.academies       enable row level security;
alter table public.academy_courses enable row level security;
alter table public.sync_runs       enable row level security;

create policy "public read" on public.academies       for select to anon, authenticated using (true);
create policy "public read" on public.academy_courses for select to anon, authenticated using (true);

revoke all on public.academies, public.academy_courses, public.sync_runs from anon, authenticated;
grant select on public.academies, public.academy_courses to anon, authenticated;
grant all on public.academies, public.academy_courses, public.sync_runs to service_role;
