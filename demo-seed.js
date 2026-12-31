/* ============================================================
   HIDRA Hub · demo-seed.js  (v2.3.12 — 미리 참여한 미래 날짜(내일·+2일) 밥약 방 2건 시드 추가)
   ------------------------------------------------------------
   · demo.html 또는 ?demo=1 로 들어왔을 때만 호출됩니다.
     (CONFIG.DEMO_SANDBOX === true · localStorage 접두사 hidra_hub_demo_sandbox_v1)
   · 실서버(Supabase) 모드 · 일반 index.html / admin.html 기본 접속과는
     완전히 분리된 샌드박스 localStorage 에만 씁니다.
   · 로그인 · 비밀번호 없이 바로 역할(비로그인 / 학회원 게스트 / 임원진 / 회장단 대표)을
     오갈 수 있도록 데모 계정 3개 + 풍성한 시드(조원 찾기 · 자유·이벤트 · 1:1 채팅 3개 ·
     임원진 문의 채팅 · 예약 오픈(+5분) 행사 · 바로 열림 행사)를 넣습니다.
============================================================ */

export const DEMO_SANDBOX_PASSWORD = 'demo1234';

/* 역할 전환 바에서 쓰는 데모 계정 (student_id · password 로 그대로 로그인) */
export const DEMO_SANDBOX_ACCOUNTS = [
  {
    key: 'member', label: '학회원(게스트)',
    id: 'demo-sb-member', student_id: '2027000000', name: '게스트', phone: '01000000007',
    role: 'member', is_owner: false, exec_tier: 'staff', dept: '일반 회원', house: 'ALPHA',
    password: DEMO_SANDBOX_PASSWORD,
  },
  {
    key: 'exec', label: '임원진',
    id: 'demo-sb-exec', student_id: '2027000001', name: '임원진(데모)', phone: '01000000008',
    role: 'executive', is_owner: false, exec_tier: 'staff', dept: '기획부', house: 'DELTA',
    password: DEMO_SANDBOX_PASSWORD,
  },
  {
    key: 'owner', label: '회장단(대표)',
    id: 'demo-sb-owner', student_id: '2027000002', name: '회장단(데모)', phone: '01000000010',
    role: 'executive', is_owner: true, exec_tier: 'president', dept: '회장단', house: 'ALPHA',
    password: DEMO_SANDBOX_PASSWORD,
  },
];

/* v2.3.2 — 채팅용 가상 학회원 10명 (ALPHA/DELTA/SIGMA 고르게 · 전화번호 없음 · 가상 학번은 표시용 {YY}학번 계산에만 사용) */
export const DEMO_CHAT_MEMBERS = [
  { id: 'demo-chat-m-01', student_id: '2026000011', name: '서지우(예시)', house: 'ALPHA', dept: '기획부', role: 'member', exec_tier: 'staff', is_owner: false },
  { id: 'demo-chat-m-02', student_id: '2026000012', name: '한예린(예시)', house: 'ALPHA', dept: '홍보부', role: 'member', exec_tier: 'staff', is_owner: false },
  { id: 'demo-chat-m-03', student_id: '2025000013', name: '오세훈(예시)', house: 'ALPHA', dept: '총무부', role: 'member', exec_tier: 'staff', is_owner: false },
  { id: 'demo-chat-m-04', student_id: '2027000014', name: '노아린(예시)', house: 'ALPHA', dept: '일반 회원', role: 'member', exec_tier: 'staff', is_owner: false },
  { id: 'demo-chat-m-05', student_id: '2026000015', name: '문하준(예시)', house: 'DELTA', dept: '기획부', role: 'member', exec_tier: 'staff', is_owner: false },
  { id: 'demo-chat-m-06', student_id: '2026000016', name: '배수빈(예시)', house: 'DELTA', dept: '홍보부', role: 'member', exec_tier: 'staff', is_owner: false },
  { id: 'demo-chat-m-07', student_id: '2025000017', name: '임채원(예시)', house: 'DELTA', dept: '총무부', role: 'member', exec_tier: 'staff', is_owner: false },
  { id: 'demo-chat-m-08', student_id: '2026000018', name: '강민서(예시)', house: 'SIGMA', dept: '기획부', role: 'member', exec_tier: 'staff', is_owner: false },
  { id: 'demo-chat-m-09', student_id: '2026000019', name: '윤태오(예시)', house: 'SIGMA', dept: '홍보부', role: 'member', exec_tier: 'staff', is_owner: false },
  { id: 'demo-chat-m-10', student_id: '2025000020', name: '정하람(예시)', house: 'SIGMA', dept: '기획부', role: 'executive', exec_tier: 'lead', is_owner: false },
];

export const DEMO_SANDBOX_EVENT_SCHEDULED_ID = 'demo-sb-ev-scheduled';
export const DEMO_SANDBOX_EVENT_NOW_ID = 'demo-sb-ev-now';

/* v2.3.6 — 이달의 디공왕 데모 순위표 (주 · 달 · 학기 각 10명 · ALPHA·DELTA·SIGMA 골고루)
   linked: true → `{YY}학번 이름 · HOUSE` / linked: false → 디스코드 닉네임만 (실서버와 같은 형식) */
export const DEMO_STUDY_BOARDS = {
  week: {
    label: '2026.12.28 ~ 01.03',
    rows: [
      { rank: 1, discord_name: 'minjun_kim', linked: true, label: '24학번 김민준 · ALPHA', house: 'ALPHA', total_seconds: 67200 },
      { rank: 2, discord_name: 'seoyeon_lee', linked: true, label: '25학번 이서연 · DELTA', house: 'DELTA', total_seconds: 51900 },
      { rank: 3, discord_name: 'dohyun_park', linked: true, label: '26학번 박도현 · SIGMA', house: 'SIGMA', total_seconds: 46200 },
      { rank: 4, discord_name: '정하람', linked: true, label: '25학번 정하람(예시) · SIGMA', house: 'SIGMA', total_seconds: 40500 },
      { rank: 5, discord_name: '서지우', linked: true, label: '26학번 서지우(예시) · ALPHA', house: 'ALPHA', total_seconds: 34800 },
      { rank: 6, discord_name: 'yujin_choi', linked: true, label: '24학번 최유진 · ALPHA', house: 'ALPHA', total_seconds: 29100 },
      { rank: 7, discord_name: '회로장인', linked: false, label: null, house: '', total_seconds: 24600 },
      { rank: 8, discord_name: '문하준', linked: true, label: '26학번 문하준(예시) · DELTA', house: 'DELTA', total_seconds: 22200 },
      { rank: 9, discord_name: 'verilog99', linked: false, label: null, house: '', total_seconds: 19200 },
      { rank: 10, discord_name: '한예린', linked: true, label: '26학번 한예린(예시) · ALPHA', house: 'ALPHA', total_seconds: 14700 },
    ],
  },
  month: {
    label: '2026.12',
    rows: [
      { rank: 1, discord_name: 'minjun_kim', linked: true, label: '24학번 김민준 · ALPHA', house: 'ALPHA', total_seconds: 259800 },
      { rank: 2, discord_name: 'seoyeon_lee', linked: true, label: '25학번 이서연 · DELTA', house: 'DELTA', total_seconds: 204000 },
      { rank: 3, discord_name: 'dohyun_park', linked: true, label: '26학번 박도현 · SIGMA', house: 'SIGMA', total_seconds: 177900 },
      { rank: 4, discord_name: '정하람', linked: true, label: '25학번 정하람(예시) · SIGMA', house: 'SIGMA', total_seconds: 155700 },
      { rank: 5, discord_name: '서지우', linked: true, label: '26학번 서지우(예시) · ALPHA', house: 'ALPHA', total_seconds: 132600 },
      { rank: 6, discord_name: 'yujin_choi', linked: true, label: '24학번 최유진 · ALPHA', house: 'ALPHA', total_seconds: 112800 },
      { rank: 7, discord_name: '회로장인', linked: false, label: null, house: '', total_seconds: 97500 },
      { rank: 8, discord_name: '문하준', linked: true, label: '26학번 문하준(예시) · DELTA', house: 'DELTA', total_seconds: 81600 },
      { rank: 9, discord_name: 'verilog99', linked: false, label: null, house: '', total_seconds: 68100 },
      { rank: 10, discord_name: '한예린', linked: true, label: '26학번 한예린(예시) · ALPHA', house: 'ALPHA', total_seconds: 55800 },
    ],
  },
  semester: {
    label: '2026-2학기',
    rows: [
      { rank: 1, discord_name: 'minjun_kim', linked: true, label: '24학번 김민준 · ALPHA', house: 'ALPHA', total_seconds: 1125600 },
      { rank: 2, discord_name: 'seoyeon_lee', linked: true, label: '25학번 이서연 · DELTA', house: 'DELTA', total_seconds: 893700 },
      { rank: 3, discord_name: 'dohyun_park', linked: true, label: '26학번 박도현 · SIGMA', house: 'SIGMA', total_seconds: 777000 },
      { rank: 4, discord_name: '정하람', linked: true, label: '25학번 정하람(예시) · SIGMA', house: 'SIGMA', total_seconds: 684300 },
      { rank: 5, discord_name: '서지우', linked: true, label: '26학번 서지우(예시) · ALPHA', house: 'ALPHA', total_seconds: 585000 },
      { rank: 6, discord_name: 'yujin_choi', linked: true, label: '24학번 최유진 · ALPHA', house: 'ALPHA', total_seconds: 499500 },
      { rank: 7, discord_name: '회로장인', linked: false, label: null, house: '', total_seconds: 436200 },
      { rank: 8, discord_name: '문하준', linked: true, label: '26학번 문하준(예시) · DELTA', house: 'DELTA', total_seconds: 375900 },
      { rank: 9, discord_name: 'verilog99', linked: false, label: null, house: '', total_seconds: 319200 },
      { rank: 10, discord_name: '한예린', linked: true, label: '26학번 한예린(예시) · ALPHA', house: 'ALPHA', total_seconds: 260100 },
    ],
  },
};

