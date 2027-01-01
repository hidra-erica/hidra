/* ============================================================
   HIDRA 임원진 앱 · admin.js  (v2.0.0)
   Hanyang IC Design Research Association — 임원진 전용 PWA
   ------------------------------------------------------------
   - 일반 어플(index.html + app.js)과 분리된 독립 PWA:
     admin.html + admin.js + admin-manifest.json
   - 같은 저장소 · 같은 config.js · 같은 styles.css 를 공유합니다.
   - 데모 모드: 일반 어플과 같은 localStorage 키(STORAGE_PREFIX)를
     공유하므로, admin.html 에서 학회원을 등록하면 같은 브라우저의
     index.html 에서 바로 그 학번으로 '첫 로그인 · 비밀번호 설정'이 됩니다.
   - Supabase 모드: 모든 admin_* RPC 는 서버에서 role = 'executive'
     (require_executive) 를 확인합니다. 임원진 초대 코드는 1회용이며
     DB에는 SHA-256 해시만 저장돼요.
   - 익명 게시판 글·댓글에는 작성자 정보가 저장되지 않으며,
     임원진도 작성자를 볼 수 없고 삭제만 할 수 있습니다.
   - v2.3.14 — 버전 동기화(일반 앱 대회·대외활동 '마감 임박순' 정렬 수정) · ?v=2314
   - v2.3.13 — ⏰ 시험·과제 승인 대기(승인/반려 사유) · 개별 임원진 1:1 문의(내 DM) · ?v=2313
   - v2.3.10 — 버전 동기화(일반 앱 오늘의 에리카 학식 접힘 가로 슬라이드 슬림 카드) · ?v=2310
   - v2.3.9 — 버전 동기화(일반 앱 조원 찾기 '팀원 확정' · 채팅 헤더 글 제목 잘림 수정) · ?v=239
   - v2.3.8 — 버전 동기화(일반 앱 학식 잘림 수정 · 로그인 직후 익명 게시판 로드) · ?v=238
   - v2.3.7 — 익명 쪽지(양쪽 익명) · 임원진은 anon_note_keys·kind='anon' 방 조회 불가 ·
     명부 삭제 확인 문구를 실제 동작(계정·세션·1:1 채팅 함께 삭제)과 동기화.
============================================================ */

import { CONFIG } from './config.js?v=2314';
import { seedDemoSandbox, DEMO_SANDBOX_PASSWORD } from './demo-seed.js?v=2314';

const APP_VERSION = '2.3.14';
const DEMO_SANDBOX = !!CONFIG.DEMO_SANDBOX;

/* ============================================================
   1. 정적 메타데이터
============================================================ */

const ADMIN_SEGS = [
  { key: 'overview', label: '요약' },
  { key: 'roster', label: '학회원 명부' },
  { key: 'exec', label: '임원진 코드' },
  { key: 'inquiries', label: '문의함' },
  { key: 'events', label: '공지·행사' },
  { key: 'stamps', label: '스탬프' },
  { key: 'posts', label: '글 관리' },
];

const CLUB_ORDER = ['독서클럽', '스꺼러', '줌공', '번개'];
const CLUB_SPORTS = {
  '독서클럽': ['소설', '에세이', '전공·기술서', '인문·교양'],
  '스꺼러': ['러닝', '헬스', '스포츠', '기타'],
  '줌공': ['줌스터디'],
  '번개': ['밥약', '카공', '노래방', '산책', '기타'],
};
const EVENT_STATUSES = ['예정', '준비중', '진행중', '조정중', '완료'];
const NOTICE_CATS = ['행사', '학술', '모집'];
const DEPTS = ['회장단', '총무부', '기획부', '홍보부', '스꺼러', '일반 회원'];

/* v2.0 — 표시 라벨: '줌공' → '디스코드 공부방' (DB 값 club = '줌공' · sport = '줌스터디' 는 기존 데이터 호환을 위해 유지) */
function clubLabel(k) { return k === '줌공' ? '디스코드 공부방' : k; }
function sportLabel(v) { return v === '줌스터디' ? '공부방' : v; }

const ROLE_FILTERS = [
  { key: 'all', label: '전체' },
  { key: 'reset_requested', label: '비번 분실 요청' },
  { key: 'registered', label: '가입완료' },
  { key: 'unregistered', label: '미가입' },
  { key: 'reset_pending', label: '초기화(재등록 대기)' },
];

const HOUSES = ['ALPHA', 'DELTA', 'SIGMA'];
const HOUSE_META = {
  ALPHA: { color: '#1E4FA3', soft: '#E8EFFF' },
  DELTA: { color: '#165345', soft: '#E2F2EB' },
  SIGMA: { color: '#8E2448', soft: '#F9E7EE' },
};
function houseMeta(h) { return HOUSE_META[h] || { color: '#8B95A1', soft: '#EEF1F8' }; }
function housePill(h) {
  const hm = houseMeta(h);
  return '<span class="house-pill" style="--house:' + hm.color + ';--house-soft:' + hm.soft + '">' + esc(h || '미배정') + '</span>';
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const SESSION_DAYS = 365;

/* ============================================================
   2. 공용 유틸 (app.js 와 동일 규칙)
============================================================ */

function pad2(n) { return (n < 10 ? '0' : '') + n; }

/* ============================================================
   v2.3.1 — 행사 정시 예약 오픈 (KST datetime-local ↔ UTC ISO · 3단 선택 UI)
============================================================ */
function kstInputFromIso(iso) {
  if (!iso) return '';
  const t = new Date(iso).getTime();
  if (!isFinite(t)) return '';
  const k = new Date(t + 9 * 3600 * 1000);
  return k.getUTCFullYear() + '-' + pad2(k.getUTCMonth() + 1) + '-' + pad2(k.getUTCDate()) + 'T' + pad2(k.getUTCHours()) + ':' + pad2(k.getUTCMinutes());
}
function isoFromKstInput(v) {
  const s = String(v || '').trim();
  if (!s) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(s);
  if (!m) return null;
  const iso = m[1] + '-' + m[2] + '-' + m[3] + 'T' + m[4] + ':' + m[5] + ':' + (m[6] || '00') + '+09:00';
  const d = new Date(iso);
  return isFinite(d.getTime()) ? d.toISOString() : null;
}
function fmtKstOpenLabel(iso) {
  const t = new Date(iso).getTime();
  if (!isFinite(t)) return '';
  const k = new Date(t + 9 * 3600 * 1000);
  return (k.getUTCMonth() + 1) + '/' + k.getUTCDate() + ' ' + pad2(k.getUTCHours()) + ':' + pad2(k.getUTCMinutes());
}
function eventJoinModeOf(ev) {
  const m = String((ev && ev.join_mode) || '');
  if (m === 'off' || m === 'now' || m === 'scheduled') return m;
  return (ev && ev.join_enabled) ? 'now' : 'off';
}
function eventJoinBadgeHtml(ev) {
  const m = eventJoinModeOf(ev);
  if (m === 'now') return '<span class="adm-join-badge is-now">🟢 바로 열림</span>';
  if (m === 'scheduled') {
    const openMs = ev.join_open_at ? new Date(ev.join_open_at).getTime() : NaN;
    const passed = isFinite(openMs) && Date.now() >= openMs;
    return '<span class="adm-join-badge is-scheduled">🔒 ' + esc(fmtKstOpenLabel(ev.join_open_at)) + (passed ? ' 오픈됨' : ' 예약 오픈') + '</span>';
  }
  return '<span class="adm-join-badge is-off">비활성</span>';
}
/* 3단 선택 (비활성 / 바로 열기 / 예약 오픈) — prefix 로 공지 작성·행사 수정 폼 모두 사용 */
function joinModeFieldsHtml(prefix, mode, openAtIso, joinUrl) {
  const m = (mode === 'now' || mode === 'scheduled') ? mode : 'off';
  const radio = function (val, label) {
    return '<label class="chip-check join-mode-opt"><input type="radio" name="' + prefix + '_join_mode" value="' + val + '"' + (m === val ? ' checked' : '') + '><span>' + label + '</span></label>';
  };
  return '<div class="join-mode-box" data-join-prefix="' + prefix + '">' +
    '<div class="field" style="margin-top:0"><span>참여하기 버튼 <b>*</b></span>' +
      '<div class="chip-wrap join-mode-chips">' +
        radio('off', '비활성') +
        radio('now', '바로 열기') +
        radio('scheduled', '예약 오픈 (정시 지정)') +
      '</div>' +
    '</div>' +
    '<div class="join-open-wrap" data-join-open="' + prefix + '"' + (m === 'scheduled' ? '' : ' style="display:none"') + '>' +
      '<label class="field"><span>예약 오픈 시각 (한국 시간 KST)</span>' +
        '<input type="datetime-local" name="' + prefix + '_join_open_at" step="60" value="' + esc(kstInputFromIso(openAtIso)) + '">' +
      '</label>' +
      '<p class="form-hint">이 시각이 되면 일반 앱의 [참가하기] 버튼이 자동으로 활성화돼요. (서버 시각 기준 · 새로고침 없이 최대 10초 내 반영)</p>' +
    '</div>' +
    '<label class="field"><span>구글폼 참여 링크 (https://...)</span>' +
      '<input type="url" name="' + prefix + '_join_url" maxlength="300" placeholder="https://forms.gle/..." value="' + esc(joinUrl || '') + '">' +
    '</label>' +
    '<p class="form-hint">🔒 링크는 서버 비공개 테이블에 보관돼요. 로그인한 학회원이 오픈 시각 이후 [참가하기]를 눌러야만 열려요. (F12·새치기 방지)</p>' +
  '</div>';
}

function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
    if (c === '&') return '&amp;';
    if (c === '<') return '&lt;';
    if (c === '>') return '&gt;';
    if (c === '"') return '&quot;';
    return '&#39;';
  });
}

function str(v) { return String(v == null ? '' : v).trim(); }
function toInt(v) { const n = parseInt(v, 10); return isNaN(n) ? 0 : n; }

function uid() {
  try {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
  } catch (e) { /* ignore */ }
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

function parseDate(s) {
  const p = String(s).slice(0, 10).split('-');
  return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
}
function toDateInfo(s) {
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(s))) return parseDate(s);
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}
function fmtShortDate(s) {
  const d = toDateInfo(s);
  if (!d) return '';
  return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate());
}
function fmtDateTime(s) {
  const d = new Date(s);
  if (isNaN(d.getTime())) return fmtShortDate(s);
  return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
}
function todayStr() {
  const n = new Date();
  return n.getFullYear() + '-' + pad2(n.getMonth() + 1) + '-' + pad2(n.getDate());
}
function timeAgo(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const diff = Date.now() - d.getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return '방금 전';
  if (m < 60) return m + '분 전';
  const h = Math.floor(m / 60);
  if (h < 24) return h + '시간 전';
  const days = Math.floor(h / 24);
  if (days < 7) return days + '일 전';
  return fmtShortDate(iso);
}
function daysUntil(s) {
  const t = parseDate(s);
  const n = new Date();
  const t0 = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  return Math.round((t.getTime() - t0.getTime()) / 86400000);
}
function ddayLabel(s) {
  const n = daysUntil(s);
  if (n === 0) return 'D-DAY';
  if (n > 0) return 'D-' + n;
  return 'D+' + Math.abs(n);
}

function normalizePhone(v) { return String(v == null ? '' : v).replace(/\D/g, ''); }
function formatPhone(v) {
  const d = normalizePhone(v).slice(0, 11);
  if (d.length < 4) return d;
  if (d.length < 8) return d.slice(0, 3) + '-' + d.slice(3);
  if (d.length === 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
  return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
}
function isValidPhone(v) { return /^01[016789]\d{7,8}$/.test(normalizePhone(v)); }
function maskPhone(v) {
  const d = normalizePhone(v);
  if (d.length < 7) return d;
  return d.slice(0, 3) + '-****-' + d.slice(-4);
}
function normalizeStudentId(v) { return String(v == null ? '' : v).replace(/\D/g, '').slice(0, 12); }
function collapseSpaces(v) { return String(v == null ? '' : v).trim().replace(/\s+/g, ' '); }
function codeHintFor(code) { const c = String(code || '').trim().toUpperCase(); return c.slice(0, 4) + '-····' + c.slice(-4); }

function generateExecCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; /* 0/O/1/I 제외 */
  let raw = '';
  try {
    const arr = new Uint8Array(8);
    window.crypto.getRandomValues(arr);
    for (let i = 0; i < 8; i++) raw += chars[arr[i] % chars.length];
  } catch (e) {
    for (let i = 0; i < 8; i++) raw += chars[Math.floor(Math.random() * chars.length)];
  }
  return 'HDEX-' + raw.slice(0, 4) + '-' + raw.slice(4, 8);
}

/* ---------- SHA-256 (데모 모드 전용 비밀번호 해시 · app.js 와 동일) ---------- */
const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function sha256HexFallback(ascii) {
  function rr(n, x) { return (x >>> n) | (x << (32 - n)); }
  const utf8 = unescape(encodeURIComponent(String(ascii)));
  const bytes = [];
  for (let i = 0; i < utf8.length; i++) bytes.push(utf8.charCodeAt(i));
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  bytes.push(0, 0, 0, 0);
  bytes.push((bitLen >>> 24) & 255, (bitLen >>> 16) & 255, (bitLen >>> 8) & 255, bitLen & 255);
  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Array(64);
  for (let chunk = 0; chunk < bytes.length; chunk += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = (bytes[chunk + i * 4] << 24) | (bytes[chunk + i * 4 + 1] << 16) | (bytes[chunk + i * 4 + 2] << 8) | bytes[chunk + i * 4 + 3];
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rr(7, w[i - 15]) ^ rr(18, w[i - 15]) ^ (w[i - 15] >>> 3);
      const s1 = rr(17, w[i - 2]) ^ rr(19, w[i - 2]) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = rr(6, e) ^ rr(11, e) ^ rr(25, e);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + SHA256_K[i] + w[i]) | 0;
      const S0 = rr(2, a) ^ rr(13, a) ^ rr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0;
      d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0; h5 = (h5 + f) | 0; h6 = (h6 + g) | 0; h7 = (h7 + h) | 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7].map(function (x) {
    return ('00000000' + (x >>> 0).toString(16)).slice(-8);
  }).join('');
}

async function hashPassword(password, salt) {
  const input = String(salt) + ':' + String(password);
  try {
    if (window.crypto && window.crypto.subtle && typeof TextEncoder !== 'undefined') {
      const enc = new TextEncoder().encode(input);
      const buf = await window.crypto.subtle.digest('SHA-256', enc);
      const arr = new Uint8Array(buf);
      let hex = '';
      for (let i = 0; i < arr.length; i++) hex += ('0' + arr[i].toString(16)).slice(-2);
      return 'sha256$' + hex;
    }
  } catch (e) { /* fall through */ }
  return 'sha256f$' + sha256HexFallback(input);
}

async function verifyPassword(password, salt, stored) {
  const s = String(stored || '');
  if (!s) return false;
  if (s.indexOf('sha256f$') === 0) {
    return ('sha256f$' + sha256HexFallback(String(salt) + ':' + String(password))) === s;
  }
  const h = await hashPassword(password, salt);
  if (h === s) return true;
  return ('sha256f$' + sha256HexFallback(String(salt) + ':' + String(password))) === s;
}

function randomHex(bytes) {
  try {
    const arr = new Uint8Array(bytes);
    window.crypto.getRandomValues(arr);
    let out = '';
    for (let i = 0; i < arr.length; i++) out += ('0' + arr[i].toString(16)).slice(-2);
    return out;
  } catch (e) {
    let out = '';
    while (out.length < bytes * 2) out += Math.floor(Math.random() * 16).toString(16);
    return out;
  }
}

/* ============================================================
   3. 로컬 저장 키 (일반 어플 app.js 와 완전히 동일 — 데모 모드 공유)
============================================================ */

const LS_PREFIX = CONFIG.STORAGE_PREFIX || 'hidra_hub_v1';
const LS = {
  posts: LS_PREFIX + '_posts_v1',
  notices: LS_PREFIX + '_notices_v1',
  events: LS_PREFIX + '_events_v1',
  studies: LS_PREFIX + '_studies_v1',
  tasks: LS_PREFIX + '_tasks_v1',
  applications: LS_PREFIX + '_applications_v1',
  rsvps: LS_PREFIX + '_rsvps_v1',
  inquiries: LS_PREFIX + '_inquiries_v1',
  anonPosts: LS_PREFIX + '_anon_posts_v1',
  anonComments: LS_PREFIX + '_anon_comments_v1',
  anonLikes: LS_PREFIX + '_anon_likes_v1',
  hiddenAnon: LS_PREFIX + '_hidden_anon_v1',
  profile: LS_PREFIX + '_profile_v1',
  deviceKey: LS_PREFIX + '_device_key',
  notifSeen: LS_PREFIX + '_notif_seen',
  members: LS_PREFIX + '_members_v1',
  authSessions: LS_PREFIX + '_auth_sessions_v1',
  session: LS_PREFIX + '_session_v1',
  sportMeetups: LS_PREFIX + '_sport_meetups_v1',
  sportNotes: LS_PREFIX + '_sport_notes_v1',
  sportRsvps: LS_PREFIX + '_sport_rsvps_v1',
  stampRequests: LS_PREFIX + '_stamp_requests_v1',
  zoomCheckins: LS_PREFIX + '_zoom_checkins_v1',
  stampCodes: LS_PREFIX + '_stamp_codes_v1',
  stampClaims: LS_PREFIX + '_stamp_claims_v1',
  eventBoardPosts: LS_PREFIX + '_event_board_posts_v1',
  eventBoardContacts: LS_PREFIX + '_event_board_contacts_v1',
  notifications: LS_PREFIX + '_notifications_v1',
  settings: LS_PREFIX + '_settings_v1',
  roster: LS_PREFIX + '_roster_v1',
  execCodes: LS_PREFIX + '_exec_invite_codes_v1',
  chatRooms: LS_PREFIX + '_chat_rooms_v1',
  chatRoomMembers: LS_PREFIX + '_chat_room_members_v1',
  chatMessages: LS_PREFIX + '_chat_messages_v1',
  chatReads: LS_PREFIX + '_chat_reads_v1',
  postConfirmed: LS_PREFIX + '_post_confirmed_v1',
  courseDeadlines: LS_PREFIX + '_course_deadlines_v1',
  deadlineVotes: LS_PREFIX + '_course_deadline_votes_v1',
  deadlineAlerts: LS_PREFIX + '_course_deadline_alerts_v1',
  chatRoomHides: LS_PREFIX + '_chat_room_hides_v1',
  myCourses: LS_PREFIX + '_my_courses_v1',
};

/* ---------- 데모 체험용 명부 · 계정 (전부 가상의 예시 데이터 — 실제 인적 정보 아님) ---------- */
const DEMO_SEED_MEMBERS = [
  { id: 'demo-member-0000', student_id: '2025000000', name: '대표(예시)', phone: '01000000000', role: 'executive', is_owner: true, password: 'exec1234', dept: '', house: 'ALPHA' },
  { id: 'demo-member-0001', student_id: '2025000001', name: '김도윤(예시)', phone: '01000000001', role: 'member', password: '123456', dept: '기획부', house: 'DELTA' },
  { id: 'demo-member-0003', student_id: '2025000003', name: '박지훈(예시)', phone: '01000000003', role: 'member', password: '123456', dept: '총무부', house: 'ALPHA' },
  { id: 'demo-member-0004', student_id: '2025000004', name: '최수아(예시)', phone: '01000000004', role: 'member', password: '', reset_required: true, dept: '스꺼러', house: 'SIGMA' },
];

const DEMO_SEED_ROSTER = [
  { id: 'demo-roster-0000', student_id: '2025000000', name: '대표(예시)', phone: '01000000000', memo: '대표(오너) · 예시', house: 'ALPHA', status: 'registered', member_id: 'demo-member-0000', reset_requested: false },
  { id: 'demo-roster-0001', student_id: '2025000001', name: '김도윤(예시)', phone: '01000000001', memo: '27-1 기획부 (예시)', house: 'DELTA', status: 'registered', member_id: 'demo-member-0001', reset_requested: false },
  { id: 'demo-roster-0002', student_id: '2025000002', name: '이서연(예시)', phone: '01000000002', memo: '27-1 홍보부 (예시)', house: 'SIGMA', status: 'unregistered', member_id: null, reset_requested: false },
  { id: 'demo-roster-0003', student_id: '2025000003', name: '박지훈(예시)', phone: '01000000003', memo: '27-1 총무부 (예시)', house: 'ALPHA', status: 'registered', member_id: 'demo-member-0003', reset_requested: true, reset_note: '폰 바꿔서 비번 까먹었어요' },
  { id: 'demo-roster-0004', student_id: '2025000004', name: '최수아(예시)', phone: '01000000004', memo: '27-1 스꺼러 (예시)', house: 'DELTA', status: 'reset_pending', member_id: 'demo-member-0004', reset_requested: false, reset_approved_by: '대표(예시)' },
];

async function seedDemoDirectory() {
  const has = function (k) { try { return localStorage.getItem(k) !== null; } catch (e) { return true; } };
  const write = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } };
  const now = Date.now();
  const iso = function (h) { return new Date(now - h * 3600000).toISOString(); };

  if (!has(LS.members)) {
    const members = [];
    for (let i = 0; i < DEMO_SEED_MEMBERS.length; i++) {
      const s = DEMO_SEED_MEMBERS[i];
      const salt = randomHex(16);
      const pw = s.reset_required ? ('reset-' + randomHex(12)) : s.password;
      members.push({
        id: s.id, phone: s.phone, password_hash: await hashPassword(pw, salt), password_salt: salt,
        name: s.name, student_id: s.student_id, dept: s.dept || '', house: s.house || null, role: s.role || 'member',
        is_owner: !!s.is_owner, show_phone: false, password_reset_required: !!s.reset_required,
        created_at: iso(72 + i), updated_at: iso(72 + i),
      });
    }
    write(LS.members, members);
  }
  if (!has(LS.roster)) {
    write(LS.roster, DEMO_SEED_ROSTER.map(function (r, i) {
      return {
        id: r.id, student_id: r.student_id, name: r.name, phone: r.phone, memo: r.memo || '', house: r.house || null,
        status: r.status, member_id: r.member_id || null,
        registered_at: r.status === 'unregistered' ? null : iso(48 + i),
        reset_requested: !!r.reset_requested,
        reset_requested_at: r.reset_requested ? iso(12) : null,
        reset_note: r.reset_note || null,
        reset_approved_at: r.status === 'reset_pending' ? iso(6) : null,
        reset_approved_by: r.reset_approved_by || null,
        created_by: '데모 시드', created_at: iso(96 + i), updated_at: iso(6 + i),
      };
    }));
  }
  if (!has(LS.execCodes)) {
    const code = String(CONFIG.DEMO_EXEC_INVITE_CODE || 'EXEC-DEMO-1');
    const salt = randomHex(16);
    write(LS.execCodes, [{
      id: 'demo-exec-code-0001', code_hash: await hashPassword(code, salt), code_salt: salt,
      code_hint: codeHintFor(code), label: '데모 체험용 임원진 코드', expires_at: null,
      used_by_member_id: null, used_by_name: '', used_at: null, revoked: false,
      created_by: '데모 시드', created_at: iso(24),
    }]);
  }
}

/* ============================================================
   4. 데이터 스토어 (데모 ↔ Supabase) — 임원진 앱 전용
============================================================ */

