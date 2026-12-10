// NEIS 학원교습소정보(acaInsTiInfo) → Supabase 동기화
// 필요 환경변수: NEIS_SECRET_KEY, SUPABASE_URL, SUPABASE_SECRET_KEY
// 선택: REGIONS (쉼표 구분 시도교육청코드, 기본 전국), DRY_RUN=1 (DB에 쓰지 않음)
import { createHash } from 'node:crypto';

const ALL_REGIONS = {
  B10: '서울', C10: '부산', D10: '대구', E10: '인천', F10: '광주', G10: '대전',
  H10: '울산', I10: '세종', J10: '경기', K10: '강원', M10: '충북', N10: '충남',
  P10: '전북', Q10: '전남', R10: '경북', S10: '경남', T10: '제주',
};
const PAGE_SIZE = 1000;
const BATCH = 500;

const NEIS_KEY = process.env.NEIS_SECRET_KEY;
const SB_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SB_KEY = process.env.SUPABASE_SECRET_KEY;
const DRY_RUN = process.env.DRY_RUN === '1';
const regions = (process.env.REGIONS || '').split(',').map(s => s.trim().toUpperCase()).filter(Boolean);
const targetRegions = regions.length ? regions : Object.keys(ALL_REGIONS);

for (const r of targetRegions) if (!ALL_REGIONS[r]) throw new Error(`알 수 없는 시도교육청코드: ${r}`);
if (!NEIS_KEY) throw new Error('NEIS_SECRET_KEY 가 없습니다');
if (!DRY_RUN && (!SB_URL || !SB_KEY)) throw new Error('SUPABASE_URL / SUPABASE_SECRET_KEY 가 없습니다');

// ---------- 값 정리 ----------
const clean = v => {
  if (v === null || v === undefined) return null;
  const s = String(v).replace(/\s+/g, ' ').trim();
  return s === '' ? null : s;
};
const ymd = v => {
  const s = clean(v);
  if (!s || !/^\d{8}$/.test(s) || s === '99991231' || s === '00000000') return null;
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
};
const int = v => {
  const s = clean(v);
  if (s === null) return null;
  const n = Number(String(s).replace(/,/g, ''));
  // 9999999999 같은 '값 없음' 표시나 비정상적으로 큰 값은 비워 둠
  return Number.isFinite(n) && Math.abs(n) <= 2147483647 ? Math.trunc(n) : null;
};
const yn = v => {
  const s = clean(v);
  return s === 'Y' ? true : s === 'N' ? false : null;
};
const detailAddr = v => {
  const s = clean(v);
  return s ? clean(s.replace(/^,\s*/, '')) : null;
};
// "수학:540000, 영어:300,000" → [{subject, won}]
function parseTuition(raw) {
  if (!raw) return null;
  const items = [];
  for (const m of raw.matchAll(/([^:,]+?)\s*:\s*([\d,]+)\s*(?=,\s*[^\d,]|$)/g)) {
    const won = Number(m[2].replace(/,/g, ''));
    if (Number.isFinite(won) && won > 0 && won <= 2147483647) items.push({ subject: m[1].trim(), won });
  }
  return items.length ? items : null;
}