/* v2.3.11 — 시험·과제 마감 알림판 데모 예시 (가상 일정 · day_offset 은 오늘 KST 기준 상대 일시)
   실서버(public.course_deadlines)에는 절대 넣지 않는 데모 샌드박스 전용 가상 데이터 */
export const DEMO_COURSE_DEADLINES = [
  { id: 'demo-dl-01', course_name: '회로이론', course_code: 'ELE2003', professor: '이정훈', section: '01분반', semester: '2026-겨울',
    kind: 'hw', title: 'HW#03 Ch05~06', day_offset: 1, hh: 23, mm: 59, location: 'LMS 제출', note: '5·6장 연습문제 풀이 · 20점',
    author_label: '25학번', is_exec_verified: false, confirm: 3, dispute: 0 },
  { id: 'demo-dl-02', course_name: '회로이론', course_code: 'ELE2003', professor: '이정훈', section: '01분반', semester: '2026-겨울',
    kind: 'midterm', title: '중간고사', day_offset: 8, hh: 10, mm: 0, location: '제1공학관 301호', note: '범위 Ch1~4 · 60분',
    author_label: 'HIDRA 임원진', is_exec_verified: true, confirm: 5, dispute: 0 },
  { id: 'demo-dl-03', course_name: '전자기학2', course_code: 'ELE2010', professor: '이방욱', section: '02분반', semester: '2026-겨울',
    kind: 'hw', title: 'HW#04 벡터 퍼텐셜', day_offset: 3, hh: 23, mm: 59, location: 'LMS 제출', note: '풀이 과정 포함 · 10점',
    author_label: '24학번', is_exec_verified: false, confirm: 1, dispute: 0 },
  { id: 'demo-dl-04', course_name: '전자기학2', course_code: 'ELE2010', professor: '이방욱', section: '02분반', semester: '2026-겨울',
    kind: 'final', title: '기말고사', day_offset: 12, hh: 14, mm: 0, location: '제2공학관 204호', note: 'Ch5~9 · 공학용 계산기 지참',
    author_label: 'HIDRA 임원진', is_exec_verified: true, confirm: 4, dispute: 0 },
  { id: 'demo-dl-05', course_name: '선형대수', course_code: 'GEN2051', professor: '김민수', section: '01분반', semester: '2026-겨울',
    kind: 'quiz', title: 'Quiz 3 (고유값·고유벡터)', day_offset: 2, hh: 12, mm: 0, location: '온라인 퀴즈 (LMS)', note: '20분 · 10문항',
    author_label: '25학번', is_exec_verified: false, confirm: 2, dispute: 1 },
  { id: 'demo-dl-06', course_name: '선형대수', course_code: 'GEN2051', professor: '김민수', section: '01분반', semester: '2026-겨울',
    kind: 'project', title: '팀 프로젝트 최종 보고서', day_offset: 18, hh: 23, mm: 59, location: '이메일 제출', note: '5인 1조 · 8장 이내',
    author_label: '25학번', is_exec_verified: false, confirm: 1, dispute: 0 },
  { id: 'demo-dl-07', course_name: '회로이론', course_code: 'ELE2003', professor: '이정훈', section: '01분반', semester: '2026-겨울',
    kind: 'hw', title: 'HW#02 Ch03~04', day_offset: -2, hh: 23, mm: 59, location: 'LMS 제출', note: '지난 일정 예시 — 마감됨 배지 확인용',
    author_label: '25학번', is_exec_verified: false, confirm: 4, dispute: 0 },
  { id: 'demo-dl-08', course_name: '선형대수', course_code: 'GEN2051', professor: '김민수', section: '01분반', semester: '2027-1',
    kind: 'midterm', title: '중간고사', day_offset: 45, hh: 10, mm: 0, location: '제1공학관 201호', note: '2027-1 학기 — 학기 필터 예시',
    author_label: 'HIDRA 임원진', is_exec_verified: true, confirm: 3, dispute: 0 },
  /* v2.3.13 — 승인 대기 제보 예시 (게스트 학회원이 제보 → 임원진 승인 후 공개 · admin.html?demo=1 에서 승인/반려 체험) */
  { id: 'demo-dl-09', course_name: '전자기학2', course_code: 'ELE2010', professor: '이방욱', section: '02분반', semester: '2026-겨울',
    kind: 'final', title: '기말고사 일정 제보 (승인 대기 예시)', day_offset: 6, hh: 14, mm: 0, location: '제2공학관 204호', note: '승인 대기 예시 — 임원진 앱에서 승인하면 알림판에 올라가요',
    author_label: '25학번', is_exec_verified: false, confirm: 0, dispute: 0,
    approval_status: 'pending', created_by: 'demo-sb-member', reject_reason: '' },
];

/**
 * 데모 샌드박스 시드 (멱등 — 이미 있는 항목은 유지, 없으면 추가)
 * @param {{ LS: object, hashPassword: Function, randomHex: Function }} ctx
 */
