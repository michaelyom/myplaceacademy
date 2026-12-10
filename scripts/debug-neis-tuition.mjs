// 임시 진단: 파주시 학원의 원본 수강료 값을 디버그 표(debug_neis_tuition)에 기록. 진단 후 삭제 예정.
const NEIS_KEY = process.env.NEIS_SECRET_KEY;
const SB_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SB_KEY = process.env.SUPABASE_SECRET_KEY;
const sbH = { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json' };

const rows = [];
for (let p = 1; p < 200; p++) {
  const url = new URL('https://open.neis.go.kr/hub/acaInsTiInfo');
  url.search = new URLSearchParams({ KEY: NEIS_KEY, Type: 'json', pIndex: p, pSize: 1000, ATPT_OFCDC_SC_CODE: 'J10' });
  const body = await (await fetch(url)).json();
  if (body.RESULT) break;
  const [head, data] = body.acaInsTiInfo;
  const page = data?.row ?? [];
  rows.push(...page.filter(r => r.ADMST_ZONE_NM === '파주시'));
  if (page.length < 1000) break;
}

const summary = {};
for (const r of rows) {
  const k = `${r.THCC_OTHBC_YN ?? 'null'}|raw:${(r.PSNBY_THCC_CNTNT ?? '').trim() ? 'yes' : 'no'}`;
  summary[k] = (summary[k] ?? 0) + 1;
}
const records = [
  { academy_key: 'SUMMARY', flag: JSON.stringify(summary), raw: null, row_json: { total_paju: rows.length } },
  ...rows.slice(0, 80).map(r => ({
    academy_key: `${r.ATPT_OFCDC_SC_CODE}-${r.ACA_ASNUM}`,
    flag: String(r.THCC_OTHBC_YN ?? 'null'),
    raw: r.PSNBY_THCC_CNTNT ?? null,
    row_json: { keys: Object.keys(r).filter(k => /THCC|PSNBY|TUITION|CNTNT/i.test(k)), vals: Object.fromEntries(Object.entries(r).filter(([k]) => /THCC|PSNBY|CNTNT/i.test(k))) },
  })),
];
const res = await fetch(`${SB_URL}/rest/v1/debug_neis_tuition`, { method: 'POST', headers: { ...sbH, Prefer: 'return=minimal' }, body: JSON.stringify(records) });
if (!res.ok) throw new Error(`쓰기 실패 ${res.status}: ${await res.text()}`);
console.log('파주 행', rows.length, JSON.stringify(summary));
