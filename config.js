/* ============================================================
   HIDRA Hub · config.js
   ------------------------------------------------------------
   이 파일 하나만 고치면 데모 모드 ↔ Supabase 실시간 모드가
   자동으로 전환됩니다.

   1) SUPABASE_URL 과 SUPABASE_ANON_KEY 가 비어 있으면
      → '데모 모드' 로 동작합니다. (이 브라우저/기기에만 저장)
   2) 두 값을 채우면 → 'Supabase 실시간 모드' 로 동작합니다.
      (모든 임원진·학회원이 같은 게시판을 실시간으로 공유)

   로그인 · 계정
   - 로그인은 '전화번호 + 비밀번호' 입니다.
   - 학회원 가입 시에만 '학회원 가입 코드'를 한 번 입력합니다.
     (가입 후에는 세션 토큰으로 로그인 상태가 유지되어, 글쓰기·지원·
      문의·익명 게시판 이용 때 코드를 다시 묻지 않아요.)
   - 데모 모드는 비밀번호를 평문으로 저장하지 않고
     SHA-256(소금 + 비밀번호) 해시로만 저장합니다.
   - Supabase 모드는 pgcrypto bcrypt(crypt/gen_salt) 로 해시하고,
     세션 토큰(30일)으로 권한을 확인합니다.

   ⚠️ 주의
   - 여기에는 절대 비밀번호나 service_role 키를 넣지 마세요.
     anon(public) 키만 넣습니다. 실제 권한 제어는
     supabase-schema.sql 의 RLS + SECURITY DEFINER RPC 가 합니다.
   - DEMO_CODE 는 '데모 모드에서만' 쓰이는 가입 체험용 코드입니다.
     실제 배포 전에는 Supabase SQL Editor 에서 새 초대 코드로
     해시를 등록하세요. (DEPLOY.md 참고)

   저장소 · 배포
   - GitHub : https://github.com/hidra-erica/hidra
   - GitHub Pages : https://hidra-erica.github.io/hidra/
============================================================ */

export const CONFIG = {
  APP_NAME: 'HIDRA Hub',

  // 'auto' | 'demo' | 'supabase'
  // 'auto' : 키가 채워져 있으면 supabase, 비어 있으면 demo
  MODE: 'auto',

  // Supabase 프로젝트 URL, 예: 'https://abcdefgh.supabase.co'
  SUPABASE_URL: '',

  // Supabase anon(public) API 키 (Project Settings → API)
  SUPABASE_ANON_KEY: '',

  // 데모 모드 전용 체험 가입 코드 (실서버 배포 시 사용되지 않음)
  DEMO_CODE: 'HIDRA27',

  // 데모 모드 전용 스탬프 적립 체험 코드 (4자리 · 실서버 배포 시 사용되지 않음)
  DEMO_STAMP_CODE: '2701',

  // 데모 모드 전용 임원진 승격 체험 코드 (실서버 배포 시 사용되지 않음)
  // - 데모에서 프로필 → 임원진 인증(또는 #admin)에 입력하면 그 계정이 임원진이 됩니다.
  // - 실제 배포에서는 절대 쓰지 말고, 임원진 콘솔 → 회원·코드 에서 새 코드를 설정하세요.
  DEMO_EXEC_CODE: 'EXEC27',

  // 로컬 저장 키 접두사
  STORAGE_PREFIX: 'hidra_hub_v1',
};