export async function seedDemoSandbox(ctx) {
  const LS = ctx.LS;
  const hashPassword = ctx.hashPassword;
  const randomHex = ctx.randomHex;
  const lsGet = function (k) {
    try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : null; } catch (e) { return null; }
  };
  const lsSet = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } };
  const now = Date.now();
  const iso = function (ms) { return new Date(ms).toISOString(); };
  const MIN = 60000, HOUR = 3600000, DAY = 86400000;

  /* ---------- 1) 데모 계정 3개 + 명부 ---------- */
  const members = lsGet(LS.members) || [];
  const roster = lsGet(LS.roster) || [];
  let membersChanged = false;
  let rosterChanged = false;
  for (let i = 0; i < DEMO_SANDBOX_ACCOUNTS.length; i++) {
    const a = DEMO_SANDBOX_ACCOUNTS[i];
    let m = members.filter(function (x) { return x.id === a.id || String(x.student_id || '') === a.student_id; })[0] || null;
    if (!m) {
      const salt = randomHex(16);
      m = {
        id: a.id, phone: a.phone, password_hash: await hashPassword(a.password, salt), password_salt: salt,
        name: a.name, student_id: a.student_id, dept: a.dept, house: a.house,
        role: a.role, is_owner: a.is_owner, exec_tier: a.exec_tier,
        show_phone: false, password_reset_required: false,
        created_at: iso(now - 48 * HOUR), updated_at: iso(now - 48 * HOUR),
      };
      members.push(m); membersChanged = true;
    } else {
      /* 기존 데모 계정 속성이 바뀌었으면 역할만 맞춰 줌 (비밀번호는 유지) */
      const salt = randomHex(16);
      let changed = false;
      if (m.role !== a.role) { m.role = a.role; changed = true; }
      if (!!m.is_owner !== !!a.is_owner) { m.is_owner = !!a.is_owner; changed = true; }
      if ((m.exec_tier || 'staff') !== a.exec_tier) { m.exec_tier = a.exec_tier; changed = true; }
      if (!m.password_hash || !m.password_salt) {
        m.password_salt = salt; m.password_hash = await hashPassword(a.password, salt); changed = true;
      }
      if (changed) { m.updated_at = iso(now); membersChanged = true; }
    }
    if (!roster.some(function (r) { return String(r.student_id || '') === a.student_id; })) {
      roster.unshift({
        id: 'demo-sb-roster-' + a.key, student_id: a.student_id, name: a.name, phone: a.phone,
        memo: '데모 샌드박스 · ' + a.label, house: a.house, status: 'registered', member_id: m.id,
        registered_at: m.created_at || iso(now - 48 * HOUR), reset_requested: false, reset_requested_at: null,
        reset_note: null, reset_approved_at: null, reset_approved_by: null,
        created_by: '데모 샌드박스', created_at: m.created_at || iso(now - 48 * HOUR), updated_at: iso(now),
      });
      rosterChanged = true;
    }
  }
  /* ---------- 1-b) v2.3.2 채팅용 가상 학회원 10명 (ALPHA 4 · DELTA 3 · SIGMA 3) ---------- */
  for (let i = 0; i < DEMO_CHAT_MEMBERS.length; i++) {
    const v = DEMO_CHAT_MEMBERS[i];
    if (!members.some(function (x) { return x && (x.id === v.id || String(x.student_id || '') === v.student_id); })) {
      members.push({
        id: v.id, phone: '', password_hash: '', password_salt: '',
        name: v.name, student_id: v.student_id, dept: v.dept, house: v.house,
        role: v.role, is_owner: !!v.is_owner, exec_tier: v.exec_tier,
        show_phone: false, password_reset_required: false,
        created_at: iso(now - 40 * HOUR), updated_at: iso(now - 40 * HOUR),
      });
      membersChanged = true;
    }
  }
  if (membersChanged) lsSet(LS.members, members);
  if (rosterChanged) lsSet(LS.roster, roster);

  /* ---------- 2) 조원 찾기 · 자유·이벤트 데모 글 (작성자 연결) ---------- */
  const posts = lsGet(LS.posts) || [];
  const post1 = {
    id: 'demo-sb-post-1',
    title: '[데모] 2027 반도체 설계 경진대회 — 아날로그 회로 1명 구해요',
    host: '대한전자공학회 학생 경진대회 (데모)',
    category: '대회', deadline: '2027-01-20', team_target: 4, team_current: 3,
    roles: ['회로설계', '발표·기획'], level: '전공 기초',
    leader_name: '김도윤', leader_year: '25학번',
    description: '데모 샌드박스 예시 모집글입니다.\n\n• 주제: 저전력 아날로그 프런트엔드 (LDO + 비교기)\n• 필요 역할: 회로 설계 1명 — LTspice 경험 있으면 좋아요. 없어도 함께 배워요.\n• 일정: 매주 화·목 저녁 온라인 회의\n\n[1:1 채팅] 버튼을 누르면 로그인 없이 바로 채팅방이 열려요!',
    status: 'recruiting', is_sample: false, contact_info: '',
    owner_member_id: 'demo-member-0001',
    created_at: iso(now - 26 * HOUR),
  };
  const post2 = {
    id: 'demo-sb-post-2',
    title: '[데모] FPGA 가속기 해커톤 — Verilog 팀원 2명 모집',
    host: '전국 대학생 FPGA 해커톤 (데모)',
    category: '대회', deadline: '2027-01-27', team_target: 4, team_current: 2,
    roles: ['FPGA/Verilog', '펌웨어/MCU'], level: '초보 환영',
    leader_name: '박지훈', leader_year: '25학번',
    description: '데모 샌드박스 예시 모집글입니다.\n\n• 주제: CNN 추론 가속기 (Basys3 보드)\n• 팀 구성: RTL 2명, 펌웨어 1명, 발표 1명 — 현재 2명\n• Verilog가 처음이어도 기초부터 같이 정리해요.',
    status: 'recruiting', is_sample: false, contact_info: '',
    owner_member_id: 'demo-member-0003',
    created_at: iso(now - 20 * HOUR),
  };
  /* v2.3.9 — 긴 제목 + '팀원 확정' 체험용 (게스트 ↔ 임원진(데모) · 임원진(데모) 계정 = 모집글 작성자) */
  const post3 = {
    id: 'demo-sb-post-deepx',
    title: 'DEEPX NPU Physical AI Challenge 2027 : Make It... — 조원 구해요',
    host: 'DEEPX NPU Physical AI Challenge 2027 (데모)',
    category: '대회', deadline: '2027-02-20', team_target: 4, team_current: 2,
    roles: ['AI/SW', '임베디드/SW'], level: '전공 기초',
    leader_name: '임원진(데모)', leader_year: '27학번',
    description: '데모 샌드박스 예시 모집글입니다.\n\n• 주제: 온디바이스 NPU 기반 Physical AI\n• 팀 구성: 현재 2명 · 2명 더 구해요\n• 일정: 주 1회 온라인 회의\n\n[1:1 채팅]으로 대화한 뒤 작성자가 [✅ 팀원 확정]을 누르면 확정한 사람만큼 모집 인원이 +1 올라가요. 단순 문의만 한 사람은 인원에 포함되지 않아요. (임원진(데모) 계정으로 로그인해 확인해 보세요!)',
    status: 'recruiting', is_sample: false, contact_info: '',
    owner_member_id: 'demo-sb-exec', owner_key: 'demo-sandbox',
    created_at: iso(now - 3 * HOUR),
  };
  let postsChanged = false;
  [post1, post2, post3].forEach(function (p) {
    if (!posts.some(function (x) { return x && x.id === p.id; })) { posts.unshift(p); postsChanged = true; }
  });
  if (postsChanged) lsSet(LS.posts, posts);

  const ebPosts = lsGet(LS.eventBoardPosts) || [];
  const eb1 = {
    id: 'demo-sb-eb-1', tag: '족보·자료',
    title: '[데모] 25학번 전자기학1 공부/자료 같이 볼 분 구해요',
    body: '데모 샌드박스 예시 글입니다. 기출·족보 자료를 같이 정리하면서 시험 대비 같이 할 분을 찾아요. [1:1 채팅] 버튼으로 바로 대화해 보세요!',
    author_name: '김도윤(예시)', author_year: '25학번', author_member_id: 'demo-member-0001',
    status: 'open', is_sample: false, created_at: iso(now - 5 * HOUR),
  };
  const eb2 = {
    id: 'demo-sb-eb-2', tag: '밥약',
    title: '[데모] 개강 첫 주 에리카 정문 밥약 잡을 사람~',
    body: '데모 샌드박스 예시 글입니다. 개강 첫 주에 학식/정문 맛집 같이 먹을 사람 구해요. 부담 없이 1:1 채팅 주세요!',
    author_name: '박지훈(예시)', author_year: '25학번', author_member_id: 'demo-member-0003',
    status: 'open', is_sample: false, created_at: iso(now - 9 * HOUR),
  };
  const eb3 = {
    id: 'demo-sb-eb-3', tag: '자유·나눔',
    title: '[데모] 안 쓰는 전공서 책 나눔해요 (전자기학·회로이론)',
    body: '데모 샌드박스 예시 글입니다. 작년에 쓰던 전자기학·회로이론 전공서를 필요한 학회원에게 나눔해요. 과방 B107에서 가져가실 분 계시면 댓글 대신 1:1 채팅 주세요!',
    author_name: '강민서(예시)', author_year: '26학번', author_member_id: 'demo-chat-m-08',
    status: 'open', is_sample: false, created_at: iso(now - 13 * HOUR),
  };
  const eb4 = {
    id: 'demo-sb-eb-4', tag: '족보·자료',
    title: '[데모] 26-2 신호및시스템 기출 풀이 같이 해요',
    body: '데모 샌드박스 예시 글입니다. 기말 기출 풀이를 같이 정리할 사람을 찾아요. 주 1회 과방 B107에 모여서 한 회차씩 풀이를 공유해요.',
    author_name: '한예린(예시)', author_year: '26학번', author_member_id: 'demo-chat-m-02',
    status: 'open', is_sample: false, created_at: iso(now - 27 * HOUR),
  };
  let ebChanged = false;
  [eb1, eb2, eb3, eb4].forEach(function (p) {
    if (!ebPosts.some(function (x) { return x && x.id === p.id; })) { ebPosts.unshift(p); ebChanged = true; }
  });
  if (ebChanged) lsSet(LS.eventBoardPosts, ebPosts);

  /* ---------- 3) 1:1 채팅방 3개 (조원 찾기 · 자유·이벤트 · 임원진 문의) ---------- */
  const rooms = lsGet(LS.chatRooms) || [];
  const msgs = lsGet(LS.chatMessages) || [];
  const reads = lsGet(LS.chatReads) || [];
  const hasRoom = function (id) { return rooms.some(function (r) { return r && r.id === id; }); };
  const hasMsg = function (id) { return msgs.some(function (m) { return m && m.id === id; }); };
  const hasRead = function (rid, mid) { return reads.some(function (r) { return r && r.room_id === rid && r.member_id === mid; }); };
  const GUEST_ID = 'demo-sb-member';
  let roomsChanged = false, msgsChanged = false, readsChanged = false;

  if (!hasRoom('demo-sb-room-post')) {
    rooms.push({
      id: 'demo-sb-room-post', kind: 'post', ref_id: post1.id, ref_title: post1.title,
      member_a_id: GUEST_ID, member_b_id: 'demo-member-0001',
      last_message_text: '토요일 오후 3시에 통화 가능하실까요?',
      last_message_at: iso(now - 6 * MIN), created_at: iso(now - 2 * HOUR),
    }); roomsChanged = true;
  }
  if (!hasRoom('demo-sb-room-deepx')) {
    rooms.push({
      id: 'demo-sb-room-deepx', kind: 'post', ref_id: post3.id, ref_title: post3.title,
      created_by: GUEST_ID, member_a_id: GUEST_ID, member_b_id: 'demo-sb-exec',
      last_message_text: '안녕', last_message_at: iso(now - 5 * MIN), created_at: iso(now - 30 * MIN),
    }); roomsChanged = true;
  }
  if (!hasRoom('demo-sb-room-event')) {
    rooms.push({
      id: 'demo-sb-room-event', kind: 'event_board', ref_id: eb2.id, ref_title: eb2.title,
      member_a_id: GUEST_ID, member_b_id: 'demo-member-0003',
      last_message_text: '좋아요! 그럼 자료 정리해서 올려둘게요 :)',
      last_message_at: iso(now - 22 * HOUR), created_at: iso(now - DAY),
    }); roomsChanged = true;
  }
  if (!hasRoom('demo-sb-room-exec')) {
    rooms.push({
      id: 'demo-sb-room-exec', kind: 'exec_inquiry', ref_id: null, ref_title: '임원진 문의',
      member_a_id: GUEST_ID, member_b_id: null,
      last_message_text: '안녕하세요! 신환회 참가 신청은 히드라 행사판에서 정시에 열려요 :)',
      last_message_at: iso(now - 55 * MIN), created_at: iso(now - 1 * HOUR),
    }); roomsChanged = true;
  }
  /* ---------- 3-b) v2.3.2 HOUSE 공식 단톡방 3개 · 그룹 채팅 1개 · 1:1 DM 1개 ---------- */
  const roomMembers = lsGet(LS.chatRoomMembers) || [];
  let rmChanged = false;
  const hasRM = function (rid, mid) { return roomMembers.some(function (x) { return x && x.room_id === rid && x.member_id === mid; }); };
  const HOUSE_SEED = [
    { id: 'demo-sb-room-house-alpha', house: 'ALPHA', title: 'ALPHA 공식 단톡방', last: '이번 주 금요일 7시 ALPHA 모임 있어요! 다들 시간 되죠?', lastAt: iso(now - 40 * MIN) },
    { id: 'demo-sb-room-house-delta', house: 'DELTA', title: 'DELTA 공식 단톡방', last: '족보 정리한 거 공유했습니다. 확인해 보세요 :)', lastAt: iso(now - 5 * HOUR) },
    { id: 'demo-sb-room-house-sigma', house: 'SIGMA', title: 'SIGMA 공식 단톡방', last: '다음 주 스터디 시간 투표 올려둘게요!', lastAt: iso(now - 20 * HOUR) },
  ];
  HOUSE_SEED.forEach(function (h) {
    if (!hasRoom(h.id)) {
      rooms.push({
        id: h.id, kind: 'house', house: h.house, title: h.title, ref_id: null, ref_title: h.title,
        created_by: null, member_a_id: null, member_b_id: null,
        last_message_text: h.last, last_message_at: h.lastAt, created_at: iso(now - 3 * DAY),
      });
      roomsChanged = true;
    }
  });
  if (!hasRoom('demo-sb-room-group')) {
    rooms.push({
      id: 'demo-sb-room-group', kind: 'group', house: null, title: '스터디·캡스톤 팀', ref_id: null, ref_title: '스터디·캡스톤 팀',
      created_by: GUEST_ID, member_a_id: null, member_b_id: null,
      last_message_text: '금요일 저녁 8시에 온라인으로 1차 모임할까요?',
      last_message_at: iso(now - 2 * HOUR), created_at: iso(now - 2 * DAY),
    });
    roomsChanged = true;
  }
  if (!hasRoom('demo-sb-room-dm')) {
    rooms.push({
      id: 'demo-sb-room-dm', kind: 'dm', house: null, title: '', ref_id: null, ref_title: '',
      created_by: GUEST_ID, member_a_id: GUEST_ID, member_b_id: 'demo-chat-m-01',
      last_message_text: '네! 자료 정리되면 여기로 보내 드릴게요',
      last_message_at: iso(now - 12 * MIN), created_at: iso(now - 1 * DAY),
    });
    roomsChanged = true;
  }
  [GUEST_ID, 'demo-chat-m-01', 'demo-chat-m-05', 'demo-chat-m-08', 'demo-sb-owner', 'demo-sb-exec'].forEach(function (mid) {
    if (!hasRM('demo-sb-room-group', mid)) {
      roomMembers.push({ room_id: 'demo-sb-room-group', member_id: mid, joined_at: iso(now - 2 * DAY) });
      rmChanged = true;
    }
  });
  if (!hasRoom('demo-sb-room-dm2')) {
    rooms.push({
      id: 'demo-sb-room-dm2', kind: 'dm', house: null, title: '', ref_id: null, ref_title: '',
      created_by: GUEST_ID, member_a_id: GUEST_ID, member_b_id: 'demo-chat-m-05',
      last_message_text: '그럼 내일 2시에 과방에서 봬요!',
      last_message_at: iso(now - 2 * HOUR), created_at: iso(now - 2 * DAY),
    });
    roomsChanged = true;
  }

  /* ---------- 3-c) v2.3.6 같이먹어요! — 하루 소멸 밥약 채팅방 4개 ----------
     교직원식당 점심 3명 · 학생식당 점심 5명 · 창의인재원식당 저녁 2명 · 창업보육센터 점심 2명
     · 오늘(KST) 자정에 사라지는 방 · 날짜가 지나면 데모가 오늘 날짜로 다시 갱신 */
  const p2 = function (n) { return (n < 10 ? '0' : '') + n; };
  const kstNow = new Date(now + 9 * HOUR);
  const mealToday = kstNow.getUTCFullYear() + '-' + p2(kstNow.getUTCMonth() + 1) + '-' + p2(kstNow.getUTCDate());
  const mealExpiresIso = new Date(Date.UTC(kstNow.getUTCFullYear(), kstNow.getUTCMonth(), kstNow.getUTCDate() + 1) - 9 * HOUR).toISOString();
  const MEAL_SEED = [
    { id: 'demo-sb-meal-staff-lunch', caf: '교직원식당', slot: '점심', members: ['demo-chat-m-01', 'demo-chat-m-05', 'demo-chat-m-08'], last: '오늘 묵은지닭살볶음 먹을 사람~', lastAt: iso(now - 18 * MIN) },
    { id: 'demo-sb-meal-student-lunch', caf: '학생식당', slot: '점심', members: ['demo-chat-m-01', 'demo-chat-m-02', 'demo-chat-m-03', 'demo-chat-m-05', 'demo-chat-m-08'], last: '12시 학생식당 앞에서 만나요!', lastAt: iso(now - 4 * MIN) },
    { id: 'demo-sb-meal-dorm-dinner', caf: '창의인재원식당', slot: '저녁', members: ['demo-chat-m-08', 'demo-chat-m-09'], last: '17:20에 창의인재원 식당에서 봬요!', lastAt: iso(now - 35 * MIN) },
    { id: 'demo-sb-meal-startup-lunch', caf: '창업보육센터', slot: '점심', members: ['demo-chat-m-05', 'demo-chat-m-06'], last: '매생이 떡국 먹을 사람?', lastAt: iso(now - 50 * MIN) },
  ];
  MEAL_SEED.forEach(function (s2) {
    const title = s2.caf + ' ' + s2.slot + ' 같이먹어요';
    let room = rooms.filter(function (r) { return r && r.id === s2.id; })[0] || null;
    if (!room) {
      room = {
        id: s2.id, kind: 'meal', house: null, title: title, ref_id: null, ref_title: title,
        created_by: null, member_a_id: null, member_b_id: null,
        meal_date: mealToday, cafeteria_name: s2.caf, meal_slot: s2.slot, expires_at: mealExpiresIso,
        last_message_text: s2.last, last_message_at: s2.lastAt, created_at: iso(now - 2 * HOUR),
      };
      rooms.push(room); roomsChanged = true;
    } else if (room.meal_date !== mealToday || !room.expires_at || new Date(room.expires_at).getTime() <= now) {
      /* 날짜가 지났으면 데모가 오늘 날짜·오늘 자정 만료로 다시 열어 줌 */
      room.meal_date = mealToday; room.expires_at = mealExpiresIso; room.last_message_at = s2.lastAt;
      roomsChanged = true;
    }
    s2.members.forEach(function (mid) {
      if (!hasRM(s2.id, mid)) {
        roomMembers.push({ room_id: s2.id, member_id: mid, joined_at: iso(now - 90 * MIN) });
        rmChanged = true;
      }
    });
  });

  /* ---------- 3-d) v2.3.12 미리 참여한 미래 날짜 밥약 방 2건 (오늘+1일 · 오늘+2일) ----------
     · 오늘 밥약 방 4개와 별도로, 내일·모레 날짜 방에 게스트가 미리 참여해 둔 상태
     · 만료 시각 = 각 날짜 다음 날 00:00 KST (대상 날짜 하루 종일 유지) · 날짜가 지나면 다시 그 날짜 기준으로 갱신 */
  const mealDayAdd = function (offset) {
    const k2 = new Date(kstNow.getTime() + offset * DAY);
    return k2.getUTCFullYear() + '-' + p2(k2.getUTCMonth() + 1) + '-' + p2(k2.getUTCDate());
  };
  const mealExpiresFor = function (dateStr) {
    const q = dateStr.split('-').map(Number);
    return new Date(Date.UTC(q[0], q[1] - 1, q[2] + 1) - 9 * HOUR).toISOString();
  };
  const mealDateLabel = function (dateStr) {
    const q = dateStr.split('-').map(Number);
    return q[1] + '/' + q[2] + '(' + ['일', '월', '화', '수', '목', '금', '토'][new Date(Date.UTC(q[0], q[1] - 1, q[2])).getUTCDay()] + ')';
  };
  const FUTURE_MEAL_SEED = [
    { id: 'demo-sb-meal-tomorrow-lunch', offset: 1, caf: '창의인재원식당', slot: '점심', members: [GUEST_ID, 'demo-chat-m-01', 'demo-chat-m-05'], last: '창의인재원식당 점심 같이 먹어요! 12시에 봬요', lastAt: iso(now - 25 * MIN) },
    { id: 'demo-sb-meal-d2-lunch', offset: 2, caf: '학생식당', slot: '점심', members: [GUEST_ID, 'demo-chat-m-02'], last: '학생식당 등심돈가스 먹을 사람~', lastAt: iso(now - 2 * HOUR) },
  ];
  FUTURE_MEAL_SEED.forEach(function (f2) {
    const dstr = mealDayAdd(f2.offset);
    const title = mealDateLabel(dstr) + ' ' + f2.caf + ' ' + f2.slot + ' 같이먹어요';
    const expires = mealExpiresFor(dstr);
    let room = rooms.filter(function (r) { return r && r.id === f2.id; })[0] || null;
    if (!room) {
      room = {
        id: f2.id, kind: 'meal', house: null, title: title, ref_id: null, ref_title: title,
        created_by: null, member_a_id: null, member_b_id: null,
        meal_date: dstr, cafeteria_name: f2.caf, meal_slot: f2.slot, expires_at: expires,
        last_message_text: f2.last, last_message_at: f2.lastAt, created_at: iso(now - HOUR),
      };
      rooms.push(room); roomsChanged = true;
    } else if (room.meal_date !== dstr || room.title !== title || room.cafeteria_name !== f2.caf || room.meal_slot !== f2.slot || !room.expires_at || new Date(room.expires_at).getTime() <= now) {
      room.meal_date = dstr; room.title = title; room.ref_title = title; room.cafeteria_name = f2.caf; room.meal_slot = f2.slot;
      room.expires_at = expires; room.last_message_at = f2.lastAt;
      roomsChanged = true;
    }
    f2.members.forEach(function (mid) {
      if (!hasRM(f2.id, mid)) {
        roomMembers.push({ room_id: f2.id, member_id: mid, joined_at: iso(now - 60 * MIN) });
        rmChanged = true;
      }
    });
  });

  /* ---------- 3-e) v2.3.7 익명 쪽지 — 익명 글·댓글 매칭 키 + 익명 쪽지 대화방 2건 ----------
     · seed-anon-1 글쓴이 = 서지우(예시) / seed-anon-2 글쓴이 = 게스트(학회원 역할)
     · 쪽지방은 양쪽 모두 '익명'으로만 표시 · 이름·학번·HOUSE 는 응답에 나오지 않음
     · seed-anon-3·4·5 는 매칭 키 없음 → '쪽지 불가(이전 글)' 체험용 */
  const anonKeys = lsGet(LS.anonNoteKeys) || [];
  let anonKeysChanged = false;
  const ANON_KEY_SEED = [
    { post_id: 'seed-anon-1', comment_id: null, member_id: 'demo-chat-m-01' },
    { post_id: 'seed-anon-2', comment_id: null, member_id: GUEST_ID },
    { post_id: 'seed-anon-1', comment_id: 'seed-ac-1', member_id: 'demo-chat-m-02' },
    { post_id: 'seed-anon-1', comment_id: 'seed-ac-2', member_id: 'demo-chat-m-03' },
  ];
  ANON_KEY_SEED.forEach(function (k) {
    const hit = anonKeys.some(function (x) { return x && x.post_id === k.post_id && (x.comment_id || null) === k.comment_id; });
    if (!hit) {
      anonKeys.push({
        id: 'demo-sb-akey-' + (k.comment_id || k.post_id), post_id: k.post_id, comment_id: k.comment_id,
        member_id: k.member_id, created_at: iso(now - 2 * DAY),
      });
      anonKeysChanged = true;
    }
  });
  if (anonKeysChanged) lsSet(LS.anonNoteKeys, anonKeys);

  if (!hasRoom('demo-sb-room-anon-1')) {
    rooms.push({
      id: 'demo-sb-room-anon-1', kind: 'anon', house: null, title: '익명 쪽지',
      ref_id: 'seed-anon-1', ref_title: '27-1 개강 전에 과방 같이 정리하실 분?',
      created_by: GUEST_ID, member_a_id: 'demo-chat-m-01', member_b_id: GUEST_ID,
      anon_post_id: 'seed-anon-1', anon_comment_id: null,
      last_message_text: '네! 2월 마지막 주 토요일 오후에 같이 정리해요 :)',
      last_message_at: iso(now - 15 * MIN), created_at: iso(now - 45 * MIN),
    }); roomsChanged = true;
  }
  if (!hasRoom('demo-sb-room-anon-2')) {
    rooms.push({
      id: 'demo-sb-room-anon-2', kind: 'anon', house: null, title: '익명 쪽지',
      ref_id: 'seed-anon-2', ref_title: '전자기학2랑 신호및시스템 같이 듣는 분 계신가요?',
      created_by: 'demo-chat-m-05', member_a_id: GUEST_ID, member_b_id: 'demo-chat-m-05',
      anon_post_id: 'seed-anon-2', anon_comment_id: null,
      last_message_text: '저도 같이 들을 예정이에요! 계산이 좀 빡센데 같이 복습하면 괜찮아요',
      last_message_at: iso(now - 3 * HOUR), created_at: iso(now - 5 * HOUR),
    }); roomsChanged = true;
  }

  const seedMsgs = [
    { id: 'demo-sb-msg-1', room_id: 'demo-sb-room-post', sender_id: 'demo-member-0001', sender_is_exec_desk: false, sender_label: '25학번 김도윤(예시)', body: '안녕하세요! 데모 모집글 보고 연락드려요 :)', created_at: iso(now - 25 * MIN) },
    { id: 'demo-sb-msg-2', room_id: 'demo-sb-room-post', sender_id: 'demo-member-0001', sender_is_exec_desk: false, sender_label: '25학번 김도윤(예시)', body: '토요일 오후 3시에 통화 가능하실까요?', created_at: iso(now - 6 * MIN) },
    { id: 'demo-sb-msg-deepx-1', room_id: 'demo-sb-room-deepx', sender_id: GUEST_ID, sender_is_exec_desk: false, sender_label: '27학번 게스트', body: '안녕', created_at: iso(now - 5 * MIN) },
    { id: 'demo-sb-msg-3', room_id: 'demo-sb-room-event', sender_id: GUEST_ID, sender_is_exec_desk: false, sender_label: '27학번 게스트', body: '부스 준비 같이 하실 분 찾고 있어요!', created_at: iso(now - 23 * HOUR) },
    { id: 'demo-sb-msg-4', room_id: 'demo-sb-room-event', sender_id: 'demo-member-0003', sender_is_exec_desk: false, sender_label: '25학번 박지훈(예시)', body: '좋아요! 그럼 자료 정리해서 올려둘게요 :)', created_at: iso(now - 22 * HOUR) },
    { id: 'demo-sb-msg-5', room_id: 'demo-sb-room-exec', sender_id: GUEST_ID, sender_is_exec_desk: false, sender_label: '27학번 게스트', body: '안녕하세요! 27-1 신환회 참가 관련해서 여쭤보고 싶어요.', created_at: iso(now - 1 * HOUR) },
    { id: 'demo-sb-msg-6', room_id: 'demo-sb-room-exec', sender_id: 'demo-sb-owner', sender_is_exec_desk: true, sender_label: 'HIDRA 임원진', body: '안녕하세요! 신환회 참가 신청은 히드라 행사판에서 정시에 열려요 :)', created_at: iso(now - 55 * MIN) },
    /* v2.3.2 HOUSE 공식 단톡방 3개 */
    { id: 'demo-sb-msg-ha1', room_id: 'demo-sb-room-house-alpha', sender_id: 'demo-chat-m-01', sender_is_exec_desk: false, sender_label: '26학번 서지우(예시)', body: 'ALPHA 공식 단톡방 열렸어요! 반갑습니다 :)', created_at: iso(now - 3 * HOUR) },
    { id: 'demo-sb-msg-ha2', room_id: 'demo-sb-room-house-alpha', sender_id: 'demo-chat-m-02', sender_is_exec_desk: false, sender_label: '26학번 한예린(예시)', body: '이번 주 금요일 7시 ALPHA 모임 있어요! 다들 시간 되죠?', created_at: iso(now - 40 * MIN) },
    { id: 'demo-sb-msg-hd1', room_id: 'demo-sb-room-house-delta', sender_id: 'demo-chat-m-05', sender_is_exec_desk: false, sender_label: '26학번 문하준(예시)', body: 'DELTA 공식 단톡방 열렸어요. 반갑습니다!', created_at: iso(now - 8 * HOUR) },
    { id: 'demo-sb-msg-hd2', room_id: 'demo-sb-room-house-delta', sender_id: 'demo-chat-m-06', sender_is_exec_desk: false, sender_label: '26학번 배수빈(예시)', body: '족보 정리한 거 공유했습니다. 확인해 보세요 :)', created_at: iso(now - 5 * HOUR) },
    { id: 'demo-sb-msg-hs1', room_id: 'demo-sb-room-house-sigma', sender_id: 'demo-chat-m-08', sender_is_exec_desk: false, sender_label: '26학번 강민서(예시)', body: 'SIGMA 첫 인사입니다! 이번 학기 많이 친해져요', created_at: iso(now - 1 * DAY) },
    { id: 'demo-sb-msg-hs2', room_id: 'demo-sb-room-house-sigma', sender_id: 'demo-chat-m-10', sender_is_exec_desk: false, sender_label: '25학번 정하람(예시)', body: '다음 주 스터디 시간 투표 올려둘게요!', created_at: iso(now - 20 * HOUR) },
    /* v2.3.2 시드 그룹 채팅 1개 */
    { id: 'demo-sb-msg-g1', room_id: 'demo-sb-room-group', sender_id: 'demo-chat-m-01', sender_is_exec_desk: false, sender_label: '26학번 서지우(예시)', body: '스터디·캡스톤 팀 채팅방입니다! 주제 정리해 둘게요', created_at: iso(now - 1 * DAY) },
    { id: 'demo-sb-msg-g2', room_id: 'demo-sb-room-group', sender_id: 'demo-chat-m-05', sender_is_exec_desk: false, sender_label: '26학번 문하준(예시)', body: '캡스톤 주제는 AI 가속기로 하면 좋을 것 같아요', created_at: iso(now - 6 * HOUR) },
    { id: 'demo-sb-msg-g3', room_id: 'demo-sb-room-group', sender_id: 'demo-chat-m-08', sender_is_exec_desk: false, sender_label: '26학번 강민서(예시)', body: '금요일 저녁 8시에 온라인으로 1차 모임할까요?', created_at: iso(now - 2 * HOUR) },
    /* v2.3.2 시드 1:1 DM 1개 */
    { id: 'demo-sb-msg-d1', room_id: 'demo-sb-room-dm', sender_id: GUEST_ID, sender_is_exec_desk: false, sender_label: '27학번 게스트', body: '안녕하세요! 1:1 DM 테스트예요', created_at: iso(now - 30 * MIN) },
    { id: 'demo-sb-msg-d2', room_id: 'demo-sb-room-dm', sender_id: 'demo-chat-m-01', sender_is_exec_desk: false, sender_label: '26학번 서지우(예시)', body: '네! 자료 정리되면 여기로 보내 드릴게요', created_at: iso(now - 12 * MIN) },
    /* v2.3.6 1:1 DM 1개 더 */
    { id: 'demo-sb-msg-d3', room_id: 'demo-sb-room-dm2', sender_id: GUEST_ID, sender_is_exec_desk: false, sender_label: '27학번 게스트', body: '작년 전자기학 족보 있으신 분 계세요?', created_at: iso(now - 3 * HOUR) },
    { id: 'demo-sb-msg-d4', room_id: 'demo-sb-room-dm2', sender_id: 'demo-chat-m-05', sender_is_exec_desk: false, sender_label: '26학번 문하준(예시)', body: '그럼 내일 2시에 과방에서 봬요!', created_at: iso(now - 2 * HOUR) },
    /* v2.3.6 같이먹어요! 밥약 채팅방 4개 메시지 */
    { id: 'demo-sb-meal-msg-1', room_id: 'demo-sb-meal-student-lunch', sender_id: 'demo-chat-m-01', sender_is_exec_desk: false, sender_label: '26학번 서지우(예시)', body: '12시 학생식당 앞에서 만나요!', created_at: iso(now - 22 * MIN) },
    { id: 'demo-sb-meal-msg-2', room_id: 'demo-sb-meal-student-lunch', sender_id: 'demo-chat-m-02', sender_is_exec_desk: false, sender_label: '26학번 한예린(예시)', body: '저도 갈래요! 11:50에 제3공학관 로비에서 출발해요', created_at: iso(now - 15 * MIN) },
    { id: 'demo-sb-meal-msg-3', room_id: 'demo-sb-meal-student-lunch', sender_id: 'demo-chat-m-05', sender_is_exec_desk: false, sender_label: '26학번 문하준(예시)', body: '등심돈가스 먹고 싶다 ㅋㅋ 자리 잡아 둘게요', created_at: iso(now - 6 * MIN) },
    { id: 'demo-sb-meal-msg-4', room_id: 'demo-sb-meal-student-lunch', sender_id: 'demo-chat-m-08', sender_is_exec_desk: false, sender_label: '26학번 강민서(예시)', body: '저 4교시 끝나고 바로 갈게요!', created_at: iso(now - 4 * MIN) },
    { id: 'demo-sb-meal-msg-5', room_id: 'demo-sb-meal-staff-lunch', sender_id: 'demo-chat-m-01', sender_is_exec_desk: false, sender_label: '26학번 서지우(예시)', body: '오늘 묵은지닭살볶음 먹을 사람~', created_at: iso(now - 18 * MIN) },
    { id: 'demo-sb-meal-msg-6', room_id: 'demo-sb-meal-staff-lunch', sender_id: 'demo-chat-m-05', sender_is_exec_desk: false, sender_label: '26학번 문하준(예시)', body: '부대찌개 파인데 둘 중 뭐 먹을까요', created_at: iso(now - 12 * MIN) },
    { id: 'demo-sb-meal-msg-7', room_id: 'demo-sb-meal-dorm-dinner', sender_id: 'demo-chat-m-08', sender_is_exec_desk: false, sender_label: '26학번 강민서(예시)', body: '17:20에 창의인재원 식당에서 봬요!', created_at: iso(now - 35 * MIN) },
    { id: 'demo-sb-meal-msg-8', room_id: 'demo-sb-meal-startup-lunch', sender_id: 'demo-chat-m-05', sender_is_exec_desk: false, sender_label: '26학번 문하준(예시)', body: '매생이 떡국 먹을 사람?', created_at: iso(now - 50 * MIN) },
    /* v2.3.12 미리 참여한 미래 날짜 밥약 방 2개 메시지 */
    { id: 'demo-sb-meal-msg-t1', room_id: 'demo-sb-meal-tomorrow-lunch', sender_id: 'demo-chat-m-01', sender_is_exec_desk: false, sender_label: '26학번 서지우(예시)', body: '창의인재원식당 점심 같이 먹어요! 12시에 봬요', created_at: iso(now - 25 * MIN) },
    { id: 'demo-sb-meal-msg-t2', room_id: 'demo-sb-meal-tomorrow-lunch', sender_id: 'demo-chat-m-05', sender_is_exec_desk: false, sender_label: '26학번 문하준(예시)', body: '저도 미리 들어와 둘게요!', created_at: iso(now - 20 * MIN) },
    { id: 'demo-sb-meal-msg-d2', room_id: 'demo-sb-meal-d2-lunch', sender_id: 'demo-chat-m-02', sender_is_exec_desk: false, sender_label: '26학번 한예린(예시)', body: '학생식당 등심돈가스 먹을 사람~', created_at: iso(now - 2 * HOUR) },
    /* v2.3.7 익명 쪽지 대화 2건 (sender_label 은 양쪽 모두 '익명') */
    { id: 'demo-sb-anon-msg-1', room_id: 'demo-sb-room-anon-1', sender_id: GUEST_ID, sender_is_exec_desk: false, sender_label: '익명', body: '안녕하세요! 27-1 개강 전에 과방 정리 같이 하려고요. 2월 마지막 주에 시간 되세요?', created_at: iso(now - 40 * MIN) },
    { id: 'demo-sb-anon-msg-2', room_id: 'demo-sb-room-anon-1', sender_id: 'demo-chat-m-01', sender_is_exec_desk: false, sender_label: '익명', body: '네! 2월 마지막 주 토요일 오후에 같이 정리해요 :)', created_at: iso(now - 15 * MIN) },
    { id: 'demo-sb-anon-msg-3', room_id: 'demo-sb-room-anon-2', sender_id: 'demo-chat-m-05', sender_is_exec_desk: false, sender_label: '익명', body: '안녕하세요! 전자기학2랑 신호및시스템 같이 들을 예정이라고 해서요. 저도 같이 들을 예정이에요!', created_at: iso(now - 4 * HOUR) },
    { id: 'demo-sb-anon-msg-4', room_id: 'demo-sb-room-anon-2', sender_id: GUEST_ID, sender_is_exec_desk: false, sender_label: '익명', body: '저도 같이 들을 예정이에요! 계산이 좀 빡센데 같이 복습하면 괜찮아요', created_at: iso(now - 3 * HOUR) },
  ];
  seedMsgs.forEach(function (m) { if (!hasMsg(m.id)) { msgs.push(m); msgsChanged = true; } });
  const seedReads = [
    { room_id: 'demo-sb-room-post', member_id: GUEST_ID, last_read_at: iso(now - 30 * MIN) },
    { room_id: 'demo-sb-room-deepx', member_id: GUEST_ID, last_read_at: iso(now - 5 * MIN) },
    { room_id: 'demo-sb-room-deepx', member_id: 'demo-sb-exec', last_read_at: iso(now - 5 * MIN) },
    { room_id: 'demo-sb-room-event', member_id: GUEST_ID, last_read_at: iso(now - 1 * HOUR) },
    { room_id: 'demo-sb-room-exec', member_id: GUEST_ID, last_read_at: iso(now - 1 * HOUR) },
    { room_id: 'demo-sb-room-house-alpha', member_id: GUEST_ID, last_read_at: iso(now - 45 * MIN) },
    { room_id: 'demo-sb-room-house-delta', member_id: GUEST_ID, last_read_at: iso(now - 6 * HOUR) },
    { room_id: 'demo-sb-room-house-sigma', member_id: GUEST_ID, last_read_at: iso(now - 21 * HOUR) },
    { room_id: 'demo-sb-room-group', member_id: GUEST_ID, last_read_at: iso(now - 3 * HOUR) },
    { room_id: 'demo-sb-room-dm', member_id: GUEST_ID, last_read_at: iso(now - 20 * MIN) },
    /* v2.3.7 익명 쪽지 — anon-1 은 안 읽음 1건(게스트에게 온 답장), anon-2 는 읽음 */
    { room_id: 'demo-sb-room-anon-2', member_id: GUEST_ID, last_read_at: iso(now - 20 * MIN) },
  ];
  seedReads.forEach(function (r) { if (!hasRead(r.room_id, r.member_id)) { reads.push(r); readsChanged = true; } });
  if (roomsChanged) lsSet(LS.chatRooms, rooms);
  if (msgsChanged) lsSet(LS.chatMessages, msgs);
  if (readsChanged) lsSet(LS.chatReads, reads);
  if (rmChanged) lsSet(LS.chatRoomMembers, roomMembers);

  /* ---------- 3-d) v2.3.6 — 데모 localStorage 에 남아 있는 옛 공부방 초대 링크(seed-zoom-*) 정리
     (v2.3.5 이하 데모를 이미 열었던 브라우저에는 시드가 남아 있어 초대 링크가 그대로 보일 수 있음) ---------- */
  const sm = lsGet(LS.sportMeetups);
  if (Array.isArray(sm)) {
    let smChanged = false;
    sm.forEach(function (m) {
      if (m && String(m.id || '').indexOf('seed-zoom-') === 0 && m.zoom_link) { m.zoom_link = ''; smChanged = true; }
    });
    if (smChanged) lsSet(LS.sportMeetups, sm);
  }

  /* ---------- 4) 행사: 예약 오픈(+5분 카운트다운) 1건 + 바로 열림 1건 ---------- */
  const events = lsGet(LS.events) || [];
  const openAtMs = now + 5 * MIN;
  let evChanged = false;
  const sched = events.filter(function (e) { return e && e.id === DEMO_SANDBOX_EVENT_SCHEDULED_ID; })[0] || null;
  if (!sched) {
    events.push({
      id: DEMO_SANDBOX_EVENT_SCHEDULED_ID,
      title: '[데모] 27-1 신환회 참가 신청',
      category: '행사', status: '예정', status_note: null,
      starts_on: '2027-02-25', date_precision: 'day', date_label: '2027.02.25',
      event_time: '18:00 ~ 20:00', location: '제3공학관 304호',
      description: '참가 신청 구글폼이 정시에 열려요. (데모 샌드박스 · 로그인 없이 체험)',
      sort_order: 90, join_mode: 'scheduled', join_open_at: iso(openAtMs), join_enabled: false,
      join_url: 'https://example.com/hidra-demo-form?event=sinhwanhoe',
    });
    evChanged = true;
  } else {
    /* 데모 편의: 카운트다운이 끝난 뒤 다시 열면 +5분으로 리셋해서 카운트다운을 다시 볼 수 있게 */
    const t = sched.join_open_at ? new Date(sched.join_open_at).getTime() : 0;
    if (!isFinite(t) || t <= now + 1000) { sched.join_open_at = iso(openAtMs); evChanged = true; }
    if (sched.join_mode !== 'scheduled') { sched.join_mode = 'scheduled'; evChanged = true; }
    if (!sched.join_url) { sched.join_url = 'https://example.com/hidra-demo-form?event=sinhwanhoe'; evChanged = true; }
  }
  if (!events.some(function (e) { return e && e.id === DEMO_SANDBOX_EVENT_NOW_ID; })) {
    events.push({
      id: DEMO_SANDBOX_EVENT_NOW_ID,
      title: '[데모] 27-1 개강총회 사전 신청',
      category: '행사', status: '예정', status_note: null,
      starts_on: '2027-03-09', date_precision: 'day', date_label: '2027.03.09',
      event_time: '18:30', location: '제3공학관 대강당',
      description: '지금 바로 신청 열려 있어요. (데모 — 로그인한 학회원만 열림)',
      sort_order: 91, join_mode: 'now', join_open_at: null, join_enabled: true,
      join_url: 'https://example.com/hidra-demo-form?event=gaechong',
    });
    evChanged = true;
  }
  /* v2.3.6 행사 일정 예시 2개 더 (학술 · 친목) */
  if (!events.some(function (e) { return e && e.id === 'demo-sb-ev-study'; })) {
    events.push({
      id: 'demo-sb-ev-study',
      title: '[데모] 27-1 스터디 시작 · 학술제 설명회',
      category: '학술', status: '예정', status_note: null,
      starts_on: '2027-03-23', date_precision: 'day', date_label: '2027.03.23',
      event_time: '18:30', location: '제3공학관 304호',
      description: '스터디 팀 구성과 학술제 일정을 안내해요. (데모 샌드박스)',
      sort_order: 92, join_mode: 'off', join_open_at: null, join_enabled: false, join_url: null,
    });
    evChanged = true;
  }
  if (!events.some(function (e) { return e && e.id === 'demo-sb-ev-mt'; })) {
    events.push({
      id: 'demo-sb-ev-mt',
      title: '[데모] 27-1 봄 MT',
      category: '친목', status: '준비중', status_note: '장소 조정중',
      starts_on: '2027-05-15', date_precision: 'day', date_label: '2027.05.15',
      event_time: '10:00', location: '가평 펜션 (데모)',
      description: '봄 MT 데모 일정이에요. 세부 장소는 조정 중입니다.',
      sort_order: 93, join_mode: 'off', join_open_at: null, join_enabled: false, join_url: null,
    });
    evChanged = true;
  }
  if (evChanged) lsSet(LS.events, events);

  /* ---------- 5) v2.3.3 — 알림 분리 검수용 시드 (모집·지원 알림 1건 + 채팅 알림 1건) ----------
     - 조원 탭 빨간 배지/알림 목록에는 'application' 알림만 (1)
     - 'chat' 알림은 조원 탭에서 빠지고 상단 종(🔔) 알림 패널에서 채팅방으로 이동한다 */
  const notifications = lsGet(LS.notifications) || [];
  let notifChanged = false;
  const hasNotif = function (id) { return notifications.some(function (n) { return n && n.id === id && n.recipient_member_id === GUEST_ID; }); };
  if (!hasNotif('demo-sb-notif-app-1')) {
    notifications.unshift({
      id: 'demo-sb-notif-app-1', recipient_member_id: GUEST_ID, kind: 'application',
      title: '새 팀원 지원이 왔어요',
      body: post1.title + ' — 25학번 김도윤(예시) (회로설계) · 2025000011 · 연락처: 오픈채팅 demo-sb-contact',
      related_post_id: post1.id, related_app_id: null, is_read: false,
      created_at: iso(now - 3 * HOUR),
    });
    notifChanged = true;
  }
  if (!hasNotif('demo-sb-notif-chat-1')) {
    notifications.unshift({
      id: 'demo-sb-notif-chat-1', recipient_member_id: GUEST_ID, kind: 'chat',
      title: '새 1:1 채팅 메시지',
      body: '26학번 서지우(예시) · 네! 자료 정리되면 여기로 보내 드릴게요',
      related_post_id: null, related_app_id: null, is_read: false,
      created_at: iso(now - 12 * MIN),
    });
    notifChanged = true;
  }
  if (notifChanged) lsSet(LS.notifications, notifications);

  /* ---------- 6) v2.3.11 — ⏰ 시험·과제 마감 알림판 예시 8건 + 투표 시드 (오늘 KST 기준 상대 일시로 매일 재고정) ---------- */
  if (LS.courseDeadlines && LS.deadlineVotes) {
    const dls = lsGet(LS.courseDeadlines) || [];
    const dlVotes = lsGet(LS.deadlineVotes) || [];
    let dlChanged = false, dlvChanged = false;
    const kstBase = new Date(now + 9 * HOUR);
    const kstIso = function (dayOffset, hh, mm) {
      const utc = Date.UTC(kstBase.getUTCFullYear(), kstBase.getUTCMonth(), kstBase.getUTCDate() + dayOffset, hh, mm, 0);
      return new Date(utc - 9 * HOUR).toISOString();
    };
    DEMO_COURSE_DEADLINES.forEach(function (d) {
      const want = kstIso(d.day_offset, d.hh, d.mm);
      let ex = dls.filter(function (x) { return x && x.id === d.id; })[0] || null;
      if (!ex) {
        dls.push({
          id: d.id, course_name: d.course_name, course_code: d.course_code || '', professor: d.professor,
          section: d.section || '', semester: d.semester, kind: d.kind, title: d.title,
          due_at: want, location: d.location || '', note: d.note || '',
          created_by: d.created_by || null, author_label: d.author_label, is_exec_verified: !!d.is_exec_verified,
          approval_status: d.approval_status || 'approved', reject_reason: d.reject_reason || '',
          is_sample: true, created_at: iso(now - 6 * HOUR),
        });
        dlChanged = true;
      } else if (ex.due_at !== want) {
        ex.due_at = want;
        dlChanged = true;
      }
      /* v2.3.13 — 이미 시드된 예시에도 승인 상태 필드 보정 (멱등) */
      if (ex && !ex.approval_status) {
        ex.approval_status = d.approval_status || 'approved';
        if (!('reject_reason' in ex)) ex.reject_reason = d.reject_reason || '';
        dlChanged = true;
      }
      if (ex && d.created_by && !ex.created_by) { ex.created_by = d.created_by; dlChanged = true; }
      for (let i = 0; i < (d.confirm || 0); i++) {
        if (!dlVotes.some(function (v) { return v && v.deadline_id === d.id && v.member_id === 'demo-voter-c' + i; })) {
          dlVotes.push({ deadline_id: d.id, member_id: 'demo-voter-c' + i, vote: 'confirm', created_at: iso(now - 5 * HOUR) });
          dlvChanged = true;
        }
      }
      for (let j = 0; j < (d.dispute || 0); j++) {
        if (!dlVotes.some(function (v) { return v && v.deadline_id === d.id && v.member_id === 'demo-voter-d' + j; })) {
          dlVotes.push({ deadline_id: d.id, member_id: 'demo-voter-d' + j, vote: 'dispute', created_at: iso(now - 5 * HOUR) });
          dlvChanged = true;
        }
      }
    });
    if (dlChanged) lsSet(LS.courseDeadlines, dls);
    if (dlvChanged) lsSet(LS.deadlineVotes, dlVotes);
    /* v2.3.13 — 알림받기 구독 저장소 (없으면 빈 배열) */
    if (LS.deadlineAlerts && lsGet(LS.deadlineAlerts) === null) lsSet(LS.deadlineAlerts, []);
    if (LS.chatRoomHides && lsGet(LS.chatRoomHides) === null) lsSet(LS.chatRoomHides, []);
  }
}