class AdminDemoStore {
  constructor() {
    this.mode = 'demo';
  }
  read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }
  write(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* ignore */ }
  }
  async init() {
    await seedDemoDirectory();
    const emptyKeys = [LS.posts, LS.notices, LS.events, LS.studies, LS.tasks, LS.applications, LS.rsvps,
      LS.inquiries, LS.anonPosts, LS.anonComments, LS.anonLikes, LS.sportMeetups, LS.sportNotes, LS.sportRsvps,
      LS.stampRequests, LS.zoomCheckins, LS.stampClaims, LS.anonLikes];
    emptyKeys.forEach(function (k) { if (localStorage.getItem(k) === null) { try { localStorage.setItem(k, '[]'); } catch (e) { /* ignore */ } } });
    if (localStorage.getItem(LS.authSessions) === null) this.write(LS.authSessions, []);
    if (localStorage.getItem(LS.settings) === null) this.write(LS.settings, {});
    if (localStorage.getItem(LS.eventBoardPosts) === null) this.write(LS.eventBoardPosts, []);
    if (localStorage.getItem(LS.eventBoardContacts) === null) this.write(LS.eventBoardContacts, {});
    if (localStorage.getItem(LS.chatRooms) === null) this.write(LS.chatRooms, []);
    if (localStorage.getItem(LS.chatRoomMembers) === null) this.write(LS.chatRoomMembers, []);
    if (localStorage.getItem(LS.chatMessages) === null) this.write(LS.chatMessages, []);
    if (localStorage.getItem(LS.chatReads) === null) this.write(LS.chatReads, []);
    if (localStorage.getItem(LS.postConfirmed) === null) this.write(LS.postConfirmed, []);
    if (localStorage.getItem(LS.stampCodes) === null) {
      this.write(LS.stampCodes, [{
        code: String(CONFIG.DEMO_STAMP_CODE || '2701'),
        event_label: '데모 행사 코드', expires_at: null, is_active: true, created_at: new Date().toISOString(),
      }]);
    }
    /* v2.3.1 — 데모 샌드박스(admin.html?demo=1)일 때만: 데모 계정 3개 + 풍성한 시드 */
    if (DEMO_SANDBOX) {
      try { await seedDemoSandbox({ LS: LS, hashPassword: hashPassword, randomHex: randomHex }); } catch (e) { console.error(e); }
    }
  }

  /* ----- 세션 · 인증 ----- */
  _memberById(id) {
    return this.read(LS.members, []).filter(function (m) { return m.id === id; })[0] || null;
  }
  _publicMember(m) {
    return {
      id: m.id, name: m.name || '', student_id: m.student_id || '', dept: m.dept || '', house: m.house || '',
      role: m.role || 'member', exec_tier: m.exec_tier || 'staff', show_phone: !!m.show_phone, phone: m.phone || '',
      is_owner: !!m.is_owner, created_at: m.created_at || '',
    };
  }
  _execMember(id) {
    const m = this._memberById(id);
    if (!m || m.role !== 'executive') throw new Error('forbidden');
    return m;
  }
  async _newSession(memberId) {
    const token = randomHex(32);
    const sessions = this.read(LS.authSessions, []).filter(function (s) {
      return new Date(s.expires_at).getTime() > Date.now();
    });
    sessions.push({
      token: token, member_id: memberId,
      expires_at: new Date(Date.now() + SESSION_DAYS * 86400000).toISOString(),
      created_at: new Date().toISOString(),
    });
    this.write(LS.authSessions, sessions);
    return token;
  }
  async getSession(token) {
    if (!token) return null;
    const sessions = this.read(LS.authSessions, []);
    const s = sessions.filter(function (x) {
      return x.token === token && new Date(x.expires_at).getTime() > Date.now();
    })[0];
    if (!s) return null;
    s.expires_at = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
    this.write(LS.authSessions, sessions);
    const m = this._memberById(s.member_id);
    return m ? this._publicMember(m) : null;
  }
  async logout(token) {
    const sessions = this.read(LS.authSessions, []).filter(function (x) { return x.token !== token; });
    this.write(LS.authSessions, sessions);
    return true;
  }
  async loginExec(studentId, password) {
    const sid = normalizeStudentId(studentId);
    if (!sid) throw new Error('invalid_credentials');
    const members = this.read(LS.members, []);
    const m = members.filter(function (x) { return String(x.student_id || '') === sid; })[0];
    if (!m) throw new Error('invalid_credentials');
    if (m.password_reset_required) throw new Error('password_reset_required');
    const ok = await verifyPassword(password, m.password_salt, m.password_hash);
    if (!ok) throw new Error('invalid_credentials');
    if (m.role !== 'executive') throw new Error('not_executive');
    const token = await this._newSession(m.id);
    return { token: token, member: this._publicMember(m) };
  }
  async registerExecWithCode(p) {
    const code = String(p.code || '').replace(/\s+/g, '').toUpperCase();
    if (!code) throw new Error('invalid_exec_invite');
    const codes = this.read(LS.execCodes, []);
    let hit = null;
    for (let i = 0; i < codes.length; i++) {
      const c = codes[i];
      if (await verifyPassword(code, c.code_salt, c.code_hash)) { hit = c; break; }
    }
    if (!hit || hit.revoked || hit.used_at || (hit.expires_at && new Date(hit.expires_at).getTime() <= Date.now())) {
      throw new Error('invalid_exec_invite');
    }
    const sid = normalizeStudentId(p.student_id);
    const nm = collapseSpaces(p.name);
    const phone = normalizePhone(p.phone);
    const pw = String(p.password || '');
    if (!/^\d{6,12}$/.test(sid)) throw new Error('invalid_student_id');
    if (nm.length < 1) throw new Error('invalid_name');
    if (!isValidPhone(phone)) throw new Error('invalid_phone');
    if (pw.length < 6) throw new Error('weak_password');
    const members = this.read(LS.members, []);
    let m = members.filter(function (x) { return String(x.student_id || '') === sid; })[0] || null;
    if (!m) {
      const byPhone = members.filter(function (x) { return x.phone === phone; })[0] || null;
      if (byPhone) {
        if ((byPhone.student_id && byPhone.student_id !== sid) || String(byPhone.name || '').trim() !== nm) throw new Error('phone_taken');
        m = byPhone;
      }
    }
    const nowIso = new Date().toISOString();
    if (m) {
      if (members.some(function (x) { return x.phone === phone && x.id !== m.id; })) throw new Error('phone_taken');
      const salt = randomHex(16);
      m.student_id = sid;
      m.name = nm.slice(0, 20);
      m.phone = phone;
      m.password_salt = salt;
      m.password_hash = await hashPassword(pw, salt);
      m.password_reset_required = false;
      m.role = 'executive';
      if (p.dept) m.dept = String(p.dept).trim();
      m.updated_at = nowIso;
    } else {
      const salt = randomHex(16);
      m = {
        id: uid(), phone: phone, password_hash: await hashPassword(pw, salt), password_salt: salt,
        name: nm.slice(0, 20), student_id: sid, dept: String(p.dept || '').trim(), role: 'executive', is_owner: false,
        show_phone: false, password_reset_required: false, created_at: nowIso, updated_at: nowIso,
      };
      members.push(m);
    }
    this.write(LS.members, members);

    const roster = this.read(LS.roster, []);
    const rr = roster.filter(function (x) { return x.student_id === sid; })[0] || null;
    if (rr) {
      if (rr.member_id && rr.member_id !== m.id && rr.status !== 'unregistered') throw new Error('student_id_taken');
      rr.name = nm; rr.phone = phone; rr.status = 'registered'; rr.member_id = m.id;
      rr.registered_at = rr.registered_at || nowIso;
      rr.reset_requested = false; rr.reset_requested_at = null; rr.reset_note = null; rr.updated_at = nowIso;
    } else {
      roster.unshift({
        id: uid(), student_id: sid, name: nm, phone: phone, memo: '임원진', status: 'registered', member_id: m.id,
        registered_at: nowIso, reset_requested: false, reset_requested_at: null, reset_note: null,
        reset_approved_at: null, reset_approved_by: null, created_by: 'exec_invite', created_at: nowIso, updated_at: nowIso,
      });
    }
    this.write(LS.roster, roster);

    codes.forEach(function (c) {
      if (c.id === hit.id) { c.used_by_member_id = m.id; c.used_by_name = m.name; c.used_at = nowIso; }
    });
    this.write(LS.execCodes, codes);

    const token = await this._newSession(m.id);
    return { token: token, member: this._publicMember(m) };
  }

  /* ----- 요약 ----- */
  async overview() {
    const roster = this.read(LS.roster, []);
    const members = this.read(LS.members, []);
    const posts = this.read(LS.posts, []);
    const notices = this.read(LS.notices, []);
    const anonPosts = this.read(LS.anonPosts, []);
    const anonComments = this.read(LS.anonComments, []);
    const meetups = this.read(LS.sportMeetups, []);
    const snotes = this.read(LS.sportNotes, []);
    const inqs = this.read(LS.inquiries, []);
    const sreqs = this.read(LS.stampRequests, []);
    const codes = this.read(LS.execCodes, []);
    const nowMs = Date.now();
    return {
      total_members: members.length,
      executive_count: members.filter(function (m) { return m.role === 'executive'; }).length,
      open_posts: posts.filter(function (p) { return p.status === 'recruiting'; }).length,
      pending_inquiries: inqs.filter(function (i) { return !i.replied_at && i.status !== '답변완료' && i.status !== 'done'; }).length,
      pending_stamp_requests: sreqs.filter(function (r) { return r.status === '확인 대기'; }).length,
      anon_post_count: anonPosts.length,
      roster_total: roster.length,
      roster_registered: roster.filter(function (r) { return r.status === 'registered'; }).length,
      roster_unregistered: roster.filter(function (r) { return r.status === 'unregistered'; }).length,
      roster_reset_pending: roster.filter(function (r) { return r.status === 'reset_pending'; }).length,
      reset_requested_count: roster.filter(function (r) { return r.reset_requested === true && r.status === 'registered'; }).length,
      exec_codes_unused: codes.filter(function (c) { return !c.used_at && !c.revoked && (!c.expires_at || new Date(c.expires_at).getTime() > nowMs); }).length,
      sample_posts: posts.filter(function (p) { return !!p.is_sample; }).length,
      sample_notices: notices.filter(function (n) { return !!n.is_sample; }).length,
      sample_anon_posts: anonPosts.filter(function (p) { return !!p.is_sample; }).length,
      sample_anon_comments: anonComments.filter(function (c) { return !!c.is_sample; }).length,
      sample_sport_meetups: meetups.filter(function (m) { return !!m.is_sample; }).length,
      sample_sport_notes: snotes.filter(function (n) { return !!n.is_sample; }).length,
      sample_event_board_posts: this.read(LS.eventBoardPosts, []).filter(function (p) { return !!p.is_sample; }).length,
    };
  }
  async purgeSamples() {
    const self = this;
    const out = {};
    const keys = [
      ['posts', LS.posts], ['notices', LS.notices], ['anon_posts', LS.anonPosts], ['anon_comments', LS.anonComments],
      ['sport_meetups', LS.sportMeetups], ['sport_notes', LS.sportNotes], ['event_board_posts', LS.eventBoardPosts],
    ];
    let total = 0;
    keys.forEach(function (k) {
      const list = self.read(k[1], []);
      const kept = list.filter(function (x) { return !x.is_sample; });
      out[k[0]] = list.length - kept.length;
      total += out[k[0]];
      self.write(k[1], kept);
    });
    out.total = total;
    return out;
  }

  /* ----- 학회원 명부 ----- */
  async listRoster(filter, search) {
    const f = filter || 'all';
    const q = String(search || '').trim().toLowerCase();
    const qd = q.replace(/\D/g, '');
    const members = this.read(LS.members, []);
    const roster = this.read(LS.roster, []);
    return roster.filter(function (r) {
      if (f === 'reset_requested' && !r.reset_requested) return false;
      if (f === 'registered' && r.status !== 'registered') return false;
      if (f === 'unregistered' && r.status !== 'unregistered') return false;
      if (f === 'reset_pending' && r.status !== 'reset_pending') return false;
      if (!q) return true;
      return String(r.name || '').toLowerCase().indexOf(q) >= 0 || String(r.student_id || '').indexOf(q) >= 0
        || (qd !== '' && String(r.phone || '').indexOf(qd) >= 0) || String(r.memo || '').toLowerCase().indexOf(q) >= 0;
    }).map(function (r) {
      const m = r.member_id ? members.filter(function (x) { return x.id === r.member_id; })[0] : null;
      return Object.assign({}, r, {
        house: r.house || '',
        member_role: m ? (m.role || 'member') : '',
        is_owner: !!(m && m.is_owner),
      });
    }).sort(function (a, b) {
      if (!!a.reset_requested !== !!b.reset_requested) return a.reset_requested ? -1 : 1;
      if ((a.status === 'reset_pending') !== (b.status === 'reset_pending')) return a.status === 'reset_pending' ? -1 : 1;
      return String(b.created_at || '').localeCompare(String(a.created_at || ''));
    });
  }
  async upsertRoster(p) {
    const sid = normalizeStudentId(p.student_id);
    const nm = collapseSpaces(p.name).slice(0, 30);
    const phone = normalizePhone(p.phone);
    const memo = str(p.memo).slice(0, 120);
    const house = str(p.house).toUpperCase();
    if (!/^\d{8,10}$/.test(sid)) throw new Error('invalid_student_id');
    if (nm.length < 1) throw new Error('invalid_name');
    if (!isValidPhone(phone)) throw new Error('invalid_phone');
    if (house && HOUSES.indexOf(house) < 0) throw new Error('invalid_house');
    const vHouse = house || null;
    const roster = this.read(LS.roster, []);
    const nowIso = new Date().toISOString();
    let target = null;
    if (p.roster_id) {
      const r = roster.filter(function (x) { return x.id === p.roster_id; })[0];
      if (!r) throw new Error('not_found');
      if (roster.some(function (x) { return x.student_id === sid && x.id !== p.roster_id; })) throw new Error('student_id_taken');
      r.student_id = sid; r.name = nm; r.phone = phone; r.memo = memo; r.house = vHouse; r.updated_at = nowIso;
      target = r;
    } else {
      const ex = roster.filter(function (x) { return x.student_id === sid; })[0];
      if (ex) {
        ex.name = nm; ex.phone = phone; if (memo) ex.memo = memo; ex.house = vHouse; ex.updated_at = nowIso;
        target = ex;
      } else {
        target = {
          id: uid(), student_id: sid, name: nm, phone: phone, memo: memo, house: vHouse, status: 'unregistered', member_id: null,
          registered_at: null, reset_requested: false, reset_requested_at: null, reset_note: null,
          reset_approved_at: null, reset_approved_by: null, created_by: (state.memberObj && state.memberObj.name) || '운영진',
          created_at: nowIso, updated_at: nowIso,
        };
        roster.unshift(target);
      }
    }
    this.write(LS.roster, roster);
    /* v2.0 — 연결된 회원 계정(members)에도 이름 · 학번 · 전화번호 · HOUSE 자동 동기화 */
    if (target.member_id) {
      const members = this.read(LS.members, []);
      if (members.some(function (m) { return m.id !== target.member_id && String(m.student_id || '') === sid; })) throw new Error('student_id_taken');
      if (members.some(function (m) { return m.id !== target.member_id && m.phone === phone; })) throw new Error('phone_taken');
      members.forEach(function (m) {
        if (m.id === target.member_id) {
          m.name = nm.slice(0, 20); m.student_id = sid; m.phone = phone; m.house = vHouse; m.updated_at = nowIso;
        }
      });
      this.write(LS.members, members);
    }
    return { ok: true, id: target.id, student_id: target.student_id, status: target.status, house: target.house || '' };
  }
  async bulkUpsertRoster(items) {
    const list = Array.isArray(items) ? items : [];
    const roster = this.read(LS.roster, []);
    let added = 0, updated = 0, skipped = 0;
    const errors = [];
    const nowIso = new Date().toISOString();
    list.forEach(function (it, i) {
      const sid = normalizeStudentId(it && it.student_id);
      const nm = collapseSpaces(it && it.name).slice(0, 30);
      const phone = normalizePhone(it && it.phone);
      const memo = str(it && it.memo).slice(0, 120);
      let hb = str(it && it.house).toUpperCase();
      if (hb && HOUSES.indexOf(hb) < 0) hb = '';
      const house = hb || null;
      if (!/^\d{8,10}$/.test(sid) || nm.length < 1 || !isValidPhone(phone)) {
        skipped += 1; errors.push({ line: i + 1, student_id: sid, reason: 'invalid_fields' }); return;
      }
      const ex = roster.filter(function (x) { return x.student_id === sid; })[0];
      if (ex) {
        if (ex.status === 'unregistered') {
          ex.name = nm; ex.phone = phone; if (memo) ex.memo = memo; if (house) ex.house = house; ex.updated_at = nowIso; updated += 1;
        } else {
          skipped += 1; errors.push({ line: i + 1, student_id: sid, reason: 'already_active' });
        }
      } else {
        roster.push({
          id: uid(), student_id: sid, name: nm, phone: phone, memo: memo, house: house, status: 'unregistered', member_id: null,
          registered_at: null, reset_requested: false, reset_requested_at: null, reset_note: null,
          reset_approved_at: null, reset_approved_by: null, created_by: (state.memberObj && state.memberObj.name) || '운영진',
          created_at: nowIso, updated_at: nowIso,
        });
        added += 1;
      }
    });
    this.write(LS.roster, roster);
    return { added: added, updated: updated, skipped: skipped, errors: errors };
  }
  async deleteRoster(id) {
    const roster = this.read(LS.roster, []);
    const r = roster.filter(function (x) { return x.id === id; })[0];
    if (!r) throw new Error('not_found');
    let memberId = null;
    if (r.member_id) {
      const members = this.read(LS.members, []);
      const m = members.filter(function (x) { return x.id === r.member_id; })[0];
      if (m) {
        if (m.is_owner) throw new Error('cannot_delete_owner');
        if (m.role === 'executive' && members.filter(function (x) { return x.role === 'executive'; }).length <= 1) throw new Error('last_executive');
        memberId = m.id;
      }
    }
    this.write(LS.roster, roster.filter(function (x) { return x.id !== id; }));
    /* v2.3.7 — 라이브 DB admin_delete_roster 와 동일: 연결된 members 계정 · 세션 · 1:1 DM(채팅방·메시지·읽음) 캐스케이드 삭제 */
    let deletedMember = false;
    if (memberId) {
      const before = this.read(LS.members, []).length;
      this.write(LS.members, this.read(LS.members, []).filter(function (x) { return !(x && x.id === memberId); }));
      deletedMember = this.read(LS.members, []).length < before;
      this.write(LS.authSessions, this.read(LS.authSessions, []).filter(function (x) { return !(x && x.member_id === memberId); }));
      const goneRooms = {};
      this.read(LS.chatRooms, []).forEach(function (r2) { if (r2 && (r2.member_a_id === memberId || r2.member_b_id === memberId)) goneRooms[r2.id] = true; });
      this.write(LS.chatRooms, this.read(LS.chatRooms, []).filter(function (r2) { return !(r2 && goneRooms[r2.id]); }));
      this.write(LS.chatMessages, this.read(LS.chatMessages, []).filter(function (m2) { return !(m2 && (goneRooms[m2.room_id] || m2.sender_id === memberId)); }));
      this.write(LS.chatReads, this.read(LS.chatReads, []).filter(function (x) { return !(x && (goneRooms[x.room_id] || x.member_id === memberId)); }));
      this.write(LS.chatRoomMembers, this.read(LS.chatRoomMembers, []).filter(function (x) { return !(x && (goneRooms[x.room_id] || x.member_id === memberId)); }));
      this.write(LS.notifications, this.read(LS.notifications, []).filter(function (n) { return !(n && n.recipient_member_id === memberId); }));
      this.write(LS.inquiries, this.read(LS.inquiries, []).map(function (i) { return (i && i.sender_member_id === memberId) ? Object.assign({}, i, { sender_member_id: null }) : i; }));
      /* v2.3.9 — 라이브 DB 캐스케이드와 동일: 팀원 확정 행 정리 · 모집 인원 자동 보정 */
      const confAll = this.read(LS.postConfirmed, []);
      const goneConf = confAll.filter(function (c) { return c && c.member_id === memberId; });
      if (goneConf.length) {
        const posts = this.read(LS.posts, []);
        goneConf.forEach(function (c) {
          const p = posts.filter(function (x) { return x && x.id === c.post_id; })[0];
          if (p) {
            p.team_current = Math.max(1, (Number(p.team_current) || 0) - 1);
            if (p.auto_closed && p.team_current < (Number(p.team_target) || 0)) { p.status = 'recruiting'; p.auto_closed = false; }
          }
        });
        this.write(LS.posts, posts);
      }
      this.write(LS.postConfirmed, confAll.filter(function (c) { return c && c.member_id !== memberId; })
        .map(function (c) { return c.confirmed_by === memberId ? Object.assign({}, c, { confirmed_by: null }) : c; }));
    }
    return { ok: true, deleted_member: deletedMember };
  }
  async setMemberStickers(memberId, slots) {
    const clean = (slots || []).map(Number).filter(function (n) { return Number.isInteger(n) && n >= 1 && n <= 10; })
      .filter(function (n, i, a) { return a.indexOf(n) === i; }).sort(function (a, b) { return a - b; });
    const members = this.read(LS.members, []);
    members.forEach(function (m) { if (m.id === memberId) m.sticker_slots = clean; });
    this.write(LS.members, members);
    return clean;
  }
  async resetMemberPassword(id) {
    const roster = this.read(LS.roster, []);
    const r = roster.filter(function (x) { return x.id === id; })[0];
    if (!r) throw new Error('not_found');
    if (r.status === 'unregistered') throw new Error('not_registered');
    const nowIso = new Date().toISOString();
    const by = (state.memberObj && state.memberObj.name) || '운영진';
    if (r.member_id) {
      const members = this.read(LS.members, []);
      const m = members.filter(function (x) { return x.id === r.member_id; })[0];
      if (m) {
        const salt = randomHex(16);
        m.password_salt = salt;
        m.password_hash = await hashPassword('reset-' + randomHex(16), salt);
        m.password_reset_required = true;
        m.updated_at = nowIso;
        this.write(LS.members, members);
      }
      const sessions = this.read(LS.authSessions, []).filter(function (s) { return s.member_id !== r.member_id; });
      this.write(LS.authSessions, sessions);
    }
    r.status = 'reset_pending';
    r.reset_requested = false;
    r.reset_requested_at = null;
    r.reset_note = null;
    r.reset_approved_at = nowIso;
    r.reset_approved_by = by;
    r.updated_at = nowIso;
    this.write(LS.roster, roster);
    return { ok: true, student_id: r.student_id, reset_approved_by: by };
  }

  /* ----- 임원진 초대 코드 ----- */
  async listExecCodes() {
    const codes = this.read(LS.execCodes, []);
    return codes.map(function (c) {
      return {
        id: c.id, code_hint: c.code_hint, label: c.label || '', expires_at: c.expires_at || null,
        used_by_name: c.used_by_name || '', used_at: c.used_at || null, revoked: !!c.revoked,
        created_by: c.created_by || '', created_at: c.created_at || '',
      };
    }).sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
  }
  async createExecCode(label, validDays) {
    const code = generateExecCode();
    const salt = randomHex(16);
    const days = toInt(validDays);
    const nowIso = new Date().toISOString();
    const expires = days > 0 ? new Date(Date.now() + days * 86400000).toISOString() : null;
    const row = {
      id: uid(), code_hash: await hashPassword(code, salt), code_salt: salt, code_hint: codeHintFor(code),
      label: str(label).slice(0, 60), expires_at: expires, used_by_member_id: null, used_by_name: '', used_at: null,
      revoked: false, created_by: (state.memberObj && state.memberObj.name) || '운영진', created_at: nowIso,
    };
    const codes = this.read(LS.execCodes, []);
    codes.unshift(row);
    this.write(LS.execCodes, codes);
    return { id: row.id, code: code, code_hint: row.code_hint, label: row.label, expires_at: expires };
  }
  async revokeExecCode(id) {
    const codes = this.read(LS.execCodes, []);
    const c = codes.filter(function (x) { return x.id === id; })[0];
    if (!c) throw new Error('not_found');
    if (c.used_at) throw new Error('already_used');
    c.revoked = true;
    this.write(LS.execCodes, codes);
    return { ok: true };
  }

  /* ----- 회원 · 임원진 목록 ----- */
  async listMembers() {
    const members = this.read(LS.members, []);
    return members.map(function (m) {
      return {
        id: m.id, name: m.name || '', student_id: m.student_id || '', dept: m.dept || '',
        phone_masked: maskPhone(m.phone || ''), role: m.role || 'member', show_phone: !!m.show_phone,
        is_owner: !!m.is_owner, created_at: m.created_at || '',
      };
    }).sort(function (a, b) {
      if ((a.role === 'executive') !== (b.role === 'executive')) return a.role === 'executive' ? -1 : 1;
      if (a.is_owner !== b.is_owner) return a.is_owner ? -1 : 1;
      return String(b.created_at || '').localeCompare(String(a.created_at || ''));
    });
  }
  async setExecTier(memberId, tier) {
    const list = this.read(LS.members, []);
    list.forEach(function (m) { if (m.id === memberId) m.exec_tier = tier; });
    this.write(LS.members, list);
    return { ok: true, exec_tier: tier };
  }
  async setMemberRole(memberId, role) {
    if (role !== 'member' && role !== 'executive') throw new Error('invalid_role');
    const members = this.read(LS.members, []);
    const target = members.filter(function (m) { return m.id === memberId; })[0];
    if (!target) throw new Error('not_found');
    if (target.role === 'executive' && role === 'member') {
      if (target.is_owner) throw new Error('cannot_demote_owner');
      const execCount = members.filter(function (m) { return m.role === 'executive'; }).length;
      if (execCount <= 1) throw new Error('last_executive');
    }
    target.role = role;
    target.updated_at = new Date().toISOString();
    this.write(LS.members, members);
    return this._publicMember(target);
  }

  /* ----- 문의함 ----- */
  async listAllInquiries() {
    return this.read(LS.inquiries, []).slice().sort(function (a, b) {
      return String(b.created_at || '').localeCompare(String(a.created_at || ''));
    });
  }
  async replyInquiry(id, reply) {
    const text = str(reply);
    if (text.length < 1) throw new Error('invalid_reply');
    const list = this.read(LS.inquiries, []);
    let found = null;
    list.forEach(function (i) {
      if (i.id === id) {
        i.reply = text.slice(0, 2000);
        i.replied_at = new Date().toISOString();
        i.replied_by = (state.memberObj && state.memberObj.name) || '운영진';
        i.status = '답변완료';
        found = i;
      }
    });
    if (!found) throw new Error('not_found');
    this.write(LS.inquiries, list);
    return found;
  }

  /* ----- 공지 · 행사 ----- */
  async createNoticeAdmin(p) {
    const notices = this.read(LS.notices, []);
    const notice = {
      id: uid(), category: p.category, title: p.title, body: p.body,
      author: p.author || (state.memberObj && state.memberObj.name) || '운영진',
      pinned: !!p.pinned, is_sample: false, event_id: p.event_id || null,
      created_at: new Date().toISOString(),
    };
    notices.unshift(notice);
    this.write(LS.notices, notices);
    return notice;
  }
  async setNoticePinned(id, pinned) {
    const list = this.read(LS.notices, []);
    let found = null;
    list.forEach(function (n) { if (n.id === id) { n.pinned = !!pinned; found = n; } });
    if (!found) throw new Error('not_found');
    this.write(LS.notices, list);
    return found;
  }
  async deleteNoticeAdmin(id) {
    this.write(LS.notices, this.read(LS.notices, []).filter(function (n) { return n.id !== id; }));
    return true;
  }
  async createEventAdmin(data) {
    const list = this.read(LS.events, []);
    const jm = ['off', 'now', 'scheduled'].indexOf(data.join_mode) >= 0 ? data.join_mode : (data.join_enabled ? 'now' : 'off');
    const item = {
      id: uid(), title: data.title, category: data.category || '행사', status: data.status || '예정',
      status_note: data.status_note || null, starts_on: data.starts_on || null,
      date_label: data.date_label || (data.starts_on ? data.starts_on.replace(/-/g, '.') : '날짜 미정'),
      date_precision: data.starts_on ? 'day' : 'month',
      event_time: data.event_time || null, location: data.location || null,
      description: data.description || null,
      join_enabled: jm === 'now', join_url: data.join_url || '',
      join_mode: jm, join_open_at: jm === 'scheduled' ? (data.join_open_at || null) : null,
      sort_order: list.length + 1,
    };
    list.push(item);
    this.write(LS.events, list);
    return item;
  }
  async updateEvent(id, data) {
    const list = this.read(LS.events, []);
    let found = null;
    list.forEach(function (e) {
      if (e.id !== id) return;
      if (data.title) e.title = data.title;
      if (data.category) e.category = data.category;
      if (data.status) e.status = data.status;
      e.status_note = data.status_note ? data.status_note : null;
      e.starts_on = data.starts_on || null;
      e.date_label = data.date_label ? data.date_label : (data.starts_on ? data.starts_on.replace(/-/g, '.') : e.date_label);
      e.date_precision = data.starts_on ? 'day' : 'month';
      e.event_time = data.event_time ? data.event_time : null;
      e.location = data.location ? data.location : null;
      e.description = data.description ? data.description : null;
      const jm = ['off', 'now', 'scheduled'].indexOf(data.join_mode) >= 0 ? data.join_mode : (data.join_enabled ? 'now' : 'off');
      e.join_enabled = jm === 'now';
      e.join_mode = jm;
      e.join_open_at = jm === 'scheduled' ? (data.join_open_at || null) : null;
      if (data.join_url != null) e.join_url = data.join_url || '';
      found = e;
    });
    if (!found) throw new Error('not_found');
    this.write(LS.events, list);
    return found;
  }
  async getEventJoinUrl(eventId) {
    const ev = this.read(LS.events, []).filter(function (e) { return e.id === eventId; })[0];
    if (!ev) throw new Error('not_found');
    return {
      ok: true, event_id: eventId,
      join_mode: ev.join_mode || (ev.join_enabled ? 'now' : 'off'),
      join_open_at: ev.join_open_at || null,
      join_url: ev.join_url || '',
    };
  }
  async deleteEventAdmin(id) {
    this.write(LS.events, this.read(LS.events, []).filter(function (e) { return e.id !== id; }));
    return { ok: true };
  }
  async addEventTask(eventId, title) {
    const tasks = this.read(LS.tasks, []);
    let maxSort = 0;
    tasks.forEach(function (t) { if (t.event_id === eventId && (t.sort_order || 0) > maxSort) maxSort = t.sort_order || 0; });
    const task = { id: uid(), event_id: eventId, title: title, done: false, sort_order: maxSort + 1, created_at: new Date().toISOString() };
    tasks.push(task);
    this.write(LS.tasks, tasks);
    return task;
  }
  async setAdminEventTaskDone(taskId, done) {
    const tasks = this.read(LS.tasks, []);
    let found = null;
    tasks.forEach(function (t) { if (t.id === taskId) { t.done = !!done; found = t; } });
    if (!found) throw new Error('not_found');
    this.write(LS.tasks, tasks);
    return found;
  }
  async deleteAdminEventTask(taskId) {
    this.write(LS.tasks, this.read(LS.tasks, []).filter(function (t) { return t.id !== taskId; }));
    return true;
  }

  /* ----- 독서클럽 · 모임 공지/모임 (v2.0) ----- */
  async createSportNote(p) {
    const list = this.read(LS.sportNotes, []);
    const item = {
      id: uid(), club: p.club || '독서클럽', kind: p.kind || '공지', title: p.title, body: p.body,
      is_sample: false, created_at: new Date().toISOString(),
    };
    list.unshift(item);
    this.write(LS.sportNotes, list);
    return item;
  }
  async updateSportNote(id, p) {
    const list = this.read(LS.sportNotes, []);
    let found = null;
    list.forEach(function (n) {
      if (n.id !== id) return;
      n.club = p.club || n.club; n.kind = p.kind || n.kind; n.title = p.title; n.body = p.body;
      found = n;
    });
    if (!found) throw new Error('not_found');
    this.write(LS.sportNotes, list);
    return found;
  }
  async deleteSportNote(id) {
    this.write(LS.sportNotes, this.read(LS.sportNotes, []).filter(function (n) { return n.id !== id; }));
    return true;
  }
  async createSportMeetupAdmin(p) {
    const list = this.read(LS.sportMeetups, []);
    const item = {
      id: uid(), club: p.club || '독서클럽', sport: p.sport, title: p.title,
      meet_date: p.meet_date, meet_time: p.meet_time || '', place: p.place, capacity: toInt(p.capacity) || 6,
      joined_base: 0, description: p.description || '', zoom_link: p.zoom_link || '', is_sample: false,
      creator_name: (state.memberObj && state.memberObj.name) || '운영진',
      creator_year: state.memberObj ? (String(state.memberObj.student_id || '').replace(/\D/g, '').slice(2, 4) ? (String(state.memberObj.student_id || '').replace(/\D/g, '').slice(2, 4) + '학번') : '') : '',
      creator_member_id: (state.memberObj && state.memberObj.id) || null,
      created_at: new Date().toISOString(),
    };
    list.unshift(item);
    this.write(LS.sportMeetups, list);
    return item;
  }
  async updateSportMeetup(id, p) {
    const list = this.read(LS.sportMeetups, []);
    let found = null;
    list.forEach(function (m) {
      if (m.id !== id) return;
      m.club = p.club || m.club; m.sport = p.sport; m.title = p.title; m.meet_date = p.meet_date;
      m.meet_time = p.meet_time || ''; m.place = p.place; m.capacity = toInt(p.capacity) || 6;
      m.description = p.description || ''; m.zoom_link = p.zoom_link || '';
      found = m;
    });
    if (!found) throw new Error('not_found');
    this.write(LS.sportMeetups, list);
    return found;
  }

  /* ----- 스탬프 ----- */
  async listStampCodes() {
    return this.read(LS.stampCodes, []).slice().sort(function (a, b) {
      return String(b.created_at || '').localeCompare(String(a.created_at || ''));
    });
  }
  async createStampCode(code, label, expiresAt) {
    const c = String(code || '').trim();
    if (!/^[0-9]{4}$/.test(c)) throw new Error('invalid_code');
    const list = this.read(LS.stampCodes, []);
    let found = null;
    list.forEach(function (x) {
      if (x.code === c) {
        x.event_label = label ? String(label).trim().slice(0, 80) : null;
        x.expires_at = expiresAt || null;
        x.is_active = true;
        found = x;
      }
    });
    if (!found) {
      found = {
        code: c, event_label: label ? String(label).trim().slice(0, 80) : null,
        expires_at: expiresAt || null, is_active: true, created_at: new Date().toISOString(),
      };
      list.unshift(found);
    }
    this.write(LS.stampCodes, list);
    return found;
  }
  async setStampCodeActive(code, active) {
    const list = this.read(LS.stampCodes, []);
    let found = null;
    list.forEach(function (x) { if (x.code === code) { x.is_active = !!active; found = x; } });
    if (!found) throw new Error('not_found');
    this.write(LS.stampCodes, list);
    return found;
  }
  async deleteStampCode(code) {
    this.write(LS.stampCodes, this.read(LS.stampCodes, []).filter(function (x) { return x.code !== code; }));
    this.write(LS.stampClaims, this.read(LS.stampClaims, []).filter(function (x) { return x.code !== code; }));
    return true;
  }
  async listAllStampRequests() {
    return this.read(LS.stampRequests, []).map(function (r) {
      const c = Object.assign({}, r);
      delete c.photo;
      c.has_photo = !!r.has_photo;
      c.member_name = r.member_name || '';
      c.student_id = r.student_id || '';
      c.event_label = r.event_label || null;
      c.reviewed_at = r.reviewed_at || null;
      c.reviewed_by = r.reviewed_by || null;
      return c;
    }).sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
  }
  async reviewStampRequest(id, decision, eventLabel) {
    const list = this.read(LS.stampRequests, []);
    const req = list.filter(function (r) { return r.id === id; })[0];
    if (!req) throw new Error('not_found');
    const dec = String(decision || '').trim().toLowerCase();
    if (dec === '확정' || dec === 'approve' || dec === 'approved') {
      const label = String(eventLabel || req.note || '스티커 인증').trim().slice(0, 80) || '스티커 인증';
      const codes = this.read(LS.stampCodes, []);
      let hit = codes.filter(function (x) { return x.event_label === label; })[0] || null;
      if (!hit) {
        hit = {
          code: 'S' + String(req.id || '').replace(/[^a-zA-Z0-9]/g, '').slice(-7).toUpperCase(),
          event_label: label, expires_at: null, is_active: true, created_at: new Date().toISOString(),
        };
        codes.unshift(hit);
        this.write(LS.stampCodes, codes);
      }
      const claims = this.read(LS.stampClaims, []);
      const claimed = claims.some(function (cl) {
        if (cl.member_id !== req.member_id) return false;
        if (cl.code === hit.code) return true;
        const sc = codes.filter(function (x) { return x.code === cl.code; })[0];
        return !!(sc && sc.event_label === label);
      });
      if (!claimed && req.member_id) {
        claims.push({ member_id: req.member_id, code: hit.code, created_at: new Date().toISOString() });
        this.write(LS.stampClaims, claims);
      }
      req.status = '확정';
      req.event_label = label;
      req.reviewed_at = new Date().toISOString();
      req.reviewed_by = (state.memberObj && state.memberObj.name) || '운영진';
    } else if (dec === '반려' || dec === 'reject' || dec === 'rejected') {
      req.status = '반려';
      req.reviewed_at = new Date().toISOString();
      req.reviewed_by = (state.memberObj && state.memberObj.name) || '운영진';
    } else {
      throw new Error('invalid_decision');
    }
    this.write(LS.stampRequests, list);
    const out = Object.assign({}, req);
    delete out.photo;
    return out;
  }

  /* ----- 글 관리 ----- */
  async listAnonCommentsAdmin(postId) {
    return this.read(LS.anonComments, []).filter(function (c) { return c.post_id === postId; })
      .slice().sort(function (a, b) { return String(a.created_at || '').localeCompare(String(b.created_at || '')); });
  }
  async deletePostAdmin(id) {
    this.write(LS.posts, this.read(LS.posts, []).filter(function (p) { return p.id !== id; }));
    this.write(LS.applications, this.read(LS.applications, []).filter(function (a) { return a.post_id !== id; }));
    if (LS.notifications) this.write(LS.notifications, this.read(LS.notifications, []).filter(function (n) { return n.related_post_id !== id; }));
    return true;
  }
  async deleteAnonPost(id) {
    this.write(LS.anonPosts, this.read(LS.anonPosts, []).filter(function (p) { return p.id !== id; }));
    this.write(LS.anonComments, this.read(LS.anonComments, []).filter(function (c) { return c.post_id !== id; }));
    this.write(LS.anonLikes, this.read(LS.anonLikes, []).filter(function (x) { return x !== id; }));
    return true;
  }
  async deleteAnonComment(id) {
    const comments = this.read(LS.anonComments, []);
    const target = comments.filter(function (c) { return c.id === id; })[0];
    if (!target) return false;
    this.write(LS.anonComments, comments.filter(function (c) { return c.id !== id; }));
    const posts = this.read(LS.anonPosts, []);
    posts.forEach(function (p) { if (p.id === target.post_id) p.comment_count = Math.max(0, (Number(p.comment_count) || 0) - 1); });
    this.write(LS.anonPosts, posts);
    return true;
  }
  async deleteSportMeetup(id) {
    this.write(LS.sportMeetups, this.read(LS.sportMeetups, []).filter(function (m) { return m.id !== id; }));
    this.write(LS.sportRsvps, this.read(LS.sportRsvps, []).filter(function (r) { return r.meetup_id !== id; }));
    return true;
  }

  /* ----- 이벤트 게시판 (v2.0 — 임원진은 삭제만) ----- */
  async listEventBoardPosts() {
    return this.read(LS.eventBoardPosts, []).slice().sort(function (a, b) {
      return String(b.created_at || '').localeCompare(String(a.created_at || ''));
    });
  }
  async deleteEventBoardPostAdmin(id) {
    this.write(LS.eventBoardPosts, this.read(LS.eventBoardPosts, []).filter(function (p) { return p.id !== id; }));
    const contacts = this.read(LS.eventBoardContacts, {});
    if (contacts && typeof contacts === 'object') { delete contacts[id]; this.write(LS.eventBoardContacts, contacts); }
    return true;
  }

  /* ----- 읽기 (공개 테이블) ----- */
  async listPosts() { return this.read(LS.posts, []); }
  async listNotices() { return this.read(LS.notices, []); }
  async listEvents() { return this.read(LS.events, []); }
  async listStudies() { return this.read(LS.studies, []); }
  async listEventTasks() { return this.read(LS.tasks, []); }
  async listSportMeetups() { return this.read(LS.sportMeetups, []); }
  async listSportNotes() { return this.read(LS.sportNotes, []); }
  async listAnonPosts() { return this.read(LS.anonPosts, []); }

  /* ----- v2.3.0 1:1 임원진 문의 채팅 (데모 · 일반 어플과 같은 localStorage 키 공유) ----- */
  _chatLabel(id) {
    const m = this._memberById(id);
    if (!m) return '학회원';
    const sid = String(m.student_id || '').replace(/\D/g, '');
    const yr = /^\d{4}/.test(sid) ? (sid.slice(2, 4) + '학번') : '';
    return (yr ? yr + ' ' : '') + (String(m.name || '').trim() || '학회원');
  }
  _chatUnreadForExec(room, execId) {
    const reads = this.read(LS.chatReads, []).filter(function (r) { return r.room_id === room.id && r.member_id === execId; })[0];
    const since = reads ? new Date(reads.last_read_at).getTime() : 0;
    return this.read(LS.chatMessages, []).filter(function (m) {
      return m.room_id === room.id && m.sender_is_exec_desk === false && new Date(m.created_at).getTime() > since;
    }).length;
  }
  _chatTouchRead(roomId, memberId) {
    const reads = this.read(LS.chatReads, []);
    const now = new Date().toISOString();
    const hit = reads.filter(function (r) { return r.room_id === roomId && r.member_id === memberId; })[0];
    if (hit) hit.last_read_at = now; else reads.push({ room_id: roomId, member_id: memberId, last_read_at: now });
    this.write(LS.chatReads, reads);
  }
  async listInquiryChats() {
    const exec = state.memberObj;
    if (!exec) return [];
    const self = this;
    return this.read(LS.chatRooms, []).filter(function (r) { return r.kind === 'exec_inquiry'; })
      .sort(function (a, b) { return String(b.last_message_at).localeCompare(String(a.last_message_at)); })
      .map(function (r) {
        const label = self._chatLabel(r.member_a_id);
        return {
          id: r.id, kind: r.kind, ref_id: r.ref_id || null, ref_title: r.ref_title || '',
          peer_label: label, member_label: label,
          last_message_text: r.last_message_text || '', last_message_at: r.last_message_at, created_at: r.created_at,
          unread_count: self._chatUnreadForExec(r, exec.id),
        };
      });
  }
  async listChatMessages(roomId, after) {
    const exec = state.memberObj;
    if (!exec) throw new Error('invalid_session');
    const room = this.read(LS.chatRooms, []).filter(function (r) { return r.id === roomId; })[0];
    if (!room) throw new Error('not_found');
    if (!(room.kind === 'exec_inquiry' || room.member_a_id === exec.id || room.member_b_id === exec.id)) throw new Error('forbidden');
    this._chatTouchRead(roomId, exec.id);
    const since = after ? new Date(after).getTime() : 0;
    const msgs = this.read(LS.chatMessages, []).filter(function (m) { return m.room_id === roomId && new Date(m.created_at).getTime() > since; })
      .sort(function (a, b) { return String(a.created_at).localeCompare(String(b.created_at)); })
      .slice(-200)
      .map(function (m) {
        return { id: m.id, sender_is_exec_desk: !!m.sender_is_exec_desk, sender_label: m.sender_label || '', body: m.body, created_at: m.created_at, mine: m.sender_id === exec.id };
      });
    const label = this._chatLabel(room.member_a_id);
    return {
      room: {
        id: room.id, kind: room.kind, ref_id: room.ref_id || null, ref_title: room.ref_title || '',
        peer_label: label, member_label: label, last_message_text: room.last_message_text || '',
        last_message_at: room.last_message_at, created_at: room.created_at, unread_count: 0,
      },
      messages: msgs,
      server_now: new Date().toISOString(),
    };
  }
  async sendChatMessage(roomId, body) {
    const exec = state.memberObj;
    if (!exec) throw new Error('invalid_session');
    const rooms = this.read(LS.chatRooms, []);
    const room = rooms.filter(function (r) { return r.id === roomId; })[0];
    if (!room) throw new Error('not_found');
    if (!(room.kind === 'exec_inquiry' || room.member_a_id === exec.id || room.member_b_id === exec.id)) throw new Error('forbidden');
    const text = String(body == null ? '' : body).trim();
    if (text.length < 1) throw new Error('empty_message');
    if (text.length > 1000) throw new Error('message_too_long');
    const desk = room.kind === 'exec_inquiry' && room.member_a_id !== exec.id && room.member_b_id !== exec.id;
    const label = desk ? 'HIDRA 임원진' : this._chatLabel(exec.id);
    const now = new Date().toISOString();
    const msg = { id: uid(), room_id: roomId, sender_id: exec.id, sender_is_exec_desk: desk, sender_label: label, body: text, created_at: now };
    const msgs = this.read(LS.chatMessages, []); msgs.push(msg); this.write(LS.chatMessages, msgs);
    rooms.forEach(function (r) { if (r.id === roomId) { r.last_message_text = text.slice(0, 120); r.last_message_at = now; } });
    this.write(LS.chatRooms, rooms);
    this._chatTouchRead(roomId, exec.id);
    const recipient = desk ? room.member_a_id : (room.member_a_id === exec.id ? room.member_b_id : room.member_a_id);
    if (recipient && recipient !== exec.id) {
      const notifs = this.read(LS.notifications, []);
      notifs.unshift({
        id: uid(), recipient_member_id: recipient, kind: 'chat',
        title: desk ? 'HIDRA 임원진 새 메시지' : '새 1:1 채팅 메시지',
        body: (label + ' · ' + text).slice(0, 300), related_post_id: null, related_app_id: null, is_read: false, created_at: now,
      });
      this.write(LS.notifications, notifs);
    }
    return { id: msg.id, room_id: roomId, sender_is_exec_desk: desk, sender_label: label, body: text, created_at: now, mine: true };
  }

  /* v2.3.13 — 시험·과제 승인제(데모: localStorage) · 내 1:1 DM 목록 */
  _dlAdminItem(r) {
    const self = this;
    const members = this.read(LS.members, []);
    const sub = members.filter(function (m) { return m && m.id === r.created_by; })[0] || null;
    const label = sub ? self._chatLabel(sub.id) : '알 수 없음';
    const alerts = (this.read(LS.deadlineAlerts, []) || []).filter(function (a) { return a && a.deadline_id === r.id; });
    const votes = (this.read(LS.deadlineVotes, []) || []).filter(function (v) { return v && v.deadline_id === r.id; });
    const confirm = votes.filter(function (v) { return v.vote === 'confirm'; }).length;
    const dispute = votes.filter(function (v) { return v.vote === 'dispute'; }).length;
    return Object.assign({}, r, {
      approval_status: r.approval_status || 'approved', reject_reason: r.reject_reason || '',
      submitter_label: r.submitter_label || label,
      alert_count: alerts.length, confirm_count: confirm, dispute_count: dispute,
    });
  }
  async listCourseDeadlinesAdmin(status) {
    const st = status || 'pending';
    const self = this;
    return this.read(LS.courseDeadlines, [])
      .filter(function (r) { return r && (st === 'all' || (r.approval_status || 'approved') === st); })
      .map(function (r) { return self._dlAdminItem(r); });
  }
  async reviewCourseDeadline(id, action, reason) {
    const rows = this.read(LS.courseDeadlines, []);
    const it = rows.filter(function (x) { return x.id === id; })[0];
    if (!it) throw new Error('not_found');
    const nowIso = new Date().toISOString();
    if (action === 'approve') {
      it.approval_status = 'approved'; it.reject_reason = ''; it.reviewed_at = nowIso; it.reviewed_by = (state.memberObj && state.memberObj.id) || null;
    } else if (action === 'reject') {
      const why = String(reason || '').trim();
      if (!why) throw new Error('reason_required');
      it.approval_status = 'rejected'; it.reject_reason = why; it.reviewed_at = nowIso; it.reviewed_by = (state.memberObj && state.memberObj.id) || null;
    } else throw new Error('invalid_action');
    this.write(LS.courseDeadlines, rows);
    /* 제보자에게 앱 알림 (데모) */
    if (it.created_by) {
      const notifs = this.read(LS.notifications, []);
      notifs.unshift({
        id: uid(), recipient_member_id: it.created_by, kind: 'deadline',
        title: action === 'approve' ? '제보한 시험·과제 일정이 승인됐어요' : '제보한 시험·과제 일정이 반려됐어요',
        body: it.course_name + ' · ' + it.title + (action === 'approve' ? ' — 임원진 승인 후 전체 시험·과제 알림판에 올라갔어요.' : ' — 사유: ' + it.reject_reason),
        related_post_id: null, related_app_id: null, is_read: false, created_at: nowIso,
      });
      this.write(LS.notifications, notifs);
    }
    return this._dlAdminItem(it);
  }
  async listMyChatRooms() {
    const me = state.memberObj;
    if (!me) return [];
    const self = this;
    const label = function (mid) { return self._chatLabel(mid); };
    return this.read(LS.chatRooms, [])
      .filter(function (r) { return r && r.kind === 'dm' && (r.member_a_id === me.id || r.member_b_id === me.id); })
      .sort(function (a, b) { return String(b.last_message_at || '').localeCompare(String(a.last_message_at || '')); })
      .map(function (r) {
        const peerId = r.member_a_id === me.id ? r.member_b_id : r.member_a_id;
        return {
          id: r.id, kind: 'dm', ref_title: r.ref_title || '', peer_label: label(peerId), member_label: label(peerId),
          last_message_text: r.last_message_text || '', last_message_at: r.last_message_at, created_at: r.created_at,
          unread_count: self._chatUnreadForExec(r, me.id),
        };
      });
  }

  async reset() {
    await seedDemoDirectory();
    return true;
  }
}

