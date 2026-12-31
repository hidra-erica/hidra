/* ============================================================
   HIDRA Hub · demo-seed.js  (v2.3.1 — 데모 샌드박스 전용)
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

export const DEMO_SANDBOX_EVENT_SCHEDULED_ID = 'demo-sb-ev-scheduled';
export const DEMO_SANDBOX_EVENT_NOW_ID = 'demo-sb-ev-now';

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
  let postsChanged = false;
  [post1, post2].forEach(function (p) {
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
  let ebChanged = false;
  [eb1, eb2].forEach(function (p) {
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
      last_message_text: '안녕하세요! 신환회 참가 신청은 행사판에서 정시에 열려요 :)',
      last_message_at: iso(now - 55 * MIN), created_at: iso(now - 1 * HOUR),
    }); roomsChanged = true;
  }
  const seedMsgs = [
    { id: 'demo-sb-msg-1', room_id: 'demo-sb-room-post', sender_id: 'demo-member-0001', sender_is_exec_desk: false, sender_label: '25학번 김도윤(예시)', body: '안녕하세요! 데모 모집글 보고 연락드려요 :)', created_at: iso(now - 25 * MIN) },
    { id: 'demo-sb-msg-2', room_id: 'demo-sb-room-post', sender_id: 'demo-member-0001', sender_is_exec_desk: false, sender_label: '25학번 김도윤(예시)', body: '토요일 오후 3시에 통화 가능하실까요?', created_at: iso(now - 6 * MIN) },
    { id: 'demo-sb-msg-3', room_id: 'demo-sb-room-event', sender_id: GUEST_ID, sender_is_exec_desk: false, sender_label: '27학번 게스트', body: '부스 준비 같이 하실 분 찾고 있어요!', created_at: iso(now - 23 * HOUR) },
    { id: 'demo-sb-msg-4', room_id: 'demo-sb-room-event', sender_id: 'demo-member-0003', sender_is_exec_desk: false, sender_label: '25학번 박지훈(예시)', body: '좋아요! 그럼 자료 정리해서 올려둘게요 :)', created_at: iso(now - 22 * HOUR) },
    { id: 'demo-sb-msg-5', room_id: 'demo-sb-room-exec', sender_id: GUEST_ID, sender_is_exec_desk: false, sender_label: '27학번 게스트', body: '안녕하세요! 27-1 신환회 참가 관련해서 여쭤보고 싶어요.', created_at: iso(now - 1 * HOUR) },
    { id: 'demo-sb-msg-6', room_id: 'demo-sb-room-exec', sender_id: 'demo-sb-owner', sender_is_exec_desk: true, sender_label: 'HIDRA 임원진', body: '안녕하세요! 신환회 참가 신청은 행사판에서 정시에 열려요 :)', created_at: iso(now - 55 * MIN) },
  ];
  seedMsgs.forEach(function (m) { if (!hasMsg(m.id)) { msgs.push(m); msgsChanged = true; } });
  const seedReads = [
    { room_id: 'demo-sb-room-post', member_id: GUEST_ID, last_read_at: iso(now - 30 * MIN) },
    { room_id: 'demo-sb-room-event', member_id: GUEST_ID, last_read_at: iso(now - 1 * HOUR) },
    { room_id: 'demo-sb-room-exec', member_id: GUEST_ID, last_read_at: iso(now - 1 * HOUR) },
  ];
  seedReads.forEach(function (r) { if (!hasRead(r.room_id, r.member_id)) { reads.push(r); readsChanged = true; } });
  if (roomsChanged) lsSet(LS.chatRooms, rooms);
  if (msgsChanged) lsSet(LS.chatMessages, msgs);
  if (readsChanged) lsSet(LS.chatReads, reads);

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
  if (evChanged) lsSet(LS.events, events);
}