function toAcademy(r, runId) {
  return {
    aca_asnum: clean(r.ACA_ASNUM),
    atpt_ofcdc_sc_code: clean(r.ATPT_OFCDC_SC_CODE),
    atpt_ofcdc_sc_nm: clean(r.ATPT_OFCDC_SC_NM),
    admst_zone_nm: clean(r.ADMST_ZONE_NM),
    aca_insti_sc_nm: clean(r.ACA_INSTI_SC_NM),
    aca_nm: clean(r.ACA_NM) ?? '(이름 없음)',
    estbl_ymd: ymd(r.ESTBL_YMD),
    reg_ymd: ymd(r.REG_YMD),
    reg_sttus_nm: clean(r.REG_STTUS_NM),
    caa_begin_ymd: ymd(r.CAA_BEGIN_YMD),
    caa_end_ymd: ymd(r.CAA_BEGIN_YMD) ? ymd(r.CAA_END_YMD) : null,
    tofor_smtot: int(r.TOFOR_SMTOT),
    dtm_rcptn_ablty_nmpr_smtot: int(r.DTM_RCPTN_ABLTY_NMPR_SMTOT),
    brhs_aca_yn: yn(r.BRHS_ACA_YN),
    fa_rdnma: clean(r.FA_RDNMA),
    fa_rdnda: detailAddr(r.FA_RDNDA),
    fa_rdnzc: clean(r.FA_RDNZC),
    fa_telno: clean(r.FA_TELNO),
    load_dtm: ymd(r.LOAD_DTM),
    is_listed: true,
    synced_at: new Date().toISOString(),
    sync_run_id: runId,
  };
}

function toCourse(r, runId) {
  const parts = [r.REALM_SC_NM, r.LE_ORD_NM, r.LE_CRSE_LIST_NM, r.LE_CRSE_NM].map(clean);
  const isPublic = yn(r.THCC_OTHBC_YN) === true;
  const raw = isPublic ? clean(r.PSNBY_THCC_CNTNT) : null;   // 비공개 수강료는 저장하지 않음
  const items = parseTuition(raw);
  const wons = items ? items.map(i => i.won) : [];
  return {
    atpt_ofcdc_sc_code: clean(r.ATPT_OFCDC_SC_CODE),
    aca_asnum: clean(r.ACA_ASNUM),
    course_key: createHash('md5').update(parts.map(p => p ?? '').join('|')).digest('hex'),
    realm_sc_nm: parts[0], le_ord_nm: parts[1], le_crse_list_nm: parts[2], le_crse_nm: parts[3],
    thcc_othbc_yn: yn(r.THCC_OTHBC_YN),
    tuition_raw: raw,
    tuition_items: items,
    tuition_min_won: wons.length ? Math.min(...wons) : null,
    tuition_max_won: wons.length ? Math.max(...wons) : null,
    synced_at: new Date().toISOString(),
    sync_run_id: runId,
  };
}

// ---------- NEIS ----------
async function fetchPage(region, pIndex) {
  const url = new URL('https://open.neis.go.kr/hub/acaInsTiInfo');
  url.search = new URLSearchParams({ KEY: NEIS_KEY, Type: 'json', pIndex, pSize: PAGE_SIZE, ATPT_OFCDC_SC_CODE: region });
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = await res.json();
      if (body.RESULT) {               // 오류 또는 "데이터 없음"
        if (body.RESULT.CODE === 'INFO-200') return { total: 0, rows: [] };
        throw Object.assign(new Error(`${body.RESULT.CODE} ${body.RESULT.MESSAGE}`), { fatal: true });
      }
      const [head, data] = body.acaInsTiInfo;
      const total = head.head[0].list_total_count;
      const code = head.head[1].RESULT.CODE;
      if (code !== 'INFO-000') throw Object.assign(new Error(`${code} ${head.head[1].RESULT.MESSAGE}`), { fatal: true });
      return { total, rows: data?.row ?? [] };
    } catch (e) {
      if (e.fatal || attempt >= 4) throw e;
      await new Promise(r => setTimeout(r, 2000 * attempt));
    }
  }
}

async function fetchRegion(region) {
  const first = await fetchPage(region, 1);
  const rows = [...first.rows];
  const pages = Math.ceil(first.total / PAGE_SIZE);
  for (let p = 2; p <= pages; p++) rows.push(...(await fetchPage(region, p)).rows);
  if (rows.length < first.total) throw new Error(`${region}: ${first.total}건 중 ${rows.length}건만 받음`);
  return rows;
}