class AdminSupabaseStore {
  constructor(url, key) {
    this.mode = 'supabase';
    this.url = String(url).replace(/\/+$/, '');
    this.key = key;
  }
  headers() {
    return {
      'apikey': this.key,
      'Authorization': 'Bearer ' + this.key,
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };
  }
  async rest(path, options) {
    const opts = options || {};
    const init = { method: opts.method || 'GET', headers: this.headers() };
    if (opts.body !== undefined) init.body = JSON.stringify(opts.body);
    const res = await fetch(this.url + '/rest/v1/' + path, init);
    const text = await res.text();
    let data = null;
    if (text) {
      try { data = JSON.parse(text); } catch (e) { data = text; }
    }
    if (!res.ok) {
      const msg = data && data.message ? data.message : ('HTTP ' + res.status);
      throw new Error(msg);
    }
    return data;
  }
  rpc(fn, args) {
    return this.rest('rpc/' + fn, { method: 'POST', body: args || {} });
  }
  token() { return state.sessionToken || ''; }
  async init() { /* 정적 호스팅 — 별도 초기화 없음 */ }

  async getSession(token) {
    if (!token) return null;
    const r = await this.rpc('get_session_member', { p_token: token });
    return (r && r.id) ? r : null;
  }
  logout(token) {
    return this.rpc('logout_member', { p_token: token });
  }
  loginExec(studentId, password) {
    return this.rpc('login_member_by_student_id', { p_student_id: studentId, p_password: password });
  }
  registerExecWithCode(p) {
    return this.rpc('register_exec_with_code', {
      p_code: p.code, p_student_id: p.student_id, p_name: p.name, p_phone: p.phone,
      p_password: p.password, p_dept: p.dept || null,
    });
  }

  overview() { return this.rpc('admin_overview', { p_token: this.token() }); }
  purgeSamples() { return this.rpc('admin_purge_samples', { p_token: this.token() }); }

  listRoster(filter, search) {
    return this.rpc('admin_list_roster', { p_token: this.token(), p_filter: filter || 'all', p_search: search || null });
  }
  upsertRoster(p) {
    return this.rpc('admin_upsert_roster', {
      p_token: this.token(), p_student_id: p.student_id, p_name: p.name, p_phone: p.phone,
      p_memo: p.memo || null, p_roster_id: p.roster_id || null, p_house: p.house || null,
    });
  }
  bulkUpsertRoster(items) {
    return this.rpc('admin_bulk_upsert_roster', { p_token: this.token(), p_items: items || [] });
  }
  deleteRoster(id) {
    return this.rpc('admin_delete_roster', { p_token: this.token(), p_roster_id: id });
  }
  setMemberStickers(memberId, slots) {
    return this.rpc('admin_set_member_stickers', { p_token: this.token(), p_member_id: memberId, p_slots: slots });
  }
  resetMemberPassword(id) {
    return this.rpc('admin_reset_member_password', { p_token: this.token(), p_roster_id: id });
  }
  listExecCodes() { return this.rpc('admin_list_exec_codes', { p_token: this.token() }); }
  createExecCode(label, validDays) {
    return this.rpc('admin_create_exec_code', { p_token: this.token(), p_label: label || null, p_valid_days: toInt(validDays) });
  }
  revokeExecCode(id) {
    return this.rpc('admin_revoke_exec_code', { p_token: this.token(), p_code_id: id });
  }
  listMembers() { return this.rpc('admin_list_members', { p_token: this.token() }); }
  setExecTier(memberId, tier) {
    return this.rpc('admin_set_exec_tier', { p_token: this.token(), p_member_id: memberId, p_tier: tier });
  }
  setMemberRole(memberId, role) {
    return this.rpc('admin_set_member_role', { p_token: this.token(), p_member_id: memberId, p_role: role });
  }

  listAllInquiries() { return this.rpc('admin_list_inquiries', { p_token: this.token() }); }
  replyInquiry(id, reply) {
    return this.rpc('admin_reply_inquiry', { p_token: this.token(), p_inquiry_id: id, p_reply: reply });
  }

  createNoticeAdmin(p) {
    return this.rpc('admin_create_notice', {
      p_token: this.token(), p_category: p.category, p_title: p.title, p_body: p.body,
      p_pinned: !!p.pinned, p_author: p.author || '', p_event_id: p.event_id || null,
    });
  }
  setNoticePinned(id, pinned) {
    return this.rpc('admin_set_notice_pinned', { p_token: this.token(), p_notice_id: id, p_pinned: !!pinned });
  }
  deleteNoticeAdmin(id) {
    return this.rpc('admin_delete_notice', { p_token: this.token(), p_notice_id: id });
  }
  createEventAdmin(data) {
    const jm = ['off', 'now', 'scheduled'].indexOf(data.join_mode) >= 0 ? data.join_mode : (data.join_enabled ? 'now' : 'off');
    return this.rpc('admin_create_event', {
      p_token: this.token(), p_title: data.title, p_category: data.category || '행사',
      p_status: data.status || '예정', p_status_note: data.status_note || '',
      p_starts_on: data.starts_on || null, p_date_label: data.date_label || '',
      p_event_time: data.event_time || '', p_location: data.location || '',
      p_description: data.description || '',
      p_join_enabled: jm === 'now', p_join_url: data.join_url || '',
      p_join_mode: jm, p_join_open_at: jm === 'scheduled' ? (data.join_open_at || null) : null,
    });
  }
  updateEvent(id, data) {
    const jm = ['off', 'now', 'scheduled'].indexOf(data.join_mode) >= 0 ? data.join_mode : (data.join_enabled ? 'now' : 'off');
    return this.rpc('admin_update_event', {
      p_token: this.token(), p_event_id: id, p_title: data.title || null,
      p_category: data.category || null, p_status: data.status || null,
      p_status_note: data.status_note || '', p_starts_on: data.starts_on || null,
      p_date_label: data.date_label || '', p_event_time: data.event_time || '',
      p_location: data.location || '', p_description: data.description || '',
      p_join_enabled: jm === 'now', p_join_url: data.join_url == null ? null : (data.join_url || ''),
      p_join_mode: jm, p_join_open_at: jm === 'scheduled' ? (data.join_open_at || null) : null,
    });
  }
  getEventJoinUrl(eventId) {
    return this.rpc('admin_get_event_join_url', { p_token: this.token(), p_event_id: eventId });
  }
  deleteEventAdmin(id) {
    return this.rpc('admin_delete_event', { p_token: this.token(), p_event_id: id });
  }
  addEventTask(eventId, title) {
    return this.rpc('admin_create_event_task', { p_token: this.token(), p_event_id: eventId, p_title: title });
  }
  setAdminEventTaskDone(taskId, done) {
    return this.rpc('admin_set_event_task_done', { p_token: this.token(), p_task_id: taskId, p_done: !!done });
  }
  deleteAdminEventTask(taskId) {
    return this.rpc('admin_delete_event_task', { p_token: this.token(), p_task_id: taskId });
  }

  createSportNote(p) {
    return this.rpc('admin_create_sport_note', {
      p_token: this.token(), p_club: p.club, p_kind: p.kind, p_title: p.title, p_body: p.body,
    });
  }
  updateSportNote(id, p) {
    return this.rpc('admin_update_sport_note', {
      p_token: this.token(), p_note_id: id, p_club: p.club, p_kind: p.kind, p_title: p.title, p_body: p.body,
    });
  }
  deleteSportNote(id) {
    return this.rpc('admin_delete_sport_note', { p_token: this.token(), p_note_id: id });
  }
  createSportMeetupAdmin(p) {
    return this.rpc('admin_create_sport_meetup', {
      p_token: this.token(), p_club: p.club, p_sport: p.sport, p_title: p.title, p_meet_date: p.meet_date,
      p_meet_time: p.meet_time || '', p_place: p.place, p_capacity: toInt(p.capacity) || 6,
      p_description: p.description || '', p_zoom_link: p.zoom_link || '',
    });
  }
  updateSportMeetup(id, p) {
    return this.rpc('admin_update_sport_meetup', {
      p_token: this.token(), p_meetup_id: id, p_club: p.club, p_sport: p.sport, p_title: p.title,
      p_meet_date: p.meet_date, p_meet_time: p.meet_time || '', p_place: p.place,
      p_capacity: toInt(p.capacity) || 6, p_description: p.description || '', p_zoom_link: p.zoom_link || '',
    });
  }

  listStampCodes() { return this.rpc('admin_list_stamp_codes', { p_token: this.token() }); }
  createStampCode(code, label, expiresAt) {
    return this.rpc('admin_create_stamp_code', {
      p_token: this.token(), p_code: code, p_event_label: label, p_expires_at: expiresAt || null,
    });
  }
  setStampCodeActive(code, active) {
    return this.rpc('admin_set_stamp_code_active', { p_token: this.token(), p_code: code, p_active: !!active });
  }
  deleteStampCode(code) {
    return this.rpc('admin_delete_stamp_code', { p_token: this.token(), p_code: code });
  }
  listAllStampRequests() { return this.rpc('admin_list_stamp_requests', { p_token: this.token() }); }
  reviewStampRequest(id, decision, eventLabel) {
    return this.rpc('admin_review_stamp_request', {
      p_token: this.token(), p_request_id: id, p_decision: decision, p_event_label: eventLabel || null,
    });
  }

  listAnonCommentsAdmin(postId) {
    return this.rpc('admin_list_anon_comments', { p_token: this.token(), p_post_id: postId });
  }
  deletePostAdmin(id) {
    return this.rpc('admin_delete_post', { p_token: this.token(), p_post_id: id });
  }
  deleteAnonPost(id) {
    return this.rpc('admin_delete_anon_post', { p_token: this.token(), p_post_id: id });
  }
  deleteAnonComment(id) {
    return this.rpc('admin_delete_anon_comment', { p_token: this.token(), p_comment_id: id });
  }
  deleteSportMeetup(id) {
    return this.rpc('admin_delete_sport_meetup', { p_token: this.token(), p_meetup_id: id });
  }
  /* v2.0 이벤트 게시판 — 임원진은 글 삭제만 (연락처는 cascade 삭제) */
  listEventBoardPosts() { return this.rpc('list_event_board_posts', { p_tag: null }); }
  deleteEventBoardPostAdmin(id) {
    return this.rpc('admin_delete_event_board_post', { p_token: this.token(), p_post_id: id });
  }

  /* v2.3.0 1:1 임원진 문의 채팅 — require_executive 확인은 서버(admin_list_inquiry_chats)가 함 */
  listInquiryChats() { return this.rpc('admin_list_inquiry_chats', { p_token: this.token() }); }
  listChatMessages(roomId, after) {
    return this.rpc('list_chat_messages', { p_token: this.token(), p_room_id: roomId, p_after: after || null });
  }
  sendChatMessage(roomId, body) {
    return this.rpc('send_chat_message', { p_token: this.token(), p_room_id: roomId, p_body: body });
  }
  /* v2.3.13 — 시험·과제 승인제(임원진 전용 RPC · 비임원진 403) · 내 1:1 DM 목록 */
  listCourseDeadlinesAdmin(status) {
    return this.rpc('admin_list_course_deadlines', { p_token: this.token(), p_status: status || 'pending' });
  }
  reviewCourseDeadline(id, action, reason) {
    return this.rpc('admin_review_course_deadline', { p_token: this.token(), p_id: id, p_action: action, p_reason: reason || null });
  }
  listMyChatRooms() {
    const t = this.token();
    if (!t) return Promise.resolve([]);
    return this.rpc('list_my_chat_rooms', { p_token: t });
  }

  listPosts() { return this.rest('posts?select=*&order=created_at.desc'); }
  listNotices() { return this.rest('notices?select=*&order=created_at.desc'); }
  listEvents() { return this.rest('events?select=id,title,starts_on,date_precision,date_label,category,status,status_note,description,sort_order,created_at,event_time,location,join_enabled,join_mode,join_open_at&order=sort_order.asc'); }
  listStudies() { return this.rest('studies?select=*&order=sort_order.asc'); }
  listEventTasks() { return this.rest('event_tasks?select=*&order=sort_order.asc'); }
  listSportMeetups() { return this.rest('sport_meetups?select=*&order=created_at.desc'); }
  listSportNotes() { return this.rest('sport_notes?select=*&order=created_at.desc'); }
  listAnonPosts() { return this.rpc('list_anon_posts', { p_token: this.token() }); }

  reset() { return Promise.resolve(); }
}

function createStore() {
  const url = str(CONFIG.SUPABASE_URL);
  const key = str(CONFIG.SUPABASE_ANON_KEY);
  const wantSupa = CONFIG.MODE === 'supabase' || (CONFIG.MODE !== 'demo' && url && key);
  if (wantSupa && url && key) return new AdminSupabaseStore(url, key);
  return new AdminDemoStore();
}

/* ============================================================
   5. 앱 상태
============================================================ */

const state = {
  store: null,
  booted: false,
  sessionToken: '',
  memberObj: null,
  authMode: 'login',      // 'login' | 'code'
  authNotice: '',
  seg: 'overview',
  segLoading: false,
  loadedSeg: '',
  overview: null,
  roster: [],
  rosterFilter: 'all',
  rosterSearch: '',
  bulkOpen: false,
  bulkResult: null,
  members: [],
  execCodes: [],
  issuedCode: null,
  inquiries: [],
  inquiryChats: [],
  /* v2.3.13 — 시험·과제 승인 대기 · 내 1:1 DM 문의 */
  dlPending: [],
  myDmRooms: [],
  dlBusy: false,
  chatRoom: null,
  inqFilter: 'all',
  stampCodes: [],
  stampRequests: [],
  anonComments: {},
  openAnon: '',
  postTab: 'recruit',
  club: '독서클럽',
  data: { posts: [], notices: [], events: [], studies: [], tasks: [], sportMeetups: [], sportNotes: [], anonPosts: [], eventPosts: [] },
};

/* ============================================================
   6. 아이콘 · 공통 UI (시트 · 토스트 · 폼 오류)
============================================================ */

const SVG_OPEN = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
const SVG_CLOSE = '</svg>';
function icon(paths) { return SVG_OPEN + paths + SVG_CLOSE; }

const ICON = {
  close: icon('<path d="M6 6l12 12M18 6L6 18"/>'),
  check: icon('<path d="M5 12.5 10 17.5 19 7.5"/>'),
  shield: icon('<path d="M12 3 4.5 6v5.5c0 4.6 3.2 7.6 7.5 9 4.3-1.4 7.5-4.4 7.5-9V6L12 3Z"/><path d="M9 12.2l2.1 2.1 4-4.2"/>'),
  lock: icon('<rect x="4.5" y="10.5" width="15" height="10" rx="3"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
  info: icon('<circle cx="12" cy="12" r="9"/><path d="M12 10.5v6M12 7.5h.01"/>'),
  mask: icon('<path d="M4 7c2.5-1 5-1.5 8-1.5S17.5 6 20 7v5c0 4-3.5 6.5-8 6.5S4 16 4 11V7Z"/><path d="M8 11.5h2M14 11.5h2"/>'),
  plus: icon('<path d="M12 5v14M5 12h14"/>'),
  user: icon('<circle cx="12" cy="8" r="4"/><path d="M4 21c.5-4 3.6-6.5 8-6.5s7.5 2.5 8 6.5"/>'),
  copy: icon('<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8"/>'),
  alert: icon('<path d="M12 4 3 20h18L12 4Z"/><path d="M12 10v4.5M12 17.2h.01"/>'),
  book: icon('<path d="M4 5.5c2.5-1 5.5-1 8 .5v13c-2.5-1.5-5.5-1.5-8-.5v-13Z"/><path d="M20 5.5c-2.5-1-5.5-1-8 .5v13c2.5-1.5 5.5-1.5 8-.5v-13Z"/>'),
  send: icon('<path d="M21.5 2.5 2.5 10.5l6.8 2.7 2.7 6.8 9.5-17.5Z"/><path d="M9.3 13.2 21.5 2.5"/>'),
};

function openSheet(opts) {
  const root = document.getElementById('sheet-root');
  if (!root) return;
  const eyebrow = opts.eyebrow ? '<p class="sheet-eyebrow">' + esc(opts.eyebrow) + '</p>' : '';
  root.innerHTML = '' +
    '<div class="sheet-backdrop" data-action="close-sheet"></div>' +
    '<section class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(opts.label || opts.title || '창') + '">' +
      '<div class="sheet-grip" aria-hidden="true"></div>' +
      '<header class="sheet-head">' +
        '<div class="sheet-head-text">' + eyebrow + '<h2 class="sheet-title">' + esc(opts.title || '') + '</h2></div>' +
        '<button class="icon-btn" type="button" data-action="close-sheet" aria-label="닫기">' + ICON.close + '</button>' +
      '</header>' +
      '<div class="sheet-body">' + (opts.bodyHtml || '') + '</div>' +
    '</section>';
  root.classList.add('open');
  document.body.classList.add('sheet-open');
  const body = root.querySelector('.sheet-body');
  if (body) body.scrollTop = 0;
  if (opts.after) opts.after(root);
}

function closeSheet() {
  const root = document.getElementById('sheet-root');
  if (!root) return;
  const hadChat = !!state.chatRoom;
  stopChatPoll();
  state.chatRoom = null;
  root.classList.remove('open');
  document.body.classList.remove('sheet-open');
  if (hadChat) reloadAdminInquiryChatsQuietly();
}

function toast(msg, kind) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = 'toast' + (kind === 'error' ? ' toast-error' : (kind === 'success' ? ' toast-success' : ''));
  el.setAttribute('role', 'status');
  el.textContent = String(msg);
  root.appendChild(el);
  const life = kind === 'error' ? 3400 : 2400;
  setTimeout(function () {
    el.classList.add('out');
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 240);
  }, life);
  while (root.children.length > 3) root.removeChild(root.firstChild);
}

function showFormError(form, msg) {
  const box = form.querySelector('[data-error]');
  if (box) {
    box.textContent = msg;
    box.classList.add('show');
    try { box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* ignore */ }
  }
  toast(msg, 'error');
}

function setBusy(btn, busy, text) {
  if (!btn) return;
  btn.disabled = !!busy;
  if (busy && text) {
    btn.dataset.label = btn.textContent;
    btn.textContent = text;
  } else if (!busy && btn.dataset.label) {
    btn.textContent = btn.dataset.label;
  }
}

function friendlyError(err) {
  const m = String((err && err.message) ? err.message : (err || ''));
  const low = m.toLowerCase();
  if (low.indexOf('invalid_credentials') >= 0) return '학번 또는 비밀번호가 올바르지 않아요.';
  if (low.indexOf('not_executive') >= 0) return '임원진 권한이 없는 계정이에요. [임원진 코드로 가입]에서 초대 코드로 임원진 계정을 만들 수 있어요.';
  if (low.indexOf('invalid_session') >= 0) return '로그인이 만료됐어요. 다시 로그인해 주세요.';
  if (low.indexOf('forbidden') >= 0) return '임원진만 사용할 수 있어요.';
  if (low.indexOf('password_reset_required') >= 0) return '비밀번호가 초기화된 계정이에요. 대표 임원진에게 문의해 주세요.';
  if (low.indexOf('invalid_exec_invite') >= 0) return '임원진 코드가 올바르지 않거나 이미 사용·만료·폐기됐어요. 대표 임원진에게 새 코드를 요청해 주세요.';
  if (low.indexOf('not_found') >= 0) return '대상을 찾을 수 없어요. 이미 삭제됐을 수 있어요.';
  if (low.indexOf('invalid_phone') >= 0) return '전화번호를 010-0000-0000 형식으로 입력해 주세요.';
  if (low.indexOf('phone_taken') >= 0) return '이미 다른 계정에서 쓰고 있는 전화번호예요.';
  if (low.indexOf('invalid_house') >= 0) return 'HOUSE는 ALPHA · DELTA · SIGMA 중에서 골라 주세요.';
  if (low.indexOf('invalid_student_id') >= 0) return '학번은 숫자 8~10자리로 입력해 주세요.';
  if (low.indexOf('student_id_taken') >= 0) return '이미 다른 명부/계정에 연결된 학번이에요.';
  if (low.indexOf('invalid_name') >= 0) return '이름을 입력해 주세요.';
  if (low.indexOf('weak_password') >= 0) return '비밀번호는 6자 이상으로 정해 주세요.';
  if (low.indexOf('already_registered') >= 0) return '이미 가입 완료된 학번이에요.';
  if (low.indexOf('not_registered') >= 0) return '아직 가입(비밀번호 설정) 전인 학회원이에요.';
  if (low.indexOf('roster_mismatch') >= 0 || low.indexOf('roster_not_found') >= 0) return '명부 정보(학번·이름·전화번호)와 일치하는 학회원을 찾지 못했어요.';
  if (low.indexOf('last_executive') >= 0) return '마지막 남은 임원진은 회원으로 변경할 수 없어요.';
  if (low.indexOf('cannot_demote_owner') >= 0) return '대표(오너) 임원진은 회원으로 내릴 수 없어요.';
  if (low.indexOf('cannot_delete_owner') >= 0) return '대표(오너) 임원진의 명부는 삭제할 수 없어요.';
  if (low.indexOf('already_used') >= 0) return '이미 사용된 임원진 코드는 폐기할 수 없어요.';
  if (low.indexOf('invalid_role') >= 0) return '변경할 역할이 올바르지 않아요.';
  if (low.indexOf('invalid_reply') >= 0) return '답변 내용을 적어 주세요.';
  if (low.indexOf('empty_message') >= 0) return '메시지를 입력해 주세요.';
  if (low.indexOf('message_too_long') >= 0) return '메시지는 1,000자까지 보낼 수 있어요.';
  if (low.indexOf('invalid_decision') >= 0) return '승인·반려 중 하나를 선택해 주세요.';
  if (low.indexOf('invalid_code') >= 0) return '4자리 숫자 스탬프 코드를 입력해 주세요.';
  if (low.indexOf('invalid_category') >= 0) return '분류를 선택해 주세요.';
  if (low.indexOf('invalid_title') >= 0) return '제목을 2자 이상 적어 주세요.';
  if (low.indexOf('invalid_body') >= 0) return '내용을 5자 이상 적어 주세요.';
  if (low.indexOf('invalid_status') >= 0) return '행사 상태를 선택해 주세요.';
  if (low.indexOf('invalid_join_mode') >= 0) return '참여 버튼 설정을 골라 주세요.';
  if (low.indexOf('invalid_join_url') >= 0) return '구글폼 링크는 https:// 로 시작해야 해요.';
  if (low.indexOf('join_open_at_required') >= 0) return '예약 오픈 시각을 선택해 주세요. (한국 시간 KST)';
  if (low.indexOf('join_url_required') >= 0) return '참여 버튼을 열려면 구글폼 링크를 입력해 주세요.';
  if (low.indexOf('invalid_club') >= 0) return '모임(클럽)을 선택해 주세요.';
  if (low.indexOf('invalid_kind') >= 0) return '공지·기록 중 하나를 선택해 주세요.';
  if (low.indexOf('invalid_date') >= 0) return '날짜를 올바르게 선택해 주세요.';
  if (low.indexOf('invalid_place') >= 0) return '장소를 적어 주세요.';
  if (low.indexOf('invalid_sport') >= 0) return '분류를 선택해 주세요.';
  if (low.indexOf('invalid_items') >= 0) return '붙여넣은 명부 형식을 확인해 주세요.';
  if (low.indexOf('failed to fetch') >= 0 || low.indexOf('networkerror') >= 0) return '네트워크에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.';
  return m || '알 수 없는 오류가 발생했어요.';
}

