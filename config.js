/* ============================================================
   HIDRA Hub · config.js  (v2.3.3)
   ------------------------------------------------------------
   이 파일 하나만 고치면 데모 모드 ↔ Supabase 실시간 모드가
   자동으로 전환됩니다.

   1) SUPABASE_URL 과 SUPABASE_ANON_KEY 가 비어 있으면
      → '데모 모드' 로 동작합니다. (이 브라우저/기기에만 저장)
   2) 두 값을 채우면 → 'Supabase 실시간 모드' 로 동작합니다.
      (모든 임원진·학회원이 같은 게시판을 실시간으로 공유)

   v2.0 로그인 · 계정 (학번 + 명부 기반)
   - 임원진은 [임원진 어플 admin.html] 에서 '임원진 코드'로 가입합니다.
   - 임원진이 [학회원 명부] 에 이름 · 학번 · 전화번호를 등록해 둡니다.
   - 학회원은 [일반 어플 index.html] 의 '첫 로그인 · 비밀번호 설정'에서
     명부 정보(학번 · 이름 · 전화번호)를 확인하고 새 비밀번호를 설정하면
     바로 가입 완료 + 로그인(365일 슬라이딩 세션) 됩니다.
   - 이후에는 '학번 + 비밀번호' 로 로그인합니다.
   - 비밀번호를 잃어버리면 '비밀번호 분실 요청' → 임원진 어플에 표시 →
     임원진이 초기화 → 학회원이 '첫 로그인 · 비밀번호 설정'에서 재등록.
   - 공지 · 행사 · 준비 체크리스트 · 독서클럽 · 모임 공지 등 공식 콘텐츠는
     임원진만 작성/수정/삭제할 수 있습니다. (일반 어플은 읽기 전용)

   ⚠️ 주의
   - 여기에는 절대 비밀번호나 service_role 키를 넣지 마세요.
     anon(public) 키만 넣습니다. 실제 권한 제어는
     supabase-schema.sql 의 RLS + SECURITY DEFINER RPC 가 합니다.
   - DEMO_* 값은 '데모 모드에서만' 쓰이는 체험용 값입니다.
     실제 배포 시에는 사용되지 않습니다. (DEPLOY.md 참고)

   저장소 · 배포
   - GitHub : https://github.com/hidra-erica/hidra
   - GitHub Pages : https://hidra-erica.github.io/hidra/
============================================================ */

/* v2.3.1 — 데모 샌드박스 판별: 경로가 demo.html 이거나 쿼리에 demo=1 이 있을 때만 */
const DEMO_SANDBOX = (function () {
  try {
    const p = String(location.pathname || '');
    const s = String(location.search || '');
    return /\/demo\.html$/i.test(p) || /(?:^|[?&])demo=1(?:&|$)/.test(s);
  } catch (e) { return false; }
})();

export const CONFIG = {
  APP_NAME: 'HIDRA Hub',

  /* v2.3.1 — 데모 샌드박스 (demo.html 또는 ?demo=1 로 들어왔을 때만 true)
     · 실서버 Supabase 모드 강제 차단 (MODE = 'demo')
     · 실서버 localStorage(hidra_hub_v1_*) 와 완전히 분리된 접두사 사용 → 실데이터·세션 무영향
     · 일반 index.html / admin.html 기본 접속(쿼리 없음)은 항상 false → 역할 전환 바 절대 미노출 */
  DEMO_SANDBOX: DEMO_SANDBOX,

  // 'auto' | 'demo' | 'supabase'
  // 'auto' : 키가 채워져 있으면 supabase, 비어 있으면 demo
  MODE: DEMO_SANDBOX ? 'demo' : 'auto',

  // Supabase 프로젝트 URL, 예: 'https://abcdefgh.supabase.co'
  SUPABASE_URL: 'https://tgyfjporyxhmohlvqncd.supabase.co',

  // Supabase anon(public) API 키 (Project Settings → API)
  SUPABASE_ANON_KEY: 'sb_publishable_Aa-iTSdXV4vrOCVHb7eiTg_u84I6XOU',

  // 데모 모드 전용 스탬프 적립 체험 코드 (4자리 · 실서버 배포 시 사용되지 않음)
  DEMO_STAMP_CODE: '2701',

  // 데모 모드 전용 임원진 초대 코드 (실서버 배포 시 사용되지 않음)
  // - admin.html 의 '임원진 코드로 가입' 탭에서 이 코드를 입력해 임원진 계정을 만들 수 있어요.
  DEMO_EXEC_INVITE_CODE: 'EXEC-DEMO-1',

  // 데모 모드 전용 체험 계정 (실서버 배포 시 사용되지 않음)
  DEMO_MEMBER_ID: '2025000001',   // 일반 학회원 체험 계정
  DEMO_MEMBER_PW: '123456',
  DEMO_EXEC_ID: '2025000000',     // 대표(오너) 임원진 체험 계정
  DEMO_EXEC_PW: 'exec1234',

  // 로컬 저장 키 접두사 (일반 어플 index.html 과 임원진 어플 admin.html 이 공유)
  // 데모 샌드박스는 별도 접두사 → 실서버 계정·세션·설정과 절대 섞이지 않음
  STORAGE_PREFIX: DEMO_SANDBOX ? 'hidra_hub_demo_sandbox_v1' : 'hidra_hub_v1',
};