// ---------- Supabase (PostgREST) ----------
function headers(extra = {}) {
  const h = { apikey: SB_KEY, 'Content-Type': 'application/json', ...extra };
  if (SB_KEY.startsWith('eyJ')) h.Authorization = `Bearer ${SB_KEY}`;   // 구형 service_role JWT 키 대응
  return h;
}
async function sb(method, path, body, extra) {
  const res = await fetch(`${SB_URL}/rest/v1/${path}`, {
    method, headers: headers(extra), body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Supabase ${method} ${path.split('?')[0]}: ${res.status} ${await res.text()}`);
  const t = await res.text();
  return t ? JSON.parse(t) : null;
}
async function upsert(table, rows, onConflict) {
  for (let i = 0; i < rows.length; i += BATCH) {
    await sb('POST', `${table}?on_conflict=${onConflict}`, rows.slice(i, i + BATCH),
      { Prefer: 'resolution=merge-duplicates,return=minimal' });
  }
}

// ---------- 실행 ----------
async function main() {
  let runId = null;
  if (!DRY_RUN) {
    const [run] = await sb('POST', 'sync_runs', { regions: targetRegions }, { Prefer: 'return=representation' });
    runId = run.id;
  }
  const totals = { rows_fetched: 0, academies: 0, courses: 0 };
  const failed = [];

  for (const region of targetRegions) {
    try {
      const rows = await fetchRegion(region);
      const academies = new Map(), courses = new Map();
      for (const r of rows) {
        if (!clean(r.ACA_ASNUM) || clean(r.ATPT_OFCDC_SC_CODE) !== region) continue;
        const a = toAcademy(r, runId);
        academies.set(`${a.atpt_ofcdc_sc_code}-${a.aca_asnum}`, a);
        const c = toCourse(r, runId);
        courses.set(`${c.atpt_ofcdc_sc_code}-${c.aca_asnum}|${c.course_key}`, c);
      }
      console.log(`${region} ${ALL_REGIONS[region]}: 원본 ${rows.length}행 → 학원 ${academies.size}곳, 과정 ${courses.size}개`);
      totals.rows_fetched += rows.length; totals.academies += academies.size; totals.courses += courses.size;
      if (DRY_RUN) { console.log('  예시:', JSON.stringify([...courses.values()][0])); continue; }

      await upsert('academies', [...academies.values()], 'atpt_ofcdc_sc_code,aca_asnum');
      await upsert('academy_courses', [...courses.values()], 'academy_id,course_key');
      // 이번에 목록에 없던 학원은 숨김 처리, 사라진 과정은 삭제 (지역 전체를 다 받은 경우에만)
      await sb('PATCH', `academies?atpt_ofcdc_sc_code=eq.${region}&sync_run_id=neq.${runId}&is_listed=eq.true`,
        { is_listed: false }, { Prefer: 'return=minimal' });
      const ids = [...academies.keys()];
      for (let i = 0; i < ids.length; i += 200) {
        const list = ids.slice(i, i + 200).map(x => `"${x}"`).join(',');
        await sb('DELETE', `academy_courses?academy_id=in.(${list})&sync_run_id=neq.${runId}`, undefined, { Prefer: 'return=minimal' });
      }
    } catch (e) {
      console.error(`${region} 실패: ${e.message}`);
      failed.push(`${region}: ${e.message}`);
      if (/ERROR-337/.test(e.message)) break;   // 일일 호출 한도 초과 → 중단
    }
  }

  const status = failed.length === 0 ? 'success' : failed.length < targetRegions.length ? 'partial' : 'failed';
  if (!DRY_RUN) {
    await sb('PATCH', `sync_runs?id=eq.${runId}`,
      { ...totals, status, finished_at: new Date().toISOString(), message: failed.join('\n') || null },
      { Prefer: 'return=minimal' });
  }
  console.log(`완료(${status}):`, totals);
  if (status !== 'success') process.exit(1);
}

main().catch(e => { console.error(e); process.exit(1); });