function openConfirmSheet(opts) {
  const attrs = opts.attrs || {};
  let dataAttrs = '';
  Object.keys(attrs).forEach(function (k) {
    dataAttrs += ' data-' + k + '="' + esc(attrs[k]) + '"';
  });
  const body = '' +
    '<div class="adm-confirm">' +
      '<p class="adm-confirm-msg">' + opts.message + '</p>' +
      '<div class="form-actions">' +
        '<button class="btn ' + (opts.danger ? 'btn-danger-ghost' : 'btn-primary') + ' btn-block" type="button" data-action="' + esc(opts.action) + '"' + dataAttrs + '>' + esc(opts.confirmLabel || '확인') + '</button>' +
        '<button class="btn btn-ghost btn-block" type="button" data-action="close-sheet">취소</button>' +
      '</div>' +
    '</div>';
  openSheet({ eyebrow: opts.eyebrow || 'CONFIRM', title: opts.title || '확인', bodyHtml: body });
}

/* ============================================================
   7. 인증 화면 (임원진 로그인 / 임원진 코드로 가입)
============================================================ */

function viewAuth() {
  const demo = state.store && state.store.mode === 'demo';
  const mode = state.authMode === 'code' ? 'code' : 'login';
  let body = '' +
    '<section class="admin-auth-hero">' +
      '<img src="./assets/emblem-gold.png" alt="" width="72" height="72">' +
      '<p class="admin-auth-kicker">HIDRA EXECUTIVE APP</p>' +
      '<h1>HIDRA 임원진</h1>' +
      '<p>학회원 명부 · 가입 승인 · 비밀번호 초기화 · 임원진 코드 · 공지·행사·스탬프 관리</p>' +
    '</section>';

  if (state.authNotice) body += '<p class="auth-notice">' + esc(state.authNotice) + '</p>';

  if (demo) {
    body += '' +
      '<div class="adm-card admin-demo-banner">' +
        '<p class="adm-note">' + ICON.info + '<span><b>데모 모드 체험 안내</b> — 아래 계정/코드로 바로 눌러 볼 수 있어요. (데모 전용 · 실제 배포 시 사용되지 않음)</span></p>' +
        '<div class="adm-sample-row"><span>대표(오너) 체험 계정</span><b>' + esc(CONFIG.DEMO_EXEC_ID) + ' / ' + esc(CONFIG.DEMO_EXEC_PW) + '</b></div>' +
        '<div class="adm-sample-row"><span>임원진 초대 코드</span><b>' + esc(CONFIG.DEMO_EXEC_INVITE_CODE) + '</b></div>' +
        '<p class="form-hint">체험 계정: <b>대표(예시) · 2025000000 · 대표(오너)</b> — 일반 어플에서 만든 학회원과 같은 브라우저라면 명부·요청이 바로 공유돼요.</p>' +
      '</div>';
  }

  body += '<div class="seg seg-2" role="tablist" aria-label="임원진 앱 인증 방법" style="margin-top:12px">' +
    '<button class="seg-btn' + (mode === 'login' ? ' active' : '') + '" type="button" data-action="exec-auth-tab" data-mode="login">임원진 로그인</button>' +
    '<button class="seg-btn' + (mode === 'code' ? ' active' : '') + '" type="button" data-action="exec-auth-tab" data-mode="code">임원진 코드로 가입</button>' +
  '</div>';

  if (mode === 'login') {
    body += '' +
      '<form data-form="exec-login" autocomplete="off">' +
        '<label class="field"><span>학번 <b>*</b></span>' +
          '<input id="exec-login-id" name="student_id" type="text" inputmode="numeric" maxlength="12" placeholder="예: 2025000000" autocomplete="username" required></label>' +
        '<label class="field"><span>비밀번호 <b>*</b></span>' +
          '<input name="password" type="password" maxlength="72" placeholder="비밀번호" autocomplete="current-password" required></label>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-dark btn-block" type="submit">임원진 로그인</button></div>' +
      '</form>' +
      '<p class="form-hint"><b>비밀번호 분실?</b> 임원진 비밀번호는 <b>대표 임원진</b>에게 문의해 주세요. (일반 학회원의 비밀번호 분실 요청은 [일반 어플 → 비밀번호 분실 요청]으로 이곳 <b>학회원 명부</b>에 표시돼요.)</p>' +
      (demo ? '<button class="btn btn-soft btn-block" type="button" data-action="demo-exec-login" style="margin-top:8px">데모 대표(오너) 계정으로 바로 시작</button>' : '');
  } else {
    body += '' +
      '<form data-form="exec-register" autocomplete="off">' +
        '<p class="form-hint" style="margin-top:0">대표 임원진이 발급한 <b>1회용 임원진 코드</b>를 입력하면 임원진 계정을 만들 수 있어요. 코드는 한 번만 사용할 수 있어요.</p>' +
        '<label class="field"><span>부여받은 임원진 코드 <b>*</b></span>' +
          '<input name="code" maxlength="32" placeholder="예: HDEX-XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label>' +
        '<label class="field"><span>이름 <b>*</b></span><input name="name" maxlength="20" placeholder="이름" autocomplete="name" required></label>' +
        '<label class="field"><span>학번 <b>*</b></span>' +
          '<input id="exec-reg-id" name="student_id" type="text" inputmode="numeric" maxlength="12" placeholder="예: 2025000005" autocomplete="username" required></label>' +
        '<label class="field"><span>전화번호 <b>*</b></span>' +
          '<input id="exec-reg-phone" name="phone" type="tel" inputmode="numeric" maxlength="13" placeholder="010-0000-0000" autocomplete="tel" required></label>' +
        '<label class="field"><span>새 비밀번호 <b>*</b> (6자 이상)</span><input name="password" type="password" minlength="6" maxlength="72" placeholder="6자 이상" autocomplete="new-password" required></label>' +
        '<label class="field"><span>비밀번호 확인 <b>*</b></span><input name="password_confirm" type="password" minlength="6" maxlength="72" placeholder="같은 비밀번호를 한 번 더" autocomplete="new-password" required></label>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-dark btn-block" type="submit">임원진 코드로 가입하기</button></div>' +
      '</form>' +
      (demo
        ? '<p class="hint hint-code" style="margin-top:10px">데모 체험용 임원진 코드: <b>' + esc(CONFIG.DEMO_EXEC_INVITE_CODE) + '</b> (데모 전용 · 한 번 사용하면 사용완료로 바뀌어요)</p>'
        : '<p class="form-hint">코드는 대표 임원진이 [임원진 코드] 탭에서 발급해 전달해요.</p>');
  }

  body += '<p class="hint center" style="margin-top:18px">일반 학회원이신가요? <a class="link" href="./index.html">HIDRA 일반 어플 열기 →</a></p>';

  return '<div class="admin-auth">' + body + '</div>';
}

function applySession(result) {
  if (!result || !result.token || !result.member) throw new Error('invalid_session');
  if (result.member.role !== 'executive') throw new Error('not_executive');
  state.sessionToken = result.token;
  state.memberObj = result.member;
  try { localStorage.setItem(LS.session, result.token); } catch (e) { /* ignore */ }
  state.authNotice = '';
  closeSheet();
  render();
}

