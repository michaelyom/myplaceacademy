import { createClient } from '@supabase/supabase-js';

// 웹사이트는 공개 키(publishable key)로 읽기만 합니다. 비밀키는 여기에 넣지 않습니다.
// 주소와 공개 키는 누구에게나 보여도 되는 값이라 기본값을 둡니다.
// 환경변수가 없는 배포(미리보기 등)에서도 빌드가 멈추지 않게 하려는 것입니다.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://cjhdlolriejkqfuutsjp.supabase.co';
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_igrWBJadPB81Io8WdodA6g_0Xz31M2k';

export const supabase = createClient(url, key, {
  auth: { persistSession: false },
});

export type Academy = {
  academy_id: string;
  aca_nm: string;
  admst_zone_nm: string | null;
  aca_insti_sc_nm: string | null;
  realm_sc_nm?: string | null;
  fa_rdnma: string | null;
  fa_rdnda: string | null;
  fa_telno: string | null;
  tofor_smtot: number | null;
  reg_ymd: string | null;
  reg_sttus_nm: string | null;
  load_dtm?: string | null;
  estbl_ymd?: string | null;
  brhs_aca_yn?: boolean | null;
  synced_at: string | null;
};