/* ============================================================
   v2.3.5 — 데모 샌드박스 전용: 대회·대외활동 🔖 저장(북마크) 체험
   - 데모 전용 localStorage 키 hidra_hub_demo_opp_bookmarks_v1 만 씁니다.
     (실서버 Supabase·일반 index.html 기본 접속과는 완전히 분리)
   - 구조: { seeded: true, counts: { opp_id: N }, mine: { member_id: [opp_id…] } }
     · counts  = 가상의 다른 학회원들이 저장한 수 + 내가 누른 저장 수
     · mine    = 데모 역할(학회원·임원진·회장단)별로 내가 저장한 공고 id
   - 가상 카운트 시드: 상위 전자·반도체 공고 몇 개에 12 · 8 · 5 · 3
     (opportunities.json 의 실제 id 를 그대로 매핑 · 멱등 — 이미 있으면 유지)
============================================================ */
export const DEMO_OPP_BOOKMARKS_KEY = 'hidra_hub_demo_opp_bookmarks_v1';
export const DEMO_OPP_BOOKMARK_SEED_COUNTS = [12, 9, 7, 5, 3];
/* v2.3.6 — 저장함 탭에 3건 미리 저장해 둠 (로그인한 데모 역할별 mine) */
export const DEMO_OPP_BOOKMARK_PRESAVED = 3;
export const DEMO_OPP_BOOKMARK_SEED_IDS = ['demo-sb-meal-student-lunch'];