async function handleExecLogin(form) {
  const fd = new FormData(form);
  const sid = normalizeStudentId(fd.get('student_id'));
  const password = String(fd.get('password') || '');
  if (!/^\d{6,12}$/.test(sid)) { showFormError(form, '학번을 숫자로 입력해 주세요.'); return; }
  if (password.length < 1) { showFormError(form, '비밀번호를 입력해 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '로그인 중…');
  try {
    const res = await state.store.loginExec(sid, password);
    applySession(res);
    toast('임원진 로그인 완료!', 'success');
  } catch (err) {
    setBusy(btn, false);
    showFormError(form, friendlyError(err));
  }
}

async function handleExecRegister(form) {
  const fd = new FormData(form);
  const code = String(fd.get('code') || '').trim();
  const name = collapseSpaces(fd.get('name'));
  const sid = normalizeStudentId(fd.get('student_id'));
  const phone = normalizePhone(fd.get('phone'));
  const password = String(fd.get('password') || '');
  const confirm2 = String(fd.get('password_confirm') || '');
  if (code.length < 4) { showFormError(form, '부여받은 임원진 코드를 입력해 주세요.'); return; }
  if (name.length < 1) { showFormError(form, '이름을 입력해 주세요.'); return; }
  if (!/^\d{8,10}$/.test(sid)) { showFormError(form, '학번은 숫자 8~10자리로 입력해 주세요.'); return; }
  if (!isValidPhone(phone)) { showFormError(form, '전화번호를 010-0000-0000 형식으로 입력해 주세요.'); return; }
  if (password.length < 6) { showFormError(form, '새 비밀번호는 6자 이상으로 정해 주세요.'); return; }
  if (password !== confirm2) { showFormError(form, '비밀번호와 비밀번호 확인이 서로 달라요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '확인 중…');
  try {
    const res = await state.store.registerExecWithCode({ code: code, student_id: sid, name: name, phone: phone, password: password });
    applySession(res);
    toast('임원진 가입 완료! 환영합니다.', 'success');
  } catch (err) {
    setBusy(btn, false);
    showFormError(form, friendlyError(err));
  }
}

async function demoExecLogin() {
  if (!state.store || state.store.mode !== 'demo') return;
  try {
    const res = await state.store.loginExec(CONFIG.DEMO_EXEC_ID, CONFIG.DEMO_EXEC_PW);
    applySession(res);
    toast('데모 대표(오너) 계정으로 로그인했어요.', 'success');
  } catch (err) {
    toast('데모 로그인에 실패했어요: ' + friendlyError(err), 'error');
  }
}

async function logoutExec() {
  const token = state.sessionToken;
  if (token) { try { await state.store.logout(token); } catch (e) { /* ignore */ } }
  state.sessionToken = '';
  state.memberObj = null;
  state.overview = null;
  state.roster = [];
  state.members = [];
  state.execCodes = [];
  state.inquiries = [];
  state.inquiryChats = [];
  state.stampCodes = [];
  state.stampRequests = [];
  state.issuedCode = null;
  state.loadedSeg = '';
  state.seg = 'overview';
  stopChatPoll();
  stopChatListPoll();
  try { localStorage.removeItem(LS.session); } catch (e) { /* ignore */ }
  state.chatRoom = null;
  closeSheet();
  toast('로그아웃했어요.');
  render();
}

/* ============================================================
   8. 렌더링 — 셸 · 세그먼트
============================================================ */

function render() {
  const view = document.getElementById('admin-view');
  if (!view) return;
  if (!state.memberObj || state.memberObj.role !== 'executive') {
    view.innerHTML = viewAuth();
    updateDemoAdminBar();
    return;
  }
  view.innerHTML = viewShell();
  updateDemoAdminBar();
}

/* ============================================================
   v2.3.1 — 데모 샌드박스 역할 전환 바 (admin.html?demo=1 전용!)
   - CONFIG.DEMO_SANDBOX === true 일 때만 DOM 에 생성됩니다.
   - 일반 admin.html · 실서버(Supabase) 모드에서는 절대 렌더링되지 않음.
============================================================ */
function ensureDemoAdminBar() {
  if (!DEMO_SANDBOX) return;
  document.body.classList.add('demo-sandbox');
  if (document.getElementById('demo-role-bar')) return;
  const bar = document.createElement('div');
  bar.id = 'demo-role-bar';
  bar.className = 'demo-role-bar demo-role-bar-admin';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', '데모 역할 전환 (로그인 없이)');
  bar.innerHTML = '' +
    '<span class="demo-role-tag">DEMO</span>' +
    '<div class="demo-role-btns">' +
      '<button type="button" class="demo-role-btn" data-action="demo-admin-role" data-role="logout">비로그인</button>' +
      '<button type="button" class="demo-role-btn" data-action="demo-admin-role" data-role="exec">임원진</button>' +
      '<button type="button" class="demo-role-btn" data-action="demo-admin-role" data-role="owner">회장단(대표)</button>' +
    '</div>' +
    '<a class="demo-role-link" href="./demo.html?v=2314">일반 앱 ↗</a>';
  document.body.appendChild(bar);
}
function updateDemoAdminBar() {
  if (!DEMO_SANDBOX) return;
  const m = state.memberObj || null;
  const cur = !m ? 'logout' : ((m.is_owner || m.exec_tier === 'president') ? 'owner' : 'exec');
  const btns = document.querySelectorAll('#demo-role-bar .demo-role-btn');
  for (let i = 0; i < btns.length; i++) {
    const on = btns[i].dataset.role === cur;
    btns[i].classList.toggle('active', on);
    btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
  }
}
async function demoAdminSwitch(role) {
  if (!DEMO_SANDBOX) return;
  try {
    stopChatPoll(); stopChatListPoll();
    if (state.sessionToken) { try { await state.store.logout(state.sessionToken); } catch (e) { /* ignore */ } }
    state.sessionToken = '';
    state.memberObj = null;
    try { localStorage.removeItem(LS.session); } catch (e) { /* ignore */ }
    if (role === 'logout') {
      render();
      toast('데모: 비로그인 상태로 전환했어요.');
      return;
    }
    const sid = role === 'owner' ? '2027000002' : '2027000001';
    const res = await state.store.loginExec(sid, DEMO_SANDBOX_PASSWORD);
    state.sessionToken = res.token;
    state.memberObj = res.member;
    try { localStorage.setItem(LS.session, res.token); } catch (e) { /* ignore */ }
    state.segLoading = true;
    render();
    await loadSegment(state.seg || 'overview');
    render();
    toast('데모 역할: ' + (role === 'owner' ? '회장단(대표)' : '임원진') + '(으)로 전환했어요.', 'success');
  } catch (e) {
    render();
    toast('데모 역할 전환에 실패했어요: ' + friendlyError(e), 'error');
  }
}

function elevatedBadges() {
  const m = state.memberObj || {};
  return '<p class="admin-who"><span>' + esc(m.name || '임원진') + ' · ' + esc(m.student_id || '') + '</span>' +
    (m.is_owner ? '<span class="adm-pill exec">대표(오너)</span>' : '<span class="adm-pill exec">임원진</span>') + '</p>';
}

function viewShell() {
  const seg = state.seg || 'overview';
  const head = '' +
    '<header class="page-head">' +
      '<div><p class="eyebrow">EXECUTIVE CONSOLE</p><h1>HIDRA 임원진</h1></div>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-action="exec-logout">로그아웃</button>' +
    '</header>' +
    elevatedBadges();

  const segs = '<div class="admin-segs" role="tablist" aria-label="임원진 앱 메뉴">' +
    ADMIN_SEGS.map(function (s) {
      const on = seg === s.key;
      const pendN = (s.key === 'events' && state.dlPending) ? state.dlPending.length : 0;
      return '<button class="admin-seg' + (on ? ' active' : '') + '" type="button" role="tab" aria-selected="' + on + '" data-action="admin-seg" data-seg="' + s.key + '">' + esc(s.label) +
        (pendN ? ' <i class="admin-seg-badge" aria-label="승인 대기 ' + pendN + '건">' + pendN + '</i>' : '') + '</button>';
    }).join('') + '</div>';

  const hero = '<section class="admin-hero">' +
    '<span class="admin-hero-ic">' + ICON.shield + '</span>' +
    '<div class="admin-hero-body">' +
      '<p class="admin-hero-kicker">EXECUTIVE · ' + esc((state.memberObj && state.memberObj.name) || '임원진') + '</p>' +
      '<h2>임원진 전용 관리</h2>' +
      '<p>학회원 명부·가입 승인·비밀번호 초기화·임원진 코드·공지·행사·독서클럽·스탬프·글을 관리해요. 익명 글·댓글은 작성자 정보 없이 <b>삭제만</b> 할 수 있어요.</p>' +
    '</div>' +
    '<span class="admin-hero-badge">EXEC</span>' +
  '</section>';

  let body = '';
  if (state.segLoading && state.loadedSeg !== seg) {
    body = '<div class="adm-loading">불러오는 중…</div>';
  } else if (seg === 'roster') body = viewRoster();
  else if (seg === 'exec') body = viewExec();
  else if (seg === 'inquiries') body = viewInquiries();
  else if (seg === 'events') body = viewEvents();
  else if (seg === 'stamps') body = viewStamps();
  else if (seg === 'posts') body = viewPosts();
  else body = viewOverview();

  return head + segs + hero + body;
}

async function setSeg(seg) {
  state.seg = seg || 'overview';
  state.segLoading = true;
  stopChatListPoll();
  render();
  await loadSegment(state.seg);
  render();
  if (state.seg === 'inquiries') startChatListPoll();
}

async function refreshAdmin() {
  await loadSegment(state.seg);
  render();
}

async function loadAll() {
  const r = await Promise.all([
    state.store.listPosts(),
    state.store.listNotices(),
    state.store.listEvents(),
    state.store.listStudies(),
    state.store.listEventTasks(),
    state.store.listSportMeetups(),
    state.store.listSportNotes(),
    state.store.listAnonPosts(),
    state.store.listEventBoardPosts(),
  ]);
  state.data.posts = r[0] || [];
  state.data.notices = r[1] || [];
  state.data.events = r[2] || [];
  state.data.studies = r[3] || [];
  state.data.tasks = r[4] || [];
  state.data.sportMeetups = r[5] || [];
  state.data.sportNotes = r[6] || [];
  state.data.anonPosts = r[7] || [];
  state.data.eventPosts = r[8] || [];
}

async function loadSegment(seg) {
  const key = seg || state.seg || 'overview';
  state.segLoading = true;
  try {
    state.overview = await state.store.overview();
    /* v2.3.13 — 시험·과제 승인 대기 건수 (모든 탭 상단 배지 · 공지·행사 탭 목록) */
    try {
      state.dlPending = (typeof state.store.listCourseDeadlinesAdmin === 'function'
        ? ((await state.store.listCourseDeadlinesAdmin('pending')) || []) : []);
    } catch (e) { state.dlPending = state.dlPending || []; }
    if (key === 'roster') {
      state.roster = (await state.store.listRoster('all', null)) || [];
    } else if (key === 'exec') {
      const res = await Promise.all([state.store.listExecCodes(), state.store.listMembers()]);
      state.execCodes = res[0] || [];
      state.members = res[1] || [];
    } else if (key === 'inquiries') {
      const res = await Promise.all([
        state.store.listAllInquiries(),
        (typeof state.store.listInquiryChats === 'function' ? state.store.listInquiryChats() : Promise.resolve([])).catch(function () { return []; }),
      ]);
      state.inquiries = res[0] || [];
      state.inquiryChats = res[1] || [];
      /* v2.3.13 — 개별 임원진 1:1 문의(내 DM) */
      try {
        const mine = (typeof state.store.listMyChatRooms === 'function' ? ((await state.store.listMyChatRooms()) || []) : []);
        state.myDmRooms = mine.filter(function (r) { return r && r.kind === 'dm'; });
      } catch (e) { state.myDmRooms = []; }
    } else if (key === 'events') {
      await loadAll();
    } else if (key === 'stamps') {
      const res = await Promise.all([state.store.listStampCodes(), state.store.listAllStampRequests()]);
      state.stampCodes = res[0] || [];
      state.stampRequests = res[1] || [];
    } else if (key === 'posts') {
      await loadAll();
    }
  } catch (err) {
    toast('데이터를 불러오지 못했어요: ' + friendlyError(err), 'error');
  }
  state.segLoading = false;
  state.loadedSeg = key;
}

/* ============================================================
   9. 요약 (overview)
============================================================ */

function viewOverview() {
  const o = state.overview || {};
  const n = function (k) { return Number(o[k]) || 0; };
  const resetN = n('reset_requested_count');

  const alert = resetN > 0
    ? '<button class="adm-alert" type="button" data-action="go-reset-requests">' +
        '<span class="adm-alert-ic">' + ICON.alert + '</span>' +
        '<span class="adm-alert-body"><strong>비밀번호 분실 요청 ' + resetN + '건</strong>' +
        '<small>학회원이 비밀번호를 잃어버려 초기화를 기다리고 있어요. 눌러서 바로 확인하세요 →</small></span>' +
      '</button>'
    : '';

  const kpis = [
    { label: '명부 등록', value: n('roster_total'), sub: '임원진 ' + n('executive_count') + '명 포함', go: 'roster', filter: 'all' },
    { label: '가입완료', value: n('roster_registered'), sub: '비밀번호 설정 완료', go: 'roster', filter: 'registered' },
    { label: '미가입 / 초기화 대기', value: n('roster_unregistered') + n('roster_reset_pending'), sub: '미가입 ' + n('roster_unregistered') + ' · 초기화 대기 ' + n('roster_reset_pending'), go: 'roster', filter: 'unregistered' },
    { label: '비번 분실 요청', value: resetN, sub: '임원진 확인 대기', go: 'roster', filter: 'reset_requested', hot: resetN > 0 },
    { label: '모집 중 팀', value: n('open_posts'), sub: '조원 찾기', go: 'posts' },
    { label: '미답변 문의', value: n('pending_inquiries'), sub: '문의함', go: 'inquiries', hot: n('pending_inquiries') > 0 },
    { label: '시험·과제 승인 대기', value: (state.dlPending || []).length, sub: '제보 검토 · 공지·행사', go: 'events', hot: (state.dlPending || []).length > 0 },
    { label: '익명 게시글', value: n('anon_post_count'), sub: '작성자 정보 없음', go: 'posts' },
  ];
  const kpiHtml = '<section class="adm-kpi-grid">' + kpis.map(function (k) {
    return '<button class="adm-kpi' + (k.hot ? ' hot' : '') + '" type="button" data-action="overview-go" data-seg="' + k.go + '" data-filter="' + (k.filter || '') + '">' +
      '<span>' + esc(k.label) + '</span><b>' + k.value + '</b><small>' + esc(k.sub) + '</small></button>';
  }).join('') + '</section>';

  const sampleTotal = n('sample_posts') + n('sample_notices') + n('sample_anon_posts') + n('sample_anon_comments') + n('sample_sport_meetups') + n('sample_sport_notes') + n('sample_event_board_posts');
  const sampleRows = [
    ['조원 찾기 글', n('sample_posts')],
    ['공지', n('sample_notices')],
    ['익명 글', n('sample_anon_posts')],
    ['익명 댓글', n('sample_anon_comments')],
    ['모임·번개', n('sample_sport_meetups')],
    ['모임 기록·공지', n('sample_sport_notes')],
    ['이벤트 글', n('sample_event_board_posts')],
  ];
  const sampleCard = '<section class="section">' +
    '<div class="section-head"><h2>[예시] 데이터 정리</h2><span class="section-meta">총 ' + sampleTotal + '건</span></div>' +
    '<div class="adm-card">' +
      '<p class="adm-note">' + ICON.info + '<span><b>is_sample = true</b> 인 예시 글만 골라 지워요. 실제 27-1 <b>행사 일정</b>과 <b>준비 체크리스트</b>, 스터디, <b>학회원 명부</b>는 지우지 않아요.</span></p>' +
      '<div class="adm-sample-grid">' + sampleRows.map(function (r) {
        return '<div class="adm-sample-row"><span>' + esc(r[0]) + '</span><b>' + r[1] + '건</b></div>';
      }).join('') + '</div>' +
      '<button class="btn btn-danger-ghost btn-block" type="button" data-action="purge-samples"' + (sampleTotal ? '' : ' disabled') + '>' + (sampleTotal ? '[예시] 데이터 ' + sampleTotal + '건 한 번에 정리' : '정리할 [예시] 데이터가 없어요') + '</button>' +
    '</div></section>';

  const quickCard = '<section class="section">' +
    '<div class="section-head"><h2>바로가기</h2></div>' +
    '<div class="adm-card adm-quick-grid">' +
      '<button class="btn btn-soft btn-block" type="button" data-action="admin-seg" data-seg="roster">학회원 명부 · 비번 초기화</button>' +
      '<button class="btn btn-soft btn-block" type="button" data-action="admin-seg" data-seg="exec">임원진 코드 발급</button>' +
      '<button class="btn btn-soft btn-block" type="button" data-action="admin-seg" data-seg="events">공지 · 행사 · 독서클럽</button>' +
      '<button class="btn btn-soft btn-block" type="button" data-action="admin-seg" data-seg="stamps">스탬프 코드 · 인증</button>' +
    '</div></section>';

  return alert + kpiHtml + quickCard + sampleCard;
}

/* ============================================================
   10. 학회원 명부 (roster)
============================================================ */

function rosterStatusBadges(r) {
  let out = '';
  if (r.reset_requested) {
    out += '<span class="adm-pill ro-alert"><i class="ro-dot" aria-hidden="true"></i>비번 분실 요청</span>';
  }
  if (r.status === 'unregistered') out += '<span class="adm-pill member">미가입</span>';
  else if (r.status === 'reset_pending') out += '<span class="adm-pill open">초기화됨 · 재등록 대기</span>';
  else out += '<span class="adm-pill done">가입완료</span>';
  if (r.member_role === 'executive') out += '<span class="adm-pill exec">임원진' + (r.is_owner ? ' · 대표(오너)' : '') + '</span>';
  return out;
}

function rosterFiltered() {
  const f = state.rosterFilter || 'all';
  const q = String(state.rosterSearch || '').trim().toLowerCase();
  const qd = q.replace(/\D/g, '');
  return (state.roster || []).filter(function (r) {
    if (f === 'reset_requested' && !r.reset_requested) return false;
    if (f === 'registered' && r.status !== 'registered') return false;
    if (f === 'unregistered' && r.status !== 'unregistered') return false;
    if (f === 'reset_pending' && r.status !== 'reset_pending') return false;
    if (!q) return true;
    return String(r.name || '').toLowerCase().indexOf(q) >= 0
      || String(r.student_id || '').indexOf(q) >= 0
      || (qd !== '' && String(r.phone || '').indexOf(qd) >= 0)
      || String(r.memo || '').toLowerCase().indexOf(q) >= 0;
  }).sort(function (a, b) {
    if (!!a.reset_requested !== !!b.reset_requested) return a.reset_requested ? -1 : 1;
    if ((a.status === 'reset_pending') !== (b.status === 'reset_pending')) return a.status === 'reset_pending' ? -1 : 1;
    return String(b.created_at || '').localeCompare(String(a.created_at || ''));
  });
}

function rosterCounts() {
  const all = state.roster || [];
  return {
    all: all.length,
    reset_requested: all.filter(function (r) { return !!r.reset_requested; }).length,
    registered: all.filter(function (r) { return r.status === 'registered'; }).length,
    unregistered: all.filter(function (r) { return r.status === 'unregistered'; }).length,
    reset_pending: all.filter(function (r) { return r.status === 'reset_pending'; }).length,
  };
}

function rosterCardHtml(r) {
  const pending = !!r.reset_requested;
  const resetTxt = r.reset_approved_at ? ' · 초기화 승인 ' + esc(r.reset_approved_by || '운영진') + ' ' + esc(fmtShortDate(r.reset_approved_at)) : '';
  const regTxt = r.registered_at ? ' · 가입 ' + esc(fmtShortDate(r.registered_at)) : '';
  const resetBtn = (r.status === 'registered' || r.status === 'reset_pending' || pending)
    ? '<button class="btn ' + (pending ? 'btn-primary' : 'btn-soft') + ' btn-sm" type="button" data-action="roster-reset-open" data-id="' + esc(r.id) + '" data-name="' + esc(r.name) + '">비밀번호 초기화</button>'
    : '';
  return '<article class="adm-row ro-item' + (pending ? ' is-pending' : '') + '">' +
    '<div class="adm-row-main">' +
      '<div class="adm-row-title"><strong>' + esc(r.name || '(이름 없음)') + '</strong>' +
        '<span class="chip-ghost">' + esc(r.student_id || '') + '</span>' + housePill(r.house) + rosterStatusBadges(r) + (r.member_id ? '<span class="ro-sticker-pill">스티커 ' + ((Array.isArray(r.sticker_slots) ? r.sticker_slots.length : 0)) + '/10</span>' : '') + '</div>' +
      '<p class="adm-row-sub">' + esc(formatPhone(r.phone || '')) + (r.memo ? ' · ' + esc(r.memo) : '') + '</p>' +
      '<p class="adm-row-sub">명부 등록 ' + esc(fmtShortDate(r.created_at)) + regTxt + resetTxt + '</p>' +
      (pending
        ? '<div class="ro-reset-note"><strong>비밀번호 분실 요청</strong> · ' + esc(fmtDateTime(r.reset_requested_at)) + (r.reset_note ? '<br>“' + esc(r.reset_note) + '”' : '') + '</div>'
        : '') +
    '</div>' +
    '<div class="adm-row-actions">' +
      (r.member_id ? '<button class="btn btn-soft btn-sm" type="button" data-action="roster-sticker-open" data-id="' + esc(r.id) + '">스티커 설정</button>' : '') +
      resetBtn +
      '<button class="btn btn-ghost btn-sm" type="button" data-action="roster-edit-open" data-id="' + esc(r.id) + '">수정</button>' +
      '<button class="btn btn-danger-ghost btn-sm" type="button" data-action="roster-delete-open" data-id="' + esc(r.id) + '" data-name="' + esc(r.name || '') + '">삭제</button>' +
    '</div>' +
  '</article>';
}

function rosterListHtml() {
  const list = rosterFiltered();
  if (!list.length) {
    const f = state.rosterFilter || 'all';
    let msg = '등록된 학회원이 없어요. 위에서 이름 · 학번 · 전화번호를 등록해 보세요.';
    if (f === 'reset_requested') msg = '비밀번호 분실 요청이 없어요.';
    else if (f === 'unregistered') msg = '아직 가입하지 않은 학회원이 없어요.';
    else if (f === 'reset_pending') msg = '초기화 후 재등록을 기다리는 학회원이 없어요.';
    else if (state.rosterSearch) msg = '검색 결과가 없어요.';
    return '<div class="adm-empty">' + esc(msg) + '</div>';
  }
  return list.map(rosterCardHtml).join('');
}

function houseOptionsHtml(selected) {
  const cur = String(selected || '').toUpperCase();
  return '<option value=""' + (!cur ? ' selected' : '') + '>미배정</option>' + HOUSES.map(function (h) {
    return '<option value="' + esc(h) + '"' + (cur === h ? ' selected' : '') + '>' + esc(h) + '</option>';
  }).join('');
}


function openRosterStickerSheet(rosterId) {
  const r = (state.roster || []).filter(function (x) { return x.id === rosterId; })[0];
  if (!r || !r.member_id) { toast('아직 가입하지 않은 학회원이에요. 가입 후 스티커를 줄 수 있어요.', 'info'); return; }
  const cur = Array.isArray(r.sticker_slots) ? r.sticker_slots.map(Number).filter(function (n) { return n >= 1 && n <= 10; }) : [];
  state.stickerDraft = { rosterId: r.id, memberId: r.member_id, name: r.name || '', studentId: r.student_id || '', slots: cur.slice() };
  renderRosterStickerSheet();
}

function renderRosterStickerSheet() {
  const d = state.stickerDraft;
  if (!d) return;
  const grid = [1,2,3,4,5,6,7,8,9,10].map(function (n) {
    const on = d.slots.indexOf(n) >= 0;
    const isGift = (n === 4 || n === 7);
    const isFinal = (n === 10);
    const cls = 'sticker-edit-btn' + (isGift ? ' is-gift' : '') + (isFinal ? ' is-final' : '') + (on ? ' is-on' : '');
    const sub = isGift ? '<small>상품</small>' : (isFinal ? '<small>뱃지</small>' : '');
    return '<button type="button" class="' + cls + '" data-action="sticker-toggle-slot" data-n="' + n + '"><span>' + (on ? '✓ ' + n : n) + '</span>' + sub + '</button>';
  }).join('');
  openSheet({
    eyebrow: 'ADMIN · STICKER',
    title: esc(d.name) + ' · 스티커 설정',
    bodyHtml:
      '<p class="adm-note" style="margin-top:0"><span>' + esc(d.studentId) + ' · 현재 <b>' + d.slots.length + ' / 10개</b><br>누르면 1~10번 개별 적립/해제돼요. 일반 앱에서는 회원이 직접 누를 수 없고 여기 값만 보여요.</span></p>' +
      '<div class="sticker-edit-grid">' + grid + '</div>' +
      '<div class="form-actions" style="display:flex;gap:8px;margin-top:12px">' +
        '<button class="btn btn-ghost" type="button" data-action="sticker-clear-all">전체 해제</button>' +
        '<button class="btn btn-soft" type="button" data-action="sticker-add-next">+ 다음 1개</button>' +
        '<button class="btn btn-primary" type="button" data-action="sticker-save" style="flex:1">저장</button>' +
      '</div>',
  });
}

function viewRoster() {
  const c = rosterCounts();
  const f = state.rosterFilter || 'all';

  const addForm = '<section class="section">' +
    '<div class="section-head"><h2>학회원 개별 등록</h2><span class="section-meta">명부에 미리 등록</span></div>' +
    '<div class="adm-card">' +
      '<form data-form="roster-add" autocomplete="off">' +
        '<label class="field" style="margin-top:0"><span>이름 <b>*</b></span><input name="name" maxlength="20" placeholder="예: 김히드라" required></label>' +
        '<div class="field-row">' +
          '<label class="field"><span>학번 <b>*</b> (8~10자리)</span><input name="student_id" type="text" inputmode="numeric" maxlength="10" placeholder="2025000005" required></label>' +
          '<label class="field"><span>전화번호 <b>*</b></span><input id="roster-phone" name="phone" type="tel" inputmode="numeric" maxlength="13" placeholder="010-0000-0000" required></label>' +
        '</div>' +
        '<div class="field-row">' +
          '<label class="field"><span>HOUSE (선택)</span><select name="house">' + houseOptionsHtml('') + '</select></label>' +
          '<label class="field"><span>메모 (선택 · 예: 27-1 기획부)</span><input name="memo" maxlength="60" placeholder="예: 27-1 기획부"></label>' +
        '</div>' +
        '<p class="form-hint">등록한 학번·이름·전화번호가 일치해야 학회원이 [일반 어플 → 첫 로그인 · 비밀번호 설정]에서 비밀번호를 만들고 가입완료로 바뀌어요. <b>이름·학번·전화번호·HOUSE</b>는 임원진이 여기서 고치면 연결된 회원 계정에도 바로 반영돼요.</p>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">명부에 등록하기</button></div>' +
      '</form>' +
      '<button class="btn btn-ghost btn-block" type="button" data-action="toggle-bulk" style="margin-top:10px">' + (state.bulkOpen ? '일괄 등록 닫기 ▲' : '일괄 등록 (엑셀 · 카톡 붙여넣기) ▼') + '</button>' +
    '</div>' +
  '</section>';

  let bulk = '';
  if (state.bulkOpen) {
    let result = '';
    if (state.bulkResult) {
      const br = state.bulkResult;
      const errLines = (br.errors || []).slice(0, 8).map(function (e) {
        const why = e.reason === 'invalid_fields' ? '형식 오류' : (e.reason === 'already_active' ? '이미 가입/활성 학번' : '건너뜀');
        return '<li>' + (e.line ? e.line + '번째 줄 · ' : '') + esc(e.student_id || '') + ' — ' + esc(why) + '</li>';
      }).join('');
      result = '<div class="adm-bulk-result">' +
        '<div class="adm-sample-grid">' +
          '<div class="adm-sample-row"><span>새로 추가</span><b>' + br.added + '명</b></div>' +
          '<div class="adm-sample-row"><span>정보 갱신</span><b>' + br.updated + '명</b></div>' +
          '<div class="adm-sample-row"><span>건너뜀</span><b>' + br.skipped + '명</b></div>' +
          '<div class="adm-sample-row"><span>전체 처리</span><b>' + ((br.added || 0) + (br.updated || 0) + (br.skipped || 0)) + '줄</b></div>' +
        '</div>' +
        (errLines ? '<ul class="adm-bulk-errors">' + errLines + '</ul>' : '') +
      '</div>';
    }
    bulk = '<section class="section">' +
      '<div class="section-head"><h2>일괄 등록</h2><span class="section-meta">한 줄에 한 명식</span></div>' +
      '<div class="adm-card">' +
        '<form data-form="roster-bulk" autocomplete="off">' +
          '<label class="field" style="margin-top:0"><span>명부 붙여넣기 <b>*</b></span>' +
            '<textarea id="roster-bulk-input" name="bulk" rows="6" placeholder="이름, 학번, 전화번호[, HOUSE]&#10;예: 김히드라, 2025000010, 010-0000-0010, ALPHA&#10;또는: 2025000010, 김히드라, 010-0000-0010&#10;(쉼표 · 탭 · 공백 구분, 한 줄에 한 명)"></textarea></label>' +
          '<div id="roster-bulk-preview" class="adm-bulk-preview">' + bulkPreviewHtml() + '</div>' +
          '<p class="form-hint">이름/학번 순서는 숫자 패턴으로 자동 판별해요. 새 학번은 추가, <b>미가입</b> 학번은 정보 갱신, 이미 가입완료·초기화 대기 학번은 건드리지 않고 건너뛰어요.</p>' +
          '<p class="form-error" data-error></p>' +
          '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">일괄 등록 · 갱신하기</button></div>' +
        '</form>' +
        result +
      '</div>' +
    '</section>';
  }

  const pills = '<div class="chip-scroll">' + ROLE_FILTERS.map(function (p) {
    const cnt = c[p.key] || 0;
    const on = f === p.key;
    let label = p.label + ' (' + cnt + ')';
    if (p.key === 'reset_requested' && cnt > 0) {
      return '<button class="chip ro-pill-alert' + (on ? ' active' : '') + '" type="button" data-action="roster-filter" data-filter="' + p.key + '"><span class="ro-dot" aria-hidden="true"></span>' + esc(label) + '</button>';
    }
    return '<button class="chip' + (on ? ' active' : '') + '" type="button" data-action="roster-filter" data-filter="' + p.key + '">' + esc(label) + '</button>';
  }).join('') + '</div>';

  const listPanel = '<section class="section">' +
    '<div class="section-head"><h2>학회원 명부</h2><span class="section-meta">' + c.all + '명 · 가입완료 ' + c.registered + '</span></div>' +
    pills +
    '<div class="adm-search">' +
      '<input id="roster-search" type="search" inputmode="search" placeholder="이름 · 학번 · 전화번호 · 메모 검색" value="' + esc(state.rosterSearch || '') + '">' +
    '</div>' +
    '<div id="roster-list" class="stack" style="margin-top:10px">' + rosterListHtml() + '</div>' +
    '<p class="hint">전화번호는 임원진이 학회원 확인·관리용으로 <b>전체 번호</b>까지 보여요. 일반 학회원에게는 노출되지 않아요.</p>' +
  '</section>';

  return addForm + bulk + listPanel;
}

function parseBulkRoster(text) {
  const lines = String(text || '').split(/\r?\n/);
  const items = [];
  const bad = [];
  let total = 0;
  lines.forEach(function (raw, idx) {
    const line = String(raw || '').trim();
    if (!line) return;
    total += 1;
    const parts = line.split(/[\t,;]+|\s{2,}/).map(function (x) { return x.trim(); }).filter(function (x) { return x !== ''; });
    if (parts.length < 3) {
      /* 공백 하나로 구분한 경우도 허용: 이름 학번 전화번호 */
      const ws = line.split(/\s+/).filter(function (x) { return x !== ''; });
      if (ws.length >= 3) { parts.length = 0; ws.forEach(function (x) { parts.push(x); }); }
    }
    if (parts.length < 3) { bad.push(idx + 1); return; }
    let name = '', sid = '', phone = '', house = '';
    const digitIdx = [];
    parts.forEach(function (p, i) {
      const d = p.replace(/\D/g, '');
      const isPhone = /^01[016789]/.test(d) && d.length >= 10 && /^[-0-9() ]+$/.test(p);
      if (isPhone && !phone) { phone = d; return; }
      if (/^\d{6,12}$/.test(p.replace(/[\s-]/g, '')) && !sid && !isPhone) { sid = d; digitIdx.push(i); return; }
      const up = p.toUpperCase();
      if (HOUSES.indexOf(up) >= 0 && !house) { house = up; return; }
      if (!name) name = p;
    });
    if (!name || !sid || !phone) { bad.push(idx + 1); return; }
    items.push({ name: name, student_id: sid, phone: phone, house: house, memo: '' });
  });
  return { items: items, bad: bad, total: total };
}

function bulkPreviewHtml() {
  const el = document.getElementById('roster-bulk-input');
  if (!el) return '<span class="adm-bulk-empty">붙여넣으면 인식된 인원 수와 형식 오류를 미리 보여 줘요.</span>';
  const res = parseBulkRoster(el.value);
  if (!res.total) return '<span class="adm-bulk-empty">붙여넣으면 인식된 인원 수와 형식 오류를 미리 보여 줘요.</span>';
  const dup = {};
  res.items.forEach(function (it) { dup[it.student_id] = (dup[it.student_id] || 0) + 1; });
  const dupCnt = Object.keys(dup).filter(function (k) { return dup[k] > 1; }).length;
  return '<b>인식 ' + res.items.length + '명</b> / ' + res.total + '줄' +
    (res.bad.length ? ' · <span class="adm-bulk-bad">형식 오류 ' + res.bad.length + '줄 (' + res.bad.slice(0, 6).join(', ') + '번째)</span>' : '') +
    (dupCnt ? ' · <span class="adm-bulk-bad">중복 학번 ' + dupCnt + '건 (마지막 값으로 1명만 등록)</span>' : '');
}

/* ---------- 명부 시트 ---------- */

function findRoster(id) {
  return (state.roster || []).filter(function (r) { return r.id === id; })[0] || null;
}

function openRosterEditSheet(id) {
  const r = findRoster(id);
  if (!r) { toast('명부 항목을 찾을 수 없어요.'); return; }
  openSheet({
    eyebrow: 'ROSTER · EDIT',
    title: '명부 정보 수정',
    bodyHtml: '' +
      '<form data-form="roster-edit" data-id="' + esc(r.id) + '" autocomplete="off">' +
        '<label class="field" style="margin-top:0"><span>이름 <b>*</b></span><input name="name" maxlength="20" value="' + esc(r.name || '') + '" required></label>' +
        '<div class="field-row">' +
          '<label class="field"><span>학번 <b>*</b></span><input name="student_id" type="text" inputmode="numeric" maxlength="10" value="' + esc(r.student_id || '') + '" required></label>' +
          '<label class="field"><span>전화번호 <b>*</b></span><input id="roster-edit-phone" name="phone" type="tel" inputmode="numeric" maxlength="13" value="' + esc(formatPhone(r.phone || '')) + '" required></label>' +
        '</div>' +
        '<div class="field-row">' +
          '<label class="field"><span>HOUSE</span><select name="house">' + houseOptionsHtml(r.house) + '</select></label>' +
          '<label class="field"><span>메모 (선택)</span><input name="memo" maxlength="60" value="' + esc(r.memo || '') + '" placeholder="예: 27-1 기획부"></label>' +
        '</div>' +
        '<p class="form-hint">수정해도 비밀번호는 바뀌지 않아요. <b>이름·학번·전화번호·HOUSE</b>를 고치면 연결된 회원 계정에도 자동으로 반영돼요. (회원은 프로필에서 이름·학번·전화번호를 직접 바꿀 수 없어요)</p>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">명부 정보 저장</button></div>' +
      '</form>',
  });
}

function openRosterResetSheet(id) {
  const r = findRoster(id);
  if (!r) { toast('명부 항목을 찾을 수 없어요.'); return; }
  openSheet({
    eyebrow: 'RESET PASSWORD',
    title: '비밀번호 초기화',
    bodyHtml: '' +
      '<div class="adm-confirm">' +
        '<p class="adm-confirm-msg"><b>' + esc(r.name) + ' (' + esc(r.student_id) + ')</b> 님의 비밀번호를 초기화해요.<br>' +
        '· 기존 비밀번호가 즉시 무효가 되고, <b>로그인된 모든 기기(세션)가 로그아웃</b>돼요.<br>' +
        '· 명부 상태가 <b>초기화됨 · 재등록 대기</b>로 바뀌어요.<br>' +
        '· 학회원은 [일반 어플 → 첫 로그인 · 비밀번호 설정]에서 학번·이름·전화번호 확인 후 <b>새 비밀번호를 다시 설정</b>하면 바로 다시 로그인할 수 있어요.</p>' +
        '<div class="form-actions">' +
          '<button class="btn btn-primary btn-block" type="button" data-action="confirm-roster-reset" data-id="' + esc(r.id) + '">비밀번호 초기화하기</button>' +
          '<button class="btn btn-ghost btn-block" type="button" data-action="close-sheet">취소</button>' +
        '</div>' +
      '</div>',
  });
}

/* ============================================================
   11. 임원진 코드 (exec)
============================================================ */

function execCodeStatus(c) {
  const now = Date.now();
  if (c.used_at) return { cls: 'done', label: '사용완료' + (c.used_by_name ? ' · ' + c.used_by_name : '') + ' · ' + fmtShortDate(c.used_at) };
  if (c.revoked) return { cls: 'member', label: '폐기됨' };
  if (c.expires_at && new Date(c.expires_at).getTime() <= now) return { cls: 'open', label: '만료' };
  return { cls: 'open', label: '미사용' };
}

function viewExec() {
  const issued = state.issuedCode;
  const reveal = issued
    ? '<section class="section">' +
        '<div class="adm-card code-reveal">' +
          '<p class="adm-note">' + ICON.info + '<span><b>새 임원진 코드가 발급됐어요!</b> 보안을 위해 <b>지금 한 번만</b> 보여 줘요. 창을 닫거나 새로고침하면 다시 볼 수 없어요. (DB에는 해시만 저장)</span></p>' +
          '<div class="code-reveal-num" id="issued-exec-code">' + esc(issued.code) + '</div>' +
          '<p class="form-hint">' + (issued.label ? '받는 사람: <b>' + esc(issued.label) + '</b> · ' : '') + (issued.expires_at ? '만료 ' + esc(fmtDateTime(issued.expires_at)) : '만료 없음 (사용 전까지 유효)') + '</p>' +
          '<div class="btn-row" style="margin-top:10px">' +
            '<button class="btn btn-primary" type="button" data-action="copy-exec-code" data-code="' + esc(issued.code) + '">' + ICON.copy + ' 코드 복사</button>' +
            '<button class="btn btn-ghost" type="button" data-action="dismiss-issued-code">확인했어요</button>' +
          '</div>' +
        '</div>' +
      '</section>'
    : '';

  const isOwner = !!(state.memberObj && state.memberObj.is_owner);
  const issueForm = '<section class="section">' +
    '<div class="section-head"><h2>임원진 초대 코드 발급</h2><span class="section-meta">대표(오너) 전용 · 1회용</span></div>' +
    '<div class="adm-card">' +
      (!isOwner
        ? '<p class="adm-note" style="margin:0">' + ICON.lock + '<span>임원진 가입 코드는 <b>대표(오너)만 발급·폐기</b>할 수 있어요.</span></p>'
        : '<form data-form="exec-code-create" autocomplete="off">' +
        '<label class="field" style="margin-top:0"><span>받는 사람 메모 (선택 · 예: 이건희 기획부장)</span><input name="label" maxlength="60" placeholder="예: 이건희 기획부장"></label>' +
        '<label class="field"><span>유효기간</span><select name="days"><option value="1">1일</option><option value="7" selected>7일</option><option value="30">30일</option><option value="0">무기한 (사용 전까지)</option></select></label>' +
        '<p class="form-hint">코드를 받은 사람은 [임원진 코드로 가입] 탭에서 이름·학번·전화번호·새 비밀번호를 입력해 임원진 계정을 만들어요. 코드는 <b>딱 한 번</b>만 쓸 수 있어요.</p>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-dark btn-block" type="submit">HDEX 임원진 코드 발급</button></div>' +
      '</form>') +
    '</div>' +
  '</section>';

  const codes = state.execCodes || [];
  const codeList = '<section class="section">' +
    '<div class="section-head"><h2>발급된 임원진 코드</h2><span class="section-meta">' + codes.length + '개</span></div>' +
    (codes.length ? '<div class="stack">' + codes.map(function (c) {
      const st = execCodeStatus(c);
      const unused = !c.used_at && !c.revoked && !(c.expires_at && new Date(c.expires_at).getTime() <= Date.now());
      return '<article class="adm-row">' +
        '<div class="adm-row-main">' +
          '<div class="adm-row-title"><strong class="adm-code-num" style="font-size:16px">' + esc(c.code_hint || '') + '</strong><span class="adm-pill ' + st.cls + '">' + esc(st.label) + '</span></div>' +
          '<p class="adm-row-sub">' + esc(c.label || '메모 없음') + ' · 발급 ' + esc(c.created_by || '운영진') + ' ' + esc(fmtShortDate(c.created_at)) + ' · ' + (c.expires_at ? '만료 ' + esc(fmtDateTime(c.expires_at)) : '만료 없음') + '</p>' +
        '</div>' +
        '<div class="adm-row-actions">' +
          (unused ? '<button class="btn btn-danger-ghost btn-sm" type="button" data-action="exec-code-revoke-open" data-id="' + esc(c.id) + '" data-hint="' + esc(c.code_hint || '') + '">폐기</button>' : '') +
        '</div>' +
      '</article>';
    }).join('') + '</div>' : '<div class="adm-empty">아직 발급한 임원진 코드가 없어요. 위에서 새 코드를 발급해 보세요.</div>') +
    '<p class="hint">목록에는 코드 힌트(<b>HDEX-····XXXX</b>)만 표시돼요. 전체 코드는 발급 직후 한 번만 보여 주고, DB에는 SHA-256 해시만 남아요.</p>' +
  '</section>';

  const execs = (state.members || []).filter(function (m) { return m.role === 'executive'; });
  const others = (state.members || []).filter(function (m) { return m.role !== 'executive'; });
  const execRow = function (m) {
    return '<article class="adm-row">' +
      '<div class="adm-row-main">' +
        '<div class="adm-row-title"><strong>' + esc(m.name || '(이름 없음)') + '</strong>' +
          (m.is_owner ? '<span class="adm-pill exec">대표 · 회장단</span>' : '<span class="adm-pill exec">' + (m.exec_tier === 'president' ? '회장단' : (m.exec_tier === 'lead' ? '부장단' : '임원진(일반)')) + '</span>') +
          '<span class="chip-ghost">' + esc(m.student_id || '학번 미입력') + '</span></div>' +
        '<p class="adm-row-sub">' + esc(m.phone_masked || '') + (m.dept ? ' · ' + esc(m.dept) : '') + ' · 가입 ' + esc(fmtShortDate(m.created_at)) + '</p>' +
      '</div>' +
      '<div class="adm-row-actions" style="flex-wrap:wrap;gap:6px">' +
        ((isOwner && !m.is_owner)
          ? '<select class="btn btn-ghost btn-sm" data-action="set-exec-tier" data-id="' + esc(m.id) + '" aria-label="직급 선택" style="padding-right:8px">' +
              '<option value="president"' + (m.exec_tier === 'president' ? ' selected' : '') + '>회장단</option>' +
              '<option value="lead"' + (m.exec_tier === 'lead' ? ' selected' : '') + '>부장단</option>' +
              '<option value="staff"' + (!m.exec_tier || m.exec_tier === 'staff' ? ' selected' : '') + '>임원진(일반)</option>' +
            '</select>'
          : '') +
        (m.is_owner
          ? '<span class="adm-pill member">대표(오너) 보호</span>'
          : '<button class="btn btn-ghost btn-sm" type="button" data-action="member-demote-open" data-id="' + esc(m.id) + '" data-name="' + esc(m.name || '') + '">회원으로 내리기</button>') +
      '</div>' +
    '</article>';
  };

  const execList = '<section class="section">' +
    '<div class="section-head"><h2>임원진 목록</h2><span class="section-meta">' + execs.length + '명</span></div>' +
    (execs.length ? '<div class="stack">' + execs.map(execRow).join('') + '</div>' : '<div class="adm-empty">임원진 계정이 없어요.</div>') +
    '<p class="hint">임원진 해제(회원으로 내리기)는 <b>대표(오너)</b> 보호 · <b>마지막 남은 임원진</b> 보호가 걸려 있어요. 전화번호는 <b>010-****-1234</b> 형태로만 보여요.</p>' +
    (others.length ? '<p class="hint">일반 회원 계정 ' + others.length + '명은 일반 어플의 [프로필]에서 관리해요.</p>' : '') +
  '</section>';

  return reveal + issueForm + codeList + execList;
}

/* ============================================================
   12. 문의함 (inquiries)
============================================================ */

function inquiryStatusLabel(status, done) {
  const s = String(status || '');
  if (s === 'done' || s === '답변완료') return '답변완료';
  if (s === 'open' || s === '접수됨') return '접수됨';
  if (s === '확인중') return '확인중';
  return done ? '답변완료' : (s || '접수됨');
}

/* ---------- v2.3.0 1:1 임원진 문의 채팅 (4초 폴링 · 닫으면 정지) ---------- */
const CHAT_POLL_MS = 4000;
let chatPollTimer = null;
let chatListPollTimer = null;

function stopChatPoll() {
  if (chatPollTimer) { clearInterval(chatPollTimer); chatPollTimer = null; }
}
function stopChatListPoll() {
  if (chatListPollTimer) { clearInterval(chatListPollTimer); chatListPollTimer = null; }
}
function startChatPoll() {
  stopChatPoll();
  chatPollTimer = setInterval(function () {
    if (document.hidden) return;
    if (!state.chatRoom || !document.getElementById('chat-messages')) { stopChatPoll(); return; }
    pollAdminChatRoom().catch(function () { /* 다음 틱에 재시도 */ });
  }, CHAT_POLL_MS);
}
function startChatListPoll() {
  stopChatListPoll();
  chatListPollTimer = setInterval(async function () {
    if (document.hidden || state.seg !== 'inquiries' || state.chatRoom) return;
    try {
      const chats = (await state.store.listInquiryChats()) || [];
      state.inquiryChats = chats;
      renderAdminChatListInto();
    } catch (e) { /* 무시 */ }
  }, CHAT_POLL_MS);
}
async function reloadAdminInquiryChatsQuietly() {
  try {
    state.inquiryChats = (await state.store.listInquiryChats()) || [];
    renderAdminChatListInto();
  } catch (e) { /* 무시 */ }
}
function adminChatRowHtml(c) {
  const unread = Number(c.unread_count) || 0;
  const label = c.member_label || c.peer_label || '학회원';
  const nm = String(label).trim().split(' ').pop() || '?';
  return '<button class="chat-room-row" type="button" data-action="admin-chat-open" data-id="' + esc(c.id) + '">' +
    '<span class="chat-avatar">' + esc(nm.slice(0, 1)) + '</span>' +
    '<span class="chat-row-main">' +
      '<span class="chat-row-top"><strong>' + esc(label) + '</strong><time>' + esc(timeAgo(c.last_message_at || c.created_at)) + '</time></span>' +
      (c.ref_title ? '<span class="chat-row-ref">' + ICON.copy + '<span>' + esc(c.ref_title) + '</span></span>' : '') +
      '<span class="chat-row-last">' + esc(c.last_message_text || '아직 메시지가 없어요.') + '</span>' +
    '</span>' +
    (unread > 0 ? '<i class="chat-unread">' + (unread > 99 ? '99+' : unread) + '</i>' : '') +
  '</button>';
}
function renderAdminChatListInto() {
  const box = document.getElementById('admin-chat-list-live');
  if (!box) return;
  const chats = state.inquiryChats || [];
  const html = chats.length
    ? chats.map(adminChatRowHtml).join('')
    : '<div class="adm-empty">아직 실시간 문의 채팅이 없어요. 학회원이 임원진 연락에서 1:1 문의를 보내면 여기에 표시돼요.</div>';
  /* 4초 폴링마다 같은 내용으로 다시 그리지 않음 (탭이 폴링 순간에 씹히지 않게) */
  if (box.dataset.html === html) return;
  box.dataset.html = html;
  box.innerHTML = html;
}
function fmtChatTime(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const h = d.getHours();
  const ap = h < 12 ? '오전' : '오후';
  const hh = h % 12 === 0 ? 12 : h % 12;
  return ap + ' ' + hh + ':' + pad2(d.getMinutes());
}
function fmtChatDay(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WEEKDAYS[d.getDay()] + ')';
}
function adminChatBubblesHtml(msgs, room) {
  const list = msgs || [];
  if (!list.length) return '<div class="chat-empty">아직 메시지가 없어요.<br>학회원의 첫 메시지를 기다리는 중이에요.</div>';
  const isDm = !!(room && room.kind === 'dm');
  let out = '';
  let lastDay = '';
  let lastLabel = '';
  list.forEach(function (m) {
    const d = new Date(m.created_at);
    const day = isNaN(d.getTime()) ? '' : (d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate());
    if (day !== lastDay) {
      out += '<div class="chat-day"><span>' + esc(fmtChatDay(m.created_at)) + '</span></div>';
      lastDay = day; lastLabel = '';
    }
    const mine = isDm ? !!m.mine : !!m.sender_is_exec_desk;
    const label = m.sender_is_exec_desk ? 'HIDRA 임원진' : (m.sender_label || '학회원');
    const showWho = !mine && label !== lastLabel;
    out += '<div class="chat-msg' + (mine ? ' mine' : '') + '">' +
      (showWho ? '<span class="chat-who">' + esc(label) + '</span>' : '') +
      '<div class="chat-line"><span class="chat-bubble">' + esc(m.body) + '</span><time class="chat-time">' + esc(fmtChatTime(m.created_at)) + '</time></div>' +
    '</div>';
    lastLabel = mine ? '' : label;
  });
  return out;
}
async function openAdminChatRoom(roomId) {
  stopChatPoll();
  state.chatRoom = { roomId: roomId, room: null, messages: [], after: null, sending: false };
  openSheet({
    eyebrow: 'HIDRA 임원진 · 1:1 문의',
    title: '채팅',
    bodyHtml: '<div class="chat-room"><div class="chat-thread" id="chat-messages"><div class="chat-empty">불러오는 중…</div></div></div>',
  });
  try {
    const res = await state.store.listChatMessages(roomId, null);
    if (!state.chatRoom || state.chatRoom.roomId !== roomId) return;
    state.chatRoom.room = res && res.room ? res.room : null;
    state.chatRoom.messages = (res && res.messages) || [];
    state.chatRoom.after = state.chatRoom.messages.length ? state.chatRoom.messages[state.chatRoom.messages.length - 1].created_at : null;
    if (!state.chatRoom.room) { toast('채팅방을 찾을 수 없어요.', 'error'); closeSheet(); return; }
    renderAdminChatRoomSheet();
    startChatPoll();
    reloadAdminInquiryChatsQuietly();
  } catch (e) {
    toast('채팅을 불러오지 못했어요: ' + friendlyError(e), 'error');
    closeSheet();
  }
}
function renderAdminChatRoomSheet() {
  const cr = state.chatRoom;
  if (!cr || !cr.room) return;
  const room = cr.room;
  const body = '<div class="chat-room">' +
    '<div class="chat-notice">' + ICON.shield + '<span>' + esc(room.peer_label || '학회원') + ' 님이 보낸 1:1 문의 채팅이에요. 답장은 <b>HIDRA 임원진</b> 명의로 전달되고, 내 이름·전화번호는 보이지 않아요.</span></div>' +
    '<div class="chat-thread" id="chat-messages">' + adminChatBubblesHtml(cr.messages, room) + '</div>' +
    '<form class="chat-form" data-form="admin-chat-send" data-room-id="' + esc(cr.roomId) + '" autocomplete="off">' +
      '<textarea id="chat-input" name="body" rows="1" maxlength="1000" placeholder="HIDRA 임원진 명의로 답장 (1,000자까지)" enterkeyhint="send" aria-label="답장 입력"></textarea>' +
      '<button class="chat-send" type="submit" aria-label="답장 보내기">' + ICON.send + '</button>' +
    '</form>' +
    '<div class="chat-meta"><span id="chat-char-count">0 / 1,000</span><span>Enter 전송 · Shift+Enter 줄바꿈</span></div>' +
  '</div>';
  openSheet({
    eyebrow: 'HIDRA 임원진 · 1:1 문의',
    title: room.peer_label || '채팅',
    bodyHtml: body,
    after: function () { const box = document.getElementById('chat-messages'); if (box) box.scrollTop = box.scrollHeight; },
  });
}
async function pollAdminChatRoom() {
  const cr = state.chatRoom;
  if (!cr || !cr.roomId || cr.polling) return;
  cr.polling = true;
  try {
    const res = await state.store.listChatMessages(cr.roomId, cr.after);
    if (!state.chatRoom || state.chatRoom.roomId !== cr.roomId) return;
    const seen = {};
    state.chatRoom.messages.forEach(function (m) { seen[m.id] = true; });
    const msgs = ((res && res.messages) || []).filter(function (m) { return m && m.id && !seen[m.id]; });
    if (msgs.length) {
      state.chatRoom.messages = state.chatRoom.messages.concat(msgs);
      state.chatRoom.after = msgs[msgs.length - 1].created_at;
      const box = document.getElementById('chat-messages');
      if (box) {
        box.innerHTML = adminChatBubblesHtml(state.chatRoom.messages, state.chatRoom.room);
        box.scrollTop = box.scrollHeight;
      }
    }
    if (res && res.room) state.chatRoom.room = res.room;
  } finally { cr.polling = false; }
}
function updateChatCharCount() {
  const input = document.getElementById('chat-input');
  const counter = document.getElementById('chat-char-count');
  if (!input || !counter) return;
  counter.textContent = String(input.value.length) + ' / 1,000';
  input.style.height = 'auto';
  input.style.height = Math.min(104, Math.max(44, input.scrollHeight)) + 'px';
}
async function handleAdminChatSend(form) {
  const cr = state.chatRoom;
  if (!cr || !cr.roomId || cr.sending) return;
  const input = form.querySelector('#chat-input');
  const body = String(input ? input.value : '').trim();
  if (!body) { toast('답장 내용을 입력해 주세요.', 'error'); if (input) input.focus(); return; }
  if (body.length > 1000) { toast('메시지는 1,000자까지 보낼 수 있어요.', 'error'); return; }
  cr.sending = true;
  const btn = form.querySelector('button[type="submit"]');
  if (btn) btn.disabled = true;
  try {
    await state.store.sendChatMessage(cr.roomId, body);
    if (input) input.value = '';
    updateChatCharCount();
    await pollAdminChatRoom();
    const box = document.getElementById('chat-messages');
    if (box) box.scrollTop = box.scrollHeight;
  } catch (e) {
    toast('답장을 보내지 못했어요: ' + friendlyError(e), 'error');
  } finally {
    cr.sending = false;
    if (btn) btn.disabled = false;
  }
}

function viewInquiries() {
  const all = state.inquiries || [];
  const filter = state.inqFilter || 'all';
  const isDone = function (i) { return !!(i.replied_at || i.reply) || i.status === '답변완료' || i.status === 'done'; };
  const pending = all.filter(function (i) { return !isDone(i); });
  const doneList = all.filter(isDone);
  const list = filter === 'pending' ? pending : (filter === 'done' ? doneList : all);

  /* v2.3.0 — 실시간 1:1 임원진 문의 채팅 */
  const chats = state.inquiryChats || [];
  const chatUnread = chats.reduce(function (s, c) { return s + (Number(c.unread_count) || 0); }, 0);
  const chatSection = '<section class="section" style="margin-bottom:16px">' +
    '<div class="section-head"><h2>실시간 1:1 임원진 문의 채팅</h2><span class="section-meta">' + chats.length + '개 방' + (chatUnread ? ' · 안 읽음 ' + chatUnread : '') + '</span></div>' +
    '<p class="hint" style="margin:0 2px 8px">학회원이 <b>HIDRA 임원진</b>에게 보낸 1:1 문의 채팅이에요. 답장은 <b>HIDRA 임원진</b> 명의로 전달되고, 표시 이름은 <b>{YY}학번 {이름}</b>만 보여요. (4초마다 자동 갱신)</p>' +
    '<div id="admin-chat-list-live" class="chat-list">' + (chats.length ? chats.map(adminChatRowHtml).join('') : '<div class="adm-empty">아직 실시간 문의 채팅이 없어요. 학회원이 임원진 연락에서 1:1 문의를 보내면 여기에 표시돼요.</div>') + '</div>' +
  '</section>';

  /* v2.3.13 — 개별 임원진 1:1 문의 (회원 → 특정 임원진에게만 보낸 DM) */
  const dms = state.myDmRooms || [];
  const dmSection = '<section class="section" style="margin-bottom:16px">' +
    '<div class="section-head"><h2>개별 임원진 1:1 문의 (내 DM)</h2><span class="section-meta">' + dms.length + '개 방</span></div>' +
    '<p class="hint" style="margin:0 2px 8px">학회원이 <b>나에게 직접</b> 보낸 1:1 문의예요. 다른 임원진에게는 보이지 않고, 표시 이름은 <b>{YY}학번 {이름}</b>만 보여요.</p>' +
    '<div class="chat-list">' + (dms.length ? dms.map(adminChatRowHtml).join('') : '<div class="adm-empty">아직 개별 1:1 문의가 없어요. 학회원이 일반 앱 임원진 문의에서 나를 고르면 여기에 표시돼요.</div>') + '</div>' +
  '</section>';

  const chips = '<div class="chip-scroll">' +
    [['all', '전체', all.length], ['pending', '대기', pending.length], ['done', '완료', doneList.length]].map(function (c) {
      return '<button class="chip' + (filter === c[0] ? ' active' : '') + '" type="button" data-action="inq-filter" data-filter="' + c[0] + '">' + c[1] + ' ' + c[2] + '</button>';
    }).join('') + '</div>';

  const cardHtml = function (i) {
    const done = isDone(i);
    return '<article class="adm-row adm-col">' +
      '<div class="adm-row-main">' +
        '<div class="adm-row-title">' +
          '<span class="tag" style="--tag-color:#0038C7;--tag-bg:#E8EFFF">' + esc(i.dept) + '</span>' +
          '<span class="chip-ghost">' + esc(i.category) + '</span>' +
          (i.anonymous ? '<span class="tag tag-sample">익명</span>' : '') +
          '<span class="adm-pill ' + (done ? 'done' : 'open') + '">' + esc(inquiryStatusLabel(i.status, done)) + '</span>' +
        '</div>' +
        '<h3 class="adm-row-h">' + esc(i.title) + '</h3>' +
        '<p class="adm-row-body">' + esc(i.body) + '</p>' +
        '<p class="adm-row-sub">' + (i.anonymous ? '익명 문의' : ('보낸 사람 · ' + esc(i.sender_name || '미기재'))) + (i.contact ? ' · 연락처 ' + esc(i.contact) : '') + ' · ' + esc(fmtDateTime(i.created_at)) + '</p>' +
        (i.reply
          ? '<div class="adm-reply"><div class="adm-reply-head"><strong>답변</strong><span>' + esc(i.replied_by || '운영진') + ' · ' + esc(fmtDateTime(i.replied_at)) + '</span></div><p>' + esc(i.reply) + '</p></div>'
          : '') +
      '</div>' +
      '<div class="adm-row-actions">' +
        '<button class="btn ' + (done ? 'btn-ghost' : 'btn-primary') + ' btn-sm" type="button" data-action="inq-reply-open" data-id="' + esc(i.id) + '">' + (done ? '답변 수정' : '답변 작성') + '</button>' +
      '</div>' +
    '</article>';
  };

  return chatSection + dmSection + chips +
    (list.length
      ? '<div class="stack">' + list.map(cardHtml).join('') + '</div>'
      : '<div class="adm-empty">' + (filter === 'pending' ? '답변 대기 중인 문의가 없어요.' : '문의가 없어요.') + '</div>') +
    '<p class="hint">답변을 등록하면 학회원의 <b>보낸 문의 내역</b>에 임원진 답변과 상태가 함께 표시돼요.</p>';
}

/* ============================================================
   13. 공지 · 행사 · 독서클럽 (events)
============================================================ */

function tasksForEvent(eventId) {
  return (state.data.tasks || []).filter(function (t) { return t.event_id === eventId; });
}

function sortedNotices() {
  return (state.data.notices || []).slice().sort(function (a, b) {
    if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
    return String(b.created_at || '').localeCompare(String(a.created_at || ''));
  });
}

function sortedEvents() {
  return (state.data.events || []).slice().sort(function (a, b) {
    return (a.sort_order || 0) - (b.sort_order || 0) || String(a.starts_on || '').localeCompare(String(b.starts_on || ''));
  });
}

function clubNotesFor(club) {
  return (state.data.sportNotes || []).filter(function (n) { return (n.club || '스꺼러') === club; })
    .slice().sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
}
function clubMeetupsFor(club) {
  return (state.data.sportMeetups || []).filter(function (m) { return (m.club || '스꺼러') === club; })
    .slice().sort(function (a, b) { return String(a.meet_date || '').localeCompare(String(b.meet_date || '')); });
}

/* v2.3.13 — ⏰ 시험·과제 승인 대기 (제보 → 임원진 승인/반려) */
function dlAdmWhen(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const k = new Date(d.getTime() + 9 * 3600000);
  const w = ['일', '월', '화', '수', '목', '금', '토'][k.getUTCDay()];
  return k.getUTCFullYear() + '.' + pad2(k.getUTCMonth() + 1) + '.' + pad2(k.getUTCDate()) + ' (' + w + ') ' + pad2(k.getUTCHours()) + ':' + pad2(k.getUTCMinutes()) + ' KST';
}
function dlAdminKindLabel(k) {
  return ({ midterm: '중간고사', final: '기말고사', hw: '과제', quiz: '퀴즈', project: '프로젝트', other: '기타' })[k] || k || '기타';
}
function dlPendingCardHtml() {
  const pend = state.dlPending || [];
  const rows = pend.length ? pend.map(function (d) {
    return '<article class="adm-row dl-adm-row" data-dl-adm-id="' + esc(d.id) + '">' +
      '<div class="adm-row-main">' +
        '<div class="adm-row-title">' +
          '<span class="adm-pill open">' + esc(dlAdminKindLabel(d.kind)) + '</span>' +
          '<span class="chip-ghost">' + esc(d.semester || '') + '</span>' +
          '<span class="adm-pill member">' + esc(d.submitter_label || '제보자') + '</span>' +
        '</div>' +
        '<h3 class="adm-row-h">' + esc(d.course_name) + (d.course_code ? ' <small>' + esc(d.course_code) + '</small>' : '') + ' · ' + esc(d.title) + '</h3>' +
        '<p class="adm-row-sub">' + esc(d.professor) + (d.section ? ' · ' + esc(d.section) : '') + ' · ' + esc(dlAdmWhen(d.due_at)) + (d.location ? ' · ' + esc(d.location) : '') + '</p>' +
        (d.note ? '<p class="adm-row-body">' + esc(d.note) + '</p>' : '') +
      '</div>' +
      '<div class="adm-row-actions">' +
        '<button class="btn btn-primary btn-sm" type="button" data-action="admin-dl-approve" data-id="' + esc(d.id) + '">승인</button>' +
        '<button class="btn btn-danger-ghost btn-sm" type="button" data-action="admin-dl-reject" data-id="' + esc(d.id) + '">반려</button>' +
      '</div>' +
    '</article>';
  }).join('') : '<div class="adm-empty">승인 대기 중인 시험·과제 제보가 없어요.</div>';
  return '<section class="section" id="dl-pending-sec">' +
    '<div class="section-head"><h2>시험·과제 승인 대기</h2><span class="section-meta">' + pend.length + '건</span></div>' +
    '<p class="hint" style="margin:0 2px 8px">학회원이 제보한 시험·과제 일정이에요. <b>승인</b>하면 전체 알림판에 공개되고, <b>반려</b>하면 제보자에게 사유가 알림으로 전달돼요. (임원진이 직접 등록한 일정은 바로 공개돼요)</p>' +
    '<div class="stack">' + rows + '</div>' +
  '</section>';
}
function openDlRejectSheet(id) {
  const d = (state.dlPending || []).filter(function (x) { return x.id === id; })[0];
  if (!d) { toast('제보를 찾을 수 없어요.'); return; }
  openSheet({
    eyebrow: 'REJECT DEADLINE',
    title: '제보 반려',
    bodyHtml: '<p class="form-hint" style="margin-top:0"><b>' + esc(d.course_name) + ' · ' + esc(d.title) + '</b><br>' + esc(d.submitter_label || '제보자') + ' 님에게 반려 사유가 알림으로 전달돼요.</p>' +
      '<form data-form="dl-reject" data-id="' + esc(id) + '" autocomplete="off">' +
        '<label class="field"><span>반려 사유 <b>*</b> (200자)</span><textarea name="reason" maxlength="200" rows="3" placeholder="예: 같은 과목·분반이 아니에요 / 일시가 수강편람과 달라요" required></textarea></label>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-danger-ghost btn-block" type="submit">반려 보내기</button></div>' +
      '</form>',
  });
}
async function handleAdminDlRejectSubmit(form) {
  const id = form.dataset.id || '';
  const reason = String(new FormData(form).get('reason') || '').trim();
  if (!reason) return showFormError(form, '반려 사유를 적어 주세요.');
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '처리 중…');
  try {
    await state.store.reviewCourseDeadline(id, 'reject', reason);
    closeSheet();
    toast('제보를 반려했어요. 사유가 제보자에게 전달돼요.', 'success');
    await refreshAdmin();
  } catch (err) {
    setBusy(btn, false);
    showFormError(form, friendlyError(err));
  }
}
async function approveDeadlineFlow(id) {
  const d = (state.dlPending || []).filter(function (x) { return x.id === id; })[0];
  if (!d) return;
  openConfirmSheet({
    eyebrow: 'APPROVE DEADLINE',
    title: '제보 승인',
    message: '<b>' + esc(d.course_name) + ' · ' + esc(d.title) + '</b><br>' + esc(d.professor) + ' · ' + esc(dlAdmWhen(d.due_at)) + '<br><br>승인하면 <b>전체 시험·과제 알림판</b>에 바로 공개되고 ' + esc(d.submitter_label || '제보자') + ' 님에게 알림이 가요.',
    confirmLabel: '승인하고 공개하기',
    action: 'admin-dl-approve-confirm',
    attrs: { id: id },
  });
}
async function confirmDeadlineApprove(id) {
  if (state.dlBusy) return;
  state.dlBusy = true;
  try {
    await state.store.reviewCourseDeadline(id, 'approve', null);
    closeSheet();
    toast('승인했어요. 전체 시험·과제 알림판에 공개됐어요.', 'success');
    await refreshAdmin();
  } catch (err) {
    toast('승인하지 못했어요: ' + friendlyError(err), 'error');
  } finally { state.dlBusy = false; }
}

function viewEvents() {
  const notices = sortedNotices();
  const events = sortedEvents();
  const dlPending = dlPendingCardHtml();

  const canEditTop = !!(state.memberObj && (state.memberObj.is_owner || state.memberObj.exec_tier === 'president' || state.memberObj.exec_tier === 'lead'));
  const noticeCard = '<section class="section">' +
    '<div class="section-head"><h2>공지 관리</h2><span class="section-meta">' + notices.length + '개 · 임원진만 작성</span></div>' +
    '<div style="display:grid;grid-template-columns:' + (canEditTop ? '1fr 1fr' : '1fr') + ';gap:8px">' +
      '<button class="btn btn-primary btn-block" type="button" data-action="admin-notice-form">+ 공지 작성</button>' +
      (canEditTop ? '<button class="btn btn-dark btn-block" type="button" data-action="admin-event-add">+ 일정 추가</button>' : '') +
    '</div>' +
    '<div class="stack" style="margin-top:10px">' +
      (notices.length ? notices.map(function (n) {
        return '<article class="adm-row">' +
          '<div class="adm-row-main">' +
            '<div class="adm-row-title"><span class="chip-ghost">' + esc(n.category) + '</span>' + (n.is_sample ? '<span class="tag tag-sample">예시</span>' : '') + (n.pinned ? '<span class="pin">고정</span>' : '') + '</div>' +
            '<p class="adm-row-h">' + esc(n.title) + '</p>' +
            '<p class="adm-row-sub">' + esc(fmtShortDate(n.created_at)) + ' · ' + esc(n.author || '운영진') + '</p>' +
          '</div>' +
          '<div class="adm-row-actions">' +
            '<button class="btn btn-ghost btn-sm" type="button" data-action="admin-notice-pin" data-id="' + esc(n.id) + '" data-pinned="' + (n.pinned ? 'true' : 'false') + '">' + (n.pinned ? '고정 해제' : '상단 고정') + '</button>' +
            '<button class="btn btn-danger-ghost btn-sm" type="button" data-action="admin-notice-delete" data-id="' + esc(n.id) + '" data-title="' + esc(n.title) + '">삭제</button>' +
          '</div>' +
        '</article>';
      }).join('') : '<div class="adm-empty">등록된 공지가 없어요.</div>') +
    '</div>' +
    '<p class="hint">공지 작성·수정·삭제는 <b>임원진만</b> 할 수 있어요. 일반 어플은 읽기 전용이에요.</p>' +
  '</section>';

  const eventCards = events.map(function (ev) {
    const tasks = tasksForEvent(ev.id);
    const doneCnt = tasks.filter(function (t) { return !!t.done; }).length;
    const dateTxt = ev.date_precision === 'month' ? (ev.date_label || (ev.starts_on ? fmtShortDate(ev.starts_on).slice(0, 7) : '월 예정')) : fmtShortDate(ev.starts_on);
    return '<article class="adm-event">' +
      '<div class="adm-event-top">' +
        '<div class="adm-row-main">' +
          '<div class="adm-row-title"><span class="adm-pill ' + ((ev.status === '완료') ? 'done' : (ev.status === '조정중' || ev.status === '준비중' ? 'open' : 'member')) + '">' + esc(ev.status || '예정') + '</span><span class="chip-ghost">' + esc(ev.category || '') + '</span>' + (ev.status_note ? '<span class="status-note">' + esc(ev.status_note) + '</span>' : '') + '</div>' +
          '<h3 class="adm-row-h">' + esc(ev.title) + '</h3>' +
          '<p class="adm-row-sub">' + esc(dateTxt) + (ev.event_time ? ' · ' + esc(ev.event_time) : '') + (ev.location ? ' · ' + esc(ev.location) : '') + ' · 참여버튼 ' + eventJoinBadgeHtml(ev) + '</p>' +
          (ev.description ? '<p class="adm-row-body">' + esc(ev.description) + '</p>' : '') +
        '</div>' +
        '<div class="adm-row-actions">' +
          '<button class="btn btn-soft btn-sm" type="button" data-action="admin-event-edit" data-id="' + esc(ev.id) + '">수정</button>' +
          '<button class="btn btn-danger-ghost btn-sm" type="button" data-action="admin-event-delete" data-id="' + esc(ev.id) + '" data-title="' + esc(ev.title) + '">삭제</button>' +
        '</div>' +
      '</div>' +
      '<div class="adm-task-list">' +
        (tasks.length ? tasks.map(function (t) {
          const done = !!t.done;
          return '<div class="adm-task' + (done ? ' done' : '') + '">' +
            '<button class="task-check" type="button" data-action="admin-task-toggle" data-id="' + esc(t.id) + '" data-done="' + (done ? 'true' : 'false') + '" aria-pressed="' + done + '" aria-label="' + esc(t.title) + ' 완료 토글">' + (done ? ICON.check : '') + '</button>' +
            '<span class="task-title">' + esc(t.title) + '</span>' +
            '<button class="task-del" type="button" data-action="admin-task-delete" data-id="' + esc(t.id) + '" data-title="' + esc(t.title) + '" aria-label="할 일 삭제">' + ICON.close + '</button>' +
          '</div>';
        }).join('') : '<p class="task-empty">아직 체크리스트가 없어요.</p>') +
        '<button class="task-add" type="button" data-action="admin-task-add" data-id="' + esc(ev.id) + '" data-title="' + esc(ev.title) + '">+ 할 일 추가</button>' +
      '</div>' +
    '</article>';
  }).join('');

  const canEditEvents = !!(state.memberObj && (state.memberObj.is_owner || state.memberObj.exec_tier === 'president' || state.memberObj.exec_tier === 'lead'));
  const eventCard = '<section class="section">' +
    '<div class="section-head"><h2>행사 · 달력 관리</h2>' + (canEditEvents ? '<button class="btn btn-primary btn-sm" type="button" data-action="admin-event-add">+ 일정 추가</button>' : '<span class="section-meta">회장단·부장단 전용</span>') + '</div>' +
    (!canEditEvents ? '<div class="adm-card" style="margin-bottom:10px"><p class="adm-note" style="margin:0">' + ICON.lock + '<span>히드라 행사판 일정 작성·수정은 <b>회장단·부장단</b>만 가능해요.</span></p></div>' : '') +
    '<div class="stack">' + (eventCards || '<div class="adm-empty">등록된 행사가 없어요.</div>') + '</div>' +
    '<p class="hint">상태·상태 메모·날짜·날짜 라벨·설명을 수정하고, 준비 체크리스트를 추가·토글·삭제할 수 있어요. (일반 어플에서는 읽기 전용)</p>' +
  '</section>';

  /* ----- 독서클럽 · 모임 공지 관리 (v2.0) ----- */
  const club = CLUB_ORDER.indexOf(state.club) >= 0 ? state.club : '독서클럽';
  const clubChips = '<div class="chip-scroll">' + CLUB_ORDER.map(function (k) {
    return '<button class="chip' + (club === k ? ' active' : '') + '" type="button" data-action="club-tab" data-club="' + esc(k) + '">' + esc(clubLabel(k)) + '</button>';
  }).join('') + '</div>';
  const notes = clubNotesFor(club);
  const meetups = clubMeetupsFor(club);

  const noteRows = notes.length ? notes.map(function (n) {
    return '<article class="adm-row adm-col">' +
      '<div class="adm-row-main">' +
        '<div class="adm-row-title"><span class="adm-pill ' + (n.kind === '공지' ? 'exec' : 'member') + '">' + esc(n.kind || '기록') + '</span><span class="chip-ghost">' + esc(clubLabel(n.club || '')) + '</span>' + (n.is_sample ? '<span class="tag tag-sample">예시</span>' : '') + '</div>' +
        '<h3 class="adm-row-h">' + esc(n.title) + '</h3>' +
        '<p class="adm-row-body">' + esc(n.body) + '</p>' +
        '<p class="adm-row-sub">' + esc(fmtShortDate(n.created_at)) + '</p>' +
      '</div>' +
      '<div class="adm-row-actions">' +
        '<button class="btn btn-soft btn-sm" type="button" data-action="club-note-edit" data-id="' + esc(n.id) + '">수정</button>' +
        '<button class="btn btn-danger-ghost btn-sm" type="button" data-action="club-note-delete" data-id="' + esc(n.id) + '" data-title="' + esc(n.title) + '">삭제</button>' +
      '</div>' +
    '</article>';
  }).join('') : '<div class="adm-empty">' + esc(clubLabel(club)) + ' 공지·기록이 없어요.</div>';

  const meetupRows = meetups.length ? meetups.map(function (m) {
    return '<article class="adm-row adm-col">' +
      '<div class="adm-row-main">' +
        '<div class="adm-row-title"><span class="adm-pill open">' + esc(sportLabel(m.sport || '모임')) + '</span><span class="chip-ghost">' + esc(clubLabel(m.club || '')) + '</span>' + (m.is_sample ? '<span class="tag tag-sample">예시</span>' : '') + '</div>' +
        '<h3 class="adm-row-h">' + esc(m.title) + '</h3>' +
        '<p class="adm-row-sub">' + esc(m.meet_date || '') + ' ' + esc(m.meet_time || '') + ' · ' + esc(m.place || '장소 미정') + ' · 정원 ' + esc(String(m.capacity || 6)) + '명' + (m.zoom_link ? ' · Discord ' + esc(m.zoom_link) : '') + '</p>' +
        (m.description ? '<p class="adm-row-body">' + esc(m.description) + '</p>' : '') +
      '</div>' +
      '<div class="adm-row-actions">' +
        '<button class="btn btn-soft btn-sm" type="button" data-action="club-meetup-edit" data-id="' + esc(m.id) + '">수정</button>' +
        '<button class="btn btn-danger-ghost btn-sm" type="button" data-action="admin-delete-meetup" data-id="' + esc(m.id) + '" data-title="' + esc(m.title) + '">삭제</button>' +
      '</div>' +
    '</article>';
  }).join('') : '<div class="adm-empty">' + esc(clubLabel(club)) + ' 모임이 없어요.</div>';

  const clubCard = '<section class="section">' +
    '<div class="section-head"><h2>독서클럽 · 모임 공지 관리</h2><span class="section-meta">임원진 전용 작성</span></div>' +
    clubChips +
    '<div class="adm-card">' +
      '<p class="adm-note">' + ICON.book + '<span><b>일반 학회원은 읽기 + 참가 신청만</b> 할 수 있어요. <b>독서클럽</b>의 이달의 책 · 모임 · 한 줄 평 · 공지는 임원진만 열고 수정할 수 있어요. (다른 모임의 공지·기록도 임원진만 작성)</span></p>' +
      '<div class="btn-row" style="margin-top:10px">' +
        '<button class="btn btn-primary" type="button" data-action="club-note-add" data-club="' + esc(club) + '">+ ' + (club === '독서클럽' ? '독서클럽 공지·기록 작성' : '공지·기록 작성') + '</button>' +
        '<button class="btn btn-dark" type="button" data-action="club-meetup-add" data-club="' + esc(club) + '">+ ' + (club === '독서클럽' ? '이달의 책 · 모임 열기' : '모임 열기') + '</button>' +
      '</div>' +
    '</div>' +
    '<div class="section-head" style="margin-top:14px"><h2>' + esc(clubLabel(club)) + ' 공지 · 기록</h2><span class="section-meta">' + notes.length + '개</span></div>' +
    '<div class="stack">' + noteRows + '</div>' +
    '<div class="section-head" style="margin-top:18px"><h2>' + esc(clubLabel(club)) + ' 모임 · 일정</h2><span class="section-meta">' + meetups.length + '개</span></div>' +
    '<div class="stack">' + meetupRows + '</div>' +
  '</section>';

  return dlPending + noticeCard + eventCard + clubCard;
}

/* ---------- 공지 · 행사 · 모임 시트 ---------- */

function openAdminReplySheet(inqId) {
  const item = (state.inquiries || []).filter(function (i) { return i.id === inqId; })[0];
  if (!item) { toast('문의를 찾을 수 없어요.'); return; }
  const body = '' +
    '<div class="detail">' +
      '<div class="post-tags"><span class="tag" style="--tag-color:#0038C7;--tag-bg:#E8EFFF">' + esc(item.dept) + '</span><span class="chip-ghost">' + esc(item.category) + '</span>' + (item.anonymous ? '<span class="tag tag-sample">익명</span>' : '') + '</div>' +
      '<h3 class="detail-title" style="font-size:17px">' + esc(item.title) + '</h3>' +
      '<p class="detail-host">' + (item.anonymous ? '익명 문의' : esc(item.sender_name || '보낸 사람 미기재')) + (item.contact ? ' · ' + esc(item.contact) : '') + ' · ' + esc(fmtDateTime(item.created_at)) + '</p>' +
      '<div class="detail-block"><h4>문의 내용</h4><p class="detail-desc">' + esc(item.body) + '</p></div>' +
      '<form data-form="admin-reply" data-id="' + esc(item.id) + '">' +
        '<label class="field"><span>임원진 답변 <b>*</b></span><textarea name="reply" maxlength="1500" rows="6" placeholder="학회원에게 전달할 답변을 적어 주세요." required>' + esc(item.reply || '') + '</textarea></label>' +
        '<p class="form-hint">답변을 등록하면 문의 상태가 <b>답변완료</b>로 바뀌고, 학회원의 <b>보낸 문의 내역</b>에 표시돼요.</p>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">답변 등록 · 답변완료</button></div>' +
      '</form>' +
    '</div>';
  openSheet({ eyebrow: 'REPLY', title: '문의 답변', bodyHtml: body });
}

function openAdminNoticeSheet() {
  const events = sortedEvents();
  const evOptions = '<option value="">관련 행사 없음 (선택)</option>' + events.map(function (e) {
    return '<option value="' + esc(e.id) + '">' + esc(fmtShortDate(e.starts_on) + ' · ' + e.title) + '</option>';
  }).join('');
  openSheet({
    eyebrow: 'ADMIN · NOTICE',
    title: '공지 작성',
    bodyHtml: '' +
      '<form data-form="admin-notice">' +
        '<div class="field"><span>분류 <b>*</b></span><div class="chip-wrap">' + NOTICE_CATS.map(function (c, i) {
          return '<label class="chip-check"><input type="radio" name="category" value="' + esc(c) + '"' + (i === 0 ? ' checked' : '') + '><span>' + esc(c) + '</span></label>';
        }).join('') + '</div></div>' +
        '<label class="field"><span>제목 <b>*</b></span><input name="title" maxlength="80" placeholder="공지 제목" required></label>' +
        '<label class="field"><span>내용 <b>*</b></span><textarea name="body" maxlength="1500" rows="6" placeholder="공지 내용을 적어 주세요." required></textarea></label>' +
        '<label class="field"><span>관련 행사 (선택)</span><select name="event_id">' + evOptions + '</select></label>' +
        ((state.memberObj && (state.memberObj.is_owner || state.memberObj.exec_tier === 'president' || state.memberObj.exec_tier === 'lead'))
          ? '<div style="margin-top:10px;padding:12px;border-radius:14px;background:var(--bg-soft,#F4F7FC);border:1px solid var(--line)">' +
              '<label class="switch-row" style="margin:0"><input type="checkbox" id="notice-also-event" name="also_event"><span class="switch-ui" aria-hidden="true"></span>' +
                '<span>달력 · 히드라 행사판에도 같이 등록<small>켜면 아래 날짜·시간·위치·구글폼으로 일정이 자동 생성돼요.</small></span></label>' +
              '<div id="notice-event-fields" style="display:none;margin-top:10px">' +
                '<div class="field-row">' +
                  '<label class="field" style="margin-top:0"><span>날짜</span><input name="ev_starts_on" type="date"></label>' +
                  '<label class="field" style="margin-top:0"><span>시간</span><input name="ev_time" maxlength="60" placeholder="예: 18:00 ~ 20:00"></label>' +
                '</div>' +
                '<label class="field"><span>위치</span><input name="ev_location" maxlength="100" placeholder="예: 제3공학관 304호"></label>' +
                ((state.memberObj && (state.memberObj.is_owner || state.memberObj.exec_tier === 'president' || state.memberObj.exec_tier === 'lead'))
                  ? joinModeFieldsHtml('ev', 'off', null, '')
                  : '') +
              '</div>' +
            '</div>'
          : '') +
        '<label class="field"><span>작성자</span><input name="author" maxlength="20" value="' + esc((state.memberObj && state.memberObj.name) || '운영진') + '" placeholder="운영진"></label>' +
        '<label class="switch-row"><input type="checkbox" name="pinned"><span class="switch-ui" aria-hidden="true"></span><span>상단 고정<small>공지 목록 맨 위에 고정돼요.</small></span></label>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">공지 올리기</button></div>' +
      '</form>',
  });
}

async function openAdminEventSheet(eventId) {
  const isAdd = !eventId;
  const ev = isAdd
    ? { id: '', title: '', category: '행사', status: '예정', status_note: '', starts_on: '', date_label: '', event_time: '', location: '', description: '', join_enabled: false, join_url: '', join_mode: 'off', join_open_at: null }
    : (state.data.events || []).filter(function (e) { return e.id === eventId; })[0];
  if (!ev) { toast('행사를 찾을 수 없어요.'); return; }
  let joinUrl = '';
  if (!isAdd) {
    /* v2.3.1 — 비공개 링크는 admin_get_event_join_url 로만 가져와 수정 시 링크가 날아가지 않게 유지 */
    try {
      const link = await state.store.getEventJoinUrl(eventId);
      if (link && typeof link.join_url === 'string') joinUrl = link.join_url;
    } catch (e) {
      toast('기존 참여 링크를 불러오지 못했어요: ' + friendlyError(e), 'error');
    }
  }
  const jm = eventJoinModeOf(ev);
  openSheet({
    eyebrow: isAdd ? 'ADMIN · NEW EVENT' : 'ADMIN · EVENT',
    title: isAdd ? '새 일정 추가' : '행사 수정',
    bodyHtml: '' +
      '<form data-form="admin-event" data-id="' + esc(ev.id || '') + '" data-mode="' + (isAdd ? 'add' : 'edit') + '">' +
        '<label class="field" style="margin-top:0"><span>행사명 <b>*</b></span><input name="title" maxlength="80" placeholder="예: 27-1 개강총회" value="' + esc(ev.title || '') + '" required></label>' +
        '<div class="field-row">' +
          '<label class="field"><span>분류 <b>*</b></span><select name="category">' + ['행사', '학술', '견학', '친목'].map(function (c) {
            return '<option value="' + c + '"' + ((ev.category || '행사') === c ? ' selected' : '') + '>' + c + '</option>';
          }).join('') + '</select></label>' +
          '<label class="field"><span>상태 <b>*</b></span><select name="status">' + EVENT_STATUSES.map(function (s) {
            return '<option value="' + esc(s) + '"' + (ev.status === s ? ' selected' : '') + '>' + esc(s) + '</option>';
          }).join('') + '</select></label>' +
        '</div>' +
        '<div class="field-row">' +
          '<label class="field"><span>날짜</span><input name="starts_on" type="date" value="' + esc(ev.starts_on ? String(ev.starts_on).slice(0, 10) : '') + '"></label>' +
          '<label class="field"><span>날짜 라벨</span><input name="date_label" maxlength="40" placeholder="예: 4월 예정" value="' + esc(ev.date_label || '') + '"></label>' +
        '</div>' +
        '<div class="field-row">' +
          '<label class="field"><span>시간</span><input name="event_time" maxlength="60" placeholder="예: 18:00 ~ 20:00" value="' + esc(ev.event_time || '') + '"></label>' +
          '<label class="field"><span>위치</span><input name="location" maxlength="100" placeholder="예: 제3공학관 304호" value="' + esc(ev.location || '') + '"></label>' +
        '</div>' +
        '<label class="field"><span>상태 메모 (선택)</span><input name="status_note" maxlength="80" placeholder="예: 2/25 신환회 이후" value="' + esc(ev.status_note || '') + '"></label>' +
        '<label class="field"><span>내용</span><textarea name="description" maxlength="600" rows="3" placeholder="참가 안내, 준비물 등">' + esc(ev.description || '') + '</textarea></label>' +
        joinModeFieldsHtml('ev', jm, ev.join_open_at, joinUrl) +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">' + (isAdd ? '일정 등록하기' : '행사 정보 저장') + '</button></div>' +
      '</form>',
  });
}

function openAdminTaskSheet(eventId, evTitle) {
  openSheet({
    eyebrow: 'ADMIN · CHECKLIST',
    title: '할 일 추가',
    bodyHtml: '' +
      (evTitle ? '<p class="form-hint" style="margin-top:4px"><b>' + esc(evTitle) + '</b> 준비 체크리스트에 추가합니다.</p>' : '') +
      '<form data-form="admin-task" data-event-id="' + esc(eventId) + '">' +
        '<label class="field"><span>할 일 <b>*</b></span><input name="title" maxlength="80" placeholder="예: 장소 예약 확인" required></label>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">추가하기</button></div>' +
      '</form>',
  });
}

function openAdminStampReviewSheet(reqId) {
  const r = (state.stampRequests || []).filter(function (x) { return x.id === reqId; })[0];
  if (!r) { toast('요청을 찾을 수 없어요.'); return; }
  openSheet({
    eyebrow: 'ADMIN · STAMP',
    title: '스탬프 인증 승인',
    bodyHtml: '' +
      '<div class="panel" style="box-shadow:none;border-color:var(--line);padding:4px 14px;margin-top:4px">' +
        '<div class="info-row"><span class="info-k">회원</span><span class="info-v">' + esc(r.member_name || '회원') + (r.student_id ? ' · ' + esc(r.student_id) : '') + '</span></div>' +
        '<div class="info-row"><span class="info-k">메모</span><span class="info-v">' + esc(r.note || '메모 없음') + '</span></div>' +
        '<div class="info-row"><span class="info-k">보낸 시각</span><span class="info-v">' + esc(fmtDateTime(r.created_at)) + '</span></div>' +
      '</div>' +
      '<form data-form="admin-stamp-review" data-id="' + esc(r.id) + '">' +
        '<label class="field"><span>행사 라벨 (스탬프 이름) <b>*</b></span><input name="event_label" maxlength="80" value="' + esc(r.note || '스티커 인증') + '" required></label>' +
        '<p class="form-hint">승인하면 이 라벨로 <b>스탬프 적립 1건</b>이 해당 회원에게 추가돼요. 같은 라벨의 적립이 이미 있으면 중복 추가되지 않아요.</p>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">승인 · 스탬프 확정</button></div>' +
      '</form>',
  });
}

/* ---------- 독서클럽 · 모임 공지/모임 시트 ---------- */

function openClubNoteSheet(mode, opts) {
  const o = opts || {};
  const club = o.club || state.club || '독서클럽';
  const note = o.note || null;
  const title = note ? '공지 · 기록 수정' : '공지 · 기록 작성';
  openSheet({
    eyebrow: 'CLUB · NOTE',
    title: title,
    bodyHtml: '' +
      '<form data-form="club-note" data-id="' + esc(note ? note.id : '') + '">' +
        '<label class="field" style="margin-top:0"><span>모임(클럽) <b>*</b></span><select name="club">' + CLUB_ORDER.map(function (k) {
          return '<option value="' + esc(k) + '"' + ((note ? note.club : club) === k ? ' selected' : '') + '>' + esc(clubLabel(k)) + '</option>';
        }).join('') + '</select></label>' +
        '<div class="field"><span>분류 <b>*</b></span><div class="chip-wrap">' + ['공지', '기록'].map(function (k, i) {
          const on = note ? (note.kind === k) : (i === 0);
          return '<label class="chip-check"><input type="radio" name="kind" value="' + esc(k) + '"' + (on ? ' checked' : '') + '><span>' + esc(k) + '</span></label>';
        }).join('') + '</div></div>' +
        '<label class="field"><span>제목 <b>*</b></span><input name="title" maxlength="80" value="' + esc(note ? note.title : '') + '" placeholder="예: 27-1 3월 이달의 책 《클린 코드》" required></label>' +
        '<label class="field"><span>내용 <b>*</b></span><textarea name="body" maxlength="1200" rows="5" placeholder="공지 또는 한 줄 평 · 기록 내용을 적어 주세요." required>' + esc(note ? note.body : '') + '</textarea></label>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">' + (note ? '수정 저장' : '올리기') + '</button></div>' +
      '</form>',
  });
}

function openClubMeetupSheet(mode, opts) {
  const o = opts || {};
  const club = o.club || state.club || '독서클럽';
  const m = o.meetup || null;
  const useClub = m ? m.club : club;
  const sports = CLUB_SPORTS[useClub] || CLUB_SPORTS['독서클럽'];
  openSheet({
    eyebrow: 'CLUB · MEETUP',
    title: m ? '모임 · 책 픽 수정' : (useClub === '독서클럽' ? '이달의 책 · 모임 열기' : '모임 열기'),
    bodyHtml: '' +
      '<form data-form="club-meetup" data-id="' + esc(m ? m.id : '') + '">' +
        '<label class="field" style="margin-top:0"><span>모임(클럽) <b>*</b></span><select name="club" id="club-meetup-club">' + CLUB_ORDER.map(function (k) {
          return '<option value="' + esc(k) + '"' + (useClub === k ? ' selected' : '') + '>' + esc(clubLabel(k)) + '</option>';
        }).join('') + '</select></label>' +
        '<label class="field"><span>분류 (책 분야 · 운동 종목 등) <b>*</b></span><select name="sport">' + sports.map(function (sp) {
          return '<option value="' + esc(sp) + '"' + ((m && m.sport === sp) ? ' selected' : '') + '>' + esc(sportLabel(sp)) + '</option>';
        }).join('') + '</select></label>' +
        '<label class="field"><span>제목 <b>*</b></span><input name="title" maxlength="80" value="' + esc(m ? m.title : '') + '" placeholder="예: 이달의 책 《클린 코드》 함께 읽기" required></label>' +
        '<div class="field-row">' +
          '<label class="field"><span>날짜 <b>*</b></span><input name="meet_date" type="date" value="' + esc(m ? String(m.meet_date || '').slice(0, 10) : '') + '" required></label>' +
          '<label class="field"><span>시간</span><input name="meet_time" type="time" value="' + esc(m ? (m.meet_time || '') : '') + '"></label>' +
        '</div>' +
        '<label class="field"><span>장소 <b>*</b></span><input name="place" maxlength="80" value="' + esc(m ? (m.place || '') : '') + '" placeholder="예: Discord 공부방 / 과방 B107" required></label>' +
        '<label class="field"><span>정원 <b>*</b></span><input name="capacity" type="number" min="2" max="30" inputmode="numeric" value="' + esc(String(m ? (m.capacity || 8) : 8)) + '" required></label>' +
        '<label class="field"><span>설명 (선택)</span><textarea name="description" maxlength="600" rows="3" placeholder="책 소개, 읽는 범위, 모임 방식 등을 적어 주세요.">' + esc(m ? (m.description || '') : '') + '</textarea></label>' +
        '<label class="field"><span>Discord 초대 링크 (공부방 · 온라인 모임, 선택)</span><input name="zoom_link" maxlength="300" value="' + esc(m ? (m.zoom_link || '') : '') + '" placeholder="https://discord.gg/..."></label>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">' + (m ? '수정 저장' : '모임 열기') + '</button></div>' +
      '</form>',
  });
}

/* ============================================================
   14. 스탬프 (stamps)
============================================================ */

function viewStamps() {
  const codes = state.stampCodes || [];
  const reqs = state.stampRequests || [];
  const now = Date.now();
  const codeState = function (c) {
    if (!c.is_active) return { cls: 'member', label: '비활성' };
    if (c.expires_at && new Date(c.expires_at).getTime() <= now) return { cls: 'open', label: '만료' };
    return { cls: 'done', label: '활성' };
  };

  const issueForm = '<section class="section">' +
    '<div class="section-head"><h2>스탬프 코드 발급</h2><span class="section-meta">4자리 숫자</span></div>' +
    '<div class="adm-card">' +
      '<form data-form="admin-stamp-code">' +
        '<div class="field-row">' +
          '<label class="field" style="margin-top:0"><span>코드 (4자리) <b>*</b></span><input name="code" inputmode="numeric" maxlength="4" placeholder="예: 2701" autocomplete="off" required></label>' +
          '<label class="field" style="margin-top:0"><span>유효기간</span><select name="days"><option value="1">1일</option><option value="7">7일</option><option value="30" selected>30일</option><option value="0">무기한</option></select></label>' +
        '</div>' +
        '<label class="field"><span>행사 이름 (라벨) <b>*</b></span><input name="event_label" maxlength="80" placeholder="예: 3/9 개강총회" required></label>' +
        '<p class="form-hint">같은 코드를 다시 발급하면 행사 이름·만료일을 덮어쓰고 다시 활성화해요.</p>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">스탬프 코드 발급</button></div>' +
      '</form>' +
    '</div>' +
  '</section>';

  const codeList = '<section class="section">' +
    '<div class="section-head"><h2>발급된 코드</h2><span class="section-meta">' + codes.length + '개</span></div>' +
    (codes.length ? '<div class="stack">' + codes.map(function (c) {
      const st = codeState(c);
      const expTxt = c.expires_at ? ('만료 ' + fmtDateTime(c.expires_at)) : '만료 없음';
      return '<article class="adm-row">' +
        '<div class="adm-row-main">' +
          '<div class="adm-row-title"><strong class="adm-code-num">' + esc(c.code) + '</strong><span class="adm-pill ' + st.cls + '">' + st.label + '</span></div>' +
          '<p class="adm-row-sub">' + esc(c.event_label || '행사 이름 없음') + ' · ' + esc(expTxt) + '</p>' +
        '</div>' +
        '<div class="adm-row-actions">' +
          (c.is_active
            ? '<button class="btn btn-ghost btn-sm" type="button" data-action="admin-stamp-active" data-code="' + esc(c.code) + '" data-active="true">만료 처리</button>'
            : '<button class="btn btn-soft btn-sm" type="button" data-action="admin-stamp-active" data-code="' + esc(c.code) + '" data-active="false">다시 활성화</button>') +
          '<button class="btn btn-danger-ghost btn-sm" type="button" data-action="admin-stamp-delete" data-code="' + esc(c.code) + '">삭제</button>' +
        '</div>' +
      '</article>';
    }).join('') + '</div>' : '<div class="adm-empty">아직 발급한 스탬프 코드가 없어요.</div>') +
  '</section>';

  const reqList = '<section class="section">' +
    '<div class="section-head"><h2>사진 인증 요청</h2><span class="section-meta">' + reqs.length + '건</span></div>' +
    (reqs.length ? '<div class="stack">' + reqs.map(function (r) {
      const pending = r.status === '확인 대기';
      const cls = r.status === '확정' ? 'done' : (r.status === '반려' ? 'open' : 'member');
      return '<article class="adm-row adm-col">' +
        '<div class="adm-row-main">' +
          '<div class="adm-row-title"><strong>' + esc(r.member_name || '회원') + '</strong>' +
            (r.student_id ? '<span class="chip-ghost">' + esc(r.student_id) + '</span>' : '') +
            '<span class="adm-pill ' + cls + '">' + esc(r.status || '확인 대기') + '</span></div>' +
          '<p class="adm-row-body">' + esc(r.note || '메모 없음') + '</p>' +
          '<p class="adm-row-sub">' + esc(fmtDateTime(r.created_at)) + (r.event_label ? ' · 라벨 ' + esc(r.event_label) : '') + (r.reviewed_at ? ' · 검토 ' + esc(r.reviewed_by || '') + ' ' + esc(fmtShortDate(r.reviewed_at)) : '') + '</p>' +
        '</div>' +
        (pending
          ? '<div class="adm-row-actions">' +
              '<button class="btn btn-primary btn-sm" type="button" data-action="admin-stamp-approve" data-id="' + esc(r.id) + '">승인</button>' +
              '<button class="btn btn-danger-ghost btn-sm" type="button" data-action="admin-stamp-reject" data-id="' + esc(r.id) + '" data-name="' + esc(r.member_name || '') + '">반려</button>' +
            '</div>'
          : '') +
      '</article>';
    }).join('') + '</div>' : '<div class="adm-empty">대기 중인 사진 인증 요청이 없어요.</div>') +
    '<p class="hint">승인하면 해당 회원에게 <b>행사 라벨이 같은 스탬프 적립</b>이 이미 있을 때를 빼고 1건이 추가돼요.</p>' +
  '</section>';

  return issueForm + codeList + reqList;
}

/* ============================================================
   15. 글 관리 (posts)
============================================================ */

function viewPosts() {
  const tab = state.postTab || 'recruit';
  const tabs = '<div class="seg seg-4" role="tablist" aria-label="글 관리 분류">' +
    [['recruit', '조원 찾기'], ['anon', '익명 게시판'], ['sport', '모임·번개'], ['event', '이벤트']].map(function (t) {
      const on = tab === t[0];
      return '<button class="seg-btn' + (on ? ' active' : '') + '" type="button" role="tab" aria-selected="' + on + '" data-action="post-tab" data-tab="' + t[0] + '">' + t[1] + '</button>';
    }).join('') + '</div>';

  let body = '';
  if (tab === 'event') {
    const evs = (state.data.eventPosts || []).slice().sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
    body = '<p class="adm-note">' + ICON.info + '<span>이벤트 게시판은 <b>로그인한 학회원 누구나</b> 글을 올려요(족보·자료 / 밥약 / 자유·나눔). 임원진은 <b>삭제</b>만 할 수 있고, 연락처(event_board_contacts)는 함께 삭제돼요.</span></p>' +
      '<div class="stack" style="margin-top:10px">' + (evs.length ? evs.map(function (p) {
        return '<article class="adm-row adm-col">' +
          '<div class="adm-row-main">' +
            '<div class="adm-row-title"><span class="chip-ghost">' + esc(p.tag || '기타') + '</span>' +
              '<span class="adm-pill ' + (p.status === 'closed' ? 'member' : 'done') + '">' + (p.status === 'closed' ? '마감' : '진행중') + '</span>' +
              (p.is_sample ? '<span class="tag tag-sample">예시</span>' : '') + '</div>' +
            '<h3 class="adm-row-h">' + esc(p.title) + '</h3>' +
            (p.body ? '<p class="adm-row-body">' + esc(p.body) + '</p>' : '') +
            '<p class="adm-row-sub">' + esc(p.author_name || '학회원') + (p.author_year ? ' · ' + esc(p.author_year) : '') + ' · ' + esc(fmtDateTime(p.created_at)) + '</p>' +
          '</div>' +
          '<div class="adm-row-actions">' +
            '<button class="btn btn-danger-ghost btn-sm" type="button" data-action="admin-delete-event-post" data-id="' + esc(p.id) + '" data-title="' + esc(p.title) + '">삭제</button>' +
          '</div>' +
        '</article>';
      }).join('') : '<div class="adm-empty">이벤트 글이 없어요.</div>') + '</div>' +
      '<p class="hint">연락처는 게시판 글에 포함되지 않아요(비공개 테이블 · 로그인한 학회원만 조회).</p>';
  } else if (tab === 'anon') {
    const posts = (state.data.anonPosts || []).slice().sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
    body = '<p class="adm-note">' + ICON.mask + '<span><b>익명 유지:</b> 익명 글·댓글에는 작성자(회원 id·이름·학번) 컬럼이 애초에 없어요. 임원진도 작성자를 볼 수 없고, <b>삭제만</b> 할 수 있어요.</span></p>' +
      '<div class="stack" style="margin-top:10px">' + (posts.length ? posts.map(function (p) {
        const open = state.openAnon === p.id;
        const cs = (state.anonComments && state.anonComments[p.id]) || null;
        let commentsHtml = '';
        if (open) {
          if (!cs) commentsHtml = '<div class="adm-comment-empty">댓글을 불러오는 중…</div>';
          else if (!cs.length) commentsHtml = '<div class="adm-comment-empty">등록된 댓글이 없어요.</div>';
          else commentsHtml = cs.map(function (c) {
            return '<div class="adm-comment">' +
              '<div class="adm-comment-head"><span class="anon-tag"><span class="avatar">?</span>' + esc(c.auto_tag || '익명') + '</span>' + (c.is_sample ? '<span class="tag tag-sample">예시</span>' : '') +
                '<time>' + esc(fmtShortDate(c.created_at)) + '</time>' +
                '<button class="btn btn-danger-ghost btn-sm" type="button" data-action="admin-delete-anon-comment" data-id="' + esc(c.id) + '">삭제</button></div>' +
              '<p>' + esc(c.body) + '</p>' +
            '</div>';
          }).join('');
        }
        return '<article class="adm-row adm-col">' +
          '<div class="adm-row-main">' +
            '<div class="adm-row-title"><span class="chip-ghost">' + esc(p.category) + '</span>' + (p.is_sample ? '<span class="tag tag-sample">예시</span>' : '') + '<span class="chip-ghost">' + esc(p.auto_tag || '익명') + '</span></div>' +
            '<h3 class="adm-row-h">' + esc(p.title) + '</h3>' +
            '<p class="adm-row-body">' + esc(p.body) + '</p>' +
            '<p class="adm-row-sub">' + esc(fmtShortDate(p.created_at)) + ' · 공감 ' + (Number(p.likes) || 0) + ' · 댓글 ' + (Number(p.comment_count) || 0) + '</p>' +
            (open ? '<div class="adm-comments">' + commentsHtml + '</div>' : '') +
          '</div>' +
          '<div class="adm-row-actions">' +
            '<button class="btn btn-ghost btn-sm" type="button" data-action="admin-anon-comments" data-id="' + esc(p.id) + '">' + (open ? '댓글 접기' : '댓글 보기') + '</button>' +
            '<button class="btn btn-danger-ghost btn-sm" type="button" data-action="admin-delete-anon-post" data-id="' + esc(p.id) + '" data-title="' + esc(p.title) + '">삭제</button>' +
          '</div>' +
        '</article>';
      }).join('') : '<div class="adm-empty">익명 글이 없어요.</div>') + '</div>';
  } else if (tab === 'sport') {
    const list = (state.data.sportMeetups || []).slice().sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
    body = '<p class="adm-note">' + ICON.info + '<span>모임·번개 삭제는 <b>글 관리</b>에서, 독서클럽 책 픽·모임 공지의 작성·수정은 <b>공지·행사</b> 탭의 [독서클럽 · 모임 공지 관리]에서 해요.</span></p>' +
      '<div class="stack" style="margin-top:10px">' + (list.length ? list.map(function (m) {
        return '<article class="adm-row">' +
          '<div class="adm-row-main">' +
            '<div class="adm-row-title"><span class="chip-ghost">' + esc(clubLabel(m.club || '스꺼러')) + '</span><span class="chip-ghost">' + esc(sportLabel(m.sport || '')) + '</span>' + (m.is_sample ? '<span class="tag tag-sample">예시</span>' : '') + '</div>' +
            '<h3 class="adm-row-h">' + esc(m.title) + '</h3>' +
            '<p class="adm-row-sub">' + esc(m.meet_date || '') + ' ' + esc(m.meet_time || '') + ' · ' + esc(m.place || '') + (m.creator_name ? ' · 연 ' + esc(m.creator_name) : '') + '</p>' +
          '</div>' +
          '<div class="adm-row-actions">' +
            '<button class="btn btn-soft btn-sm" type="button" data-action="club-meetup-edit" data-id="' + esc(m.id) + '">수정</button>' +
            '<button class="btn btn-danger-ghost btn-sm" type="button" data-action="admin-delete-meetup" data-id="' + esc(m.id) + '" data-title="' + esc(m.title) + '">삭제</button>' +
          '</div>' +
        '</article>';
      }).join('') : '<div class="adm-empty">모임·번개 글이 없어요.</div>') + '</div>';
  } else {
    const posts = (state.data.posts || []).slice().sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
    body = '<div class="stack">' + (posts.length ? posts.map(function (p) {
      return '<article class="adm-row">' +
        '<div class="adm-row-main">' +
          '<div class="adm-row-title"><span class="chip-ghost">' + esc(p.category) + '</span>' + (p.is_sample ? '<span class="tag tag-sample">예시</span>' : '') + '<span class="chip-ghost">' + esc(p.status === 'closed' ? '모집마감' : '모집중') + '</span></div>' +
          '<h3 class="adm-row-h">' + esc(p.title) + '</h3>' +
          '<p class="adm-row-sub">' + esc(p.host || '') + ' · ' + esc(p.leader_name || '') + ' · ' + esc(fmtShortDate(p.created_at)) + '</p>' +
        '</div>' +
        '<div class="adm-row-actions">' +
          '<button class="btn btn-danger-ghost btn-sm" type="button" data-action="admin-delete-post" data-id="' + esc(p.id) + '" data-title="' + esc(p.title) + '">삭제</button>' +
        '</div>' +
      '</article>';
    }).join('') : '<div class="adm-empty">조원 찾기 글이 없어요.</div>') + '</div>';
  }

  return tabs + body;
}

/* ============================================================
   16. 폼 제출 · 액션 처리
============================================================ */

async function handleRosterAdd(form) {
  const fd = new FormData(form);
  const data = {
    name: collapseSpaces(fd.get('name')),
    student_id: normalizeStudentId(fd.get('student_id')),
    phone: normalizePhone(fd.get('phone')),
    memo: str(fd.get('memo')),
    house: str(fd.get('house')).toUpperCase(),
  };
  if (data.name.length < 1) { showFormError(form, '이름을 입력해 주세요.'); return; }
  if (!/^\d{8,10}$/.test(data.student_id)) { showFormError(form, '학번은 숫자 8~10자리로 입력해 주세요.'); return; }
  if (!isValidPhone(data.phone)) { showFormError(form, '전화번호를 010-0000-0000 형식으로 입력해 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '등록 중…');
  try {
    const res = await state.store.upsertRoster(data);
    state.roster = (await state.store.listRoster('all', null)) || [];
    await refreshAdmin();
    if (res && res.status === 'registered') toast(data.name + ' — 이미 가입된 학번이라 명부 정보만 갱신했어요.', 'success');
    else toast(data.name + ' (' + data.student_id + ') 님을 명부에 등록했어요.', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

async function handleRosterEdit(form) {
  const id = form.dataset.id || '';
  const fd = new FormData(form);
  const data = {
    roster_id: id,
    name: collapseSpaces(fd.get('name')),
    student_id: normalizeStudentId(fd.get('student_id')),
    phone: normalizePhone(fd.get('phone')),
    memo: str(fd.get('memo')),
    house: str(fd.get('house')).toUpperCase(),
  };
  if (data.name.length < 1) { showFormError(form, '이름을 입력해 주세요.'); return; }
  if (!/^\d{8,10}$/.test(data.student_id)) { showFormError(form, '학번은 숫자 8~10자리로 입력해 주세요.'); return; }
  if (!isValidPhone(data.phone)) { showFormError(form, '전화번호를 010-0000-0000 형식으로 입력해 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '저장 중…');
  try {
    await state.store.upsertRoster(data);
    closeSheet();
    state.roster = (await state.store.listRoster('all', null)) || [];
    await refreshAdmin();
    toast('명부 정보를 저장했어요.', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

async function handleRosterBulk(form) {
  const fd = new FormData(form);
  const parsed = parseBulkRoster(fd.get('bulk'));
  if (!parsed.items.length) { showFormError(form, '붙여넣은 내용에서 명부를 인식하지 못했어요. 한 줄에 "이름, 학번, 전화번호" 형식으로 적어 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '등록 중…');
  try {
    const res = await state.store.bulkUpsertRoster(parsed.items);
    state.bulkResult = {
      added: Number(res && res.added) || 0, updated: Number(res && res.updated) || 0,
      skipped: (Number(res && res.skipped) || 0) + parsed.bad.length,
      errors: (res && Array.isArray(res.errors) ? res.errors : []).concat(parsed.bad.map(function (ln) { return { line: ln, reason: 'invalid_fields' }; })),
    };
    state.roster = (await state.store.listRoster('all', null)) || [];
    await refreshAdmin();
    toast('일괄 등록 완료 — 추가 ' + state.bulkResult.added + ' · 갱신 ' + state.bulkResult.updated + ' · 건너뜀 ' + state.bulkResult.skipped + '명', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

async function handleExecCodeCreate(form) {
  const fd = new FormData(form);
  const label = str(fd.get('label')).slice(0, 60);
  const days = toInt(fd.get('days'));
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '발급 중…');
  try {
    const res = await state.store.createExecCode(label, days);
    state.issuedCode = res || null;
    state.execCodes = (await state.store.listExecCodes()) || [];
    await refreshAdmin();
    toast('임원진 코드를 발급했어요. 지금 한 번만 보여 줘요!', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

async function handleAdminReplySubmit(form) {
  const id = form.dataset.id || '';
  const reply = str(new FormData(form).get('reply'));
  if (reply.length < 1) { showFormError(form, '답변 내용을 적어 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '등록 중…');
  try {
    await state.store.replyInquiry(id, reply);
    closeSheet();
    await refreshAdmin();
    toast('답변을 등록했어요.', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

async function handleAdminNoticeSubmit(form) {
  const fd = new FormData(form);
  const data = {
    category: str(fd.get('category')),
    title: str(fd.get('title')),
    body: str(fd.get('body')),
    author: str(fd.get('author')) || (state.memberObj && state.memberObj.name) || '운영진',
    pinned: !!fd.get('pinned'),
    event_id: str(fd.get('event_id')) || null,
  };
  if (NOTICE_CATS.indexOf(data.category) < 0) { showFormError(form, '분류를 선택해 주세요.'); return; }
  if (data.title.length < 2) { showFormError(form, '제목을 2자 이상 적어 주세요.'); return; }
  if (data.body.length < 5) { showFormError(form, '내용을 5자 이상 적어 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '올리는 중…');
  const alsoEvent = !!fd.get('also_event');
  const evStartsOn = str(fd.get('ev_starts_on')) || null;
  const evTime = str(fd.get('ev_time'));
  const evLocation = str(fd.get('ev_location'));
  const evJoinMode = str(fd.get('ev_join_mode')) || 'off';
  const evJoinOpenIso = evJoinMode === 'scheduled' ? isoFromKstInput(fd.get('ev_join_open_at')) : null;
  const evJoinUrl = str(fd.get('ev_join_url'));
  if (alsoEvent) {
    if (evJoinUrl && !/^https?:\/\//i.test(evJoinUrl)) { showFormError(form, '구글폼 링크는 https:// 로 시작해야 해요.'); return; }
    if (['off', 'now', 'scheduled'].indexOf(evJoinMode) < 0) { showFormError(form, '참여 버튼 설정을 골라 주세요.'); return; }
    if (evJoinMode !== 'off' && !evJoinUrl) { showFormError(form, '참여 버튼을 열려면 구글폼 링크를 입력해 주세요.'); return; }
    if (evJoinMode === 'scheduled' && !evJoinOpenIso) { showFormError(form, '예약 오픈 시각을 선택해 주세요. (한국 시간 KST)'); return; }
  }
  try {
    if (alsoEvent) {
      const createdEv = await state.store.createEventAdmin({
        title: data.title,
        category: data.category === '학술' ? '학술' : '행사',
        status: '예정',
        status_note: '',
        starts_on: evStartsOn,
        date_label: evStartsOn ? evStartsOn.replace(/-/g, '.') : '날짜 미정',
        event_time: evTime,
        location: evLocation,
        description: data.body,
        join_enabled: evJoinMode === 'now',
        join_mode: evJoinMode,
        join_open_at: evJoinOpenIso,
        join_url: evJoinUrl,
      });
      if (createdEv && createdEv.id) data.event_id = createdEv.id;
    }
    await state.store.createNoticeAdmin(data);
    closeSheet();
    await loadAll();
    await refreshAdmin();
    toast(alsoEvent ? '공지 + 달력 일정까지 한 번에 등록했어요! 🎉' : '공지를 올렸어요.', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

async function handleAdminEventSubmit(form) {
  const id = form.dataset.id || '';
  const isAdd = form.dataset.mode === 'add' || !id;
  const fd = new FormData(form);
  const data = {
    title: str(fd.get('title')),
    category: str(fd.get('category')) || '행사',
    status: str(fd.get('status')),
    status_note: str(fd.get('status_note')),
    starts_on: str(fd.get('starts_on')) || null,
    date_label: str(fd.get('date_label')),
    event_time: str(fd.get('event_time')),
    location: str(fd.get('location')),
    description: str(fd.get('description')),
    join_mode: str(fd.get('ev_join_mode')) || 'off',
    join_open_at: null,
    join_url: str(fd.get('ev_join_url')),
  };
  data.join_enabled = data.join_mode === 'now';
  if (data.join_mode === 'scheduled') data.join_open_at = isoFromKstInput(fd.get('ev_join_open_at'));
  if (data.title.length < 1) { showFormError(form, '행사명을 입력해 주세요.'); return; }
  if (EVENT_STATUSES.indexOf(data.status) < 0) { showFormError(form, '상태를 선택해 주세요.'); return; }
  if (data.starts_on && !/^\d{4}-\d{2}-\d{2}$/.test(data.starts_on)) { showFormError(form, '날짜를 올바르게 선택해 주세요.'); return; }
  if (data.join_url && !/^https?:\/\//i.test(data.join_url)) { showFormError(form, '구글폼 링크는 https:// 로 시작해야 해요.'); return; }
  if (['off', 'now', 'scheduled'].indexOf(data.join_mode) < 0) { showFormError(form, '참여 버튼 설정을 골라 주세요.'); return; }
  if (data.join_mode !== 'off' && !data.join_url) { showFormError(form, '참여 버튼을 열려면 구글폼 링크를 입력해 주세요.'); return; }
  if (data.join_mode === 'scheduled' && !data.join_open_at) { showFormError(form, '예약 오픈 시각을 선택해 주세요. (한국 시간 KST)'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '저장 중…');
  try {
    if (isAdd) await state.store.createEventAdmin(data);
    else await state.store.updateEvent(id, data);
    closeSheet();
    await loadAll();
    await refreshAdmin();
    toast(isAdd ? '새 일정을 등록했어요. 일반 앱 달력에 바로 반영돼요!' : '행사 정보를 저장했어요.', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

async function handleAdminTaskSubmit(form) {
  const eventId = form.dataset.eventId || '';
  const title = str(new FormData(form).get('title'));
  if (title.length < 1) { showFormError(form, '할 일 내용을 적어 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '추가 중…');
  try {
    await state.store.addEventTask(eventId, title.slice(0, 80));
    closeSheet();
    await loadAll();
    await refreshAdmin();
    toast('할 일을 추가했어요.', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

async function handleAdminStampCodeSubmit(form) {
  const fd = new FormData(form);
  const code = str(fd.get('code'));
  const label = str(fd.get('event_label'));
  const days = toInt(fd.get('days'));
  if (!/^[0-9]{4}$/.test(code)) { showFormError(form, '스탬프 코드는 4자리 숫자로 입력해 주세요.'); return; }
  if (label.length < 1) { showFormError(form, '행사 이름(라벨)을 입력해 주세요.'); return; }
  const expiresAt = days > 0 ? new Date(Date.now() + days * 86400000).toISOString() : null;
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '발급 중…');
  try {
    await state.store.createStampCode(code, label.slice(0, 80), expiresAt);
    await refreshAdmin();
    toast('스탬프 코드 ' + code + ' 를 발급했어요.', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

async function handleAdminStampReviewSubmit(form) {
  const id = form.dataset.id || '';
  const label = str(new FormData(form).get('event_label'));
  if (label.length < 1) { showFormError(form, '행사 라벨을 입력해 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '처리 중…');
  try {
    await state.store.reviewStampRequest(id, '확정', label.slice(0, 80));
    closeSheet();
    await refreshAdmin();
    toast('스탬프 인증을 승인했어요.', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

async function handleClubNoteSubmit(form) {
  const id = form.dataset.id || '';
  const fd = new FormData(form);
  const data = {
    club: str(fd.get('club')) || '독서클럽',
    kind: str(fd.get('kind')) || '공지',
    title: str(fd.get('title')),
    body: str(fd.get('body')),
  };
  if (CLUB_ORDER.indexOf(data.club) < 0) { showFormError(form, '모임(클럽)을 선택해 주세요.'); return; }
  if (data.title.length < 2) { showFormError(form, '제목을 2자 이상 적어 주세요.'); return; }
  if (data.body.length < 5) { showFormError(form, '내용을 5자 이상 적어 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '저장 중…');
  try {
    if (id) await state.store.updateSportNote(id, data);
    else await state.store.createSportNote(data);
    closeSheet();
    state.club = data.club;
    await loadAll();
    await refreshAdmin();
    toast(id ? '공지·기록을 수정했어요.' : '공지·기록을 올렸어요.', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

async function handleClubMeetupSubmit(form) {
  const id = form.dataset.id || '';
  const fd = new FormData(form);
  const data = {
    club: str(fd.get('club')) || '독서클럽',
    sport: str(fd.get('sport')),
    title: str(fd.get('title')),
    meet_date: str(fd.get('meet_date')),
    meet_time: str(fd.get('meet_time')),
    place: str(fd.get('place')),
    capacity: toInt(fd.get('capacity')),
    description: str(fd.get('description')),
    zoom_link: str(fd.get('zoom_link')),
  };
  if (CLUB_ORDER.indexOf(data.club) < 0) { showFormError(form, '모임(클럽)을 선택해 주세요.'); return; }
  if (!(CLUB_SPORTS[data.club] || []).length || (CLUB_SPORTS[data.club] || []).indexOf(data.sport) < 0) { showFormError(form, '분류를 선택해 주세요.'); return; }
  if (data.title.length < 2) { showFormError(form, '제목을 2자 이상 적어 주세요.'); return; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.meet_date)) { showFormError(form, '날짜를 선택해 주세요.'); return; }
  if (data.place.length < 1) { showFormError(form, '장소를 적어 주세요.'); return; }
  if (!(data.capacity >= 2 && data.capacity <= 30)) { showFormError(form, '정원은 2~30명으로 정해 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '저장 중…');
  try {
    if (id) await state.store.updateSportMeetup(id, data);
    else await state.store.createSportMeetupAdmin(data);
    closeSheet();
    state.club = data.club;
    await loadAll();
    await refreshAdmin();
    toast(id ? '모임 정보를 수정했어요.' : data.club + ' 모임을 열었어요!', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

/* ---------- 버튼 액션 ---------- */

function findSportNote(id) { return (state.data.sportNotes || []).filter(function (n) { return n.id === id; })[0] || null; }
function findSportMeetup(id) { return (state.data.sportMeetups || []).filter(function (m) { return m.id === id; })[0] || null; }

async function handleAction(action, el) {
  const id = el.dataset.id || '';

  if (action === 'close-sheet') { closeSheet(); return; }

  /* 인증 */
  if (action === 'exec-auth-tab') {
    state.authMode = el.dataset.mode === 'code' ? 'code' : 'login';
    state.authNotice = '';
    render();
    return;
  }
  if (action === 'demo-exec-login') { await demoExecLogin(); return; }
  if (action === 'exec-logout') { await logoutExec(); return; }
  /* v2.3.1 — 데모 샌드박스 역할 전환 (DEMO_SANDBOX 일 때만 동작) */
  if (action === 'demo-admin-role') { await demoAdminSwitch(el.dataset.role || 'logout'); return; }

  /* 세그먼트 이동 */
  if (action === 'admin-seg') { await setSeg(el.dataset.seg || 'overview'); return; }
  if (action === 'overview-go') {
    const flt = el.dataset.filter || '';
    if (el.dataset.seg === 'roster' && flt) state.rosterFilter = flt;
    await setSeg(el.dataset.seg || 'overview');
    return;
  }
  if (action === 'go-reset-requests') {
    state.rosterFilter = 'reset_requested';
    await setSeg('roster');
    return;
  }

  /* 요약 · 예시 정리 */
  if (action === 'purge-samples') {
    const o = state.overview || {};
    const total = (Number(o.sample_posts) || 0) + (Number(o.sample_notices) || 0) + (Number(o.sample_anon_posts) || 0) + (Number(o.sample_anon_comments) || 0) + (Number(o.sample_sport_meetups) || 0) + (Number(o.sample_sport_notes) || 0) + (Number(o.sample_event_board_posts) || 0);
    openConfirmSheet({
      eyebrow: 'PURGE SAMPLES',
      title: '[예시] 데이터 정리',
      message: '<b>[예시] 데이터 ' + total + '건</b>을 지워요.<br>조원 찾기 글 · 공지 · 익명 글/댓글 · 모임·번개 · 모임 기록 · 이벤트 글 중 <b>is_sample = true</b> 인 것만 삭제하고, <b>행사 일정·준비 체크리스트·스터디·학회원 명부는 그대로</b> 둬요. 되돌릴 수 없어요.',
      confirmLabel: '[예시] ' + total + '건 정리하기',
      danger: true,
      action: 'confirm-purge',
    });
    return;
  }
  if (action === 'confirm-purge') {
    try {
      const res = await state.store.purgeSamples();
      closeSheet();
      await refreshAdmin();
      const total = (res && Number(res.total)) || 0;
      toast('[예시] 데이터 ' + total + '건을 정리했어요.', 'success');
    } catch (err) {
      closeSheet();
      toast('정리하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }

  /* 학회원 명부 */
  if (action === 'toggle-bulk') {
    state.bulkOpen = !state.bulkOpen;
    state.bulkResult = null;
    render();
    return;
  }
  if (action === 'roster-filter') { state.rosterFilter = el.dataset.filter || 'all'; render(); return; }
  if (action === 'roster-edit-open') { openRosterEditSheet(id); return; }
  if (action === 'roster-sticker-open') { openRosterStickerSheet(id); return; }
  if (action === 'sticker-toggle-slot' && state.stickerDraft) {
    const n = Number(el.dataset.n);
    const arr = state.stickerDraft.slots;
    const i = arr.indexOf(n);
    if (i >= 0) arr.splice(i, 1); else arr.push(n);
    arr.sort(function (a, b) { return a - b; });
    renderRosterStickerSheet();
    return;
  }
  if (action === 'sticker-add-next' && state.stickerDraft) {
    const arr = state.stickerDraft.slots;
    for (let k = 1; k <= 10; k++) { if (arr.indexOf(k) < 0) { arr.push(k); break; } }
    arr.sort(function (a, b) { return a - b; });
    renderRosterStickerSheet();
    return;
  }
  if (action === 'sticker-clear-all' && state.stickerDraft) {
    state.stickerDraft.slots = [];
    renderRosterStickerSheet();
    return;
  }
  if (action === 'sticker-save' && state.stickerDraft) {
    const d = state.stickerDraft;
    try {
      const saved = await state.store.setMemberStickers(d.memberId, d.slots);
      closeSheet();
      state.stickerDraft = null;
      state.roster = (await state.store.listRoster('all', null)) || [];
      render();
      toast(d.name + ' 스티커 ' + (Array.isArray(saved) ? saved.length : d.slots.length) + '/10 저장됐어요.', 'success');
    } catch (e) {
      toast('스티커 저장에 실패했어요: ' + (e.message || e), 'error');
    }
    return;
  }
  if (action === 'roster-reset-open') { openRosterResetSheet(id); return; }
  if (action === 'confirm-roster-reset') {
    try {
      const res = await state.store.resetMemberPassword(id);
      closeSheet();
      state.roster = (await state.store.listRoster('all', null)) || [];
      await refreshAdmin();
      toast((res && res.student_id ? res.student_id + ' ' : '') + '비밀번호를 초기화했어요. 학회원이 [첫 로그인 · 비밀번호 설정]에서 새 비밀번호를 만들 수 있어요.', 'success');
    } catch (err) {
      closeSheet();
      toast('초기화하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }
  if (action === 'roster-delete-open') {
    openConfirmSheet({
      eyebrow: 'DELETE ROSTER', title: '명부에서 삭제',
      message: '<b>' + esc(el.dataset.name || '학회원') + '</b> 님을 학회원 명부에서 삭제해요.<br><b>명부에서 삭제하면 연결된 가입 계정·세션·1:1 채팅도 함께 삭제됩니다(되돌릴 수 없음).</b><br>대표(오너) · 마지막 임원진은 삭제할 수 없어요.',
      confirmLabel: '명부에서 삭제', danger: true, action: 'confirm-roster-delete', attrs: { id: id },
    });
    return;
  }
  if (action === 'confirm-roster-delete') {
    try {
      await state.store.deleteRoster(id);
      closeSheet();
      state.roster = (await state.store.listRoster('all', null)) || [];
      await refreshAdmin();
      toast('명부에서 삭제했어요. 연결된 가입 계정·세션·1:1 채팅도 함께 삭제됐어요.', 'success');
    } catch (err) {
      closeSheet();
      toast('삭제하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }

  /* 임원진 코드 */
  if (action === 'copy-exec-code') {
    const code = el.dataset.code || '';
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
        toast('임원진 코드를 복사했어요.', 'success');
      } else {
        const ta = document.createElement('textarea');
        ta.value = code;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        toast('임원진 코드를 복사했어요.', 'success');
      }
    } catch (e) {
      toast('복사하지 못했어요. 코드를 길게 눌러 직접 복사해 주세요: ' + code, 'error');
    }
    return;
  }
  if (action === 'dismiss-issued-code') { state.issuedCode = null; render(); return; }
  if (action === 'exec-code-revoke-open') {
    openConfirmSheet({
      eyebrow: 'REVOKE EXEC CODE', title: '임원진 코드 폐기',
      message: '<b>' + esc(el.dataset.hint || 'HDEX-····') + '</b> 코드를 폐기해요. 폐기한 코드로는 더 이상 임원진 가입을 할 수 없어요.',
      confirmLabel: '코드 폐기', danger: true, action: 'confirm-exec-code-revoke', attrs: { id: id },
    });
    return;
  }
  if (action === 'confirm-exec-code-revoke') {
    try {
      await state.store.revokeExecCode(id);
      closeSheet();
      state.execCodes = (await state.store.listExecCodes()) || [];
      await refreshAdmin();
      toast('임원진 코드를 폐기했어요.');
    } catch (err) {
      closeSheet();
      toast('폐기하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }
  if (action === 'member-demote-open') {
    openConfirmSheet({
      eyebrow: 'MEMBER ROLE', title: '회원으로 내리기',
      message: '<b>' + esc(el.dataset.name || '임원진') + '</b> 님을 <b>일반 회원(member)</b>으로 변경해요. 임원진 어플에 더 이상 들어갈 수 없어요. (대표(오너) · 마지막 임원진은 내릴 수 없어요)',
      confirmLabel: '회원으로 내리기', danger: true, action: 'confirm-member-demote', attrs: { id: id },
    });
    return;
  }
  if (action === 'confirm-member-demote') {
    try {
      await state.store.setMemberRole(id, 'member');
      closeSheet();
      state.members = (await state.store.listMembers()) || [];
      await refreshAdmin();
      toast('일반 회원으로 변경했어요.');
    } catch (err) {
      closeSheet();
      toast('변경하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }

  /* 문의함 */
  if (action === 'inq-filter') { state.inqFilter = el.dataset.filter || 'all'; render(); return; }
  if (action === 'inq-reply-open') { openAdminReplySheet(id); return; }
  if (action === 'admin-chat-open') { await openAdminChatRoom(id); return; }
  /* v2.3.13 — 시험·과제 제보 승인/반려 */
  if (action === 'admin-dl-approve') { await approveDeadlineFlow(id); return; }
  if (action === 'admin-dl-approve-confirm') { await confirmDeadlineApprove(id); return; }
  if (action === 'admin-dl-reject') { openDlRejectSheet(id); return; }

  /* 공지 · 행사 */
  if (action === 'admin-notice-form') { openAdminNoticeSheet(); return; }
  if (action === 'admin-notice-pin') {
    const willPin = el.dataset.pinned !== 'true';
    try {
      await state.store.setNoticePinned(id, willPin);
      await loadAll();
      await refreshAdmin();
      toast(willPin ? '공지를 상단 고정했어요.' : '공지 고정을 해제했어요.', 'success');
    } catch (err) {
      toast('변경하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }
  if (action === 'admin-notice-delete') {
    openConfirmSheet({
      eyebrow: 'DELETE NOTICE', title: '공지 삭제',
      message: '<b>' + esc(el.dataset.title || '공지') + '</b> 공지를 삭제해요. 되돌릴 수 없어요.',
      confirmLabel: '공지 삭제', danger: true, action: 'confirm-notice-delete', attrs: { id: id },
    });
    return;
  }
  if (action === 'confirm-notice-delete') {
    try {
      await state.store.deleteNoticeAdmin(id);
      closeSheet();
      await loadAll();
      await refreshAdmin();
      toast('공지를 삭제했어요.');
    } catch (err) {
      closeSheet();
      toast('삭제하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }
  if (action === 'admin-event-add') { openAdminEventSheet(''); return; }
  if (action === 'admin-event-edit') { openAdminEventSheet(id); return; }
  if (action === 'admin-event-delete') {
    openConfirmSheet({
      eyebrow: 'DELETE EVENT', title: '일정 삭제',
      message: '일정 <b>' + esc(el.dataset.title || '') + '</b>을(를) 달력과 히드라 행사판에서 삭제해요.',
      confirmLabel: '삭제하기', danger: true, action: 'confirm-event-delete', attrs: { id: id },
    });
    return;
  }
  if (action === 'confirm-event-delete') {
    try {
      await state.store.deleteEventAdmin(id);
      closeSheet();
      await loadAll();
      await refreshAdmin();
      toast('일정을 삭제했어요.');
    } catch (err) {
      closeSheet();
      toast('삭제하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }
  if (action === 'admin-task-add') { openAdminTaskSheet(id, el.dataset.title || ''); return; }
  if (action === 'admin-task-toggle') {
    const nextDone = el.dataset.done !== 'true';
    try {
      await state.store.setAdminEventTaskDone(id, nextDone);
      await loadAll();
      await refreshAdmin();
    } catch (err) {
      toast('체크하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }
  if (action === 'admin-task-delete') {
    openConfirmSheet({
      eyebrow: 'DELETE TASK', title: '할 일 삭제',
      message: '할 일 <b>' + esc(el.dataset.title || '') + '</b>을(를) 삭제해요.',
      confirmLabel: '할 일 삭제', danger: true, action: 'confirm-task-delete', attrs: { id: id },
    });
    return;
  }
  if (action === 'confirm-task-delete') {
    try {
      await state.store.deleteAdminEventTask(id);
      closeSheet();
      await loadAll();
      await refreshAdmin();
      toast('할 일을 삭제했어요.');
    } catch (err) {
      closeSheet();
      toast('삭제하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }

  /* 독서클럽 · 모임 공지/모임 */
  if (action === 'club-tab') { state.club = CLUB_ORDER.indexOf(el.dataset.club) >= 0 ? el.dataset.club : '독서클럽'; render(); return; }
  if (action === 'club-note-add') { openClubNoteSheet('add', { club: el.dataset.club || state.club }); return; }
  if (action === 'club-note-edit') {
    const n = findSportNote(id);
    if (!n) { toast('공지·기록을 찾을 수 없어요.'); return; }
    openClubNoteSheet('edit', { note: n });
    return;
  }
  if (action === 'club-note-delete') {
    openConfirmSheet({
      eyebrow: 'DELETE CLUB NOTE', title: '공지 · 기록 삭제',
      message: '<b>' + esc(el.dataset.title || '') + '</b> 공지·기록을 삭제해요. 되돌릴 수 없어요.',
      confirmLabel: '삭제', danger: true, action: 'confirm-club-note-delete', attrs: { id: id },
    });
    return;
  }
  if (action === 'confirm-club-note-delete') {
    try {
      await state.store.deleteSportNote(id);
      closeSheet();
      await loadAll();
      await refreshAdmin();
      toast('공지·기록을 삭제했어요.');
    } catch (err) {
      closeSheet();
      toast('삭제하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }
  if (action === 'club-meetup-add') { openClubMeetupSheet('add', { club: el.dataset.club || state.club }); return; }
  if (action === 'club-meetup-edit') {
    const m = findSportMeetup(id);
    if (!m) { toast('모임을 찾을 수 없어요.'); return; }
    openClubMeetupSheet('edit', { meetup: m });
    return;
  }

  /* 스탬프 */
  if (action === 'admin-stamp-active') {
    const code = el.dataset.code || '';
    const active = el.dataset.active !== 'true';
    try {
      await state.store.setStampCodeActive(code, active);
      await refreshAdmin();
      toast(active ? '스탬프 코드 ' + code + ' 를 다시 활성화했어요.' : '스탬프 코드 ' + code + ' 를 만료 처리했어요.');
    } catch (err) {
      toast('변경하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }
  if (action === 'admin-stamp-delete') {
    const code = el.dataset.code || '';
    openConfirmSheet({
      eyebrow: 'DELETE STAMP CODE', title: '스탬프 코드 삭제',
      message: '코드 <b>' + esc(code) + '</b> 와 이 코드로 적립된 기록을 함께 삭제해요. 되돌릴 수 없어요.',
      confirmLabel: '코드 삭제', danger: true, action: 'confirm-stamp-delete', attrs: { code: code },
    });
    return;
  }
  if (action === 'confirm-stamp-delete') {
    const code = el.dataset.code || '';
    try {
      await state.store.deleteStampCode(code);
      closeSheet();
      await refreshAdmin();
      toast('스탬프 코드를 삭제했어요.');
    } catch (err) {
      closeSheet();
      toast('삭제하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }
  if (action === 'admin-stamp-approve') { openAdminStampReviewSheet(id); return; }
  if (action === 'admin-stamp-reject') {
    openConfirmSheet({
      eyebrow: 'REJECT STAMP', title: '스탬프 인증 반려',
      message: '<b>' + esc(el.dataset.name || '회원') + '</b> 님의 사진 인증 요청을 반려할까요?',
      confirmLabel: '반려', danger: true, action: 'confirm-stamp-reject', attrs: { id: id },
    });
    return;
  }
  if (action === 'confirm-stamp-reject') {
    try {
      await state.store.reviewStampRequest(id, '반려', '');
      closeSheet();
      await refreshAdmin();
      toast('스탬프 인증을 반려했어요.');
    } catch (err) {
      closeSheet();
      toast('반려하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }

  /* 글 관리 */
  if (action === 'post-tab') { state.postTab = el.dataset.tab || 'recruit'; state.openAnon = ''; render(); return; }
  if (action === 'admin-anon-comments') {
    if (state.openAnon === id) { state.openAnon = ''; render(); return; }
    state.openAnon = id;
    state.anonComments[id] = null;
    render();
    try {
      const list = await state.store.listAnonCommentsAdmin(id);
      state.anonComments[id] = list || [];
    } catch (err) {
      state.anonComments[id] = [];
      toast('댓글을 불러오지 못했어요: ' + friendlyError(err), 'error');
    }
    if (state.openAnon === id) render();
    return;
  }
  if (action === 'admin-delete-post') {
    openConfirmSheet({
      eyebrow: 'DELETE POST', title: '모집글 삭제',
      message: '<b>' + esc(el.dataset.title || '모집글') + '</b> 을(를) 삭제해요. 지원서·연락처도 함께 삭제돼요.',
      confirmLabel: '모집글 삭제', danger: true, action: 'confirm-delete-post', attrs: { id: id },
    });
    return;
  }
  if (action === 'confirm-delete-post') {
    try {
      await state.store.deletePostAdmin(id);
      closeSheet();
      await loadAll();
      await refreshAdmin();
      toast('모집글을 삭제했어요.');
    } catch (err) {
      closeSheet();
      toast('삭제하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }
  if (action === 'admin-delete-anon-post') {
    openConfirmSheet({
      eyebrow: 'DELETE ANON POST', title: '익명 글 삭제',
      message: '<b>' + esc(el.dataset.title || '익명 글') + '</b> 을(를) 삭제해요. 댓글도 함께 삭제되며, <b>작성자는 누구도 알 수 없어요.</b>',
      confirmLabel: '익명 글 삭제', danger: true, action: 'confirm-delete-anon-post', attrs: { id: id },
    });
    return;
  }
  if (action === 'confirm-delete-anon-post') {
    try {
      await state.store.deleteAnonPost(id);
      if (state.openAnon === id) state.openAnon = '';
      closeSheet();
      await loadAll();
      await refreshAdmin();
      toast('익명 글을 삭제했어요.');
    } catch (err) {
      closeSheet();
      toast('삭제하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }
  if (action === 'admin-delete-anon-comment') {
    openConfirmSheet({
      eyebrow: 'DELETE ANON COMMENT', title: '익명 댓글 삭제',
      message: '이 <b>익명 댓글</b>을 삭제해요. <b>작성자는 알 수 없어요.</b>',
      confirmLabel: '댓글 삭제', danger: true, action: 'confirm-delete-anon-comment', attrs: { id: id },
    });
    return;
  }
  if (action === 'confirm-delete-anon-comment') {
    try {
      await state.store.deleteAnonComment(id);
      const openId = state.openAnon;
      if (openId && state.anonComments && state.anonComments[openId]) {
        state.anonComments[openId] = state.anonComments[openId].filter(function (c) { return c.id !== id; });
      }
      closeSheet();
      await loadAll();
      await refreshAdmin();
      toast('익명 댓글을 삭제했어요.');
    } catch (err) {
      closeSheet();
      toast('삭제하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }
  if (action === 'admin-delete-event-post') {
    openConfirmSheet({
      eyebrow: 'DELETE EVENT POST', title: '이벤트 글 삭제',
      message: '<b>' + esc(el.dataset.title || '이벤트 글') + '</b> 을(를) 삭제해요. 등록된 연락처도 함께 삭제돼요.',
      confirmLabel: '이벤트 글 삭제', danger: true, action: 'confirm-delete-event-post', attrs: { id: id },
    });
    return;
  }
  if (action === 'confirm-delete-event-post') {
    try {
      await state.store.deleteEventBoardPostAdmin(id);
      closeSheet();
      await loadAll();
      await refreshAdmin();
      toast('이벤트 글을 삭제했어요.');
    } catch (err) {
      closeSheet();
      toast('삭제하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }
  if (action === 'admin-delete-meetup') {
    openConfirmSheet({
      eyebrow: 'DELETE MEETUP', title: '모임·번개 삭제',
      message: '<b>' + esc(el.dataset.title || '모임') + '</b> 을(를) 삭제해요. 참가 신청도 함께 삭제돼요.',
      confirmLabel: '모임 삭제', danger: true, action: 'confirm-delete-meetup', attrs: { id: id },
    });
    return;
  }
  if (action === 'confirm-delete-meetup') {
    try {
      await state.store.deleteSportMeetup(id);
      closeSheet();
      await loadAll();
      await refreshAdmin();
      toast('모임·번개를 삭제했어요.');
    } catch (err) {
      closeSheet();
      toast('삭제하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }
}

/* ============================================================
   17. 이벤트 바인딩 · 부트
============================================================ */

function bindEvents() {
  document.addEventListener('click', function (e) {
    const el = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!el) return;
    const action = el.dataset.action;
    if (!action) return;
    handleAction(action, el).catch(function (err) {
      console.error(err);
      toast(friendlyError(err), 'error');
    });
  });

  document.addEventListener('submit', function (e) {
    const form = e.target.closest ? e.target.closest('form[data-form]') : null;
    if (!form) return;
    e.preventDefault();
    const kind = form.dataset.form;
    if (kind === 'exec-login') handleExecLogin(form);
    else if (kind === 'exec-register') handleExecRegister(form);
    else if (kind === 'roster-add') handleRosterAdd(form);
    else if (kind === 'roster-edit') handleRosterEdit(form);
    else if (kind === 'roster-bulk') handleRosterBulk(form);
    else if (kind === 'exec-code-create') handleExecCodeCreate(form);
    else if (kind === 'admin-reply') handleAdminReplySubmit(form);
    else if (kind === 'admin-notice') handleAdminNoticeSubmit(form);
    else if (kind === 'admin-event') handleAdminEventSubmit(form);
    else if (kind === 'admin-task') handleAdminTaskSubmit(form);
    else if (kind === 'admin-stamp-code') handleAdminStampCodeSubmit(form);
    else if (kind === 'admin-stamp-review') handleAdminStampReviewSubmit(form);
    else if (kind === 'club-note') handleClubNoteSubmit(form);
    else if (kind === 'club-meetup') handleClubMeetupSubmit(form);
    else if (kind === 'admin-chat-send') handleAdminChatSend(form);
    else if (kind === 'dl-reject') handleAdminDlRejectSubmit(form);
  });

  document.addEventListener('change', function (e) {
  if (e.target && e.target.id === 'notice-also-event') {
    const box = document.getElementById('notice-event-fields');
    if (box) box.style.display = e.target.checked ? 'block' : 'none';
  }
  /* v2.3.1 — 참여 버튼 3단 선택: '예약 오픈'일 때만 KST datetime-local 입력란 노출 */
  if (e.target && e.target.type === 'radio' && /_join_mode$/.test(e.target.name || '') && e.target.checked) {
    const prefix = e.target.name.slice(0, -'_join_mode'.length);
    const wrap = document.querySelector('[data-join-open="' + prefix + '"]');
    if (wrap) wrap.style.display = (e.target.value === 'scheduled') ? 'block' : 'none';
  }
});
document.addEventListener('change', async function (e) {
  const sel = e.target && e.target.closest ? e.target.closest('select[data-action="set-exec-tier"]') : null;
  if (!sel) return;
  const mid = sel.dataset.id || '';
  const tier = sel.value || 'staff';
  try {
    await state.store.setExecTier(mid, tier);
    await refreshAdmin();
    toast('직급을 ' + (tier === 'president' ? '회장단' : (tier === 'lead' ? '부장단' : '임원진(일반)')) + '(으)로 바꿨어요.', 'success');
  } catch (err) {
    toast('변경하지 못했어요: ' + friendlyError(err), 'error');
  }
});
document.addEventListener('input', function (e) {
    const t = e.target;
    if (!t) return;
    if (t.id === 'roster-search') {
      state.rosterSearch = t.value;
      const list = document.getElementById('roster-list');
      if (list) list.innerHTML = rosterListHtml();
    } else if (t.id === 'roster-bulk-input') {
      const box = document.getElementById('roster-bulk-preview');
      if (box) box.innerHTML = bulkPreviewHtml();
    } else if (t.id === 'chat-input') {
      updateChatCharCount();
    }
  });

  document.addEventListener('change', function (e) {
    const t = e.target;
    if (!t) return;
    if (t.id === 'roster-phone' || t.id === 'roster-edit-phone' || t.id === 'exec-reg-phone') {
      const formatted = formatPhone(t.value);
      if (t.value !== formatted) t.value = formatted;
    } else if (t.id === 'club-meetup-club') {
      /* 모임(클럽)을 바꾸면 분류(책 분야/종목) 선택지를 그 클럽에 맞게 교체 */
      const form = t.closest('form');
      const sel = form ? form.querySelector('select[name="sport"]') : null;
      if (sel) {
        const list = CLUB_SPORTS[t.value] || CLUB_SPORTS['독서클럽'];
        sel.innerHTML = list.map(function (sp) { return '<option value="' + esc(sp) + '">' + esc(sp) + '</option>'; }).join('');
      }
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      const root = document.getElementById('sheet-root');
      if (root && root.classList.contains('open')) closeSheet();
      return;
    }
    /* v2.3.0 채팅 — Enter 로 바로 답장 전송 (Shift+Enter 줄바꿈 · 한글 조합 중 제외) */
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target && e.target.id === 'chat-input') {
      e.preventDefault();
      const form = e.target.closest ? e.target.closest('form[data-form="admin-chat-send"]') : null;
      if (form) { if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }
    }
  });

  /* v2.3.0 채팅 폴링 — 탭이 숨으면 즉시 정지, 다시 보이면 재시작 */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { stopChatPoll(); stopChatListPoll(); return; }
    if (state.chatRoom) { startChatPoll(); pollAdminChatRoom().catch(function () {}); }
    else if (state.seg === 'inquiries') { reloadAdminInquiryChatsQuietly(); startChatListPoll(); }
  });
}

async function boot() {
  state.store = createStore();
  try {
    await state.store.init();
  } catch (err) {
    console.error(err);
    state.store = new AdminDemoStore();
    try { await state.store.init(); } catch (e2) { /* ignore */ }
    toast('서버에 연결하지 못해 데모 모드로 열었어요.', 'error');
  }
  if (DEMO_SANDBOX) ensureDemoAdminBar();

  /* 저장된 세션 복원 — 임원진(role = executive) 세션만 유지 */
  let token = '';
  try { token = localStorage.getItem(LS.session) || ''; } catch (e) { /* ignore */ }
  if (token) {
    try {
      const m = await state.store.getSession(token);
      if (m && m.id && m.role === 'executive') {
        state.sessionToken = token;
        state.memberObj = m;
      } else {
        try { localStorage.removeItem(LS.session); } catch (e) { /* ignore */ }
      }
    } catch (e) { /* ignore */ }
  }

  /* v2.3.1 — 데모 샌드박스: 로그인 없이 바로 회장단(대표)으로 체험 */
  if (DEMO_SANDBOX && !state.memberObj) {
    try {
      const r = await state.store.loginExec('2027000002', DEMO_SANDBOX_PASSWORD);
      state.sessionToken = r.token;
      state.memberObj = r.member;
      try { localStorage.setItem(LS.session, r.token); } catch (e) { /* ignore */ }
    } catch (e) { /* ignore */ }
  }

  bindEvents();

  if (state.memberObj) {
    state.segLoading = true;
    render();
    await loadSegment('overview');
    render();
  } else {
    render();
  }
  registerServiceWorker();
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('./sw.js').catch(function () { /* 정적 미리보기 등에서 실패해도 앱은 정상 동작 */ });
  });
}

boot();
