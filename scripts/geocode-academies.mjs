// 학원 주소 → 좌표 변환 (카카오 로컬 주소 검색) → Supabase academy_locations
// 필요 환경변수: KAKAO_REST_API_KEY, SUPABASE_URL, SUPABASE_SECRET_KEY
// 선택: ZONES (쉼표 구분 시군구명, 기본 "파주시"), RETRY_FAILED=1 (실패했던 학원도 다시 시도)
const SB_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SB_KEY = process.env.SUPABASE_SECRET_KEY;
const KAKAO_KEY = process.env.KAKAO_REST_API_KEY;
const ZONES = (process.env.ZONES || '파주시').split(',').map(s => s.trim()).filter(Boolean);
const RETRY_FAILED = process.env.RETRY_FAILED === '1';

if (!SB_URL || !SB_KEY) throw new Error('SUPABASE_URL / SUPABASE_SECRET_KEY 가 없습니다');
if (!KAKAO_KEY) throw new Error('카카오 REST API 키가 없습니다 (KAKAO_REST_API_KEY)');

const sbHeaders = { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json' };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function sbGetAll(path) {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const res = await fetch(`${SB_URL}/rest/v1/${path}`, { headers: { ...sbHeaders, Range: `${from}-${from + 999}` } });
    if (!res.ok) throw new Error(`Supabase 읽기 실패 ${res.status}: ${await res.text()}`);
    const rows = await res.json();
    out.push(...rows);
    if (rows.length < 1000) return out;
  }
}

async function kakao(query) {
  const url = `https://dapi.kakao.com/v2/local/search/address.json?size=1&query=${encodeURIComponent(query)}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, { headers: { Authorization: `KakaoAK ${KAKAO_KEY}` } });
    if (res.status === 429 || res.status >= 500) { await sleep(1000 * (attempt + 1)); continue; }
    if (!res.ok) throw new Error(`카카오 ${res.status}: ${await res.text()}`);
    const doc = (await res.json()).documents?.[0];
    return doc ? { lat: Number(doc.y), lng: Number(doc.x) } : null;
  }
  throw new Error('카카오 응답 없음(재시도 초과)');
}

// "경기도 파주시 해올2길 21" 처럼 도로명주소 그대로, 안 되면 괄호·상세 떼고 한 번 더
function candidates(addr) {
  const a = addr.replace(/\s+/g, ' ').trim();
  const b = a.replace(/\(.*?\)/g, '').replace(/,.*$/, '').trim();
  return [...new Set([a, b])].filter(Boolean);
}

async function upsert(rows) {
  if (!rows.length) return;
  const res = await fetch(`${SB_URL}/rest/v1/academy_locations?on_conflict=academy_id`, {
    method: 'POST',
    headers: { ...sbHeaders, Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify(rows),
  });
  if (!res.ok) throw new Error(`Supabase 쓰기 실패 ${res.status}: ${await res.text()}`);
}

const zoneFilter = `admst_zone_nm=in.(${ZONES.map(z => `"${z}"`).join(',')})`;
const academies = await sbGetAll(`academies?select=academy_id,fa_rdnma&${zoneFilter}&is_listed=eq.true`);
const existing = new Map((await sbGetAll('academy_locations?select=academy_id,address,status')).map(r => [r.academy_id, r]));

const todo = academies.filter(a => {
  if (!a.fa_rdnma) return false;
  const e = existing.get(a.academy_id);
  if (!e) return true;
  if (e.address !== a.fa_rdnma) return true;          // 주소가 바뀜
  return RETRY_FAILED && e.status !== 'ok';
});
console.log(`대상 ${ZONES.join(',')}: 학원 ${academies.length}곳, 새로 변환할 곳 ${todo.length}곳`);

let ok = 0, notFound = 0, errors = 0;
let buf = [];
for (const [i, a] of todo.entries()) {
  let row = { academy_id: a.academy_id, address: a.fa_rdnma, lat: null, lng: null, status: 'not_found', geocoded_at: new Date().toISOString() };
  try {
    for (const q of candidates(a.fa_rdnma)) {
      const hit = await kakao(q);
      if (hit) { row = { ...row, ...hit, status: 'ok' }; break; }
    }
  } catch (e) {
    row.status = 'error';
    errors++;
    console.warn(`${a.academy_id} ${a.fa_rdnma}: ${e.message}`);
    if (/401|403/.test(e.message)) throw e;            // 키 문제면 바로 멈춤
  }
  if (row.status === 'ok') ok++; else if (row.status === 'not_found') notFound++;
  buf.push(row);
  if (buf.length >= 200) { await upsert(buf); buf = []; console.log(`  ${i + 1}/${todo.length}`); }
  await sleep(60);
}
await upsert(buf);
console.log(`완료: 성공 ${ok}, 주소 못 찾음 ${notFound}, 오류 ${errors}`);