/**
 * 데모 북마크 상태 읽기/저장 (구조 보정 포함)
 */
export function demoOppBookmarksRead() {
  let s = null;
  try {
    const raw = localStorage.getItem(DEMO_OPP_BOOKMARKS_KEY);
    if (raw) s = JSON.parse(raw);
  } catch (e) { s = null; }
  if (!s || typeof s !== 'object') s = {};
  if (!s.counts || typeof s.counts !== 'object') s.counts = {};
  if (!s.mine || typeof s.mine !== 'object') s.mine = {};
  return s;
}
export function demoOppBookmarksWrite(s) {
  try { localStorage.setItem(DEMO_OPP_BOOKMARKS_KEY, JSON.stringify(s)); } catch (e) { /* ignore */ }
}

/**
 * 데모 북마크 카운트 시드 (멱등)
 * @param {Array} items opportunities.json items
 */
export function seedDemoOppBookmarks(items) {
  const list = Array.isArray(items) ? items : [];
  const s = demoOppBookmarksRead();
  if (s.seed_v === 236) return s;
  // 마감된 공고 제외 · 전자·반도체 추천 중 마감 임박순 상위 4건
  const today = (function () { try { return new Date().toISOString().slice(0, 10); } catch (e) { return ''; } })();
  const pool = list.filter(function (it) {
    return it && it.id && it.is_ee_semi && it.deadline && String(it.deadline) >= today;
  }).sort(function (a, b) { return String(a.deadline).localeCompare(String(b.deadline)); });
  // 전자·반도체 추천이 부족하면 일반 진행중 공고로 채움
  const fallback = list.filter(function (it) {
    return it && it.id && it.deadline && String(it.deadline) >= today && pool.indexOf(it) < 0;
  }).sort(function (a, b) { return String(a.deadline).localeCompare(String(b.deadline)); });
  const picks = pool.concat(fallback).slice(0, DEMO_OPP_BOOKMARK_SEED_COUNTS.length);
  picks.forEach(function (it, i) {
    const n = DEMO_OPP_BOOKMARK_SEED_COUNTS[i];
    if (n != null) s.counts[String(it.id)] = Math.max(Number(s.counts[String(it.id)]) || 0, n);
  });
  /* 저장함 탭에 보여 줄 내 저장 3건 (아직 한 번도 저장하지 않은 데모 역할에만 초기 시드) */
  const pre = picks.slice(0, DEMO_OPP_BOOKMARK_PRESAVED).map(function (it) { return String(it.id); });
  ['demo-sb-member', 'demo-sb-exec', 'demo-sb-owner'].forEach(function (rid) {
    if (!Array.isArray(s.mine[rid])) s.mine[rid] = pre.slice();
  });
  s.seeded = true;
  s.seed_v = 236;
  demoOppBookmarksWrite(s);
  return s;
}
