/* ============================================================
   HIDRA Hub · app.js  (v2.3.14 — 일반 학회원 어플)
   - v2.3.14 🐛 대회·대외활동 '마감 임박순' 정렬 수정 — D-7 이내(soon)가 0-falsy 폴백으로 5순위가 되어 D-8 이후 공고보다 아래에 밀리던 문제(oppSortRank) · ?v=2314
   - v2.3.13 🔔 시험·과제 '알림받기'(앱 내 알림 · D-day 강조 · .ics) · 임원진 승인제(제보 → 승인 대기/반려/승인 · 내 제보함)
            · 임원진 문의: 전체 문의 + 개별 임원진 1:1 DM (list_exec_directory) · 수강편람 과목 선택기(전자공학부·라이언스컬리지·기초·교필)
            · 채팅방 나가기 확장(1:1 DM·조원찾기·자유·이벤트·익명 쪽지·임원진 문의 — 새 메시지 오면 자동 복귀 · HOUSE 공식 방은 불가)
            · 홈 STUDY 타일 → 소모임(스꺼러 · 공부방 · 독서 · 번개) · 다른 탭에서도 20초마다 안 읽은 채팅 배지 자동 갱신
   - v2.3.12 🍚 주간 학식(오늘~+6일 날짜 칩 바 · 날짜별 메뉴 슬라이드 · 메뉴 없는 날 미리 방 열기)
            · 🍚 미리 밥약 채팅방(오늘~+6일 미리 참여 · 대상 날짜 다음 날 00:00 KST 만료 · 채팅함 '미리 참여' 배지)
   - v2.3.11 ⏰ 과목·교수님별 시험·과제 알림판(집단지성 공유판 · 외부인 열람 가능) + 📅 캘린더(.ics · VALARM 하루 전·3시간 전)
            · 홈 에리카 라운지 학식 아래 슬림 진입 카드 · #deadlines 풀페이지(검색·필터·내 과목 담기·맞아요/날짜 다름·검증됨 배지)
            · + 일정 제보 시트(작성자 라벨 25학번 · HIDRA 임원진만 표시 · 실명/학번/전번 미저장)
   - v2.3.10 🍜 오늘의 에리카 학식 접힘 상태 개편: 지금 시간대(아침/점심/저녁) 우선 · 가로 스냅 슬라이드 1줄 슬림 카드
            (카드 본문 탭 → 전체 펼침 · 같이먹어요 버튼은 바로 밥약 채팅방 · 펼침 상태는 기존 그대로)
   - v2.3.9 ✅ 조원 찾기 1:1 채팅방 '팀원 확정' 버튼(작성자 전용 · 확정한 사람만 모집 인원 +1 · 취소 시 -1 · 정원 도달 자동 모집 마감/재모집)
            · 채팅방 상단 서브라인(글 제목) 오른쪽 글씨 잘림 수정(말줄임표)
   - v2.3.8 🍜 오늘의 에리카 학식 메뉴 글자 잘림 수정(접힌 상태: 한글 메뉴 전체 줄바꿈 · 영문은 펼치기에서 · 같이먹어요 버튼 아래 우측) · 비로그인→로그인 직후 익명 게시판 목록 즉시 로드(loadAnon)
   - v2.3.7 🔒 익명 게시판 '익명 쪽지'(에타식 · 양쪽 모두 익명 · 임원진도 열람 불가) · 조원 찾기 1:1 채팅 강조
            (카드 버튼 · 모집 상세 큰 버튼 · 지원 완료 안내 버튼) · 지원서 연락처 선택 입력 · 채팅 탭 '익명 쪽지' 칩
   - v2.3.6 🍚 같이먹어요!(하루 소멸 밥약 채팅방 · 식당×끼니 인원수 공개) · 👑 이달의 디공왕(주·달·학기 순위표 · 5분 자동 집계)
            히드라 행사판 이름 변경 · 🔖 저장함 칩 맨 앞 · 디스코드 초대 링크 로그인 보호(서버 RPC)
   - v2.3.5 대회·대외활동 개인 저장(🔖 북마크) · 🔖 저장함 모아보기 · 저장 많은순(공개 저장 수)
            홈 첫 화면 3중 중복 정리(배너 알약 제거 · STUDY/CONTACT 2칸) · 공식 로고 통일
            히드라 행사판 카테고리 필터(전체·행사·학술·견학·친목·상시)
   - v2.3.4 홈 배너 바로 아래 🏆 대회·대외활동 큰 바로가기 카드(전자·반도체 추천·전체 건수 동적 표시)
   - v2.3.3 에리카 라운지: 대회·대외활동 자동 피드(#opportunities) + 오늘의 에리카 학식
            채팅 알림 ↔ 모집·지원 알림 분리 · HIDRA 달력 공식 로고 워터마크
   Hanyang IC Design Research Association — 통합 웹앱 (PWA)
   - Zero build step. Vanilla ES Module.
   - v2.3.1 5 tabs: 홈 / 조원 / 게시판 / 채팅 / 행사 (프로필은 상단 내 계정 · 홈 이름 › · #profile)
   - 회장단·부장단 전용 어플은 별도 PWA: admin.html + admin.js (같은 저장소 · 같은 Supabase)
   - 로그인: 학번 + 비밀번호 ('첫 로그인 · 비밀번호 설정'으로 명부 확인 후 가입완료)
   - 공지 · 행사 · 체크리스트 · 모임 공지 · 독서클럽 모임은 임원진만 수정 (일반 어플은 읽기 전용)
   - DataStore: 데모(localStorage) ↔ Supabase(REST/RPC) 자동 전환
   - 모든 사용자 입력은 esc() 로 이스케이프해 렌더링합니다.
   - 익명 게시판 글·댓글에는 이름/학번/전화번호/회원 id를 저장하지 않습니다.
============================================================ */

import { CONFIG } from './config.js?v=2314';
import { seedDemoSandbox, DEMO_SANDBOX_ACCOUNTS, DEMO_SANDBOX_PASSWORD, DEMO_OPP_BOOKMARKS_KEY, DEMO_OPP_BOOKMARK_SEED_IDS, demoOppBookmarksRead, demoOppBookmarksWrite, seedDemoOppBookmarks, DEMO_STUDY_BOARDS } from './demo-seed.js?v=2314';

const APP_VERSION = '2.3.14';
const DEMO_SANDBOX = !!CONFIG.DEMO_SANDBOX;

/* ============================================================
   1. 정적 메타데이터 (브랜드 · 카테고리 · 부서)
============================================================ */

/* v2.0 — 조원 찾기 카테고리: 대회 · 학회 · CPU(캠특) · 교내 · 교외 · 기타 */
const CATEGORIES = ['대회', '학회', 'CPU(캠특)', '교내', '교외', '기타'];
const CATEGORY_META = {
  '대회': { color: '#0038C7', bg: '#E8EFFF' },
  '학회': { color: '#165345', bg: '#E2F2EB' },
  'CPU(캠특)': { color: '#5B2A86', bg: '#F0E8F9' },
  '교내': { color: '#C85A17', bg: '#FBEEE2' },
  '교외': { color: '#8E2448', bg: '#F9E7EE' },
  '기타': { color: '#5B6785', bg: '#EBEFF7' },
};
const ROLES = ['회로설계', 'FPGA/Verilog', '펌웨어/MCU', 'AI/SW', '발표·기획', '디자인'];
const LEVELS = ['초보 환영', '전공 기초', '심화'];

const EVENT_META = {
  '행사': { color: '#0038C7', bg: '#E8EFFF' },
  '학술': { color: '#165345', bg: '#E2F2EB' },
  '견학': { color: '#C85A17', bg: '#FBEEE2' },
  '친목': { color: '#8E2448', bg: '#F9E7EE' },
  '상시': { color: '#5B6785', bg: '#EBEFF7' },
};
const NOTICE_META = {
  '행사': { color: '#0038C7', bg: '#E8EFFF' },
  '학술': { color: '#165345', bg: '#E2F2EB' },
  '모집': { color: '#C85A17', bg: '#FBEEE2' },
};
const NOTICE_CATS = ['전체', '행사', '학술', '모집'];

const ANON_META = {
  '자유': { color: '#0038C7', bg: '#E8EFFF' },
  '수업·전공': { color: '#165345', bg: '#E2F2EB' },
  '대회·질문': { color: '#5B2A86', bg: '#F0E8F9' },
  '건의': { color: '#C85A17', bg: '#FBEEE2' },
};
const ANON_CATS = ['자유', '수업·전공', '대회·질문', '건의'];

const INQUIRY_CATS = ['행사', '대회', '회비', '과방', '건의'];

const EVENT_STATUSES = ['예정', '준비중', '진행중', '조정중', '완료'];
const EVENT_STATUS_CLASS = {
  '예정': 'scheduled',
  '준비중': 'preparing',
  '진행중': 'ongoing',
  '조정중': 'adjusting',
  '완료': 'done',
};

const APP_STATUS = {
  pending: { label: '검토 중', cls: 'pending' },
  accepted: { label: '수락됨', cls: 'accepted' },
  rejected: { label: '거절됨', cls: 'rejected' },
};

/* 27-1 제30대 임원진 (학회원증 v5 기준 · 16명) */
const DEPARTMENTS = [
  { name: '회장단', color: '#0B1B44', members: [{ name: '최정윤' }, { name: '손우석' }] },
  { name: '총무부', color: '#165345', members: [{ name: '이희서', role: '부장' }, { name: '강동혁' }, { name: '김연준' }, { name: '정우현' }] },
  { name: '기획부', color: '#1E4FA3', members: [{ name: '이건희', role: '부장' }, { name: '강동하' }, { name: '이승배' }, { name: '황재민' }] },
  { name: '홍보부', color: '#8E2448', members: [{ name: '우연지', role: '부장' }, { name: '김가은' }, { name: '김하연' }] },
  { name: '스꺼러', color: '#C85A17', members: [{ name: '정태성', role: '부장' }, { name: '김태희' }, { name: '문서연' }] },
];
const CARD_DEPTS = ['회장단', '총무부', '기획부', '홍보부', '스꺼러', '일반 회원'];

/* v2.0 — HOUSE (학회원증 표시 · 부서 칩 대체) & 고정 기수 */
const HOUSES = ['ALPHA', 'DELTA', 'SIGMA'];
const HOUSE_META = {
  ALPHA: { color: '#1E4FA3', soft: '#E8EFFF', sym: 'Α' },
  DELTA: { color: '#165345', soft: '#E2F2EB', sym: 'Δ' },
  SIGMA: { color: '#8E2448', soft: '#F9E7EE', sym: 'Σ' },
};
const HOUSE_NONE = { color: '#8B95A1', soft: '#EEF1F8' };
const FIXED_COHORT = '30기';
function houseMeta(h) { return HOUSE_META[h] || HOUSE_NONE; }
function studentYearTag(studentId) {
  const s = String(studentId == null ? '' : studentId).replace(/\D/g, '');
  return /^\d{4}/.test(s) ? (s.slice(2, 4) + '학번') : '';
}
/* v2.0 — 올린 사람 표시용: '{이름} · {YY}학번' (student_id 없으면 이름만) */
function formatYearTag(studentId) { return studentYearTag(studentId); }
function authorLabel(name, year) {
  const nm = String(name == null ? '' : name).trim() || '학회원';
  const yr = String(year == null ? '' : year).trim();
  return yr ? (nm + ' · ' + yr) : nm;
}
const DEPT_NAMES = ['회장단', '총무부', '기획부', '홍보부', '스꺼러'];
const FOCUS_AREAS = ['MCU · FPGA Design', 'Digital IC 설계', '반도체', '임베디드/SW'];

const IG_URL = 'https://www.instagram.com/hidra.__.official/';
const CLUB_EMAIL = 'hy.hidra98@gmail.com';
const GITHUB_REPO = 'https://github.com/hidra-erica/hidra';

/* ============================================================
   2. 시드 데이터 ([예시] 는 is_sample: true)
============================================================ */

const SEED_POSTS = [
  {
    id: 'seed-post-1',
    title: '2027 반도체 설계 경진대회 — 아날로그 회로 파트 1명 구해요',
    host: '대한전자공학회 학생 경진대회 (예시)',
    category: '대회',
    deadline: '2027-01-04',
    team_target: 4,
    team_current: 3,
    roles: ['회로설계', '발표·기획'],
    level: '전공 기초',
    leader_name: '예시 리더',
    leader_year: '25학번',
    description: '예시 게시글입니다. 실제 모집 공고가 아닙니다.\n\n• 주제: 저전력 아날로그 프론트엔드 (LDO + 비교기)\n• 필요 역할: 회로 설계 1명 — LTspice/Cadence 경험이 있으면 좋아요. 없어도 함께 배워요.\n• 일정: 매주 화·목 저녁 온라인 회의 + 학기 중 주말 1회 오프라인\n• 제출물: 회로도, 시뮬레이션 결과, 10분 발표 자료\n\n관심 있으면 지원하기로 간단히 소개 남겨 주세요. 편하게 연락드릴게요!',
    status: 'recruiting',
    is_sample: true,
    contact_info: '오픈채팅 예시 링크 · https://open.kakao.com/o/hidra-sample1',
    created_at: '2026-12-28T21:10:00+09:00',
  },
  {
    id: 'seed-post-2',
    title: 'FPGA 가속기 해커톤 — Verilog 팀원 2명 모집',
    host: '전국 대학생 FPGA 해커톤 (예시)',
    category: '대회',
    deadline: '2027-01-22',
    team_target: 4,
    team_current: 2,
    roles: ['FPGA/Verilog', '펌웨어/MCU'],
    level: '초보 환영',
    leader_name: '예시 리더',
    leader_year: '26학번',
    description: '예시 게시글입니다. 실제 모집 공고가 아닙니다.\n\n• 주제: CNN 추론 가속기 (Basys3 / Zybo 보드 사용)\n• 팀 구성: RTL 2명, 펌웨어 1명, 발표 1명 — 현재 2명, 2명 더 찾아요\n• 일정: 1월 중순 주말 합숙 1회 + 온라인 빌드업\n• 준비물: 개인 노트북 (Vivado 설치 가능한 사양)\n\nVerilog가 처음이어도 기초 문법부터 같이 정리하면서 진행할게요. 부담 없이 지원해 주세요!',
    status: 'recruiting',
    is_sample: true,
    contact_info: '오픈채팅 예시 링크 · https://open.kakao.com/o/hidra-sample2',
    created_at: '2026-12-27T15:30:00+09:00',
  },
  {
    id: 'seed-post-3',
    title: '온디바이스 AI 경진대회 — MCU 펌웨어 1명, AI 모델링 1명',
    host: '대학생 온디바이스 AI 경진대회 (예시)',
    category: '대회',
    deadline: '2027-02-06',
    team_target: 4,
    team_current: 2,
    roles: ['AI/SW', '펌웨어/MCU'],
    level: '전공 기초',
    leader_name: '예시 리더',
    leader_year: '25학번',
    description: '예시 게시글입니다. 실제 모집 공고가 아닙니다.\n\n• 주제: STM32 + 경량 CNN으로 센서 이상 감지\n• 역할: AI 모델 경량화(TFLite Micro) 1명, MCU 펌웨어(C) 1명\n• 일정: 주 1회 비대면 정기회의, 마감 2주 전부터 주 2회\n• 보상: 수상 시 상금 및 학회 활동 스탬프 인정\n\nPython 기초는 있고 임베디드를 좋아하는 분이면 딱 좋아요. 지원서에 하고 싶은 역할을 적어 주세요.',
    status: 'recruiting',
    is_sample: true,
    contact_info: '오픈채팅 예시 링크 · https://open.kakao.com/o/hidra-sample3',
    created_at: '2026-12-26T11:00:00+09:00',
  },
  {
    id: 'seed-post-4',
    title: '캠퍼스 문제해결 아이디어 공모전 — 기획·발표 2명',
    host: 'ERICA 창업 아이디어 공모전 (예시)',
    category: '교외',
    deadline: '2027-02-20',
    team_target: 5,
    team_current: 3,
    roles: ['발표·기획', '디자인'],
    level: '초보 환영',
    leader_name: '예시 리더',
    leader_year: '26학번',
    description: '예시 게시글입니다. 실제 모집 공고가 아닙니다.\n\n• 아이디어: 캠퍼스 전동킥보드·자전거 충돌 알림 IoT 스티커\n• 필요한 역할: 사업계획·발표 기획 1명, 브랜딩·카드뉴스 디자인 1명\n• 일정: 주 1회 대면 회의 (제3공학관 B107 또는 중앙도서관 스터디룸)\n• 결과물: 8페이지 사업계획서 + 5분 피치덱\n\n아이디어만 있으면 정리하는 건 같이 해요. 기획·디자인에 관심 있는 분 환영합니다!',
    status: 'recruiting',
    is_sample: true,
    contact_info: '오픈채팅 예시 링크 · https://open.kakao.com/o/hidra-sample4',
    created_at: '2026-12-24T19:20:00+09:00',
  },
  {
    id: 'seed-post-5',
    title: 'ERICA 학술제 전시 부스 팀 — 회로 시연·디자인 모집',
    host: 'ERICA 전자공학부 학술제 (예시)',
    category: '교내',
    deadline: '2027-03-12',
    team_target: 5,
    team_current: 2,
    roles: ['회로설계', '디자인'],
    level: '초보 환영',
    leader_name: '예시 리더',
    leader_year: '25학번',
    description: '예시 게시글입니다. 실제 모집 공고가 아닙니다.\n\n• 전시 주제: MCU로 만든 인터랙티브 LED 배지 (30주년 기념)\n• 모집: 회로 설계 1명, 포스터·굿즈 디자인 1명, 부스 운영 도우미\n• 일정: 학술제 2주 전부터 주말 작업 2회, 당일 부스 운영\n• 준비물: 납땜 인두는 과방(B107)에 있어요!\n\n과방에서 같이 만들면서 준비해요. 첫 학술제 참여도 환영입니다!',
    status: 'recruiting',
    is_sample: true,
    contact_info: '오픈채팅 예시 링크 · https://open.kakao.com/o/hidra-sample5',
    created_at: '2026-12-22T14:00:00+09:00',
  },
  {
    id: 'seed-post-6',
    title: '2026 동계 IC 캡스톤 — 아날로그 비교기 팀 (모집 마감 예시)',
    host: '교내 IC 캡스톤 (예시)',
    category: '대회',
    deadline: '2026-12-20',
    team_target: 3,
    team_current: 3,
    roles: ['회로설계', 'FPGA/Verilog'],
    level: '심화',
    leader_name: '예시 리더',
    leader_year: '24학번',
    description: '예시 게시글입니다. 마감된 게시글 화면을 보여 주기 위한 예시예요.\n\n• 주제: 12-bit SAR ADC 설계\n• 팀 구성: 3명 (모집 완료)\n• 기간: 2026.12 ~ 2027.01',
    status: 'closed',
    is_sample: true,
    contact_info: '오픈채팅 예시 링크 · https://open.kakao.com/o/hidra-sample6',
    created_at: '2026-12-01T10:00:00+09:00',
  },
];

const SEED_NOTICES = [
  {
    id: 'seed-notice-1',
    category: '행사',
    title: '27-1 개강총회 · 3/9(화)에 만나요',
    body: '2027학년도 1학기 개강총회가 3월 9일(화)에 열립니다. 27-1 전체 일정은 [히드라 행사판 → 연간 일정]에서 확인할 수 있어요. (예시 공지입니다)',
    pinned: true,
    author: '운영진 (예시)',
    is_sample: true,
    event_id: 'seed-ev-02',
    created_at: '2026-12-29T10:00:00+09:00',
  },
  {
    id: 'seed-notice-2',
    category: '학술',
    title: '스터디 시작 & 학술제 설명회 · 3/23(화)',
    body: '3월 17일(수) 히드라온(멘토·멘티)을 시작으로, 3/23(화)에는 스터디 시작과 학술제 설명회가 진행됩니다. 관심 있는 스터디에 참여해 보세요! (예시 공지입니다)',
    pinned: false,
    author: '운영진 (예시)',
    is_sample: true,
    event_id: 'seed-ev-04',
    created_at: '2026-12-28T09:00:00+09:00',
  },
  {
    id: 'seed-notice-3',
    category: '모집',
    title: '27-1 신입 회원 · 새내기 환영회 일정 안내',
    body: '새내기 환영회는 2/25 신환회 이후로 조정 중이에요. 조원 찾기 게시판에서 팀원 모집 글도 확인해 보세요. (예시 공지입니다)',
    pinned: false,
    author: '운영진 (예시)',
    is_sample: true,
    event_id: null,
    created_at: '2026-12-27T18:30:00+09:00',
  },
  {
    id: 'seed-notice-4',
    category: '행사',
    title: '5/7(금) 삼성전자 이노베이션 뮤지엄 견학 (희망)',
    body: '5월 7일(금) 삼성전자 이노베이션 뮤지엄 견학을 희망하고 있어요. 세부 일정이 확정되면 공지로 안내됩니다. (예시 공지입니다)',
    pinned: false,
    author: '운영진 (예시)',
    is_sample: true,
    event_id: 'seed-ev-10',
    created_at: '2026-12-26T12:00:00+09:00',
  },
  {
    id: 'seed-notice-5',
    category: '학술',
    title: '2027 ASML 벨트호벤 본사 견학 추진 중',
    body: '여름방학 중 ASML 벨트호벤 본사 견학을 목표로 준비하고 있습니다. 확정되면 별도 공지로 안내할게요. (예시 공지입니다)',
    pinned: false,
    author: '운영진 (예시)',
    is_sample: true,
    event_id: 'seed-ev-16',
    created_at: '2026-12-25T11:00:00+09:00',
  },
];

/* 27-1 확정 일정 (1/11 환영회는 보류 → 2/25 신환회 이후 조정중) */
const SEED_EVENTS = [
  { id: 'seed-ev-recurring', title: '히드라 디스코드 공부방', starts_on: null, date_precision: 'month', date_label: '24시간 상시', category: '상시', status: '진행중', status_note: null, description: '디스코드 공부방에서 24시간 상시 음성·화상으로 함께 공부해요. 지금 공부 중인 사람과 공부 시간이 실시간으로 연동됩니다.', sort_order: 0 },
  { id: 'seed-ev-01', title: '신입 새내기 환영회', starts_on: '2027-02-25', date_precision: 'day', date_label: null, category: '행사', status: '조정중', status_note: '2/25 신환회 이후', description: '2027학번 새내기 환영회는 2/25 신환회 이후로 조정 중이에요. 확정되면 공지로 안내됩니다.', sort_order: 1 },
  { id: 'seed-ev-02', title: '개강총회 (개총)', starts_on: '2027-03-09', date_precision: 'day', date_label: null, category: '행사', status: '예정', status_note: null, description: '27-1학기 개강총회. 시간과 장소는 추후 공지됩니다.', sort_order: 2 },
  { id: 'seed-ev-03', title: '히드라온 (멘토·멘티) 시작', starts_on: '2027-03-17', date_precision: 'day', date_label: null, category: '학술', status: '예정', status_note: null, description: '27-1학기 멘토·멘티 매칭을 시작합니다.', sort_order: 3 },
  { id: 'seed-ev-04', title: '스터디 시작 · 학술제 설명회', starts_on: '2027-03-23', date_precision: 'day', date_label: null, category: '학술', status: '예정', status_note: null, description: '스터디가 시작되고 학술제에 대한 설명회가 진행됩니다.', sort_order: 4 },
  { id: 'seed-ev-05', title: '봄 놀이공원 (장소 미정)', starts_on: '2027-03-27', date_precision: 'day', date_label: null, category: '친목', status: '준비중', status_note: '장소 미정', description: '장소는 아직 미정이에요. 확정되면 공지로 안내됩니다.', sort_order: 5 },
  { id: 'seed-ev-06', title: '만우절 행사', starts_on: '2027-04-01', date_precision: 'day', date_label: null, category: '행사', status: '예정', status_note: null, description: '4월 1일 만우절 행사가 진행됩니다.', sort_order: 6 },
  { id: 'seed-ev-07', title: '히드라 영화관', starts_on: '2027-04-01', date_precision: 'month', date_label: '4월 예정', category: '친목', status: '예정', status_note: null, description: '4월 중 진행 예정이에요.', sort_order: 7 },
  { id: 'seed-ev-08', title: '벚꽃 피크닉', starts_on: '2027-04-01', date_precision: 'month', date_label: '4월 예정', category: '친목', status: '예정', status_note: null, description: '4월 중 진행 예정이에요.', sort_order: 8 },
  { id: 'seed-ev-09', title: '중간고사 야식사업', starts_on: '2027-04-01', date_precision: 'month', date_label: '4월 예정', category: '행사', status: '예정', status_note: null, description: '중간고사 기간 중 야식사업이 진행될 예정이에요.', sort_order: 9 },
  { id: 'seed-ev-10', title: '삼성전자 견학 (이노베이션 뮤지엄)', starts_on: '2027-05-07', date_precision: 'day', date_label: null, category: '견학', status: '준비중', status_note: '5/7(금) 희망', description: '5월 7일(금) 희망. 확정되면 공지로 안내됩니다.', sort_order: 10 },
  { id: 'seed-ev-11', title: '연합 한강 (인하 · 경희)', starts_on: '2027-05-01', date_precision: 'month', date_label: '5월 예정', category: '친목', status: '예정', status_note: null, description: '5월 중 진행 예정이에요.', sort_order: 11 },
  { id: 'seed-ev-12', title: 'MT', starts_on: '2027-05-01', date_precision: 'month', date_label: '5월 예정', category: '친목', status: '예정', status_note: null, description: '5월 중 진행 예정이에요.', sort_order: 12 },
  { id: 'seed-ev-13', title: '히드라 주점', starts_on: '2027-05-01', date_precision: 'month', date_label: '5월 예정', category: '행사', status: '조정중', status_note: '일정 미정', description: '세부 일정은 미정이에요.', sort_order: 13 },
  { id: 'seed-ev-14', title: '기말고사 야식사업', starts_on: '2027-06-01', date_precision: 'month', date_label: '6월 예정', category: '행사', status: '예정', status_note: null, description: '기말고사 기간 중 야식사업이 진행될 예정이에요.', sort_order: 14 },
  { id: 'seed-ev-15', title: '종강총회 (종총)', starts_on: '2027-06-01', date_precision: 'month', date_label: '6월 예정', category: '행사', status: '예정', status_note: null, description: '6월 중 종강총회가 진행될 예정이에요.', sort_order: 15 },
  { id: 'seed-ev-16', title: 'ASML 벨트호벤 본사 견학', starts_on: '2027-07-01', date_precision: 'month', date_label: '7월 목표', category: '견학', status: '조정중', status_note: '추진 중', description: '여름방학 중 ASML 벨트호벤 본사 견학을 목표로 추진 중이에요.', sort_order: 16 },
];

const SEED_TASKS = [
  { id: 'seed-task-01', event_id: 'seed-ev-01', title: '2/25 신환회 일정 확인', done: true, sort_order: 1 },
  { id: 'seed-task-02', event_id: 'seed-ev-01', title: '환영회 장소·시간 확정', done: false, sort_order: 2 },
  { id: 'seed-task-03', event_id: 'seed-ev-02', title: '강의실·장소 예약 확인', done: false, sort_order: 1 },
  { id: 'seed-task-04', event_id: 'seed-ev-02', title: '개총 공지 올리기', done: false, sort_order: 2 },
  { id: 'seed-task-05', event_id: 'seed-ev-02', title: '참석 인원 파악', done: false, sort_order: 3 },
  { id: 'seed-task-06', event_id: 'seed-ev-03', title: '멘토·멘티 신청 폼 열기', done: false, sort_order: 1 },
  { id: 'seed-task-07', event_id: 'seed-ev-03', title: '매칭 결과 안내', done: false, sort_order: 2 },
  { id: 'seed-task-08', event_id: 'seed-ev-04', title: '학술제 설명회 자료 준비', done: false, sort_order: 1 },
  { id: 'seed-task-09', event_id: 'seed-ev-04', title: '스터디 팀 구성 공지', done: false, sort_order: 2 },
  { id: 'seed-task-10', event_id: 'seed-ev-05', title: '놀이공원 장소 투표', done: false, sort_order: 1 },
  { id: 'seed-task-11', event_id: 'seed-ev-05', title: '단체 예매', done: false, sort_order: 2 },
  { id: 'seed-task-12', event_id: 'seed-ev-05', title: '이동편 안내', done: false, sort_order: 3 },
  { id: 'seed-task-13', event_id: 'seed-ev-06', title: '행사 아이디어 회의', done: false, sort_order: 1 },
  { id: 'seed-task-14', event_id: 'seed-ev-06', title: '준비물 체크', done: false, sort_order: 2 },
  { id: 'seed-task-15', event_id: 'seed-ev-10', title: '견학 신청서 제출', done: false, sort_order: 1 },
  { id: 'seed-task-16', event_id: 'seed-ev-10', title: '참석 인원 확정', done: false, sort_order: 2 },
  { id: 'seed-task-17', event_id: 'seed-ev-10', title: '집결 시간·이동 안내', done: false, sort_order: 3 },
  { id: 'seed-task-18', event_id: 'seed-ev-16', title: '제안서 초안 작성', done: true, sort_order: 1 },
  { id: 'seed-task-19', event_id: 'seed-ev-16', title: '교수님 동행 확인', done: false, sort_order: 2 },
  { id: 'seed-task-20', event_id: 'seed-ev-16', title: '제안서·메일 발송', done: false, sort_order: 3 },
  { id: 'seed-task-21', event_id: 'seed-ev-16', title: '답신 확인', done: false, sort_order: 4 },
];

const SEED_STUDIES = [
  { id: 'seed-study-1', name: 'MCU · FPGA 스터디', tag: '하드웨어', schedule: '주 1회 · 과방 B107 / 온라인', description: 'STM32·보드 실습과 Verilog(FPGA) 기초를 함께 진행하는 스터디예요. 처음이어도 기초 교재부터 차근차근 따라갑니다.', color: '#0038C7', sort_order: 1 },
  { id: 'seed-study-2', name: 'Digital IC 설계 스터디', tag: '회로 설계', schedule: '주 1회 · 온라인', description: '논리 합성, 타이밍, CMOS 회로 기초 등 Digital IC 설계 흐름을 배우고 간단한 모듈을 직접 설계해 봅니다.', color: '#165345', sort_order: 2 },
  { id: 'seed-study-3', name: '히드라 디스코드 공부방', tag: '24시간 상시', schedule: '상시 · Discord', description: '디스코드 공부방에서 24시간 언제든 음성·화상으로 함께 공부하는 상시 스터디예요. 학회원 누구나 자유롭게 참여합니다.', color: '#5B2A86', sort_order: 3 },
  { id: 'seed-study-4', name: '스꺼러 (운동부)', tag: '친목 · 운동', schedule: '비정기 · 러닝 / 헬스 / 스포츠 등', description: '스꺼러부는 히드라의 운동 모임이에요. 학회원끼리 가볍게 땀 흘리며 친해지는 시간을 가집니다.', color: '#C85A17', sort_order: 4 },
  { id: 'seed-study-5', name: '히드라온 (멘토·멘티)', tag: '3/17 시작', schedule: '3/17(수) 시작 · 학기 중', description: '27-1학기 멘토·멘티 프로그램이에요. 선배가 후배의 수업·진로 고민을 함께 나눠 줍니다.', color: '#8E2448', sort_order: 5 },
];

/* 소모임 (스꺼러 · 독서클럽 · 줌공 · 번개) 설정 & 예시 데이터 — 실제 일정 아님 ([예시] 배지) */
const CLUBS = {
  '스꺼러': {
    color: '#C85A17', soft: '#FBEEE2', grad: 'linear-gradient(145deg, #8A3608 0%, #C85A17 58%, #E07B35 100%)', badge: 'HIDRA CLUBS · 스꺼러부', title: '스꺼러부', sub: '친목·운동 모임 (스꺼러)',
    leads: '정태성(부장) · 김태희 · 문서연',
    desc: '스꺼러부는 학회원 누구나 자유롭게 참여하는 운동 번개예요. 러닝 · 헬스 · 스포츠 종목을 골라 참가 신청하거나 직접 번개를 열어 보세요.',
    sports: ['러닝', '헬스', '스포츠', '기타'],
    boardTitle: '번개 · 운동 모집', formBtn: '번개 열기', notesTitle: '활동 기록 · 공지', noteFormBtn: '기록 · 공지 작성',
    emptyText: '이 종목의 번개가 없어요', emptySub: '다른 종목을 골라 보거나 첫 번개를 열어 보세요.',
    noteEmpty: '첫 운동 기록을 남겨 보세요.',
    formPlaceholder: '예: 주중 저녁 러닝 5km 번개', placePlaceholder: '예: ERICA 체육관',
    descPlaceholder: '코스, 준비물, 페이스 등을 자유롭게 적어 주세요.', notePlaceholder: '운동 후기나 공지 내용을 적어 주세요.',
  },
  '독서클럽': {
    color: '#165345', soft: '#E2F2EB', grad: 'linear-gradient(145deg, #0E3A2F 0%, #165345 58%, #237A63 100%)', badge: 'HIDRA BOOK CLUB', title: '독서클럽', sub: 'HIDRA 독서 소모임',
    leads: '매달 한 권 · 함께 읽고 한 줄 평',
    desc: '매달 한 권의 책을 함께 읽고 모여서 이야기해요. 이달의 책과 모임 일정·공지는 임원진이 올리고, 학회원은 참가 신청과 한 줄 평 열람으로 함께해요.',
    sports: ['소설', '에세이', '전공·기술서', '인문·교양'],
    boardTitle: '이달의 책 · 독서 모임', formBtn: '책 픽 열기', notesTitle: '한 줄 평 · 독서 노트', noteFormBtn: '한 줄 평 · 노트 작성',
    emptyText: '이 분야의 책 픽이 없어요', emptySub: '다른 분야를 골라 보거나 첫 책 픽을 열어 보세요.',
    noteEmpty: '첫 한 줄 평을 남겨 보세요.',
    formPlaceholder: '예: 이달의 책 《클린 코드》 함께 읽기', placePlaceholder: '예: 온라인 / 과방 B107',
    descPlaceholder: '책 소개, 읽는 범위, 모임 방식 등을 적어 주세요.', notePlaceholder: '한 줄 평이나 독서 노트를 적어 주세요.',
  },
  /* v2.0 — 표시 라벨은 '디스코드 공부방' 으로 개편. DB 값(club = '줌공', sport = '줌스터디')은 기존 데이터 호환을 위해 그대로 유지 */
  '줌공': {
    color: '#5865F2', soft: '#ECEEFF', grad: 'linear-gradient(145deg, #2B2F77 0%, #4549C9 55%, #5865F2 100%)', badge: 'HIDRA DISCORD STUDY', title: '디스코드 공부방', sub: '24시간 상시 음성·화상 스터디 (Discord 실시간 연동)',
    leads: '24시간 상시 · Discord 실시간 연동',
    desc: '디스코드 공부방에서 24시간 언제든 음성·화상으로 함께 공부해요. 지금 공부 중인 사람과 오늘의 공부 시간이 Discord 와 실시간으로 연동돼요.',
    sports: ['줌스터디'],
    boardTitle: '공부방 일정 · 이벤트', formBtn: '공부방 일정 열기', notesTitle: '공부방 공지 · 공부 기록', noteFormBtn: '공지 · 기록 작성',
    emptyText: '예정된 공부방 일정이 없어요', emptySub: '첫 공부방 일정을 열어 보세요.',
    noteEmpty: '첫 공부 기록을 남겨 보세요.',
    formPlaceholder: '예: 3월 공부방 · 이번 주 공부 공유', placePlaceholder: '예: Discord 공부방 (온라인)',
    descPlaceholder: '공유할 주제나 준비물을 적어 주세요.', notePlaceholder: '공부방에서 공유한 내용을 메모해 주세요.',
  },
  '번개': {
    color: '#8E2448', soft: '#F8E6ED', grad: 'linear-gradient(145deg, #5E1730 0%, #8E2448 58%, #B2456D 100%)', badge: 'HIDRA SPONTANEOUS', title: '번개', sub: '즉흥 모임 · 밥약·카공·노래방·산책',
    leads: '밥약 · 카공 · 노래방 · 산책 · 기타',
    desc: '갑자기 생각난 약속을 바로 여는 즉흥 모임 게시판이에요. 밥약, 카공, 노래방, 산책 무엇이든 자유롭게 열어 보세요.',
    sports: ['밥약', '카공', '노래방', '산책', '기타'],
    boardTitle: '번개 모집', formBtn: '모임 열기', notesTitle: '번개 후기 · 공지', noteFormBtn: '후기 · 공지 작성',
    emptyText: '이 분류의 번개가 없어요', emptySub: '다른 분류를 골라 보거나 첫 모임을 열어 보세요.',
    noteEmpty: '첫 번개 후기를 남겨 보세요.',
    formPlaceholder: '예: 오늘 저녁 학식 같이 먹을 사람', placePlaceholder: '예: 학생회관 식당 앞',
    descPlaceholder: '만날 장소, 시간, 인원 등을 적어 주세요.', notePlaceholder: '번개 후기나 공지 내용을 적어 주세요.',
  },
  /* v2.0 — 이벤트 게시판: 로그인한 학회원 누구나 글 작성 (족보·자료 / 밥약 / 자유·나눔). viewSport 에서 전용 뷰로 분기 */
  '이벤트': {
    color: '#8E2448', soft: '#F8E6ED', grad: 'linear-gradient(145deg, #5E1730 0%, #8E2448 58%, #B2456D 100%)', badge: 'HIDRA EVENT BOARD', title: '이벤트', sub: '족보·자료 · 밥약 · 자유 나눔 게시판',
    leads: '누구나 글 올리기 · 연락은 로그인한 학회원에게만',
    desc: '족보·자료를 구하거나 밥약 잡을 사람을 찾거나, 자유롭게 나눔 글을 올려요. 로그인한 학회원 누구나 글을 쓰고 연락할 수 있어요.',
    sports: [], boardTitle: '이벤트 글', formBtn: '글 올리기', notesTitle: '', noteFormBtn: '',
    emptyText: '아직 이벤트 글이 없어요', emptySub: '첫 글을 올려 보세요.', noteEmpty: '',
    formPlaceholder: '', placePlaceholder: '', descPlaceholder: '', notePlaceholder: '',
  },
};
const SPORTS = CLUBS['스꺼러'].sports;

/* v2.0 — 클럽 표시 라벨 ('줌공' → '디스코드 공부방', 탭 약칭 '공부방'). DB 값(club)은 그대로 '줌공' 사용 */
function clubLabel(k) { return k === '줌공' ? '디스코드 공부방' : k; }
function clubTabLabel(k) { return k === '줌공' ? '공부방' : k; }
function sportLabel(v) { return v === '줌스터디' ? '공부방' : v; }

const SEED_SPORT_MEETUPS = [
  /* 스꺼러 */
  { id: 'seed-sport-1', club: '스꺼러', sport: '러닝', title: '한강 저녁 러닝 5km 번개', meet_date: '2027-03-11', meet_time: '19:30', place: '한강공원 반포지구 (예시)', capacity: 6, joined_base: 3, creator_name: '예시 회원', creator_year: '25학번', description: '예시 번개입니다. 실제 일정이 아니에요.\n• 코스: 5km 천천히\n• 페이스: 말하면서 뛸 수 있는 속도\n• 준비물: 운동화, 물', is_sample: true, created_at: '2026-12-28T20:00:00+09:00' },
  { id: 'seed-sport-2', club: '스꺼러', sport: '스포츠', title: '교내 체육관 스포츠 모임 2시간 (예시)', meet_date: '2027-03-18', meet_time: '18:00', place: 'ERICA 체육관 (예시)', capacity: 8, joined_base: 5, creator_name: '예시 회원', creator_year: '25학번', description: '예시 번개입니다. 실제 일정이 아니에요.\n• 종목은 모여서 정해요 (러닝·헬스·스포츠)\n• 초보도 환영!', is_sample: true, created_at: '2026-12-27T13:00:00+09:00' },
  { id: 'seed-sport-3', club: '스꺼러', sport: '스포츠', title: '주말 스포츠 3:3 번개 (예시)', meet_date: '2027-03-21', meet_time: '15:00', place: '교내 운동장 (예시)', capacity: 6, joined_base: 4, creator_name: '예시 회원', creator_year: '25학번', description: '예시 번개입니다. 실제 일정이 아니에요.\n• 인원 맞춰서 팀 나눠요\n• 운동화만 있으면 돼요', is_sample: true, created_at: '2026-12-26T18:30:00+09:00' },
  { id: 'seed-sport-4', club: '스꺼러', sport: '헬스', title: '헬스 · 스트레칭 같이 해요 (초보 환영, 예시)', meet_date: '2027-04-03', meet_time: '16:00', place: 'ERICA 체육관 (예시)', capacity: 6, joined_base: 2, creator_name: '예시 회원', creator_year: '25학번', description: '예시 번개입니다. 실제 일정이 아니에요.\n• 가볍게 몸 풀고 스트레칭해요\n• 실내화만 있으면 돼요', is_sample: true, created_at: '2026-12-25T10:00:00+09:00' },
  /* 독서클럽 */
  { id: 'seed-book-1', club: '독서클럽', sport: '전공·기술서', title: '이달의 책 《클린 코드》 함께 읽기 (예시)', meet_date: '2027-03-15', meet_time: '21:00', place: '온라인 Zoom (예시)', capacity: 8, joined_base: 3, creator_name: '예시 회원', creator_year: '25학번', description: '예시 독서 모임입니다. 실제 일정이 아니에요.\n• 범위: 1~3장\n• 모임 전 한 줄 평 남기기', is_sample: true, created_at: '2026-12-28T18:00:00+09:00' },
  { id: 'seed-book-2', club: '독서클럽', sport: '에세이', title: '이달의 책 《어떻게 살 것인가》 한 줄 평 (예시)', meet_date: '2027-04-12', meet_time: '21:00', place: '온라인 Zoom (예시)', capacity: 8, joined_base: 1, creator_name: '예시 회원', creator_year: '25학번', description: '예시 독서 모임입니다. 실제 일정이 아니에요.', is_sample: true, created_at: '2026-12-24T18:00:00+09:00' },
  /* 디스코드 공부방 (DB 값 club = '줌공') */
  { id: 'seed-zoom-1', club: '줌공', sport: '줌스터디', title: '1월 공부방 · 12월 공부 공유 (예시)', meet_date: '2027-01-16', meet_time: '21:00', place: 'Discord 공부방 (예시)', capacity: 20, joined_base: 5, creator_name: '예시 회원', creator_year: '25학번', zoom_link: '', description: '예시 공부방 일정입니다. 실제 일정이 아니에요. 디스코드 공부방에서 각자 공부한 내용을 짧게 공유해요.', is_sample: true, created_at: '2026-12-28T22:00:00+09:00' },
  { id: 'seed-zoom-2', club: '줌공', sport: '줌스터디', title: '2월 공부방 · 싱글사이클 CPU 톺아보기 (예시)', meet_date: '2027-02-13', meet_time: '21:00', place: 'Discord 공부방 (예시)', capacity: 20, joined_base: 2, creator_name: '예시 회원', creator_year: '25학번', zoom_link: '', description: '예시 공부방 일정입니다. 실제 일정이 아니에요.', is_sample: true, created_at: '2026-12-20T22:00:00+09:00' },
  /* 번개 (즉흥 모임) */
  { id: 'seed-imp-1', club: '번개', sport: '밥약', title: '개강 전 학식 같이 먹을 사람 (예시)', meet_date: '2027-03-05', meet_time: '12:30', place: '학생회관 식당 앞 (예시)', capacity: 4, joined_base: 2, creator_name: '예시 회원', creator_year: '25학번', description: '예시 번개입니다. 실제 약속이 아니에요. 가볍게 밥 먹고 헤어져요.', is_sample: true, created_at: '2026-12-28T12:00:00+09:00' },
  { id: 'seed-imp-2', club: '번개', sport: '카공', title: '중앙도서관 카공 2시간 (예시)', meet_date: '2027-03-10', meet_time: '14:00', place: '중앙도서관 3층 (예시)', capacity: 5, joined_base: 1, creator_name: '예시 회원', creator_year: '25학번', description: '예시 번개입니다. 실제 약속이 아니에요. 조용히 각자 공부해요.', is_sample: true, created_at: '2026-12-27T12:00:00+09:00' },
  { id: 'seed-imp-3', club: '번개', sport: '노래방', title: '주말 노래방 가실 분~ (예시)', meet_date: '2027-03-13', meet_time: '18:00', place: '노래방 (예시)', capacity: 4, joined_base: 0, creator_name: '예시 회원', creator_year: '25학번', description: '예시 번개입니다. 실제 약속이 아니에요. 부르고 싶은 노래는 같이 정해요.', is_sample: true, created_at: '2026-12-26T12:00:00+09:00' },
  { id: 'seed-imp-4', club: '번개', sport: '산책', title: '저녁 캠퍼스 산책 30분 (예시)', meet_date: '2027-03-08', meet_time: '19:00', place: '제3공학관 로비 (예시)', capacity: 6, joined_base: 2, creator_name: '예시 회원', creator_year: '25학번', description: '예시 번개입니다. 실제 약속이 아니에요. 가볍게 걷고 이야기해요.', is_sample: true, created_at: '2026-12-25T12:00:00+09:00' },
];

const SEED_SPORT_NOTES = [
  { id: 'seed-snote-1', club: '스꺼러', kind: '공지', title: '스꺼러 27-1 운동 번개 시작해요', body: '예시 공지입니다. 스꺼러는 학회원 누구나 자유롭게 참여하는 운동·친목 소모임이에요. 종목과 시간은 매번 번개로 열려요.', is_sample: true, created_at: '2026-12-28T09:00:00+09:00' },
  { id: 'seed-snote-2', club: '스꺼러', kind: '기록', title: '26-2 스꺼러 스포츠 번개 후기', body: '예시 기록입니다. 12명이 모여 2시간 동안 스포츠를 즐겼어요. 다음에는 러닝·헬스도 열어 보려고 합니다.', is_sample: true, created_at: '2026-12-20T21:00:00+09:00' },
  { id: 'seed-snote-3', club: '스꺼러', kind: '기록', title: '스꺼러 첫 헬스 모임', body: '예시 기록입니다. 스트레칭을 처음 해 본 학회원도 함께했어요.', is_sample: true, created_at: '2026-12-12T20:00:00+09:00' },
  { id: 'seed-bnote-1', club: '독서클럽', kind: '공지', title: '독서클럽 27-1 운영 안내 (예시)', body: '예시 공지입니다. 매달 한 권을 정해 함께 읽고, 모임 전에 한 줄 평을 남겨요.', is_sample: true, created_at: '2026-12-28T10:00:00+09:00' },
  { id: 'seed-bnote-2', club: '독서클럽', kind: '기록', title: '《클린 코드》 1장 한 줄 평 (예시)', body: '예시 기록입니다. 이름 짓는 데 시간을 쓰는 것이 센스다 — 짧게, 의미 있게.', is_sample: true, created_at: '2026-12-22T22:00:00+09:00' },
  { id: 'seed-znote-1', club: '줌공', kind: '공지', title: '디스코드 공부방 이용 안내 (예시)', body: '예시 공지입니다. 디스코드 공부방에서 24시간 언제든 함께 공부해요. 지금 공부 중인 사람과 공부 시간은 Discord 실시간 연동으로 보여요.', is_sample: true, created_at: '2026-12-28T11:00:00+09:00' },
  { id: 'seed-znote-2', club: '줌공', kind: '기록', title: '1월 공부방 기록 (예시)', body: '예시 메모입니다. Verilog always_ff와 blocking/non-blocking 차이를 다시 정리했어요.', is_sample: true, created_at: '2026-12-18T21:30:00+09:00' },
  { id: 'seed-inote-1', club: '번개', kind: '공지', title: '번개 게시판 이용 안내 (예시)', body: '예시 공지입니다. 밥약·카공·노래방·산책 등 즉흥 모임을 자유롭게 열어 보세요. 참가 신청은 로그인 후 가능해요.', is_sample: true, created_at: '2026-12-28T12:30:00+09:00' },
];

/* v2.0 이벤트 게시판 예시 3개 ([예시] 배지 · 가상의 연락처 · 실제 인적 정보 아님) */
const SEED_EVENT_POSTS = [
  { id: 'seed-event-1', tag: '족보·자료', title: '25학번 전자기학1 공부/자료 같이 볼 분 구해요 (예시)', body: '예시 게시글입니다. 과목 기출·족보 자료를 같이 정리하면서 시험 대비 같이 할 분을 찾아요. (실제 연락처가 아닌 예시예요)', author_name: '예시 작성자', author_year: '25학번', author_member_id: null, status: 'open', is_sample: true, created_at: '2026-12-29T20:10:00+09:00' },
  { id: 'seed-event-2', tag: '밥약', title: '개강 첫 주 에리카 정문 밥약 잡을 사람~ (예시)', body: '예시 게시글입니다. 개강 첫 주에 학식/정문 맛집 같이 먹을 사람 구해요. 부담 없이 연락 주세요! (실제 연락처가 아닌 예시예요)', author_name: '예시 작성자', author_year: '26학번', author_member_id: null, status: 'open', is_sample: true, created_at: '2026-12-29T12:40:00+09:00' },
  { id: 'seed-event-3', tag: '자유·나눔', title: '전공 책 필요하신 분 계세요? (예시 · 마감)', body: '예시 게시글입니다. 26-2 때 본 전공 책 나눔해요. 이미 나눔 마감된 예시 글이에요.', author_name: '예시 작성자', author_year: '24학번', author_member_id: null, status: 'closed', is_sample: true, created_at: '2026-12-27T18:05:00+09:00' },
];

const SEED_EVENT_CONTACTS = {
  'seed-event-1': { contact_type: '오픈카톡', contact_value: '예시 오픈카톡 링크 (예시)' },
  'seed-event-2': { contact_type: '카톡 ID', contact_value: 'example_kakao_id (예시)' },
  'seed-event-3': { contact_type: '기타', contact_value: '과방 B107 (예시)' },
};

/* 익명 게시판 예시 (이름·학번 없음) */
const SEED_ANON_POSTS = [
  { id: 'seed-anon-1', category: '자유', auto_tag: '익명 #H27A', title: '27-1 개강 전에 과방 같이 정리하실 분?', body: '방학 동안 쌓인 물건 정리하고 매트 들어갈 자리도 같이 치우려고 해요. 2월 말쯤 한 번 모여서 같이 정리하면 좋을 것 같아요. (예시 글입니다)', likes: 6, comment_count: 2, is_sample: true, created_at: '2026-12-29T22:10:00+09:00' },
  { id: 'seed-anon-2', category: '수업·전공', auto_tag: '익명 #K4D9', title: '전자기학2랑 신호및시스템 같이 듣는 분 계신가요?', body: '다음 학기 수강신청 고민 중인데 두 과목 같이 듣는 게 괜찮을지 궁금해요. 선배님들 팁 있으면 알려 주세요! (예시 글입니다)', likes: 4, comment_count: 1, is_sample: true, created_at: '2026-12-29T14:30:00+09:00' },
  { id: 'seed-anon-3', category: '대회·질문', auto_tag: '익명 #P8M2', title: 'FPGA 해커톤 처음인데 팀을 꼭 짜야 할까요?', body: 'Verilog는 조금 해 봤는데 혼자 나가는 게 나을지, 조원 찾기에서 팀원을 구해 보는 게 나을지 고민이에요. (예시 글입니다)', likes: 3, comment_count: 1, is_sample: true, created_at: '2026-12-28T19:05:00+09:00' },
  { id: 'seed-anon-4', category: '건의', auto_tag: '익명 #R3T6', title: '과방 B107 납땜 자리 정리 건의', body: '납땜 인두 사용 후 정리 규칙을 하나 정하면 좋을 것 같아요. 작은 메모라도 붙여 두면 깔끔할 것 같습니다. (예시 글입니다)', likes: 2, comment_count: 0, is_sample: true, created_at: '2026-12-28T11:40:00+09:00' },
  { id: 'seed-anon-5', category: '자유', auto_tag: '익명 #W9C1', title: '기말 끝나고 다들 뭐 하면서 쉬나요?', body: '이번 방학엔 여행도 가 보고 싶고, 밀린 책도 읽고 싶어요. 다들 방학 계획 있나요? (예시 글입니다)', likes: 5, comment_count: 0, is_sample: true, created_at: '2026-12-27T20:15:00+09:00' },
];

const SEED_ANON_COMMENTS = [
  { id: 'seed-ac-1', post_id: 'seed-anon-1', auto_tag: '익명 #B2Q7', body: '저도 도와드리고 싶어요! 2월 마지막 주면 시간 돼요.', is_sample: true, created_at: '2026-12-29T22:40:00+09:00' },
  { id: 'seed-ac-2', post_id: 'seed-anon-1', auto_tag: '익명 #Z5E3', body: '매트 들어오면 방 분위기 확 달라질 것 같아요.', is_sample: true, created_at: '2026-12-29T23:05:00+09:00' },
  { id: 'seed-ac-3', post_id: 'seed-anon-2', auto_tag: '익명 #M1N8', body: '두 개 같이 들으면 계산은 좀 빡세지만 같이 복습하면 괜찮아요.', is_sample: true, created_at: '2026-12-29T15:10:00+09:00' },
  { id: 'seed-ac-4', post_id: 'seed-anon-3', auto_tag: '익명 #C6V4', body: '처음이면 팀 하는 걸 추천해요. 역할 나눠서 배우는 게 커요.', is_sample: true, created_at: '2026-12-28T20:12:00+09:00' },
];

/* ============================================================
   3. 로컬 저장 키 · 유틸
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
  anonNoteKeys: LS_PREFIX + '_anon_note_keys_v1',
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
  settings: LS_PREFIX + '_settings_v1',
  roster: LS_PREFIX + '_roster_v1',
  execCodes: LS_PREFIX + '_exec_invite_codes_v1',
  eventBoardPosts: LS_PREFIX + '_event_board_posts_v1',
  eventBoardContacts: LS_PREFIX + '_event_board_contacts_v1',
  notifications: LS_PREFIX + '_notifications_v1',
  chatRooms: LS_PREFIX + '_chat_rooms_v1',
  chatMessages: LS_PREFIX + '_chat_messages_v1',
  chatReads: LS_PREFIX + '_chat_reads_v1',
  chatRoomMembers: LS_PREFIX + '_chat_room_members_v1',
  postConfirmed: LS_PREFIX + '_post_confirmed_v1',
  /* v2.3.11 — 과목·교수님별 시험·과제 알림판 (데모 모드 저장 · 내 과목 담기 구독) */
  courseDeadlines: LS_PREFIX + '_course_deadlines_v1',
  deadlineVotes: LS_PREFIX + '_course_deadline_votes_v1',
  deadlineAlerts: LS_PREFIX + '_course_deadline_alerts_v1',
  myCourses: LS_PREFIX + '_my_courses_v1',
  /* v2.3.13 — 채팅방 나가기(내 목록에서만 숨김 · 새 메시지 오면 자동 복귀) */
  chatRoomHides: LS_PREFIX + '_chat_room_hides_v1',
};
const SESSION_DAYS = 365;

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

function pad2(n) { return (n < 10 ? '0' : '') + n; }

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
function startOfToday() {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}
function daysUntil(s) {
  const t = parseDate(s);
  return Math.round((t.getTime() - startOfToday().getTime()) / 86400000);
}
function ddayLabel(s) {
  const n = daysUntil(s);
  if (n === 0) return 'D-DAY';
  if (n > 0) return 'D-' + n;
  return 'D+' + Math.abs(n);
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
function fmtDateKR(s, withWeekday) {
  const d = toDateInfo(s);
  if (!d) return '';
  return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + (withWeekday ? ' (' + WEEKDAYS[d.getDay()] + ')' : '');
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
function todayStamp() {
  const n = new Date();
  return '' + n.getFullYear() + pad2(n.getMonth() + 1) + pad2(n.getDate());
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

/* 익명 자동 태그 — 글/댓글 id 해시로만 만들어 개인 정보와 무관 */
function autoTag(seed) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let h = 2166136261;
  const s = String(seed || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let out = '';
  for (let i = 0; i < 4; i++) {
    out += chars[Math.abs(h >> (i * 5)) % chars.length];
  }
  return '익명 #' + out;
}

/* ---------- 전화번호 · 계정 표시 유틸 ---------- */
function normalizePhone(v) { return String(v == null ? '' : v).replace(/\D/g, ''); }
function formatPhone(v) {
  const d = normalizePhone(v).slice(0, 11);
  if (d.length < 4) return d;
  if (d.length < 8) return d.slice(0, 3) + '-' + d.slice(3);
  if (d.length === 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
  return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
}
function isValidPhone(v) { return /^01[016789]\d{7,8}$/.test(normalizePhone(v)); }

/* v2.0 — 학번 정규화 · 이름 공백 정리 · 임원진 초대 코드 힌트/생성 */
function normalizeStudentId(v) { return String(v == null ? '' : v).replace(/\D/g, '').slice(0, 12); }
function collapseSpaces(v) { return String(v == null ? '' : v).trim().replace(/\s+/g, ' '); }
function codeHintFor(code) { const c = String(code || '').trim().toUpperCase(); return c.slice(0, 4) + '-····' + c.slice(-4); }
function generateExecCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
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

/* 임원진 콘솔용 전화번호 마스킹 (예: 010-****-1234 · 전체 번호는 표시하지 않음) */
function maskPhone(v) {
  const d = normalizePhone(v);
  if (d.length < 7) return d;
  return d.slice(0, 3) + '-****-' + d.slice(-4);
}

/* 현재 로그인한 계정이 임원진(role = executive)인지 */
function isExecutive() {
  return !!(state.member && state.memberObj && state.memberObj.role === 'executive');
}

/* 데모(localStorage) 모드인지 — 로그아웃·세션 복원 시 스탬프 초기화 분기 */
function isDemo() {
  return !!(state.store && state.store.mode === 'demo');
}

/* 문의 상태 라벨 ('open'/'done' 과 기존 한글 상태 모두 호환) */
function inquiryStatusLabel(status, done) {
  const s = String(status || '');
  if (s === 'done' || s === '답변완료') return '답변완료';
  if (s === 'open' || s === '접수됨') return '접수됨';
  if (s === '확인중') return '확인중';
  return done ? '답변완료' : (s || '접수됨');
}

/* 익명 게시판 표시 이름: 익명(기본)은 자동 태그, 이름 공개(opt-in)는 display_name */
function anonName(obj) {
  if (obj && obj.is_anonymous === false && obj.display_name) return obj.display_name;
  return (obj && obj.auto_tag) || autoTag(obj ? obj.id : '');
}
function displayNameForMember(m) {
  if (!m || !m.name) return '';
  let out = String(m.name);
  const sid = String(m.student_id || '');
  if (/^\d{4}/.test(sid)) out += ' · ' + sid.slice(2, 4) + '학번';
  return out;
}

/* ---------- 비밀번호 해시 (데모 모드 전용 — 평문 저장 금지) ---------- */
/* crypto.subtle(SHA-256) 사용, http:// 비보안 컨텍스트 등에서만 순수 JS SHA-256 으로 대체 */
const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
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

/* ---------- v2.0 데모 체험용 명부 · 계정 (전부 가상의 예시 데이터 — 실제 인적 정보 아님) ---------- */
const DEMO_SEED_MEMBERS = [
  { id: 'demo-member-0000', student_id: '2025000000', name: '대표(예시)', phone: '01000000000', role: 'executive', is_owner: true, password: 'exec1234', dept: '', house: 'ALPHA', created_at: '2026-12-30T00:00:00+09:00' },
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
        name: s.name, student_id: s.student_id, dept: s.dept || '', role: s.role || 'member',
        house: s.house || null,
        is_owner: !!s.is_owner, show_phone: false, password_reset_required: !!s.reset_required,
        created_at: iso(72 + i), updated_at: iso(72 + i),
      });
    }
    write(LS.members, members);
  }
  if (!has(LS.roster)) {
    write(LS.roster, DEMO_SEED_ROSTER.map(function (r, i) {
      return {
        id: r.id, student_id: r.student_id, name: r.name, phone: r.phone, memo: r.memo || '',
        house: r.house || null,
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

/* 텍스트 안전 링크 처리: http(s) URL 만 클릭 가능 */
function linkify(text) {
  const s = String(text == null ? '' : text);
  const urlRe = /(https?:\/\/[^\s<>"']+)/g;
  let out = '';
  let last = 0;
  let m;
  while ((m = urlRe.exec(s)) !== null) {
    out += esc(s.slice(last, m.index));
    const url = m[0];
    out += '<a class="link" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(url) + '</a>';
    last = m.index + url.length;
  }
  out += esc(s.slice(last));
  return out;
}

/* ============================================================
   4. 데이터 스토어 (데모 ↔ Supabase)
============================================================ */

class DemoStore {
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
    await seedDemoDirectory(); /* v2.0 — 명부 · 데모 계정 · 임원진 초대 코드 시드 (없을 때만) */
    if (localStorage.getItem(LS.posts) === null) this.write(LS.posts, SEED_POSTS);
    if (localStorage.getItem(LS.notices) === null) this.write(LS.notices, SEED_NOTICES);
    if (localStorage.getItem(LS.events) === null) this.write(LS.events, SEED_EVENTS);
    if (localStorage.getItem(LS.studies) === null) this.write(LS.studies, SEED_STUDIES);
    if (localStorage.getItem(LS.tasks) === null) this.write(LS.tasks, SEED_TASKS);
    if (localStorage.getItem(LS.applications) === null) this.write(LS.applications, []);
    if (localStorage.getItem(LS.rsvps) === null) this.write(LS.rsvps, []);
    if (localStorage.getItem(LS.inquiries) === null) this.write(LS.inquiries, []);
    if (localStorage.getItem(LS.anonPosts) === null) this.write(LS.anonPosts, SEED_ANON_POSTS);
    if (localStorage.getItem(LS.anonComments) === null) this.write(LS.anonComments, SEED_ANON_COMMENTS);
    if (localStorage.getItem(LS.anonLikes) === null) this.write(LS.anonLikes, []);
    if (localStorage.getItem(LS.anonNoteKeys) === null) this.write(LS.anonNoteKeys, []);
    if (localStorage.getItem(LS.members) === null) this.write(LS.members, []);
    if (localStorage.getItem(LS.authSessions) === null) this.write(LS.authSessions, []);
    if (localStorage.getItem(LS.sportMeetups) === null) this.write(LS.sportMeetups, SEED_SPORT_MEETUPS);
    if (localStorage.getItem(LS.sportNotes) === null) this.write(LS.sportNotes, SEED_SPORT_NOTES);
    if (localStorage.getItem(LS.sportRsvps) === null) this.write(LS.sportRsvps, []);
    if (localStorage.getItem(LS.stampRequests) === null) this.write(LS.stampRequests, []);
    if (localStorage.getItem(LS.zoomCheckins) === null) this.write(LS.zoomCheckins, []);
    if (localStorage.getItem(LS.stampCodes) === null) {
      this.write(LS.stampCodes, [{
        code: String(CONFIG.DEMO_STAMP_CODE || '2701'),
        event_label: '데모 행사 코드',
        expires_at: null,
        is_active: true,
        created_at: new Date().toISOString(),
      }]);
    }
    if (localStorage.getItem(LS.stampClaims) === null) this.write(LS.stampClaims, []);
    if (localStorage.getItem(LS.settings) === null) this.write(LS.settings, {});
    if (localStorage.getItem(LS.roster) === null) this.write(LS.roster, []);
    if (localStorage.getItem(LS.execCodes) === null) this.write(LS.execCodes, []);
    if (localStorage.getItem(LS.eventBoardPosts) === null) this.write(LS.eventBoardPosts, SEED_EVENT_POSTS);
    if (localStorage.getItem(LS.eventBoardContacts) === null) this.write(LS.eventBoardContacts, SEED_EVENT_CONTACTS);
    if (localStorage.getItem(LS.notifications) === null) this.write(LS.notifications, []);
    if (localStorage.getItem(LS.chatRooms) === null) this.write(LS.chatRooms, []);
    if (localStorage.getItem(LS.chatMessages) === null) this.write(LS.chatMessages, []);
    if (localStorage.getItem(LS.chatReads) === null) this.write(LS.chatReads, []);
    if (localStorage.getItem(LS.chatRoomMembers) === null) this.write(LS.chatRoomMembers, []);
    if (localStorage.getItem(LS.postConfirmed) === null) this.write(LS.postConfirmed, []);
    if (localStorage.getItem(LS.courseDeadlines) === null) this.write(LS.courseDeadlines, []);
    if (localStorage.getItem(LS.deadlineVotes) === null) this.write(LS.deadlineVotes, []);
    if (localStorage.getItem(LS.myCourses) === null) this.write(LS.myCourses, []);
    /* v2.3.1 — 데모 샌드박스(demo.html · ?demo=1)일 때만: 데모 계정 3개 + 풍성한 시드 */
    if (DEMO_SANDBOX) {
      try { await seedDemoSandbox({ LS: LS, hashPassword: hashPassword, randomHex: randomHex }); } catch (e) { console.error(e); }
    }
  }
  async listPosts() { return this.read(LS.posts, []); }
  async listNotices() { return this.read(LS.notices, []); }
  async listEvents() {
    /* v2.3.1 — 실제 서버처럼 목록 응답에는 join_url 을 절대 싣지 않음 (정본은 event_join_links · getEventJoinUrl 검증 후) */
    return this.read(LS.events, []).map(function (e) { const c = Object.assign({}, e); delete c.join_url; return c; });
  }
  async getServerTime() {
    return { server_now: new Date().toISOString(), epoch_ms: Date.now() };
  }
  async getEventJoinUrl(eventId) {
    const me = state.memberObj;
    if (!me) throw new Error('invalid_session');
    const ev = this.read(LS.events, []).filter(function (e) { return e.id === eventId; })[0];
    const nowIso = new Date().toISOString();
    if (!ev) return { ok: false, open: false, reason: 'not_found', server_now: nowIso };
    const mode = ev.join_mode || (ev.join_enabled ? 'now' : 'off');
    if (mode === 'off') return { ok: false, open: false, reason: 'disabled', server_now: nowIso };
    if (mode === 'scheduled') {
      const openMs = ev.join_open_at ? new Date(ev.join_open_at).getTime() : NaN;
      if (!isFinite(openMs) || Date.now() < openMs) {
        return { ok: false, open: false, reason: 'not_open_yet', server_now: nowIso, join_open_at: ev.join_open_at || null };
      }
    }
    const url = String(ev.join_url || '').trim();
    if (!/^https?:\/\//i.test(url)) return { ok: false, open: false, reason: 'no_link', server_now: nowIso };
    return { ok: true, open: true, url: url, server_now: nowIso, join_open_at: ev.join_open_at || null };
  }
  async listStudies() { return this.read(LS.studies, []); }
  async listEventTasks() { return this.read(LS.tasks, []); }

  /* ----- 계정 v2.0 (학번 명부 기반 · 데모 모드 · 비밀번호는 SHA-256 해시로만 저장) ----- */
  _publicMember(m) {
    return {
      id: m.id, name: m.name || '', student_id: m.student_id || '', dept: m.dept || '',
      house: m.house || '',
      role: m.role || 'member', exec_tier: m.exec_tier || 'staff', show_phone: !!m.show_phone, phone: m.phone || '',
      is_owner: !!m.is_owner, created_at: m.created_at || '',
      discord_username: m.discord_username || '',
    };
  }
  _findMember(id) {
    return this.read(LS.members, []).filter(function (m) { return m.id === id; })[0] || null;
  }
  _requireExec() {
    if (!isExecutive()) throw new Error('forbidden');
    return state.memberObj;
  }
  /* v2.0: 공지 · 행사 · 체크리스트 · 모임 공지 · 독서클럽 모임은 임원진만 (일반 어플은 읽기 전용) */
  _requireExecContent() {
    if (!isExecutive()) throw new Error('forbidden');
    return state.memberObj;
  }
  async loginMemberByStudentId(studentId, password) {
    const sid = normalizeStudentId(studentId);
    if (!sid) throw new Error('invalid_credentials');
    const roster = this.read(LS.roster, []);
    const r = roster.filter(function (x) { return x.student_id === sid; })[0] || null;
    if (r) {
      if (r.status === 'reset_pending') throw new Error('password_reset_required');
      if (r.status === 'unregistered') throw new Error('not_registered');
    }
    const members = this.read(LS.members, []);
    const m = members.filter(function (x) { return String(x.student_id || '') === sid; })[0];
    if (!m) throw new Error('invalid_credentials');
    if (m.password_reset_required) throw new Error('password_reset_required');
    const ok = await verifyPassword(password, m.password_salt, m.password_hash);
    if (!ok) throw new Error('invalid_credentials');
    const token = await this._newSession(m.id);
    return { token: token, member: this._publicMember(m) };
  }
  async claimRosterMember(p) {
    const sid = normalizeStudentId(p.student_id);
    const nm = collapseSpaces(p.name);
    const phone = normalizePhone(p.phone);
    const pw = String(p.password || '');
    if (pw.length < 6) throw new Error('weak_password');
    const roster = this.read(LS.roster, []);
    const r = roster.filter(function (x) { return x.student_id === sid; })[0];
    if (!r || r.name !== nm || r.phone !== phone) throw new Error('roster_not_found');
    if (r.status === 'registered') throw new Error('already_registered');
    const members = this.read(LS.members, []);
    let m = r.member_id ? members.filter(function (x) { return x.id === r.member_id; })[0] : null;
    if (!m) {
      m = members.filter(function (x) { return String(x.student_id || '') === sid; })[0] || null;
      if (!m) {
        const byPhone = members.filter(function (x) { return x.phone === phone; })[0] || null;
        if (byPhone) {
          if ((byPhone.student_id && byPhone.student_id !== sid) || (!byPhone.password_reset_required && String(byPhone.name || '').trim() !== nm)) throw new Error('phone_taken');
          m = byPhone;
        }
      }
    }
    const nowIso = new Date().toISOString();
    if (m) {
      if (members.some(function (x) { return x.student_id === sid && x.id !== m.id; })) throw new Error('student_id_taken');
      if (members.some(function (x) { return x.phone === phone && x.id !== m.id; })) throw new Error('phone_taken');
      const salt = randomHex(16);
      m.password_salt = salt;
      m.password_hash = await hashPassword(pw, salt);
      m.password_reset_required = false;
      m.student_id = sid;
      m.name = nm.slice(0, 20);
      m.phone = phone;
      if (p.dept) m.dept = String(p.dept).trim();
      if (r.house) m.house = r.house; /* v2.0 — 명부에 배정된 HOUSE 연동 */
      m.updated_at = nowIso;
    } else {
      const salt = randomHex(16);
      m = {
        id: uid(), phone: phone, password_hash: await hashPassword(pw, salt), password_salt: salt,
        name: nm.slice(0, 20), student_id: sid, dept: String(p.dept || '').trim(), house: r.house || null, role: 'member', is_owner: false,
        show_phone: false, password_reset_required: false, created_at: nowIso, updated_at: nowIso,
      };
      members.push(m);
    }
    this.write(LS.members, members);
    roster.forEach(function (x) {
      if (x.id === r.id) {
        x.status = 'registered';
        x.member_id = m.id;
        x.registered_at = x.registered_at || nowIso;
        x.reset_requested = false;
        x.reset_requested_at = null;
        x.reset_note = null;
        x.updated_at = nowIso;
      }
    });
    this.write(LS.roster, roster);
    const token = await this._newSession(m.id);
    return { token: token, member: this._publicMember(m) };
  }
  async requestPasswordReset(p) {
    const sid = normalizeStudentId(p.student_id);
    const nm = collapseSpaces(p.name);
    const phone = normalizePhone(p.phone);
    const roster = this.read(LS.roster, []);
    const r = roster.filter(function (x) { return x.student_id === sid; })[0];
    if (!r || r.name !== nm || r.phone !== phone) throw new Error('roster_mismatch');
    if (r.status === 'unregistered') throw new Error('not_registered');
    if (r.status === 'reset_pending') return { ok: true, already_reset: true };
    const nowIso = new Date().toISOString();
    roster.forEach(function (x) {
      if (x.id === r.id) {
        x.reset_requested = true;
        x.reset_requested_at = nowIso;
        x.reset_note = String(p.note || '').trim().slice(0, 200) || null;
        x.updated_at = nowIso;
      }
    });
    this.write(LS.roster, roster);
    return { ok: true };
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
    // 슬라이딩 세션: 열 때마다 365일로 자동 연장
    s.expires_at = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
    this.write(LS.authSessions, sessions);
    const m = this._findMember(s.member_id);
    return m ? this._publicMember(m) : null;
  }
  async logout(token) {
    const sessions = this.read(LS.authSessions, []).filter(function (x) { return x.token !== token; });
    this.write(LS.authSessions, sessions);
    return true;
  }
  async updateMemberProfile(token, data) {
    const me = await this.getSession(token);
    if (!me) throw new Error('invalid_session');
    /* v2.0.4 — 이름 · 학번 · 전화번호 · HOUSE 는 모두 임원진 명부에서만 변경 가능 (회원은 수정 불가) */
    const members = this.read(LS.members, []);
    let out = null;
    members.forEach(function (m) {
      if (m.id === me.id) {
        if (data.dept != null) m.dept = String(data.dept).trim();
        if (data.show_phone != null) m.show_phone = !!data.show_phone;
        m.updated_at = new Date().toISOString();
        out = m;
      }
    });
    this.write(LS.members, members);
    if (!out) throw new Error('not_found');
    return this._publicMember(out);
  }
  _setShowPhone(memberId, show) {
    if (!memberId) return;
    const members = this.read(LS.members, []);
    members.forEach(function (m) { if (m.id === memberId) m.show_phone = !!show; });
    this.write(LS.members, members);
  }

  /* ----- 조원 찾기 ----- */
  async createPost(p) {
    const posts = this.read(LS.posts, []);
    const me = state.memberObj || null;
    if (me && p.show_phone != null) this._setShowPhone(me.id, p.show_phone);
    const post = {
      id: uid(),
      title: p.title, host: p.host, category: p.category, deadline: p.deadline,
      team_target: p.team_target, team_current: p.team_current,
      roles: p.roles || [], level: p.level,
      leader_name: me ? (me.name || p.leader_name || '') : (p.leader_name || ''),
      leader_year: me ? (formatYearTag(me.student_id) || '') : (p.leader_year || ''),
      description: p.description, contact_info: p.contact_info,
      status: 'recruiting', is_sample: false,
      created_at: new Date().toISOString(),
      owner_key: state.deviceKey,
      owner_member_id: me ? me.id : null,
    };
    posts.unshift(post);
    this.write(LS.posts, posts);
    return post;
  }
  async setPostClosed(postId, closed) {
    const posts = this.read(LS.posts, []);
    let found = null;
    posts.forEach(function (p) {
      if (p.id === postId) { p.status = closed ? 'closed' : 'recruiting'; found = p; }
    });
    this.write(LS.posts, posts);
    if (!found) throw new Error('not_found');
    return found;
  }
  async deletePost(postId) {
    let posts = this.read(LS.posts, []);
    posts = posts.filter(function (p) { return p.id !== postId; });
    this.write(LS.posts, posts);
    let apps = this.read(LS.applications, []);
    apps = apps.filter(function (a) { return a.post_id !== postId; });
    this.write(LS.applications, apps);
    this.write(LS.notifications, this.read(LS.notifications, []).filter(function (n) { return n.related_post_id !== postId; }));
    /* v2.3.9 — 글 삭제 시 팀원 확정 행도 함께 정리 (라이브 DB ON DELETE CASCADE 와 동일) */
    this.write(LS.postConfirmed, this.read(LS.postConfirmed, []).filter(function (c) { return c && c.post_id !== postId; }));
    return true;
  }
  async getContact(postId) {
    const posts = this.read(LS.posts, []);
    const p = posts.filter(function (x) { return x.id === postId; })[0];
    if (!p) return '';
    let out = p.contact_info ? String(p.contact_info) : '';
    /* 전화번호는 작성자가 '전화번호 공개 허용'을 켰을 때만 보여요 */
    if (p.owner_member_id) {
      const owner = this._findMember(p.owner_member_id);
      if (owner && owner.show_phone && owner.phone) {
        out += (out ? ' · ' : '') + '전화번호(공개 동의) ' + formatPhone(owner.phone);
      }
    }
    return out;
  }
  async applyToPost(p) {
    const posts = this.read(LS.posts, []);
    const post = posts.filter(function (x) { return x.id === p.post_id; })[0];
    if (!post) throw new Error('not_found');
    if (post.status === 'closed' || daysUntil(post.deadline) < 0) throw new Error('post_closed');
    const me = state.memberObj || null;
    if (me && p.show_phone != null) this._setShowPhone(me.id, p.show_phone);
    const apps = this.read(LS.applications, []);
    const dup = apps.some(function (a) {
      if (a.post_id !== p.post_id) return false;
      const samePerson = me ? (a.applicant_member_id === me.id) : (a.applicant_key === state.deviceKey);
      return samePerson && (a.status === 'pending' || a.status === 'accepted');
    });
    if (dup) throw new Error('already_applied');
    const app = {
      id: uid(), post_id: p.post_id, role: p.role, name: p.name,
      student_id: p.student_id || '', intro: p.intro || '', contact_info: p.contact_info,
      notify: !!p.notify, status: 'pending', applicant_key: state.deviceKey,
      applicant_member_id: me ? me.id : null,
      created_at: new Date().toISOString(),
    };
    apps.unshift(app);
    this.write(LS.applications, apps);
    /* v2.0 — 모집글 작성자에게 인앱 알림 1건 (지원자 이름 · 분야 · 학번 · 연락처). 본인 지원은 제외 */
    if (post.owner_member_id && me && post.owner_member_id !== me.id) {
      const rolePart = app.role ? (' (' + app.role + ')') : '';
      const sidPart = app.student_id ? (' · ' + app.student_id) : '';
      const body = post.title + ' — ' + (app.name || '지원자') + rolePart + sidPart + ' · 연락처: ' + (app.contact_info || '연락처 미기재');
      const notifs = this.read(LS.notifications, []);
      notifs.unshift({
        id: uid(), recipient_member_id: post.owner_member_id, kind: 'application',
        title: '새 팀원 지원이 왔어요', body: body.slice(0, 500),
        related_post_id: post.id, related_app_id: app.id, is_read: false,
        created_at: new Date().toISOString(),
      });
      this.write(LS.notifications, notifs);
    }
    return app;
  }
  /* ----- 인앱 알림 (v2.0) ----- */
  async listMyNotifications() {
    const me = state.memberObj || null;
    if (!state.member || !me) return { unread_count: 0, items: [] };
    const mine = this.read(LS.notifications, []).filter(function (n) { return n.recipient_member_id === me.id; })
      .slice().sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
    const items = mine.slice(0, 50).map(function (n) {
      return {
        id: n.id, kind: n.kind || 'application', title: n.title, body: n.body,
        related_post_id: n.related_post_id || null, related_app_id: n.related_app_id || null,
        is_read: !!n.is_read, created_at: n.created_at,
      };
    });
    return { unread_count: mine.filter(function (n) { return !n.is_read; }).length, items: items };
  }
  async markNotificationsRead(notificationId) {
    const me = state.memberObj || null;
    if (!state.member || !me) throw new Error('invalid_session');
    const all = this.read(LS.notifications, []);
    all.forEach(function (n) {
      if (n.recipient_member_id !== me.id) return;
      if (!notificationId || n.id === notificationId) n.is_read = true;
    });
    this.write(LS.notifications, all);
    return { ok: true, unread_count: all.filter(function (n) { return n.recipient_member_id === me.id && !n.is_read; }).length };
  }
  async listApplications(postId) {
    const self = this;
    return this.read(LS.applications, []).filter(function (a) { return a.post_id === postId; })
      .map(function (a) {
        const copy = Object.assign({}, a);
        copy.phone = null;
        if (a.applicant_member_id) {
          const m = self._findMember(a.applicant_member_id);
          /* 지원자가 '전화번호 공개 허용'을 켰을 때만 로그인한 회원에게 보여요 */
          if (m && m.show_phone && m.phone) copy.phone = formatPhone(m.phone);
        }
        return copy;
      });
  }
  async listMyApplications() {
    const me = state.memberObj || null;
    return this.read(LS.applications, []).filter(function (a) {
      if (me && a.applicant_member_id) return a.applicant_member_id === me.id;
      return a.applicant_key === state.deviceKey;
    });
  }
  async listMyPosts() {
    const me = state.memberObj || null;
    return this.read(LS.posts, []).filter(function (p) {
      if (me && p.owner_member_id) return p.owner_member_id === me.id;
      return p.owner_key === state.deviceKey;
    });
  }
  async setApplicationStatus(appId, status) {
    const apps = this.read(LS.applications, []);
    let found = null;
    apps.forEach(function (a) { if (a.id === appId) { a.status = status; found = a; } });
    this.write(LS.applications, apps);
    if (!found) throw new Error('not_found');
    return found;
  }
  async cancelApplication(appId) {
    const me = state.memberObj || null;
    let apps = this.read(LS.applications, []);
    const before = apps.length;
    apps = apps.filter(function (a) {
      const mine = me ? (a.applicant_member_id === me.id || (!a.applicant_member_id && a.applicant_key === state.deviceKey)) : (a.applicant_key === state.deviceKey);
      return !(a.id === appId && mine && a.status === 'pending');
    });
    if (apps.length === before) throw new Error('not_found');
    this.write(LS.applications, apps);
    return true;
  }

  /* ----- 공지 · 행사 · 체크리스트 (v2.0: 회장단·부장단 전용 — 일반 어플에서는 읽기만) ----- */
  async createNotice(p) {
    this._requireExecContent();
    const notices = this.read(LS.notices, []);
    const notice = {
      id: uid(), category: p.category, title: p.title, body: p.body,
      author: p.author || '운영진', pinned: !!p.pinned, is_sample: false,
      event_id: p.event_id || null,
      created_at: new Date().toISOString(),
    };
    notices.unshift(notice);
    this.write(LS.notices, notices);
    return notice;
  }
  async deleteNotice(id) {
    this._requireExecContent();
    const notices = this.read(LS.notices, []).filter(function (n) { return n.id !== id; });
    this.write(LS.notices, notices);
    return true;
  }

  /* ----- 히드라 행사판 (v2.0: 체크리스트·상태 변경은 회장단·부장단 전용) ----- */
  async createEventTask(eventId, title) {
    this._requireExecContent();
    const tasks = this.read(LS.tasks, []);
    let maxSort = 0;
    tasks.forEach(function (t) { if (t.event_id === eventId && (t.sort_order || 0) > maxSort) maxSort = t.sort_order || 0; });
    const task = { id: uid(), event_id: eventId, title: title, done: false, sort_order: maxSort + 1, created_at: new Date().toISOString() };
    tasks.push(task);
    this.write(LS.tasks, tasks);
    return task;
  }
  async setEventTaskDone(taskId, done) {
    this._requireExecContent();
    const tasks = this.read(LS.tasks, []);
    let found = null;
    tasks.forEach(function (t) { if (t.id === taskId) { t.done = !!done; found = t; } });
    this.write(LS.tasks, tasks);
    if (!found) throw new Error('not_found');
    return found;
  }
  async deleteEventTask(taskId) {
    this._requireExecContent();
    const tasks = this.read(LS.tasks, []).filter(function (t) { return t.id !== taskId; });
    this.write(LS.tasks, tasks);
    return true;
  }
  async setEventStatus(eventId, status) {
    this._requireExecContent();
    const events = this.read(LS.events, []);
    let found = null;
    events.forEach(function (e) { if (e.id === eventId) { e.status = status; found = e; } });
    this.write(LS.events, events);
    if (!found) throw new Error('not_found');
    return found;
  }
  async listRsvpCounts() {
    const rsvps = this.read(LS.rsvps, []);
    const map = {};
    rsvps.forEach(function (r) {
      if (!map[r.event_id]) map[r.event_id] = 0;
      map[r.event_id] += 1;
    });
    return Object.keys(map).map(function (k) { return { event_id: k, cnt: map[k] }; });
  }
  async toggleRsvp(eventId) {
    const mk = state.memberObj ? state.memberObj.id : state.deviceKey;
    let rsvps = this.read(LS.rsvps, []);
    const idx = rsvps.findIndex(function (r) { return r.event_id === eventId && (r.member_id === mk || r.member_key === mk); });
    let interested;
    if (idx >= 0) { rsvps.splice(idx, 1); interested = false; }
    else { rsvps.push({ event_id: eventId, member_id: mk, member_key: mk, created_at: new Date().toISOString() }); interested = true; }
    this.write(LS.rsvps, rsvps);
    const count = rsvps.filter(function (r) { return r.event_id === eventId; }).length;
    return { interested: interested, count: count };
  }
  async listMyRsvps() {
    const mk = state.memberObj ? state.memberObj.id : state.deviceKey;
    return this.read(LS.rsvps, []).filter(function (r) { return r.member_id === mk || r.member_key === mk; })
      .map(function (r) { return r.event_id; });
  }

  /* ----- 문의 · 건의 ----- */
  async createInquiry(p) {
    const list = this.read(LS.inquiries, []);
    const me = state.memberObj || null;
    const item = {
      id: uid(), dept: p.dept, category: p.category, title: p.title, body: p.body,
      anonymous: !!p.anonymous,
      contact: p.anonymous ? '' : (p.contact || ''),
      sender_name: p.anonymous ? '' : (p.sender_name || (me ? me.name : '')),
      sender_key: state.deviceKey,
      sender_member_id: me ? me.id : null,
      status: '접수됨', created_at: new Date().toISOString(),
    };
    list.unshift(item);
    this.write(LS.inquiries, list);
    return item;
  }
  async listMyInquiries() {
    const me = state.memberObj || null;
    return this.read(LS.inquiries, []).filter(function (i) {
      if (me && i.sender_member_id) return i.sender_member_id === me.id;
      return i.sender_key === state.deviceKey;
    });
  }

  /* ----- 익명 게시판 (v2.3.7 — 익명 쪽지 note_available · note_mine) ----- */
  async listAnonPosts() {
    const comments = this.read(LS.anonComments, []);
    const keys = this.read(LS.anonNoteKeys, []);
    const me = state.memberObj || null;
    return this.read(LS.anonPosts, []).map(function (p) {
      const copy = Object.assign({}, p);
      copy.comment_count = comments.filter(function (c) { return c.post_id === p.id; }).length;
      const k = keys.filter(function (x) { return x.post_id === p.id && !x.comment_id; })[0] || null;
      copy.note_available = !!k;
      copy.note_mine = !!(k && me && k.member_id === me.id);
      return copy;
    });
  }
  async listAnonComments(postId) {
    const keys = this.read(LS.anonNoteKeys, []);
    const me = state.memberObj || null;
    return this.read(LS.anonComments, []).filter(function (c) { return c.post_id === postId; }).map(function (c) {
      const copy = Object.assign({}, c);
      const k = keys.filter(function (x) { return x.comment_id === c.id; })[0] || null;
      copy.note_available = !!k;
      copy.note_mine = !!(k && me && k.member_id === me.id);
      return copy;
    });
  }
  async createAnonPost(p) {
    const posts = this.read(LS.anonPosts, []);
    const id = uid();
    const isAnon = p.is_anonymous !== false;
    const me = state.memberObj || null;
    /* 익명(기본)은 개인 정보를 일절 저장하지 않아요. 이름 공개는 opt-in */
    const item = {
      id: id, category: p.category, title: p.title, body: p.body,
      auto_tag: autoTag(id), likes: 0, comment_count: 0, is_sample: false,
      is_anonymous: isAnon,
      display_name: isAnon ? '익명' : (displayNameForMember(me) || '이름 공개'),
      created_at: new Date().toISOString(),
    };
    posts.unshift(item);
    this.write(LS.anonPosts, posts);
    /* v2.3.7 — 익명 쪽지 연결용 내부 매칭 키 (글·댓글에는 작성자 정보를 저장하지 않음) */
    if (me) {
      const keys = this.read(LS.anonNoteKeys, []);
      keys.push({ post_id: id, comment_id: null, member_id: me.id, created_at: new Date().toISOString() });
      this.write(LS.anonNoteKeys, keys);
    }
    return item;
  }
  async createAnonComment(postId, body, isAnonymous) {
    const comments = this.read(LS.anonComments, []);
    const id = uid();
    const isAnon = isAnonymous !== false;
    const me = state.memberObj || null;
    const item = {
      id: id, post_id: postId, auto_tag: autoTag(id), body: body,
      is_sample: false, is_anonymous: isAnon,
      display_name: isAnon ? '익명' : (displayNameForMember(me) || '이름 공개'),
      created_at: new Date().toISOString(),
    };
    comments.push(item);
    this.write(LS.anonComments, comments);
    const posts = this.read(LS.anonPosts, []);
    posts.forEach(function (p) { if (p.id === postId) p.comment_count = (p.comment_count || 0) + 1; });
    this.write(LS.anonPosts, posts);
    if (me) {
      const keys = this.read(LS.anonNoteKeys, []);
      keys.push({ post_id: postId, comment_id: id, member_id: me.id, created_at: new Date().toISOString() });
      this.write(LS.anonNoteKeys, keys);
    }
    return item;
  }
  /* v2.3.7 — 익명 쪽지 방 생성/재사용 (양쪽 모두 '익명' · 작성자 매칭 키로만 대상 연결) */
  async openAnonNoteRoom(postId, commentId) {
    const me = state.memberObj;
    if (!me) throw new Error('invalid_session');
    const pid = String(postId || '');
    const cid = commentId ? String(commentId) : null;
    const post = this.read(LS.anonPosts, []).filter(function (p) { return p.id === pid; })[0];
    if (!post) throw new Error('not_found');
    if (cid && !this.read(LS.anonComments, []).some(function (c) { return c.id === cid && c.post_id === pid; })) throw new Error('not_found');
    const keys = this.read(LS.anonNoteKeys, []);
    const key = keys.filter(function (k) { return k.post_id === pid && (cid ? k.comment_id === cid : !k.comment_id); })[0] || null;
    if (!key) throw new Error('note_unavailable');
    if (key.member_id === me.id) throw new Error('self_note');
    const rooms = this.read(LS.chatRooms, []);
    let room = rooms.filter(function (r) {
      return r && r.kind === 'anon' && r.anon_post_id === pid
        && (cid ? r.anon_comment_id === cid : !r.anon_comment_id)
        && r.member_a_id === key.member_id && r.member_b_id === me.id;
    })[0] || null;
    if (!room) {
      const now = new Date().toISOString();
      room = {
        id: uid(), kind: 'anon', house: null, title: '익명 쪽지', ref_id: pid, ref_title: String(post.title || '').slice(0, 120),
        created_by: me.id, member_a_id: key.member_id, member_b_id: me.id, anon_post_id: pid, anon_comment_id: cid,
        last_message_text: '', last_message_at: now, created_at: now,
      };
      rooms.push(room); this.write(LS.chatRooms, rooms);
    }
    this._chatClearHide(room.id, me.id);   /* v2.3.13 — 다시 열면 숨김 해제 */
    return this._chatRoomView(room, me, false);
  }
  async toggleAnonLike(postId) {
    const liked = this.read(LS.anonLikes, []);
    const posts = this.read(LS.anonPosts, []);
    const post = posts.filter(function (p) { return p.id === postId; })[0];
    if (!post) throw new Error('not_found');
    let idx = liked.indexOf(postId);
    let isLiked;
    if (idx >= 0) {
      liked.splice(idx, 1);
      post.likes = Math.max(0, (Number(post.likes) || 0) - 1);
      isLiked = false;
    } else {
      liked.push(postId);
      post.likes = (Number(post.likes) || 0) + 1;
      isLiked = true;
    }
    this.write(LS.anonLikes, liked);
    this.write(LS.anonPosts, posts);
    return { liked: isLiked, likes: post.likes };
  }
  async listMyAnonLikes() {
    return this.read(LS.anonLikes, []);
  }

  /* ----- 스꺼러 (운동·친목 소모임) ----- */
  async listSportMeetups() { return this.read(LS.sportMeetups, []); }
  async listSportNotes() { return this.read(LS.sportNotes, []); }
  async listSportRsvpCounts() {
    const list = this.read(LS.sportRsvps, []);
    const map = {};
    list.forEach(function (r) { map[r.meetup_id] = (map[r.meetup_id] || 0) + 1; });
    return Object.keys(map).map(function (k) { return { meetup_id: k, cnt: map[k] }; });
  }
  async toggleSportRsvp(meetupId) {
    const me = state.memberObj;
    if (!me) throw new Error('invalid_session');
    let list = this.read(LS.sportRsvps, []);
    const idx = list.findIndex(function (r) { return r.meetup_id === meetupId && r.member_id === me.id; });
    let joined;
    if (idx >= 0) { list.splice(idx, 1); joined = false; }
    else { list.push({ meetup_id: meetupId, member_id: me.id, created_at: new Date().toISOString() }); joined = true; }
    this.write(LS.sportRsvps, list);
    return joined;
  }
  async listMySportRsvps() {
    const me = state.memberObj;
    if (!me) return [];
    return this.read(LS.sportRsvps, []).filter(function (r) { return r.member_id === me.id; })
      .map(function (r) { return r.meetup_id; });
  }
  async createSportMeetup(p) {
    /* v2.0 — 독서클럽 모임은 임원진만 열 수 있어요. (스꺼러 · 줌공 · 번개는 학회원도 가능) */
    if ((p.club || '스꺼러') === '독서클럽' && !isExecutive()) throw new Error('forbidden');
    const list = this.read(LS.sportMeetups, []);
    const me = state.memberObj || null;
    const item = {
      id: uid(), club: p.club || '스꺼러', sport: p.sport, title: p.title,
      meet_date: p.meet_date, meet_time: p.meet_time,
      place: p.place, capacity: p.capacity, joined_base: 1, description: p.description || '',
      zoom_link: p.zoom_link || '', is_sample: false,
      creator_name: me ? me.name : '', creator_year: me ? formatYearTag(me.student_id) : '',
      creator_member_id: me ? me.id : null,
      created_at: new Date().toISOString(),
    };
    list.unshift(item);
    this.write(LS.sportMeetups, list);
    return item;
  }
  async createSportNote(p) {
    this._requireExecContent(); /* v2.0 — 모임 공지·기록은 회장단·부장단 전용 */
    const list = this.read(LS.sportNotes, []);
    const item = { id: uid(), club: p.club || '스꺼러', kind: p.kind, title: p.title, body: p.body, is_sample: false, created_at: new Date().toISOString() };
    list.unshift(item);
    this.write(LS.sportNotes, list);
    return item;
  }
  /* ----- 이벤트 게시판 (v2.0 — 로그인한 학회원 누구나 글 작성 · 연락처는 공개 글에 없음) ----- */
  async listEventBoardPosts(tag) {
    const list = this.read(LS.eventBoardPosts, []);
    const t = String(tag || '').trim();
    return list.filter(function (p) { return !t || t === '전체' || p.tag === t; })
      .slice().sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
  }
  async createEventBoardPost(p) {
    if (!state.member || !state.memberObj) throw new Error('invalid_session');
    const me = state.memberObj;
    const posts = this.read(LS.eventBoardPosts, []);
    const nowIso = new Date().toISOString();
    const sid = String(me.student_id || '');
    const post = {
      id: uid(), tag: p.tag, title: String(p.title || '').trim().slice(0, 80), body: String(p.body || '').trim().slice(0, 1500),
      author_name: me.name || '학회원',
      author_year: /^\d{4}/.test(sid) ? (sid.slice(2, 4) + '학번') : '',
      author_member_id: me.id, status: 'open', is_sample: false, created_at: nowIso, updated_at: nowIso,
    };
    posts.unshift(post);
    this.write(LS.eventBoardPosts, posts);
    const contactVal = String(p.contact_value || '').trim().slice(0, 120);
    if (contactVal) {
      const contacts = this.read(LS.eventBoardContacts, {});
      contacts[post.id] = { contact_type: p.contact_type || '기타', contact_value: contactVal };
      this.write(LS.eventBoardContacts, contacts);
    }
    return post;
  }
  async getEventBoardContact(postId) {
    if (!state.member || !state.memberObj) throw new Error('invalid_session');
    const contacts = this.read(LS.eventBoardContacts, {});
    const c = contacts[postId];
    if (!c || !c.contact_value) throw new Error('not_found');
    return { contact_type: c.contact_type, contact_value: c.contact_value };
  }
  async updateEventBoardPostStatus(postId, status) {
    if (!state.member || !state.memberObj) throw new Error('invalid_session');
    if (status !== 'open' && status !== 'closed') throw new Error('invalid_status');
    const posts = this.read(LS.eventBoardPosts, []);
    const found = posts.filter(function (p) { return p.id === postId; })[0] || null;
    if (!found) throw new Error('not_found');
    if (!(found.author_member_id === state.memberObj.id || isExecutive())) throw new Error('forbidden');
    found.status = status;
    found.updated_at = new Date().toISOString();
    this.write(LS.eventBoardPosts, posts);
    return true;
  }
  async deleteEventBoardPost(postId) {
    if (!state.member || !state.memberObj) throw new Error('invalid_session');
    const posts = this.read(LS.eventBoardPosts, []);
    const found = posts.filter(function (p) { return p.id === postId; })[0] || null;
    if (!found) throw new Error('not_found');
    if (!(found.author_member_id === state.memberObj.id || isExecutive())) throw new Error('forbidden');
    this.write(LS.eventBoardPosts, posts.filter(function (p) { return p.id !== postId; }));
    const contacts = this.read(LS.eventBoardContacts, {});
    delete contacts[postId];
    this.write(LS.eventBoardContacts, contacts);
    return true;
  }
  /* v2.0.6 — Discord 서버 위젯 실시간 자동 연동 (봇 서버 없이 무료·24시간 live) */
  async getDiscordStudyLive() {
    return fetchDiscordWidgetLive();
  }
  async listZoomCheckinCount() {
    const today = todayStr();
    return this.read(LS.zoomCheckins, []).filter(function (r) { return r.day === today; }).length;
  }
  async getMyZoomCheckin() {
    const me = state.memberObj;
    if (!me) return false;
    const today = todayStr();
    return this.read(LS.zoomCheckins, []).some(function (r) { return r.day === today && r.member_id === me.id; });
  }
  async toggleZoomCheckin() {
    const me = state.memberObj;
    if (!me) throw new Error('invalid_session');
    const today = todayStr();
    let list = this.read(LS.zoomCheckins, []).filter(function (r) { return r.day === today || r.day >= today; });
    const idx = list.findIndex(function (r) { return r.day === today && r.member_id === me.id; });
    let on;
    if (idx >= 0) { list.splice(idx, 1); on = false; }
    else { list.push({ day: today, member_id: me.id, created_at: new Date().toISOString() }); on = true; }
    this.write(LS.zoomCheckins, list);
    return on;
  }

  /* ----- 스탬프 적립 (QR·행사 코드 / 실물 스티커 사진 인증) ----- */
  async verifyStampCode(code) {
    const a = String(code || '').replace(/\D/g, '');
    const codes = this.read(LS.stampCodes, []);
    const hit = codes.filter(function (c) {
      return a.length > 0 && String(c.code || '').replace(/\D/g, '') === a
        && c.is_active !== false
        && (!c.expires_at || new Date(c.expires_at).getTime() > Date.now());
    })[0];
    if (hit) {
      const me = state.memberObj || null;
      if (me) {
        const claims = this.read(LS.stampClaims, []);
        if (!claims.some(function (x) { return x.member_id === me.id && x.code === hit.code; })) {
          claims.push({ member_id: me.id, code: hit.code, created_at: new Date().toISOString() });
          this.write(LS.stampClaims, claims);
        }
      }
      return { ok: true, label: hit.event_label || '행사 코드' };
    }
    const b = String(CONFIG.DEMO_STAMP_CODE || '').replace(/\D/g, '');
    const ok = b.length > 0 && a === b;
    return { ok: ok, label: ok ? '데모 행사 코드' : '' };
  }
  async requestStampReview(note, thumb) {
    const list = this.read(LS.stampRequests, []);
    const me = state.memberObj || null;
    list.unshift({
      id: uid(), member_id: me ? me.id : null, note: note || '', status: '확인 대기', has_photo: !!thumb,
      photo: thumb || '', member_name: me ? me.name : '', student_id: me ? (me.student_id || '') : '',
      event_label: null, reviewed_at: null, reviewed_by: null,
      created_at: new Date().toISOString(),
    });
    if (list.length > 10) list.length = 10;
    this.write(LS.stampRequests, list);
    return list[0];
  }
  async listStampRequests() { return this.read(LS.stampRequests, []); }

  /* ----- v2.3.0~2.3.2 채팅 (데모 — SupabaseStore 와 같은 응답 모양) ----- */
  _chatIsTop(me) { return !!(me && (me.is_owner || me.exec_tier === 'president')); }
  _chatRoleBadge(m) {
    if (!m || m.role !== 'executive') return '';
    if (m.is_owner) return '대표';
    if (m.exec_tier === 'president') return '회장단';
    if (m.exec_tier === 'lead') return '부장단';
    return '임원';
  }
  _chatMemberLabel(id) {
    const m = this._findMember(id);
    if (!m) return '학회원';
    const yr = studentYearTag(m.student_id);
    return (yr ? yr + ' ' : '') + (String(m.name || '').trim() || '학회원');
  }
  _chatMemberCard(m, me) {
    if (!m) return null;
    return {
      id: m.id, label: this._chatMemberLabel(m.id), house: m.house || '',
      role_badge: this._chatRoleBadge(m), year_tag: studentYearTag(m.student_id) || '',
      is_me: !!(me && m.id === me.id),
    };
  }
  _chatGroupMembers(roomId) {
    return this.read(LS.chatRoomMembers, []).filter(function (x) { return x && x.room_id === roomId; });
  }
  _chatMemberCount(room) {
    if (!room) return 0;
    if (room.kind === 'house') return this.read(LS.members, []).filter(function (m) { return m && m.house === room.house; }).length;
    if (room.kind === 'group' || room.kind === 'meal') return this._chatGroupMembers(room.id).length;
    if (room.kind === 'exec_inquiry') return 1 + this.read(LS.members, []).filter(function (m) { return m && m.role === 'executive'; }).length;
    return 2;
  }
  _chatUnread(room, memberId, deskView) {
    const reads = this.read(LS.chatReads, []).filter(function (r) { return r.room_id === room.id && r.member_id === memberId; })[0];
    const since = reads ? new Date(reads.last_read_at).getTime() : 0;
    return this.read(LS.chatMessages, []).filter(function (m) {
      if (m.room_id !== room.id) return false;
      if (new Date(m.created_at).getTime() <= since) return false;
      return deskView ? (m.sender_is_exec_desk === false) : (m.sender_id !== memberId);
    }).length;
  }
  _chatRoomView(room, me, deskView) {
    const self = this;
    let peerLabel = 'HIDRA 임원진';
    if (room.kind === 'house') peerLabel = room.title || ((room.house || 'HOUSE') + ' 공식 단톡방');
    else if (room.kind === 'group') peerLabel = room.title || '그룹 채팅';
    else if (room.kind === 'meal') peerLabel = room.title || ((room.cafeteria_name || '') + ' ' + (room.meal_slot || '') + ' 같이먹어요');
    else if (room.kind === 'anon') peerLabel = '익명';
    else if (deskView) peerLabel = this._chatMemberLabel(room.member_a_id);
    else if (room.kind !== 'exec_inquiry') peerLabel = this._chatMemberLabel(room.member_a_id === me.id ? room.member_b_id : room.member_a_id);
    const view = {
      id: room.id, kind: room.kind, house: room.house || null, title: room.title || '',
      ref_id: room.ref_id || null, ref_title: room.ref_title || '', created_by: room.kind === 'anon' ? null : (room.created_by || null),
      last_message_text: room.last_message_text || '', last_message_at: room.last_message_at, created_at: room.created_at,
      meal_date: room.meal_date || null, cafeteria_name: room.cafeteria_name || null, meal_slot: room.meal_slot || null,
      expires_at: room.expires_at || null,
      expired: !!(room.kind === 'meal' && room.expires_at && new Date(room.expires_at).getTime() <= Date.now()),
      member_count: self._chatMemberCount(room),
      peer_label: peerLabel, unread_count: self._chatUnread(room, me.id, deskView),
      /* v2.3.9 — 팀원 확정 필드 (chat_room_json 과 같은 키 · 조원 찾기(kind='post') 방에서만 값) */
      is_post_owner: false, confirmed_member: false, me_confirmed: false, confirmed_count: 0,
      post_headcount: null, post_target: null, post_status: null, post_full: false,
    };
    if (room.kind === 'post') {
      const post = self.read(LS.posts, []).filter(function (p) { return p && p.id === room.ref_id; })[0] || null;
      const ownerId = post ? (post.owner_member_id || '') : '';
      const peerId = room.member_a_id === me.id ? room.member_b_id : room.member_a_id;
      const conf = post ? self.read(LS.postConfirmed, []).filter(function (c) { return c && c.post_id === post.id; }) : [];
      view.is_post_owner = !!(ownerId && ownerId === me.id);
      view.confirmed_member = conf.some(function (c) { return c.member_id === peerId; });
      view.me_confirmed = conf.some(function (c) { return c.member_id === me.id; });
      view.confirmed_count = conf.length;
      view.post_headcount = post ? (Number(post.team_current) || 0) : null;
      view.post_target = post ? (Number(post.team_target) || 0) : null;
      view.post_status = post ? (post.status || '') : null;
      view.post_full = post ? ((Number(post.team_current) || 0) >= (Number(post.team_target) || 0)) : false;
    }
    return view;
  }
  _chatTouchRead(roomId, memberId) {
    const reads = this.read(LS.chatReads, []);
    const now = new Date().toISOString();
    const hit = reads.filter(function (r) { return r.room_id === roomId && r.member_id === memberId; })[0];
    if (hit) hit.last_read_at = now; else reads.push({ room_id: roomId, member_id: memberId, last_read_at: now });
    this.write(LS.chatReads, reads);
  }
  _chatRoomById(roomId) {
    return this.read(LS.chatRooms, []).filter(function (r) { return r.id === roomId; })[0] || null;
  }
  _chatIsGroupMember(roomId, memberId) {
    return this._chatGroupMembers(roomId).some(function (x) { return x.member_id === memberId; });
  }
  _chatCanAccess(room, me) {
    if (!room || !me) return false;
    if (room.kind === 'house') return this._chatIsTop(me) || (!!room.house && me.house === room.house);
    if (room.kind === 'group') return this._chatIsGroupMember(room.id, me.id);
    if (room.kind === 'meal') return !!(room.expires_at && new Date(room.expires_at).getTime() > Date.now()) && this._chatIsGroupMember(room.id, me.id);
    if (room.kind === 'anon') return room.member_a_id === me.id || room.member_b_id === me.id;
    if (room.kind === 'dm' || room.kind === 'post' || room.kind === 'event_board') return room.member_a_id === me.id || room.member_b_id === me.id;
    return room.kind === 'exec_inquiry' && (room.member_a_id === me.id || me.role === 'executive');
  }
  _chatIsDesk(room, me) {
    return room.kind === 'exec_inquiry' && me.role === 'executive' && me.id !== room.member_a_id && me.id !== room.member_b_id;
  }
  _chatMealExpired(room) {
    return !!(room && room.kind === 'meal' && (!room.expires_at || new Date(room.expires_at).getTime() <= Date.now()));
  }
  _chatMyRoom(room, me) {
    if (room.kind === 'house' || room.kind === 'group') return this._chatCanAccess(room, me);
    if (room.kind === 'meal') return this._chatCanAccess(room, me);
    return room.member_a_id === me.id || room.member_b_id === me.id;
  }
  async listChattableMembers(q) {
    const me = state.memberObj;
    if (!me) throw new Error('invalid_session');
    const needle = String(q == null ? '' : q).trim().toLowerCase();
    const self = this;
    return this.read(LS.members, []).filter(function (m) {
      if (!m || m.id === me.id) return false;
      if (!needle) return true;
      const label = self._chatMemberLabel(m.id).toLowerCase();
      return label.indexOf(needle) >= 0
        || String(m.house || '').toLowerCase().indexOf(needle) >= 0
        || String(m.student_id || '').toLowerCase().indexOf(needle) >= 0
        || self._chatRoleBadge(m).toLowerCase().indexOf(needle) >= 0;
    }).map(function (m) { return self._chatMemberCard(m, me); });
  }
  async openOrCreateDm(targetId) {
    const me = state.memberObj;
    if (!me) throw new Error('invalid_session');
    if (!targetId) throw new Error('peer_required');
    if (targetId === me.id) throw new Error('cannot_chat_self');
    if (!this._findMember(targetId)) throw new Error('peer_not_found');
    const rooms = this.read(LS.chatRooms, []);
    let room = rooms.filter(function (r) {
      return r.kind === 'dm' && ((r.member_a_id === me.id && r.member_b_id === targetId) || (r.member_a_id === targetId && r.member_b_id === me.id));
    })[0] || null;
    if (!room) {
      const now = new Date().toISOString();
      room = {
        id: uid(), kind: 'dm', house: null, title: '', ref_id: null, ref_title: '', created_by: me.id,
        member_a_id: me.id, member_b_id: targetId, last_message_text: '', last_message_at: now, created_at: now,
      };
      rooms.push(room); this.write(LS.chatRooms, rooms);
    }
    this._chatClearHide(room.id, me.id);   /* v2.3.13 — 다시 열면 숨김 해제 */
    return this._chatRoomView(room, me, false);
  }
  async createGroupChat(title, memberIds) {
    const me = state.memberObj;
    if (!me) throw new Error('invalid_session');
    const t = str(title);
    if (t.length < 1) throw new Error('title_required');
    if (t.length > 40) throw new Error('title_too_long');
    const seen = {}; const ids = [];
    (memberIds || []).forEach(function (x) { if (x && x !== me.id && !seen[x]) { seen[x] = true; ids.push(x); } });
    if (ids.length < 2) throw new Error('members_required');
    if (ids.length > 50) throw new Error('too_many_members');
    for (let i = 0; i < ids.length; i++) { if (!this._findMember(ids[i])) throw new Error('peer_not_found'); }
    const now = new Date().toISOString();
    const rooms = this.read(LS.chatRooms, []);
    const room = {
      id: uid(), kind: 'group', house: null, title: t, ref_id: null, ref_title: t, created_by: me.id,
      member_a_id: null, member_b_id: null, last_message_text: '', last_message_at: now, created_at: now,
    };
    rooms.push(room); this.write(LS.chatRooms, rooms);
    const cm = this.read(LS.chatRoomMembers, []);
    ids.concat([me.id]).forEach(function (mid) { cm.push({ room_id: room.id, member_id: mid, joined_at: now }); });
    this.write(LS.chatRoomMembers, cm);
    return this._chatRoomView(room, me, false);
  }
  async listChatRoomMembers(roomId) {
    const me = state.memberObj;
    if (!me) throw new Error('invalid_session');
    const room = this._chatRoomById(roomId);
    if (!room) throw new Error('not_found');
    if (!this._chatCanAccess(room, me)) throw new Error('forbidden');
    const self = this;
    /* v2.3.7 — 익명 쪽지방: 상대는 항상 '익명' 하나로만 (id·이름·학번·HOUSE 0건) */
    if (room.kind === 'anon') return [{ id: null, label: '익명', house: '', role_badge: '', year_tag: '', is_me: false }];
    let list = [];
    if (room.kind === 'house') list = this.read(LS.members, []).filter(function (m) { return m && m.house === room.house; });
    else if (room.kind === 'group' || room.kind === 'meal') list = this._chatGroupMembers(roomId).map(function (x) { return self._findMember(x.member_id); }).filter(Boolean);
    else if (room.kind === 'exec_inquiry') list = this.read(LS.members, []).filter(function (m) { return m && (m.id === room.member_a_id || m.role === 'executive'); });
    else list = [this._findMember(room.member_a_id), this._findMember(room.member_b_id)].filter(Boolean);
    return list.map(function (m) { return self._chatMemberCard(m, me); });
  }
  async addChatRoomMembers(roomId, memberIds) {
    const me = state.memberObj;
    if (!me) throw new Error('invalid_session');
    const room = this._chatRoomById(roomId);
    if (!room) throw new Error('not_found');
    if (room.kind !== 'group') throw new Error('not_group_room');
    if (!this._chatCanAccess(room, me)) throw new Error('forbidden');
    const cm = this.read(LS.chatRoomMembers, []);
    const existing = {};
    cm.forEach(function (x) { if (x.room_id === roomId) existing[x.member_id] = true; });
    const add = [];
    (memberIds || []).forEach(function (x) { if (x && x !== me.id && !existing[x] && add.indexOf(x) < 0) add.push(x); });
    if (!add.length) throw new Error('members_required');
    for (let i = 0; i < add.length; i++) { if (!this._findMember(add[i])) throw new Error('peer_not_found'); }
    const now = new Date().toISOString();
    add.forEach(function (mid) { cm.push({ room_id: roomId, member_id: mid, joined_at: now }); });
    this.write(LS.chatRoomMembers, cm);
    const members = await this.listChatRoomMembers(roomId);
    return { added: add.length, members: members };
  }
  _chatHides() {
    const arr = this.read(LS.chatRoomHides, []);
    return Array.isArray(arr) ? arr.filter(function (h) { return h && h.room_id && h.member_id; }) : [];
  }
  _chatHiddenFor(room, memberId) {
    if (!room) return false;
    const h = this._chatHides().filter(function (x) { return x.room_id === room.id && x.member_id === memberId; })[0];
    if (!h) return false;
    const msgs = this.read(LS.chatMessages, []).filter(function (m) { return m.room_id === room.id; });
    let last = 0;
    msgs.forEach(function (m) { const t = new Date(m.created_at).getTime(); if (t > last) last = t; });
    return !last || new Date(h.hidden_at).getTime() >= last;   /* 숨긴 뒤 새 메시지가 없을 때만 숨김 */
  }
  _chatClearHide(roomId, memberId) {
    const hides = this._chatHides().filter(function (h) { return !(h.room_id === roomId && h.member_id === memberId); });
    this.write(LS.chatRoomHides, hides);
  }
  async leaveChatRoom(roomId) {
    const me = state.memberObj;
    if (!me) throw new Error('invalid_session');
    const room = this._chatRoomById(roomId);
    if (!room) throw new Error('not_found');
    if (room.kind === 'house') throw new Error('house_room_locked');
    if (this._chatMealExpired(room)) throw new Error('meal_room_expired');
    /* v2.3.13 — 1:1 DM · 조원찾기 · 자유·이벤트 · 익명 쪽지 · 임원진 문의: 내 목록에서만 숨김 */
    if (room.kind === 'dm' || room.kind === 'post' || room.kind === 'event_board' || room.kind === 'anon') {
      if (room.member_a_id !== me.id && room.member_b_id !== me.id) throw new Error('forbidden');
      const hides = this._chatHides().filter(function (h) { return !(h.room_id === roomId && h.member_id === me.id); });
      hides.push({ room_id: roomId, member_id: me.id, hidden_at: new Date().toISOString() });
      this.write(LS.chatRoomHides, hides);
      return { ok: true, left: true, room_deleted: false, hidden: true };
    }
    if (room.kind === 'exec_inquiry') {
      if (room.member_a_id !== me.id) throw new Error('forbidden');
      const hides = this._chatHides().filter(function (h) { return !(h.room_id === roomId && h.member_id === me.id); });
      hides.push({ room_id: roomId, member_id: me.id, hidden_at: new Date().toISOString() });
      this.write(LS.chatRoomHides, hides);
      return { ok: true, left: true, room_deleted: false, hidden: true };
    }
    if (room.kind !== 'group' && room.kind !== 'meal') throw new Error('cannot_leave_room');
    if (!this._chatCanAccess(room, me)) throw new Error('forbidden');
    let cm = this.read(LS.chatRoomMembers, []);
    const before = cm.length;
    cm = cm.filter(function (x) { return !(x.room_id === roomId && x.member_id === me.id); });
    this.write(LS.chatRoomMembers, cm);
    let deleted = false;
    if (cm.filter(function (x) { return x.room_id === roomId; }).length === 0) {
      this.write(LS.chatRooms, this.read(LS.chatRooms, []).filter(function (r) { return r.id !== roomId; }));
      this.write(LS.chatMessages, this.read(LS.chatMessages, []).filter(function (m) { return m.room_id !== roomId; }));
      deleted = true;
    }
    return { ok: true, left: cm.length < before, room_deleted: deleted };
  }
  listPostOwners() {
    const map = {};
    this.read(LS.posts, []).forEach(function (p) { if (p.owner_member_id) map[p.id] = p.owner_member_id; });
    return Promise.resolve(map);
  }
  async openOrCreateChatRoom(p) {
    const me = state.memberObj;
    if (!me) throw new Error('invalid_session');
    const kind = str(p && p.kind);
    const refId = str(p && p.ref_id);
    const title = str(p && p.ref_title).slice(0, 120);
    if (['post', 'event_board', 'exec_inquiry'].indexOf(kind) < 0) throw new Error('invalid_kind');
    const rooms = this.read(LS.chatRooms, []);
    let room = null;
    if (kind === 'exec_inquiry') {
      room = rooms.filter(function (r) { return r.kind === 'exec_inquiry' && r.member_a_id === me.id; })
        .sort(function (a, b) { return String(b.last_message_at).localeCompare(String(a.last_message_at)); })[0] || null;
      if (room) {
        if (title && title !== room.ref_title) { room.ref_title = title; this.write(LS.chatRooms, rooms); }
      } else {
        const now = new Date().toISOString();
        room = { id: uid(), kind: 'exec_inquiry', house: null, title: '', ref_id: refId || null, ref_title: title || 'HIDRA 임원진 문의', created_by: me.id, member_a_id: me.id, member_b_id: null, last_message_text: '', last_message_at: now, created_at: now };
        rooms.push(room); this.write(LS.chatRooms, rooms);
      }
      this._chatClearHide(room.id, me.id);   /* v2.3.13 — 다시 열면 숨김 해제 */
      return this._chatRoomView(room, me, false);
    }
    const peerId = str(p && p.peer_member_id);
    if (!peerId) throw new Error('peer_required');
    if (peerId === me.id) throw new Error('cannot_chat_self');
    if (!this._findMember(peerId)) throw new Error('peer_not_found');
    if (!refId) throw new Error('ref_required');
    let postTitle = '';
    if (kind === 'post') {
      const post = this.read(LS.posts, []).filter(function (x) { return x.id === refId; })[0];
      if (!post) throw new Error('not_found');
      if (!post.owner_member_id) throw new Error('no_author');
      if (post.owner_member_id !== peerId) throw new Error('forbidden');
      postTitle = post.title || '';
    } else {
      const post = this.read(LS.eventBoardPosts, []).filter(function (x) { return x.id === refId; })[0];
      if (!post) throw new Error('not_found');
      if (!post.author_member_id) throw new Error('no_author');
      if (post.author_member_id !== peerId) throw new Error('forbidden');
      postTitle = post.title || '';
    }
    room = rooms.filter(function (r) {
      return r.kind === kind && r.ref_id === refId && ((r.member_a_id === me.id && r.member_b_id === peerId) || (r.member_a_id === peerId && r.member_b_id === me.id));
    })[0] || null;
    if (!room) {
      const now = new Date().toISOString();
      room = { id: uid(), kind: kind, house: null, title: '', ref_id: refId, ref_title: title || String(postTitle).slice(0, 120), created_by: me.id, member_a_id: me.id, member_b_id: peerId, last_message_text: '', last_message_at: now, created_at: now };
      rooms.push(room); this.write(LS.chatRooms, rooms);
    }
    this._chatClearHide(room.id, me.id);   /* v2.3.13 — 다시 열면 숨김 해제 */
    return this._chatRoomView(room, me, false);
  }
  async listMyChatRooms() {
    const me = state.memberObj;
    if (!me) return [];
    const self = this;
    const rank = { ALPHA: 1, DELTA: 2, SIGMA: 3 };
    return this.read(LS.chatRooms, [])
      .filter(function (r) { return r && self._chatMyRoom(r, me) && !self._chatHiddenFor(r, me.id); })
      .map(function (r) { return { r: r, v: self._chatRoomView(r, me, false) }; })
      .sort(function (a, b) {
        const pa = a.r.kind === 'house' ? (rank[a.r.house] || 9) : (a.r.kind === 'meal' ? 4 : 10);
        const pb = b.r.kind === 'house' ? (rank[b.r.house] || 9) : (b.r.kind === 'meal' ? 4 : 10);
        if (pa !== pb) return pa - pb;
        return String(b.r.last_message_at || b.r.created_at).localeCompare(String(a.r.last_message_at || a.r.created_at));
      })
      .map(function (x) { return x.v; });
  }
  async listChatMessages(roomId, after) {
    const me = state.memberObj;
    if (!me) throw new Error('invalid_session');
    const room = this._chatRoomById(roomId);
    if (!room) throw new Error('not_found');
    if (this._chatMealExpired(room)) throw new Error('meal_room_expired');
    if (!this._chatCanAccess(room, me)) throw new Error('forbidden');
    const deskView = this._chatIsDesk(room, me);
    this._chatTouchRead(roomId, me.id);
    const since = after ? new Date(after).getTime() : 0;
    const msgs = this.read(LS.chatMessages, []).filter(function (m) { return m.room_id === roomId && new Date(m.created_at).getTime() > since; })
      .sort(function (a, b) { return String(a.created_at).localeCompare(String(b.created_at)); })
      .slice(-200)
      .map(function (m) {
        return { id: m.id, sender_is_exec_desk: !!m.sender_is_exec_desk, sender_label: room.kind === 'anon' ? '익명' : (m.sender_label || ''), body: m.body, created_at: m.created_at, mine: m.sender_id === me.id };
      });
    return { room: this._chatRoomView(room, me, deskView), messages: msgs, server_now: new Date().toISOString() };
  }
  async sendChatMessage(roomId, body) {
    const me = state.memberObj;
    if (!me) throw new Error('invalid_session');
    const room = this._chatRoomById(roomId);
    if (!room) throw new Error('not_found');
    if (this._chatMealExpired(room)) throw new Error('meal_room_expired');
    if (!this._chatCanAccess(room, me)) throw new Error('forbidden');
    const text = String(body == null ? '' : body).trim();
    if (text.length < 1) throw new Error('empty_message');
    if (text.length > 1000) throw new Error('message_too_long');
    const desk = this._chatIsDesk(room, me);
    const label = room.kind === 'anon' ? '익명' : (desk ? 'HIDRA 임원진' : this._chatMemberLabel(me.id));
    const now = new Date().toISOString();
    const msg = { id: uid(), room_id: roomId, sender_id: me.id, sender_is_exec_desk: desk, sender_label: label, body: text, created_at: now };
    const msgs = this.read(LS.chatMessages, []); msgs.push(msg); this.write(LS.chatMessages, msgs);
    const rooms = this.read(LS.chatRooms, []);
    rooms.forEach(function (r) { if (r.id === roomId) { r.last_message_text = text.slice(0, 120); r.last_message_at = now; } });
    this.write(LS.chatRooms, rooms);
    /* v2.3.13 — 나갔던 방에 새 메시지가 오면 숨김 해제 (자동 복귀) */
    this.write(LS.chatRoomHides, this._chatHides().filter(function (h) { return h.room_id !== roomId; }));
    this._chatTouchRead(roomId, me.id);
    let recipient = null; let ntitle = '';
    if (room.kind === 'exec_inquiry') {
      if (desk) { recipient = room.member_a_id; ntitle = 'HIDRA 임원진 새 메시지'; }
    } else if (room.kind === 'anon') {
      recipient = room.member_a_id === me.id ? room.member_b_id : room.member_a_id;
      ntitle = '새 익명 쪽지';
    } else if (room.kind === 'dm' || room.kind === 'post' || room.kind === 'event_board') {
      recipient = room.member_a_id === me.id ? room.member_b_id : room.member_a_id;
      ntitle = '새 1:1 채팅 메시지';
    }
    if (recipient && recipient !== me.id) {
      const notifs = this.read(LS.notifications, []);
      notifs.unshift({
        id: uid(), recipient_member_id: recipient, kind: 'chat',
        title: ntitle,
        body: (label + ' · ' + text).slice(0, 300),
        related_post_id: null, related_app_id: null, is_read: false, created_at: now,
      });
      this.write(LS.notifications, notifs);
    }
    return { id: msg.id, room_id: roomId, sender_is_exec_desk: desk, sender_label: label, body: text, created_at: now, mine: true };
  }
  /* v2.3.9 — 조원 찾기 채팅방 '팀원 확정' (작성자만 · 확정한 사람만 +1 · 취소 -1 · 정원 도달 자동 마감/재모집) */
  async setTeamMemberConfirmed(roomId, confirm) {
    const me = state.memberObj;
    if (!me) throw new Error('invalid_session');
    const room = this._chatRoomById(roomId);
    if (!room) throw new Error('not_found');
    if (room.kind !== 'post') throw new Error('not_post_room');
    if (room.member_a_id !== me.id && room.member_b_id !== me.id) throw new Error('forbidden');
    const posts = this.read(LS.posts, []);
    const post = posts.filter(function (p) { return p && p.id === room.ref_id; })[0];
    if (!post) throw new Error('not_found');
    if (!post.owner_member_id || post.owner_member_id !== me.id) throw new Error('forbidden');
    const peerId = room.member_a_id === me.id ? room.member_b_id : room.member_a_id;
    if (!peerId || peerId === me.id) throw new Error('no_peer');
    if (!this._findMember(peerId)) throw new Error('peer_not_found');
    const want = !!confirm;
    let conf = this.read(LS.postConfirmed, []);
    const had = conf.some(function (c) { return c && c.post_id === post.id && c.member_id === peerId; });
    const now = new Date().toISOString();
    let changed = false;
    if (want) {
      if (!had) {
        if ((Number(post.team_current) || 0) >= (Number(post.team_target) || 0)) throw new Error('team_full');
        if (post.status !== 'recruiting') throw new Error('post_closed');
        conf.push({ post_id: post.id, member_id: peerId, room_id: room.id, confirmed_by: me.id, created_at: now });
        post.team_current = Math.min(Number(post.team_target) || 0, (Number(post.team_current) || 0) + 1);
        if (post.team_current >= (Number(post.team_target) || 0)) { post.status = 'closed'; post.auto_closed = true; }
        changed = true;
      }
    } else if (had) {
      conf = conf.filter(function (c) { return !(c && c.post_id === post.id && c.member_id === peerId); });
      post.team_current = Math.max(1, (Number(post.team_current) || 0) - 1);
      if (post.auto_closed && post.team_current < (Number(post.team_target) || 0)) { post.status = 'recruiting'; post.auto_closed = false; }
      changed = true;
    }
    if (changed) {
      this.write(LS.postConfirmed, conf);
      this.write(LS.posts, posts);
      const body = (want ? '✅ 팀원으로 확정됐어요! (' : '팀원 확정이 취소됐어요. (') + post.team_current + '/' + post.team_target + '명)';
      const msgs = this.read(LS.chatMessages, []);
      msgs.push({ id: uid(), room_id: room.id, sender_id: me.id, sender_is_exec_desk: false, sender_label: this._chatMemberLabel(me.id), body: body, created_at: now });
      this.write(LS.chatMessages, msgs);
      const rooms = this.read(LS.chatRooms, []);
      rooms.forEach(function (r) { if (r && r.id === room.id) { r.last_message_text = body.slice(0, 120); r.last_message_at = now; } });
      this.write(LS.chatRooms, rooms);
      this._chatTouchRead(room.id, me.id);
      const notifs = this.read(LS.notifications, []);
      notifs.unshift({
        id: uid(), recipient_member_id: peerId, kind: 'system',
        title: want ? '팀원으로 확정됐어요!' : '팀원 확정이 취소됐어요.',
        body: (post.title + ' · 팀원 ' + post.team_current + '/' + post.team_target + '명').slice(0, 300),
        related_post_id: post.id, related_app_id: null, is_read: false, created_at: now,
      });
      this.write(LS.notifications, notifs);
    }
    return this._chatRoomView(this._chatRoomById(roomId), me, false);
  }
  async getUnreadChatCount() {
    const me = state.memberObj;
    if (!me) return 0;
    const self = this;
    return this.read(LS.chatRooms, []).filter(function (r) { return r && self._chatMyRoom(r, me) && !self._chatHiddenFor(r, me.id); })
      .reduce(function (sum, r) { return sum + self._chatUnread(r, me.id, false); }, 0);
  }
  /* ----- v2.3.5 대회·대외활동 🔖 저장(북마크) — 데모 전용 localStorage(hidra_hub_demo_opp_bookmarks_v1) ----- */
  async getOpportunityBookmarkCounts() {
    const s = demoOppBookmarksRead();
    return Object.keys(s.counts).map(function (id) {
      return { opp_id: id, count: Number(s.counts[id]) || 0 };
    }).filter(function (r) { return r.count > 0; });
  }
  async getMyOpportunityBookmarks() {
    const me = state.memberObj;
    if (!me) return [];
    const s = demoOppBookmarksRead();
    return (Array.isArray(s.mine[me.id]) ? s.mine[me.id] : []).slice();
  }
  async toggleOpportunityBookmark(oppId) {
    const me = state.memberObj;
    if (!me) throw new Error('invalid_session');
    const id = String(oppId == null ? '' : oppId).trim();
    if (!id || id.length > 128) throw new Error('invalid_opp_id');
    const s = demoOppBookmarksRead();
    const list = Array.isArray(s.mine[me.id]) ? s.mine[me.id].slice() : [];
    const idx = list.indexOf(id);
    let saved;
    if (idx >= 0) {
      list.splice(idx, 1);
      saved = false;
      s.counts[id] = Math.max(0, (Number(s.counts[id]) || 0) - 1);
      if (!s.counts[id]) delete s.counts[id];
    } else {
      list.push(id);
      saved = true;
      s.counts[id] = (Number(s.counts[id]) || 0) + 1;
    }
    s.mine[me.id] = list;
    demoOppBookmarksWrite(s);
    return { saved: saved, count: Number(s.counts[id]) || 0, opp_id: id };
  }

  /* ----- v2.3.6 디스코드 공부방 초대 링크 (데모: 실제 링크 없음 · 로그인 필수) ----- */
  async getDiscordInviteUrl() {
    const me = state.memberObj;
    if (!me) throw new Error('invalid_session');
    return { invite_url: '', demo: true };
  }
  /* ----- v2.3.6/v2.3.12 같이먹어요!(밥약 채팅방) — 대상 날짜 다음 날 00:00 KST 만료 · 미리 참여 ----- */
  _mealToday() {
    const n = new Date(); const k = new Date(n.getTime() + 9 * 3600000);
    return k.getUTCFullYear() + '-' + pad2(k.getUTCMonth() + 1) + '-' + pad2(k.getUTCDate());
  }
  _mealDateAdd(dateStr, n) {
    const p = String(dateStr || this._mealToday()).split('-').map(Number);
    const dt = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
    return dt.getUTCFullYear() + '-' + pad2(dt.getUTCMonth() + 1) + '-' + pad2(dt.getUTCDate());
  }
  _mealExpiresIso(mealDate) {
    const p = String(mealDate || this._mealToday()).split('-').map(Number);
    return new Date(Date.UTC(p[0], p[1] - 1, p[2] + 1) - 9 * 3600000).toISOString();
  }
  _mealTitle(caf, slot, mealDate) {
    const today = this._mealToday();
    if (!mealDate || mealDate === today) return caf + ' ' + slot + ' 같이먹어요';
    const p = String(mealDate).split('-').map(Number);
    const wd = ['일', '월', '화', '수', '목', '금', '토'][new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay()];
    return p[1] + '/' + p[2] + '(' + wd + ') ' + caf + ' ' + slot + ' 같이먹어요';
  }
  async getMealRoomCounts() {
    return this.getMealRoomCountsRange(this._mealToday(), 1);
  }
  async getMealRoomCountsRange(startDate, days) {
    const start = /^\d{4}-\d{2}-\d{2}$/.test(String(startDate || '')) ? String(startDate) : this._mealToday();
    const n = Math.max(1, Math.min(7, Number(days) || 7));
    const end = this._mealDateAdd(start, n);
    const rooms = this.read(LS.chatRooms, []).filter(function (r) {
      return r && r.kind === 'meal' && r.meal_date && r.meal_date >= start && r.meal_date < end
        && r.expires_at && new Date(r.expires_at).getTime() > Date.now();
    });
    const cm = this.read(LS.chatRoomMembers, []);
    return rooms.map(function (r) {
      return {
        meal_date: r.meal_date, cafeteria_name: r.cafeteria_name, meal_slot: r.meal_slot,
        member_count: cm.filter(function (x) { return x && x.room_id === r.id; }).length,
      };
    });
  }
  async openOrCreateMealChat(cafeteriaName, mealSlot, mealDate) {
    const me = state.memberObj;
    if (!me) throw new Error('invalid_session');
    const caf = String(cafeteriaName || '').trim();
    const slot = String(mealSlot || '').trim();
    if (!caf || caf.length > 60) throw new Error('invalid_cafeteria');
    if (['아침', '점심', '저녁'].indexOf(slot) < 0) throw new Error('invalid_meal_slot');
    const today = this._mealToday();
    const target = (mealDate && /^\d{4}-\d{2}-\d{2}$/.test(String(mealDate))) ? String(mealDate) : today;
    if (target < today || target > this._mealDateAdd(today, 6)) throw new Error('invalid_meal_date');
    const expires = this._mealExpiresIso(target);
    const rooms = this.read(LS.chatRooms, []);
    const now = new Date().toISOString();
    let room = rooms.filter(function (r) {
      return r && r.kind === 'meal' && r.meal_date === target && r.cafeteria_name === caf && r.meal_slot === slot;
    })[0] || null;
    const title = this._mealTitle(caf, slot, target);
    if (!room) {
      room = {
        id: uid(), kind: 'meal', house: null, title: title, ref_id: null, ref_title: title,
        created_by: me.id, member_a_id: null, member_b_id: null,
        meal_date: target, cafeteria_name: caf, meal_slot: slot, expires_at: expires,
        last_message_text: '', last_message_at: now, created_at: now,
      };
      rooms.push(room); this.write(LS.chatRooms, rooms);
    } else {
      let changed = false;
      if (!(room.expires_at && new Date(room.expires_at).getTime() > Date.now())) { room.expires_at = expires; changed = true; }
      if (target !== today && room.title !== title) { room.title = title; room.ref_title = title; changed = true; }
      if (changed) this.write(LS.chatRooms, rooms);
    }
    const cm = this.read(LS.chatRoomMembers, []);
    if (!cm.some(function (x) { return x && x.room_id === room.id && x.member_id === me.id; })) {
      cm.push({ room_id: room.id, member_id: me.id, joined_at: now });
      this.write(LS.chatRoomMembers, cm);
    }
    return this._chatRoomView(room, me, false);
  }
  /* ----- v2.3.6 이달의 디공왕 (데모 시드 순위표 — 주/달/학기) ----- */
  async getStudyLeaderboard(period) {
    const p = (period === 'week' || period === 'semester') ? period : 'month';
    const b = DEMO_STUDY_BOARDS[p] || DEMO_STUDY_BOARDS.month;
    return {
      period: p, label: b.label, start: null, end: null, updated_at: new Date().toISOString(),
      rows: (b.rows || []).map(function (r) { return Object.assign({}, r); }),
    };
  }
  async setMyDiscordUsername(username) {
    const me = state.memberObj;
    if (!me) throw new Error('invalid_session');
    let u = String(username == null ? '' : username).trim();
    if (u.charAt(0) === '@') u = u.slice(1).trim();
    if (/[\x00-\x1f]/.test(u)) throw new Error('invalid_username');
    if (u.length > 40) throw new Error('username_too_long');
    const members = this.read(LS.members, []);
    members.forEach(function (m) { if (m && m.id === me.id) { m.discord_username = u || ''; m.updated_at = new Date().toISOString(); } });
    this.write(LS.members, members);
    me.discord_username = u || '';
    return { discord_username: u || '' };
  }

  /* ----- v2.3.11~13 과목·교수님별 시험·과제 알림판 (데모: localStorage — 실서버 RPC 와 같은 응답 모양) ----- */
  _dlAlerts() {
    const arr = this.read(LS.deadlineAlerts, []);
    return Array.isArray(arr) ? arr.filter(function (a) { return a && a.deadline_id; }) : [];
  }
  _dlPublic(it) {
    const me = state.memberObj || null;
    const votes = this.read(LS.deadlineVotes, []).filter(function (v) { return v && v.deadline_id === it.id; });
    const confirm = votes.filter(function (v) { return v.vote === 'confirm'; }).length;
    const dispute = votes.filter(function (v) { return v.vote === 'dispute'; }).length;
    const mine = votes.filter(function (v) { return me && v.member_id === me.id; })[0] || null;
    const isExecV = !!it.is_exec_verified;
    const alerts = this._dlAlerts().filter(function (a) { return a.deadline_id === it.id; });
    const myAlert = !!(me && alerts.some(function (a) { return a.member_id === me.id; }));
    return {
      id: it.id, course_name: it.course_name, course_code: it.course_code || '', professor: it.professor,
      section: it.section || '', semester: it.semester || '2026-겨울', kind: it.kind, title: it.title,
      due_at: it.due_at, location: it.location || '', note: it.note || '',
      author_label: it.author_label || '익명 학우', is_sample: !!it.is_sample,
      confirm_count: confirm, dispute_count: dispute, alert_count: alerts.length,
      is_exec_verified: isExecV, verified: (isExecV || (confirm >= 2 && confirm > dispute)),
      my_vote: mine ? mine.vote : null, my_alert: myAlert,
      is_mine: !!(me && it.created_by && it.created_by === me.id),
      approval_status: it.approval_status || 'approved', reject_reason: it.reject_reason || '',
      created_at: it.created_at || it.due_at,
    };
  }
  async listCourseDeadlines() {
    const self = this;
    /* v2.3.13 — 공개 목록은 승인된 일정만 (승인 대기·반려는 내 제보함에서만) */
    const rows = this.read(LS.courseDeadlines, []).filter(function (it) { return it && (it.approval_status || 'approved') === 'approved'; });
    const out = rows.map(function (it) { return self._dlPublic(it); });
    const now = Date.now();
    out.sort(function (a, b) {
      const an = new Date(a.due_at).getTime() >= now ? 0 : 1;
      const bn = new Date(b.due_at).getTime() >= now ? 0 : 1;
      if (an !== bn) return an - bn;
      return (an === 0) ? (new Date(a.due_at).getTime() - new Date(b.due_at).getTime())
                        : (new Date(b.due_at).getTime() - new Date(a.due_at).getTime());
    });
    return out;
  }
  async listMyCourseDeadlines() {
    const me = state.memberObj;
    if (!me) return [];
    const self = this;
    return this.read(LS.courseDeadlines, [])
      .filter(function (it) { return it && it.created_by === me.id; })
      .map(function (it) { return self._dlPublic(it); });
  }
  async createCourseDeadline(p) {
    const me = state.memberObj;
    if (!me) throw new Error('invalid_session');
    const rows = this.read(LS.courseDeadlines, []);
    const exec = me.role === 'executive';
    const sid = String(me.student_id || '');
    const label = exec ? 'HIDRA 임원진' : (/^\d{4}/.test(sid) ? sid.slice(2, 4) + '학번' : '익명 학우');
    const nowIso = new Date().toISOString();
    const row = {
      id: uid(), course_name: p.course_name, course_code: p.course_code || '', professor: p.professor,
      section: p.section || '', semester: p.semester || '2026-겨울', kind: p.kind, title: p.title,
      due_at: new Date(p.due_at).toISOString(), location: p.location || '', note: p.note || '',
      created_by: me.id, author_label: label, is_exec_verified: exec, is_sample: false,
      approval_status: exec ? 'approved' : 'pending', reject_reason: '',
      reviewed_by: exec ? me.id : null, reviewed_at: exec ? nowIso : null,
      created_at: nowIso,
    };
    rows.unshift(row);
    this.write(LS.courseDeadlines, rows);
    return this._dlPublic(row);
  }
  async voteCourseDeadline(deadlineId, vote) {
    const me = state.memberObj;
    if (!me) throw new Error('invalid_session');
    const rows = this.read(LS.courseDeadlines, []);
    const it = rows.filter(function (x) { return x.id === deadlineId; })[0];
    if (!it) throw new Error('not_found');
    if ((it.approval_status || 'approved') !== 'approved' && it.created_by !== me.id) throw new Error('forbidden');
    const rest = this.read(LS.deadlineVotes, []).filter(function (v) { return v && !(v.deadline_id === deadlineId && v.member_id === me.id); });
    if (vote) rest.push({ deadline_id: deadlineId, member_id: me.id, vote: vote, created_at: new Date().toISOString() });
    this.write(LS.deadlineVotes, rest);
    const pub = this._dlPublic(it);
    return { deadline_id: deadlineId, confirm_count: pub.confirm_count, dispute_count: pub.dispute_count, my_vote: pub.my_vote, is_exec_verified: pub.is_exec_verified, verified: pub.verified };
  }
  async toggleCourseDeadlineAlert(deadlineId) {
    const me = state.memberObj;
    if (!me) throw new Error('invalid_session');
    const rows = this.read(LS.courseDeadlines, []);
    const it = rows.filter(function (x) { return x.id === deadlineId; })[0];
    if (!it) throw new Error('not_found');
    if ((it.approval_status || 'approved') !== 'approved' && it.created_by !== me.id) throw new Error('forbidden');
    let alerts = this._dlAlerts();
    const had = alerts.some(function (a) { return a.deadline_id === deadlineId && a.member_id === me.id; });
    if (had) alerts = alerts.filter(function (a) { return !(a.deadline_id === deadlineId && a.member_id === me.id); });
    else alerts.push({ deadline_id: deadlineId, member_id: me.id, created_at: new Date().toISOString() });
    this.write(LS.deadlineAlerts, alerts);
    const cnt = alerts.filter(function (a) { return a.deadline_id === deadlineId; }).length;
    return { deadline_id: deadlineId, subscribed: !had, alert_count: cnt };
  }
  async listMyDeadlineAlerts() {
    const me = state.memberObj;
    if (!me) return [];
    return this._dlAlerts().filter(function (a) { return a.member_id === me.id; }).map(function (a) { return a.deadline_id; });
  }
  async getMyDeadlineReminders() {
    const me = state.memberObj;
    if (!me) return [];
    const self = this;
    const ids = this._dlAlerts().filter(function (a) { return a.member_id === me.id; }).map(function (a) { return a.deadline_id; });
    const t = kstTodayStr().split('-').map(Number);
    const base = Date.UTC(t[0], t[1] - 1, t[2]);
    return this.read(LS.courseDeadlines, [])
      .filter(function (it) {
        if (!it || ids.indexOf(it.id) < 0 || (it.approval_status || 'approved') !== 'approved') return false;
        const p = dlKst(it.due_at);
        if (!p) return false;
        const day = Math.round((Date.UTC(p.y, p.m - 1, p.d) - base) / 86400000);
        return day >= 0 && day <= 3;
      })
      .map(function (it) { return self._dlPublic(it); })
      .sort(function (a, b) { return new Date(a.due_at).getTime() - new Date(b.due_at).getTime(); });
  }
  /* v2.3.13 — 개별 임원진 1:1 문의 디렉터리 (데모: 최소 공개 필드만 · 실서버와 같은 모양) */
  async listExecDirectory() {
    const me = state.memberObj;
    if (!me) throw new Error('invalid_session');
    const self = this;
    const tierLabel = function (t) { return t === 'president' ? '회장단' : (t === 'lead' ? '부장단' : '임원진'); };
    const rank = function (t) { return t === 'president' ? 1 : (t === 'lead' ? 2 : 3); };
    return this.read(LS.members, [])
      .filter(function (m) { return m && m.role === 'executive'; })
      .sort(function (a, b) {
        const ra = rank(a.exec_tier || 'staff'), rb = rank(b.exec_tier || 'staff');
        if (ra !== rb) return ra - rb;
        return String(a.name || '').localeCompare(String(b.name || ''));
      })
      .map(function (m) {
        return {
          id: m.id, label: self._chatMemberLabel(m.id),
          exec_tier: m.exec_tier || 'staff', tier_label: tierLabel(m.exec_tier || 'staff'),
          is_owner: !!m.is_owner, dept: m.dept || '', is_self: m.id === me.id,
        };
      });
  }
  async deleteCourseDeadline(deadlineId) {
    const me = state.memberObj;
    if (!me) throw new Error('invalid_session');
    const rows = this.read(LS.courseDeadlines, []);
    const it = rows.filter(function (x) { return x.id === deadlineId; })[0];
    if (!it) throw new Error('not_found');
    if (me.role !== 'executive' && it.created_by !== me.id) throw new Error('forbidden');
    this.write(LS.courseDeadlines, rows.filter(function (x) { return x.id !== deadlineId; }));
    this.write(LS.deadlineVotes, this.read(LS.deadlineVotes, []).filter(function (v) { return v && v.deadline_id !== deadlineId; }));
    this.write(LS.deadlineAlerts, this._dlAlerts().filter(function (a) { return a.deadline_id !== deadlineId; }));
    return true;
  }

  reset() {
    [LS.posts, LS.notices, LS.events, LS.studies, LS.tasks, LS.applications, LS.rsvps,
      LS.inquiries, LS.anonPosts, LS.anonComments, LS.anonLikes, LS.anonNoteKeys, LS.sportMeetups, LS.sportNotes, LS.sportRsvps, LS.stampRequests, LS.zoomCheckins,
      LS.stampCodes, LS.stampClaims, LS.settings, LS.roster, LS.execCodes, LS.members, LS.authSessions, LS.session,
      LS.eventBoardPosts, LS.eventBoardContacts, LS.notifications, LS.chatRooms, LS.chatMessages, LS.chatReads, LS.chatRoomMembers, LS.chatRoomHides, LS.postConfirmed, LS.courseDeadlines, LS.deadlineVotes, LS.deadlineAlerts, LS.myCourses, DEMO_OPP_BOOKMARKS_KEY].forEach(function (k) {
      try { localStorage.removeItem(k); } catch (e) { /* ignore */ }
    });
    return this.init();
  }
}

class SupabaseStore {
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
  listPosts() { return this.rest('posts?select=*&order=created_at.desc'); }
  listNotices() { return this.rest('notices?select=*&order=created_at.desc'); }
  /* v2.3.1 — events 공개 SELECT 는 join_url 컬럼 제외 컬럼 목록만 허용 (select=* 는 401) */
  listEvents() { return this.rest('events?select=id,title,starts_on,date_precision,date_label,category,status,status_note,description,sort_order,created_at,event_time,location,join_enabled,join_mode,join_open_at&order=sort_order.asc'); }
  getServerTime() { return this.rpc('get_server_time', {}); }
  getEventJoinUrl(eventId) { return this.rpc('get_event_join_url', { p_token: this.token(), p_event_id: eventId }); }
  listStudies() { return this.rest('studies?select=*&order=sort_order.asc'); }
  listEventTasks() { return this.rest('event_tasks?select=*&order=sort_order.asc'); }

  /* ----- 계정 v2.0 (학번 + 비밀번호 · 명부 확인 가입 · bcrypt + 세션 토큰) ----- */
  loginMemberByStudentId(studentId, password) {
    return this.rpc('login_member_by_student_id', { p_student_id: studentId, p_password: password });
  }
  claimRosterMember(p) {
    return this.rpc('claim_roster_member', {
      p_student_id: p.student_id, p_name: p.name, p_phone: p.phone,
      p_password: p.password, p_dept: p.dept || null,
    });
  }
  requestPasswordReset(p) {
    return this.rpc('request_password_reset', {
      p_student_id: p.student_id, p_name: p.name, p_phone: p.phone, p_note: p.note || null,
    });
  }
  async getSession(token) {
    if (!token) return null;
    const r = await this.rpc('get_session_member', { p_token: token });
    return (r && r.id) ? r : null;
  }
  logout(token) {
    return this.rpc('logout_member', { p_token: token });
  }
  updateMemberProfile(data) {
    /* v2.0 — 이름 · 학번 · 전화번호는 보내지 않습니다 (서버에서도 회원 수정 불가). house · dept · show_phone 만 */
    return this.rpc('update_member_profile', {
      p_token: this.token(), p_dept: data.dept || '', p_house: data.house || '',
      p_show_phone: !!data.show_phone,
    });
  }

  /* ----- 조원 찾기 ----- */
  createPost(p) {
    return this.rpc('create_post', {
      p_token: this.token(), p_title: p.title, p_host: p.host, p_category: p.category,
      p_deadline: p.deadline, p_team_target: p.team_target, p_team_current: p.team_current,
      p_roles: p.roles, p_level: p.level, p_leader_name: p.leader_name, p_leader_year: p.leader_year,
      p_description: p.description, p_contact_info: p.contact_info, p_owner_key: state.deviceKey,
      p_show_phone: !!p.show_phone,
    });
  }
  setPostClosed(postId, closed) {
    return this.rpc('set_post_status', { p_token: this.token(), p_post_id: postId, p_closed: !!closed });
  }
  deletePost(postId) {
    return this.rpc('delete_post', { p_token: this.token(), p_post_id: postId, p_owner_key: state.deviceKey });
  }
  async getContact(postId) {
    const r = await this.rpc('get_post_contact', { p_token: this.token(), p_post_id: postId });
    return r == null ? '' : String(r);
  }
  applyToPost(p) {
    return this.rpc('apply_to_post', {
      p_token: this.token(), p_post_id: p.post_id, p_role: p.role, p_name: p.name,
      p_student_id: p.student_id || '', p_intro: p.intro || '', p_contact: p.contact_info,
      p_notify: !!p.notify, p_applicant_key: state.deviceKey, p_show_phone: !!p.show_phone,
    });
  }
  listApplications(postId) {
    return this.rpc('get_post_applications', { p_token: this.token(), p_post_id: postId });
  }
  listMyApplications() {
    return this.rpc('get_my_applications', { p_token: this.token(), p_applicant_key: state.deviceKey });
  }
  listMyPosts() {
    return this.rpc('get_my_posts', { p_token: this.token(), p_owner_key: state.deviceKey });
  }
  setApplicationStatus(appId, status) {
    return this.rpc('set_application_status', { p_token: this.token(), p_application_id: appId, p_status: status });
  }
  cancelApplication(appId) {
    return this.rpc('cancel_application', { p_token: this.token(), p_application_id: appId, p_applicant_key: state.deviceKey });
  }

  /* ----- 공지 ----- */
  createNotice(p) {
    return this.rpc('create_notice', {
      p_token: this.token(), p_category: p.category, p_title: p.title,
      p_body: p.body, p_pinned: !!p.pinned, p_author: p.author || '운영진',
      p_event_id: p.event_id || null,
    });
  }
  deleteNotice(id) {
    return this.rpc('delete_notice', { p_token: this.token(), p_notice_id: id });
  }

  /* ----- 히드라 행사판 ----- */
  createEventTask(eventId, title) {
    return this.rpc('create_event_task', { p_token: this.token(), p_event_id: eventId, p_title: title });
  }
  setEventTaskDone(taskId, done) {
    return this.rpc('set_event_task_done', { p_token: this.token(), p_task_id: taskId, p_done: !!done });
  }
  deleteEventTask(taskId) {
    return this.rpc('delete_event_task', { p_token: this.token(), p_task_id: taskId });
  }
  setEventStatus(eventId, status) {
    return this.rpc('set_event_status', { p_token: this.token(), p_event_id: eventId, p_status: status });
  }
  listRsvpCounts() {
    return this.rpc('get_rsvp_counts', {});
  }
  async toggleRsvp(eventId) {
    const r = await this.rpc('toggle_event_rsvp', { p_token: this.token(), p_event_id: eventId });
    return { interested: r === true };
  }
  listMyRsvps() {
    return this.rpc('get_my_rsvps', { p_token: this.token() });
  }

  /* ----- 문의 · 건의 ----- */
  createInquiry(p) {
    return this.rpc('create_inquiry', {
      p_token: this.token(), p_dept: p.dept, p_category: p.category,
      p_title: p.title, p_body: p.body, p_anonymous: !!p.anonymous,
      p_contact: p.anonymous ? '' : (p.contact || ''),
      p_sender_name: p.anonymous ? '' : (p.sender_name || ''),
    });
  }
  listMyInquiries() {
    return this.rpc('get_my_inquiries', { p_token: this.token() });
  }

  /* ----- 익명 게시판 (회원 전용 열람 · 회원 id 는 저장하지 않아요) ----- */
  listAnonPosts() {
    const t = this.token();
    if (!t) return Promise.resolve([]);
    return this.rpc('list_anon_posts', { p_token: t });
  }
  listAnonComments(postId) {
    const t = this.token();
    if (!t) return Promise.resolve([]);
    return this.rpc('list_anon_comments', { p_token: t, p_post_id: postId });
  }
  createAnonPost(p) {
    return this.rpc('create_anon_post', {
      p_token: this.token(), p_category: p.category, p_title: p.title, p_body: p.body,
      p_is_anonymous: p.is_anonymous !== false,
    });
  }
  createAnonComment(postId, body, isAnonymous) {
    return this.rpc('create_anon_comment', {
      p_token: this.token(), p_post_id: postId, p_body: body,
      p_is_anonymous: isAnonymous !== false,
    });
  }
  async toggleAnonLike(postId) {
    const r = await this.rpc('toggle_anon_like', { p_token: this.token(), p_post_id: postId });
    const likes = (r && typeof r === 'object' && typeof r.likes === 'number') ? r.likes : 0;
    const liked = (r && typeof r === 'object' && typeof r.liked === 'boolean') ? r.liked : true;
    return { liked: liked, likes: likes };
  }
  listMyAnonLikes() {
    return this.rpc('get_my_anon_likes', { p_token: this.token() });
  }
  /* v2.3.7 — 익명 쪽지 방 열기(글쓴이 = p_comment_id null · 댓글 작성자 = p_comment_id) */
  openAnonNoteRoom(postId, commentId) {
    return this.rpc('open_anon_note_room', { p_token: this.token(), p_post_id: postId, p_comment_id: commentId || null });
  }

  /* ----- 이벤트 게시판 (v2.0 — 로그인한 학회원 누구나 글 작성 · 연락처는 로그인 후 RPC 로만) ----- */
  listEventBoardPosts(tag) {
    return this.rpc('list_event_board_posts', { p_tag: (tag && tag !== '전체') ? tag : null });
  }
  createEventBoardPost(p) {
    return this.rpc('create_event_board_post', {
      p_token: this.token(), p_tag: p.tag, p_title: p.title, p_body: p.body || '',
      p_contact_type: p.contact_type, p_contact_value: p.contact_value,
    });
  }
  getEventBoardContact(postId) {
    return this.rpc('get_event_board_contact', { p_token: this.token(), p_post_id: postId });
  }
  updateEventBoardPostStatus(postId, status) {
    return this.rpc('update_event_board_post_status', { p_token: this.token(), p_post_id: postId, p_status: status });
  }
  deleteEventBoardPost(postId) {
    return this.rpc('delete_event_board_post', { p_token: this.token(), p_post_id: postId });
  }

  /* ----- 스꺼러 (운동·친목 소모임) ----- */
  listSportMeetups() { return this.rest('sport_meetups?select=*&order=created_at.desc'); }
  listSportNotes() { return this.rest('sport_notes?select=*&order=created_at.desc'); }
  listSportRsvpCounts() { return this.rpc('get_sport_rsvp_counts', {}); }
  async toggleSportRsvp(meetupId) {
    const r = await this.rpc('toggle_sport_rsvp', { p_token: this.token(), p_meetup_id: meetupId });
    return r === true;
  }
  listMySportRsvps() { return this.rpc('get_my_sport_rsvps', { p_token: this.token() }); }
  createSportMeetup(p) {
    return this.rpc('create_sport_meetup', {
      p_token: this.token(), p_club: p.club || '스꺼러', p_sport: p.sport, p_title: p.title,
      p_meet_date: p.meet_date, p_meet_time: p.meet_time, p_place: p.place,
      p_capacity: p.capacity, p_description: p.description || '',
    });
  }
  createSportNote(p) {
    return this.rpc('create_sport_note', { p_token: this.token(), p_club: p.club || '스꺼러', p_kind: p.kind, p_title: p.title, p_body: p.body });
  }
  /* v2.0 — Discord 공부방 실시간 현황 (인원수만 · 초대 링크는 절대 공개 응답에 넣지 않음) */
  async getDiscordStudyLive() {
    const w = await fetchDiscordWidgetLive();
    try {
      const db = await this.rpc('get_discord_study_live', {});
      if (db && Number(db.total_count) > 0 && (!w.participants || !w.participants.length)) return db;
    } catch (_) {}
    return w;
  }
  /* v2.3.6 — 디스코드 초대 링크는 로그인한 학회원에게만 (서버 member_from_token 검증 · 비로그인 403) */
  getDiscordInviteUrl() {
    const t = this.token();
    if (!t) return Promise.reject(new Error('invalid_session'));
    return this.rpc('get_discord_invite_url', { p_token: t });
  }
  /* v2.3.6/v2.3.12 — 같이먹어요!(밥약 채팅방 · 오늘~+6일 미리 참여) · 이달의 디공왕(공부 시간 순위표) */
  getMealRoomCounts() { return this.rpc('get_meal_room_counts', {}); }
  getMealRoomCountsRange(startDate, days) {
    return this.rpc('get_meal_room_counts_range', {
      p_start_date: startDate || null, p_days: Math.max(1, Math.min(7, Number(days) || 7)),
    });
  }
  openOrCreateMealChat(cafeteriaName, mealSlot, mealDate) {
    return this.rpc('open_or_create_meal_chat', {
      p_token: this.token(), p_cafeteria_name: String(cafeteriaName || ''), p_meal_slot: String(mealSlot || ''),
      p_meal_date: mealDate || null,
    });
  }
  getStudyLeaderboard(period) { return this.rpc('get_study_leaderboard', { p_period: String(period || 'month') }); }
  setMyDiscordUsername(username) {
    return this.rpc('set_my_discord_username', { p_token: this.token(), p_username: String(username == null ? '' : username) });
  }
  /* v2.0 인앱 알림 — 본인 계정 알림만 (서버 member_from_token) */
  listMyNotifications() { return this.rpc('get_my_notifications', { p_token: this.token() }); }
  markNotificationsRead(notificationId) {
    return this.rpc('mark_notifications_read', { p_token: this.token(), p_notification_id: notificationId || null });
  }
  listZoomCheckinCount() { return this.rpc('get_zoom_checkin_count', {}); }
  getMyZoomCheckin() { return this.rpc('get_my_zoom_checkin', { p_token: this.token() }); }
  async toggleZoomCheckin() { return (await this.rpc('toggle_zoom_checkin', { p_token: this.token() })) === true; }

  /* ----- 스탬프 적립 ----- */
  async verifyStampCode(code) {
    const r = await this.rpc('claim_stamp_code', { p_token: this.token(), p_code: String(code || '').trim() });
    return (r && typeof r === 'object') ? r : { ok: false };
  }
  async requestStampReview(note) {
    return this.rpc('request_stamp_review', { p_token: this.token(), p_note: note || '' });
  }
  async listStampRequests() { return []; }

  /* ----- v2.3.0 1:1 채팅 (SECURITY DEFINER RPC · 토큰은 함수 내부에서 검증) ----- */
  openOrCreateChatRoom(p) {
    return this.rpc('open_or_create_chat_room', {
      p_token: this.token(), p_kind: p.kind, p_ref_id: p.ref_id || null,
      p_peer_member_id: p.peer_member_id || null, p_ref_title: p.ref_title || '',
    });
  }
  listMyChatRooms() {
    const t = this.token();
    if (!t) return Promise.resolve([]);
    return this.rpc('list_my_chat_rooms', { p_token: t });
  }
  listChatMessages(roomId, after) {
    return this.rpc('list_chat_messages', { p_token: this.token(), p_room_id: roomId, p_after: after || null });
  }
  sendChatMessage(roomId, body) {
    return this.rpc('send_chat_message', { p_token: this.token(), p_room_id: roomId, p_body: body });
  }
  /* v2.3.9 — 조원 찾기 '팀원 확정' (작성자만 · 서버에서 방 상대를 도출 · 반환: room JSON) */
  setTeamMemberConfirmed(roomId, confirm) {
    return this.rpc('set_team_member_confirmed', { p_token: this.token(), p_room_id: roomId, p_confirm: !!confirm });
  }
  getUnreadChatCount() {
    const t = this.token();
    if (!t) return Promise.resolve(0);
    return this.rpc('get_unread_chat_count', { p_token: t });
  }
  /* ----- v2.3.2 HOUSE 단톡 · 그룹 채팅 · 1:1 DM ----- */
  listChattableMembers(q) {
    const t = this.token();
    if (!t) return Promise.resolve([]);
    return this.rpc('list_chattable_members', { p_token: t, p_q: q || null });
  }
  openOrCreateDm(targetId) {
    return this.rpc('open_or_create_dm', { p_token: this.token(), p_target_member_id: targetId });
  }
  createGroupChat(title, memberIds) {
    return this.rpc('create_group_chat', { p_token: this.token(), p_title: title, p_member_ids: memberIds || [] });
  }
  listChatRoomMembers(roomId) {
    return this.rpc('list_chat_room_members', { p_token: this.token(), p_room_id: roomId });
  }
  addChatRoomMembers(roomId, memberIds) {
    return this.rpc('add_chat_room_members', { p_token: this.token(), p_room_id: roomId, p_member_ids: memberIds || [] });
  }
  leaveChatRoom(roomId) {
    return this.rpc('leave_chat_room', { p_token: this.token(), p_room_id: roomId });
  }
  async listPostOwners() {
    const t = this.token();
    if (!t) return {};
    const rows = await this.rpc('list_post_owners', { p_token: t });
    const map = {};
    (rows || []).forEach(function (r) { if (r && r.post_id) map[r.post_id] = r.owner_member_id; });
    return map;
  }
  /* ----- v2.3.5 대회·대외활동 🔖 저장(북마크) — RPC 3개 (테이블 직접 접근은 401 로 막힘) ----- */
  getOpportunityBookmarkCounts() {
    return this.rpc('get_opportunity_bookmark_counts', {});
  }
  getMyOpportunityBookmarks() {
    const t = this.token();
    if (!t) return Promise.resolve([]);
    return this.rpc('get_my_opportunity_bookmarks', { p_token: t });
  }
  toggleOpportunityBookmark(oppId) {
    return this.rpc('toggle_opportunity_bookmark', { p_token: this.token(), p_opp_id: String(oppId == null ? '' : oppId) });
  }

  /* ----- v2.3.11 과목·교수님별 시험·과제 알림판 — SECURITY DEFINER RPC 4개 (테이블 직접 접근은 401) ----- */
  listCourseDeadlines() {
    const t = this.token();
    return this.rpc('list_course_deadlines', { p_token: t || null, p_semester: null, p_search: null });
  }
  createCourseDeadline(p) {
    return this.rpc('create_course_deadline', {
      p_token: this.token(), p_course_name: p.course_name, p_professor: p.professor, p_kind: p.kind, p_title: p.title,
      p_due_at: p.due_at, p_course_code: p.course_code || null, p_section: p.section || null,
      p_semester: p.semester || '2026-겨울', p_location: p.location || null, p_note: p.note || null,
    });
  }
  voteCourseDeadline(deadlineId, vote) {
    return this.rpc('vote_course_deadline', { p_token: this.token(), p_deadline_id: deadlineId, p_vote: vote || null });
  }
  deleteCourseDeadline(deadlineId) {
    return this.rpc('delete_course_deadline', { p_token: this.token(), p_deadline_id: deadlineId });
  }
  /* v2.3.13 — 알림받기 · 내 제보(승인 대기/반려) · 임박 알림 · 개별 임원진 디렉터리 */
  toggleCourseDeadlineAlert(deadlineId) {
    return this.rpc('toggle_course_deadline_alert', { p_token: this.token(), p_deadline_id: deadlineId });
  }
  listMyDeadlineAlerts() {
    const t = this.token();
    if (!t) return Promise.resolve([]);
    return this.rpc('list_my_deadline_alerts', { p_token: t });
  }
  getMyDeadlineReminders() {
    const t = this.token();
    if (!t) return Promise.resolve([]);
    return this.rpc('get_my_deadline_reminders', { p_token: t });
  }
  listMyCourseDeadlines() {
    const t = this.token();
    if (!t) return Promise.resolve([]);
    return this.rpc('list_my_course_deadlines', { p_token: t });
  }
  listExecDirectory() {
    return this.rpc('list_exec_directory', { p_token: this.token() });
  }

  reset() { return Promise.resolve(); }
}

function createStore() {
  const url = str(CONFIG.SUPABASE_URL);
  const key = str(CONFIG.SUPABASE_ANON_KEY);
  const wantSupa = CONFIG.MODE === 'supabase' || (CONFIG.MODE !== 'demo' && url && key);
  if (wantSupa && url && key) return new SupabaseStore(url, key);
  return new DemoStore();
}

/* ============================================================
   5. 앱 상태
============================================================ */

const state = {
  store: null,
  tab: 'home',
  subview: null,
  member: false,
  memberObj: null,
  sessionToken: '',
  authMode: 'login',
  authReason: '',
  authNotice: '',
  deviceKey: '',
  data: { posts: [], notices: [], events: [], studies: [], tasks: [], anonPosts: [], sportMeetups: [], sportNotes: [], eventPosts: [] },
  sportRsvpCounts: {},
  mySportRsvps: [],
  stampRequests: [],
  sport: { sport: '전체' },
  club: { seg: '스꺼러' },
  eventBoard: { tag: '전체' },
  hero: { idx: 0 },
  theme: 'light',
  homeCardOpen: false,
  zoomCount: 0,
  zoomMine: false,
  discordLive: null,
  notifications: { items: [], unread: 0 },
  chat: { rooms: [], unread: 0, filter: 'all' },
  chatRoom: null,
  serverOffsetMs: 0,
  postOwners: {},
  rsvpCounts: {},
  myRsvps: [],
  myPosts: [],
  myApplications: [],
  myInquiries: [],
  myAnonLikes: [],
  hiddenAnon: [],
  notifSeen: '',
  recruit: { q: '', category: '전체', onlyOpen: false, sort: 'deadline', sub: 'board' },
  events: { seg: 'calendar', cat: '전체' },
  comm: { seg: 'contact', anonCat: '전체', boardSeg: 'anon', anonQ: '' },
  profile: { name: '', student_id: '', major: '', cohort: '30기', dept: '', house: '', interests: [], show_phone: false, flipped: false, stamps: [] },
  cal: { ym: '2027-02', selected: '2027-02-25' },
  contact: { dept: '회장단' },
  manage: null,
  anonComments: null,
  pending: null,
  /* v2.3.3 에리카 라운지 — 대회·대외활동 자동 피드 · 오늘의 에리카 학식 */
  opp: { filter: 'ee', q: '', sort: 'deadline', limit: 40, data: null, ready: false, error: false, counts: {}, mine: [], busy: {} },
  /* v2.3.12 — 주간 학식: selectedDate(오늘~+6일 중 선택) · emptyPick(메뉴 없는 날 미리 약속 식당/끼니) */
  caf: { data: null, ready: false, error: false, open: false, counts: {}, selectedDate: null, emptyPick: null },
  /* v2.3.6 디스코드 공부방 — 이달의 디공왕 순위표 */
  study: { period: 'month', data: null, loading: false, error: false },
  /* v2.3.11 과목·교수님별 시험·과제 알림판 — 필터 · 학기 · 검색 · 내 과목(localStorage) */
  dl: { filter: 'all', semester: '2026-겨울', q: '', data: null, ready: false, error: false, myCourses: [], mine: [], mineReady: false, reminders: [], alertIds: [], pick: null, alertHintShown: false, courses: null, coursesError: false },
};

let deferredInstall = null;

/* ============================================================
   6. 아이콘 (inline SVG · 1.8px line)
============================================================ */

const SVG_OPEN = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
const SVG_CLOSE = '</svg>';
function icon(paths) { return SVG_OPEN + paths + SVG_CLOSE; }

const ICON = {
  lock: icon('<rect x="4.5" y="10.5" width="15" height="10" rx="3"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
  check: icon('<path d="M5 12.5 10 17.5 19 7.5"/>'),
  close: icon('<path d="M6 6l12 12M18 6L6 18"/>'),
  search: icon('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.2-3.2"/>'),
  plus: icon('<path d="M12 5v14M5 12h14"/>'),
  card: icon('<rect x="2.5" y="5" width="19" height="14" rx="3"/><circle cx="8.5" cy="11.5" r="2"/><path d="M5.5 16.5c.5-1.3 1.6-2 3-2s2.5.7 3 2"/><path d="M14.5 10h4M14.5 13.5h3"/>'),
  repeat: icon('<path d="M17 2.5 21 6.5l-4 4"/><path d="M3 11V9.5a3 3 0 0 1 3-3h15"/><path d="M7 21.5l-4-4 4-4"/><path d="M21 13v1.5a3 3 0 0 1-3 3H3"/>'),
  calendar: icon('<rect x="3" y="4.5" width="18" height="16" rx="3"/><path d="M8 2.5v4M16 2.5v4M3 9.5h18"/>'),
  users: icon('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'),
  info: icon('<circle cx="12" cy="12" r="9.5"/><path d="M12 11v6"/><circle cx="12" cy="7.5" r=".9" fill="currentColor" stroke="none"/>'),
  edit: icon('<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z"/><path d="M13.5 6.5l3 3"/>'),
  bell: icon('<path d="M18 15.5V11a6 6 0 1 0-12 0v4.5L4.5 18h15L18 15.5Z"/><path d="M10 21h4"/>'),
  qr: icon('<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.4"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1.4"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1.4"/><path d="M14 14h2.5v2.5H14zM18.5 14H20v2M14 18.5v2h2.5M18.5 18.5h1.5v2h-1.5"/>'),
  sparkle: icon('<path d="M12 3.5 13.7 8.6 18.8 10.3 13.7 12 12 17.1 10.3 12 5.2 10.3 10.3 8.6 12 3.5Z"/><path d="M18.8 16.5l.6 1.9 1.9.6-1.9.6-.6 1.9-.6-1.9-1.9-.6 1.9-.6.6-1.9Z"/>'),
  chevL: icon('<path d="M14.5 5.5 8 12l6.5 6.5"/>'),
  chevR: icon('<path d="M9.5 5.5 16 12l-6.5 6.5"/>'),
  heart: icon('<path d="M12 20.5s-7.5-4.4-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7C19.5 16.1 12 20.5 12 20.5Z"/>'),
  chat: icon('<path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.3 8.9 8.9 0 0 1-3.6-.8L3 21l1.9-5.1A8 8 0 0 1 4 11.5 8.4 8.4 0 0 1 12.5 3.2 8.4 8.4 0 0 1 21 11.5Z"/>'),
  flag: icon('<path d="M5 21V4"/><path d="M5 4.5h11l-2 3.75L16 12H5"/>'),
  mail: icon('<rect x="3" y="5.5" width="18" height="13" rx="3"/><path d="m4 7.5 8 6 8-6"/>'),
  pin: icon('<path d="M12 21s6.5-5.4 6.5-10.5a6.5 6.5 0 1 0-13 0C5.5 15.6 12 21 12 21Z"/><circle cx="12" cy="10.5" r="2.3"/>'),
  mask: icon('<circle cx="12" cy="12" r="8.5"/><path d="M8.7 10.2h.01M15.3 10.2h.01"/><path d="M9 14.6c1.7 1.3 4.3 1.3 6 0"/>'),
  star: icon('<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.2 1 5.8L12 17l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5Z"/>'),
  ig: icon('<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><circle cx="12" cy="12" r="4"/><path d="M17.2 6.8h.01"/>'),
  clipboard: icon('<rect x="5" y="4.5" width="14" height="16.5" rx="2.5"/><path d="M9 4.5V3.5A1.5 1.5 0 0 1 10.5 2h3A1.5 1.5 0 0 1 15 3.5v1"/><path d="M8.5 10h7M8.5 14h7M8.5 18h4"/>'),
  user: icon('<circle cx="12" cy="8" r="4"/><path d="M4 21c.5-4 3.6-6.5 8-6.5s7.5 2.5 8 6.5"/>'),
  shield: icon('<path d="M12 3 4.5 6v5.5c0 4.6 3.2 7.8 7.5 9.5 4.3-1.7 7.5-4.9 7.5-9.5V6L12 3Z"/><path d="m9 12 2.2 2.2L15.5 10"/>'),
  camera: icon('<path d="M4 8.5h3l1.5-2h7L17 8.5h3a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 20 19.5H4A1.5 1.5 0 0 1 2.5 18V10A1.5 1.5 0 0 1 4 8.5Z"/><circle cx="12" cy="13.5" r="3.2"/>'),
  bolt: icon('<path d="M13 2 4.5 13.5h6L10.5 22 19.5 10h-6L13 2Z"/>'),
  book: icon('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21V5.5Z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20"/><path d="M9 7.5h7"/>'),
  video: icon('<rect x="2.5" y="6" width="13" height="12" rx="2.5"/><path d="M15.5 10.5 21.5 7v10l-6-3.5"/>'),
  send: icon('<path d="M21.5 2.5 2.5 10.5l6.8 2.7 2.7 6.8 9.5-17.5Z"/><path d="M9.3 13.2 21.5 2.5"/>'),
  pin: icon('<path d="M12 21s7-5.8 7-11a7 7 0 1 0-14 0c0 5.2 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/>'),
};

/* ============================================================
   7. 도메인 헬퍼
============================================================ */

function findPost(id) {
  return state.data.posts.filter(function (p) { return p.id === id; })[0] || null;
}
function isMyPost(id) {
  return state.myPosts.some(function (p) { return p.id === id; });
}
function findMyActiveApp(postId) {
  return state.myApplications.filter(function (a) {
    return a.post_id === postId && (a.status === 'pending' || a.status === 'accepted');
  })[0] || null;
}
function postStatus(post) {
  if (post.status === 'closed') return { key: 'closed', label: '모집마감' };
  const n = daysUntil(post.deadline);
  if (n < 0) return { key: 'closed', label: '모집마감' };
  if (n <= 5) return { key: 'urgent', label: '마감임박' };
  return { key: 'open', label: '모집중' };
}
function seatPct(post) {
  const t = Math.max(1, Number(post.team_target) || 1);
  const c = Number(post.team_current) || 0;
  return Math.min(100, Math.max(5, Math.round((c / t) * 100)));
}
function postDdayText(post) {
  const st = postStatus(post);
  if (st.key === 'closed') return '모집마감';
  if (st.key === 'urgent') return '마감임박 ' + ddayLabel(post.deadline);
  return ddayLabel(post.deadline);
}

function sortedNotices() {
  return state.data.notices.slice().sort(function (a, b) {
    const pa = a.pinned ? 1 : 0, pb = b.pinned ? 1 : 0;
    if (pa !== pb) return pb - pa;
    return String(b.created_at || '').localeCompare(String(a.created_at || ''));
  });
}
function filteredNotices() {
  let list = sortedNotices();
  if (state.events.noticeCat && state.events.noticeCat !== '전체') {
    list = list.filter(function (n) { return n.category === state.events.noticeCat; });
  }
  return list;
}
function noticeEventLabel(n) {
  if (!n.event_id) return '';
  const ev = (state.data.events || []).filter(function (e) { return e.id === n.event_id; })[0];
  return ev ? ev.title : '';
}

function sortedEvents() {
  return (state.data.events || []).filter(function (e) { return !!e.starts_on; }).slice().sort(function (a, b) {
    const am = String(a.starts_on).slice(0, 7), bm = String(b.starts_on).slice(0, 7);
    if (am !== bm) return am < bm ? -1 : 1;
    const ad = a.date_precision === 'month' ? 1 : 0, bd = b.date_precision === 'month' ? 1 : 0;
    if (ad !== bd) return ad - bd;
    if (a.starts_on !== b.starts_on) return a.starts_on < b.starts_on ? -1 : 1;
    return (a.sort_order || 0) - (b.sort_order || 0);
  });
}
function recurringEvents() {
  return (state.data.events || []).filter(function (e) { return !e.starts_on; });
}
function upcomingEvents(limit) {
  const list = sortedEvents().filter(function (e) {
    return e.date_precision !== 'month' && daysUntil(e.starts_on) >= 0;
  });
  return limit ? list.slice(0, limit) : list;
}
function nextEvent() {
  const list = upcomingEvents(1);
  return list.length ? list[0] : null;
}
function tasksForEvent(eventId) {
  return (state.data.tasks || []).filter(function (t) { return t.event_id === eventId; })
    .slice().sort(function (a, b) {
      return (a.sort_order || 0) - (b.sort_order || 0) || String(a.created_at || '').localeCompare(String(b.created_at || ''));
    });
}

function filteredPosts() {
  const r = state.recruit;
  const q = r.q.trim().toLowerCase();
  const list = state.data.posts.filter(function (p) {
    if (r.category !== '전체' && p.category !== r.category) return false;
    if (r.onlyOpen && postStatus(p).key === 'closed') return false;
    if (q) {
      const hay = [p.title, p.host, p.category, p.level, p.leader_name].concat(p.roles || []).concat([p.description || '']).join(' ').toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  });
  if (r.sort === 'latest') {
    list.sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
  } else {
    list.sort(function (a, b) {
      const ac = postStatus(a).key === 'closed' ? 1 : 0, bc = postStatus(b).key === 'closed' ? 1 : 0;
      if (ac !== bc) return ac - bc;
      return String(a.deadline).localeCompare(String(b.deadline));
    });
  }
  return list;
}

function findAnonPost(id) {
  return (state.data.anonPosts || []).filter(function (p) { return p.id === id; })[0] || null;
}
function anonFilteredPosts() {
  const c = state.comm;
  const q = c.anonQ.trim().toLowerCase();
  return (state.data.anonPosts || []).filter(function (p) {
    if (state.hiddenAnon.indexOf(p.id) >= 0) return false;
    if (c.anonCat !== '전체' && p.category !== c.anonCat) return false;
    if (q) {
      const hay = [p.title, p.body, p.category, p.auto_tag].join(' ').toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  });
}

/* ============================================================
   8. 공통 UI 조각
============================================================ */

function tagMetaChip(meta, label) {
  const m = meta[label] || { color: '#39456A', bg: '#EEF1F8' };
  return '<span class="tag" style="--tag-color:' + m.color + ';--tag-bg:' + m.bg + '">' + esc(label) + '</span>';
}
function categoryChip(cat) { return tagMetaChip(CATEGORY_META, cat); }
function eventCatChip(cat) { return tagMetaChip(EVENT_META, cat); }
function noticeCatChip(cat) { return tagMetaChip(NOTICE_META, cat); }
function anonCatChip(cat) { return tagMetaChip(ANON_META, cat); }

function sampleTag(isSample) {
  return isSample ? '<span class="tag tag-sample">예시</span>' : '';
}

function evStatusBadge(status) {
  const cls = EVENT_STATUS_CLASS[status] || 'scheduled';
  return '<span class="ev-status ev-st-' + cls + '">' + esc(status || '예정') + '</span>';
}

function postCardHtml(post) {
  const st = postStatus(post);
  const pct = seatPct(post);
  const roles = post.roles || [];
  const rolesHtml = roles.slice(0, 3).map(function (r) { return '<span class="role">' + esc(r) + '</span>'; }).join('');
  const moreHtml = roles.length > 3 ? '<span class="role role-more">+' + (roles.length - 3) + '</span>' : '';
  const mine = isMyPost(post.id);
  return '' +
    '<article class="post-card" data-action="open-detail" data-id="' + esc(post.id) + '" role="button" tabindex="0" aria-label="' + esc(post.title) + ' 상세 보기">' +
      '<div class="post-top">' +
        '<div class="post-tags">' + categoryChip(post.category) + sampleTag(post.is_sample) + '<span class="chip-ghost">' + esc(post.level) + '</span></div>' +
        '<span class="dday dday-' + st.key + '">' + esc(postDdayText(post)) + '</span>' +
      '</div>' +
      '<h3 class="post-title">' + esc(post.title) + '</h3>' +
      '<p class="post-host">' + esc(post.host) + ' · 마감 ' + esc(fmtShortDate(post.deadline)) + '</p>' +
      '<div class="role-row">' + rolesHtml + moreHtml + '</div>' +
      '<div class="post-foot">' +
        '<div class="seat">' +
          '<div class="seat-head"><span>팀원</span><strong>' + (Number(post.team_current) || 0) + '/' + (Number(post.team_target) || 0) + '명</strong></div>' +
          '<div class="seat-bar"><i style="width:' + pct + '%"></i></div>' +
        '</div>' +
        '<div class="leader"><span class="avatar">' + esc(String(post.leader_name || '?').slice(0, 1)) + '</span><span>' + esc(authorLabel(post.leader_name, post.leader_year)) + '</span></div>' +
      '</div>' +
      '<div class="post-chat-row">' +
        (mine
          ? '<span class="post-chat-chip">' + ICON.chat + '<span>내 글</span></span>'
          : '<button class="post-chat-cta" type="button" data-action="chat-post" data-id="' + esc(post.id) + '">' + ICON.chat + '<span>💬 1:1 채팅하기</span></button>') +
      '</div>' +
    '</article>';
}

function noticeRowHtml(n) {
  const evTitle = noticeEventLabel(n);
  return '' +
    '<article class="notice-row" data-action="open-notice" data-id="' + esc(n.id) + '" role="button" tabindex="0">' +
      '<div class="notice-top">' + noticeCatChip(n.category) + sampleTag(n.is_sample) + (n.pinned ? '<span class="pin">고정</span>' : '') +
        '<time>' + esc(fmtShortDate(n.created_at)) + '</time></div>' +
      '<h3>' + esc(n.title) + '</h3>' +
      '<p>' + esc(n.body) + '</p>' +
      (evTitle ? '<span class="notice-ev">관련 행사 · ' + esc(evTitle) + '</span>' : '') +
      '<span class="notice-author">' + esc(n.author || '운영진') + '</span>' +
    '</article>';
}

/* ============================================================
   9. 뷰 — 홈 (HeyYoung-style)
============================================================ */

function calInit() {
  if (!state.cal.ym) {
    const n = new Date();
    state.cal.ym = n.getFullYear() + '-' + pad2(n.getMonth() + 1);
    state.cal.selected = todayStr();
  }
}
function ymd(y, m, d) { return y + '-' + pad2(m) + '-' + pad2(d); }

function eventsByDateMap() {
  const map = {};
  (state.data.events || []).forEach(function (e) {
    if (!e.starts_on) return;
    const key = String(e.starts_on).slice(0, 10);
    if (!map[key]) map[key] = [];
    map[key].push(e);
  });
  return map;
}

function calMonthCells(ym) {
  const y = Number(ym.slice(0, 4)), m = Number(ym.slice(5, 7));
  const first = new Date(y, m - 1, 1);
  const startDow = first.getDay();
  const start = new Date(y, m - 1, 1 - startDow);
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    cells.push({
      date: ymd(d.getFullYear(), d.getMonth() + 1, d.getDate()),
      day: d.getDate(),
      dow: d.getDay(),
      inMonth: d.getMonth() === m - 1,
    });
  }
  while (cells.length > 35) {
    const lastRow = cells.slice(cells.length - 7);
    const anyIn = lastRow.some(function (c) { return c.inMonth; });
    if (anyIn) break;
    cells.length -= 7;
  }
  return cells;
}

/* ---------- 월간 달력 (히드라 행사판 → 달력) ---------- */

function eventShortName(ev) {
  const t = String(ev.title || '');
  if (t.indexOf('개강총회') >= 0) return '개총';
  if (t.indexOf('종강총회') >= 0) return '종총';
  if (t.indexOf('환영회') >= 0) return '환영회';
  if (t.indexOf('히드라온') >= 0) return '히드라온';
  if (t.indexOf('스터디 시작') >= 0) return '스터디·설명회';
  if (t.indexOf('놀이공원') >= 0) return '놀이공원';
  if (t.indexOf('만우절') >= 0) return '만우절';
  if (t.indexOf('영화관') >= 0) return '영화관';
  if (t.indexOf('벚꽃') >= 0) return '벚꽃피크닉';
  if (t.indexOf('중간고사') >= 0) return '중간야식';
  if (t.indexOf('기말고사') >= 0) return '기말야식';
  if (t.indexOf('삼성전자') >= 0) return '삼성견학';
  if (t.indexOf('연합 한강') >= 0) return '연합한강';
  if (t.indexOf('MT') >= 0) return 'MT';
  if (t.indexOf('주점') >= 0) return '주점';
  if (t.indexOf('ASML') >= 0) return 'ASML';
  return t.slice(0, 5);
}


/* v2.1.0 — 행사 상세 4줄 (날짜·시간·위치·내용) + 구글폼 참여 버튼 (활성화 시 오픈) */
function eventInfoHtml(ev) {
  const isMonth = ev.date_precision === 'month';
  const d = ev.starts_on ? parseDate(ev.starts_on) : null;
  const dateTxt = isMonth
    ? (ev.date_label || (d ? (d.getMonth() + 1) + '월 예정' : '추후 공지'))
    : (d ? (d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' (' + WEEKDAYS[d.getDay()] + ')') : '추후 공지');
  const timeTxt = ev.event_time ? String(ev.event_time) : '추후 공지';
  const locTxt = ev.location ? String(ev.location) : '추후 공지';
  const descTxt = ev.description ? String(ev.description) : '상세 내용은 공지로 안내돼요.';
  return '' +
    '<div class="ev-info-grid">' +
      '<div class="ev-info-row"><span class="ev-info-k">날짜</span><span class="ev-info-v">' + esc(dateTxt) + '</span></div>' +
      '<div class="ev-info-row"><span class="ev-info-k">시간</span><span class="ev-info-v">' + esc(timeTxt) + '</span></div>' +
      '<div class="ev-info-row"><span class="ev-info-k">위치</span><span class="ev-info-v">' + esc(locTxt) + '</span></div>' +
      '<div class="ev-info-row"><span class="ev-info-k">내용</span><span class="ev-info-v">' + esc(descTxt) + '</span></div>' +
    '</div>';
}

/* ============================================================
   v2.3.1 — 행사 정시 예약 오픈 · 서버 시각 잠금 · 새로고침 없는 자동 활성화
   - 목록(events)에는 join_mode · join_open_at 만 내려오고 실제 구글폼 URL 은 없음
   - 참가하기 탭 시(로그인 필수) get_event_join_url RPC 가 서버 시각(now())으로 검증 후에만 URL 반환
============================================================ */
const EVENTS_POLL_MS = 10000;        /* 기본 10초 경량 폴링 */
const EVENTS_POLL_NEAR_MS = 2000;    /* 예약 오픈 60초 이내 → 2초 폴링 */
const EVENTS_NEAR_MS = 60000;
let eventsTickTimer = null;
let eventsLastPollAt = 0;
let eventsRefreshing = false;
let eventsRenderPending = false;
let eventsDueGuardAt = 0;

function serverNowMs() { return Date.now() + (Number(state.serverOffsetMs) || 0); }
function applyServerTime(st) {
  if (!st) return;
  let ms = Number(st.epoch_ms);
  if (!isFinite(ms) || ms <= 0) ms = new Date(st.server_now).getTime();
  if (isFinite(ms) && ms > 0) state.serverOffsetMs = ms - Date.now();
}
async function syncServerClock() {
  try {
    if (state.store && typeof state.store.getServerTime === 'function') {
      applyServerTime(await state.store.getServerTime());
    }
  } catch (e) { /* 서버 시각 동기화 실패 시 기기 시각 사용 */ }
}
function eventJoinMode(ev) {
  const m = String((ev && ev.join_mode) || '');
  if (m === 'off' || m === 'now' || m === 'scheduled') return m;
  return (ev && ev.join_enabled) ? 'now' : 'off';
}
function eventOpenMs(ev) {
  if (!ev || !ev.join_open_at) return NaN;
  const t = new Date(ev.join_open_at).getTime();
  return isFinite(t) ? t : NaN;
}
function eventJoinState(ev) {
  const mode = eventJoinMode(ev);
  if (mode === 'off') return { key: 'off' };
  if (mode === 'now') return { key: 'open' };
  const openMs = eventOpenMs(ev);
  if (!isFinite(openMs)) return { key: 'off' };
  const now = serverNowMs();
  if (now >= openMs) return { key: 'open' };
  return { key: 'scheduled', openMs: openMs, remainMs: openMs - now };
}
function fmtCountdown(ms) {
  let s = Math.max(0, Math.ceil(ms / 1000));
  const d = Math.floor(s / 86400); s -= d * 86400;
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60); const sec = s - m * 60;
  const hms = pad2(h) + ':' + pad2(m) + ':' + pad2(sec);
  return d > 0 ? (d + '일 ' + hms) : hms;
}
/* ISO(UTC) → KST '3/2 12:00' 라벨 */
function fmtKstOpenLabel(iso) {
  const t = new Date(iso).getTime();
  if (!isFinite(t)) return '';
  const k = new Date(t + 9 * 3600 * 1000);
  return (k.getUTCMonth() + 1) + '/' + k.getUTCDate() + ' ' + pad2(k.getUTCHours()) + ':' + pad2(k.getUTCMinutes());
}
function eventJoinBtnHtml(ev) {
  const st = eventJoinState(ev);
  if (st.key === 'open') {
    return '<button class="ev-join-btn is-active" type="button" data-action="event-join" data-id="' + esc(ev.id) + '">참가하기 (구글폼) →</button>';
  }
  if (st.key === 'scheduled') {
    return '<button class="ev-join-btn is-scheduled" type="button" disabled data-countdown-for="' + esc(ev.id) + '" data-open-ms="' + st.openMs + '">' +
      '🔒 ' + esc(fmtKstOpenLabel(ev.join_open_at)) + ' 오픈 · <span class="ev-cd">' + esc(fmtCountdown(st.remainMs)) + '</span> 남음</button>';
  }
  return '<button class="ev-join-btn is-disabled" type="button" disabled>참여 오픈 전 (비활성)</button>';
}
/* 1초 카운트다운 — 이전 events 와 같으면 DOM 전체 재렌더 없이 텍스트만 가볍게 갱신 */
function updateEventCountdowns() {
  const nodes = document.querySelectorAll('[data-countdown-for]');
  let dueNow = false;
  for (let i = 0; i < nodes.length; i++) {
    const el = nodes[i];
    const openMs = Number(el.dataset.openMs);
    const remain = openMs - serverNowMs();
    if (remain <= 0) { dueNow = true; continue; }
    const cd = el.querySelector('.ev-cd');
    if (cd) cd.textContent = fmtCountdown(remain);
  }
  if (dueNow) eventsOnCountdownZero();
}
function eventsOnCountdownZero() {
  const now = Date.now();
  if (now - eventsDueGuardAt < 800) return;
  eventsDueGuardAt = now;
  /* 00:00:00 되는 순간 즉시 1회 재조회 → 버튼 활성화 */
  refreshEventsQuietly(true);
}
function nearestScheduledRemainMs() {
  let best = Infinity;
  (state.data.events || []).forEach(function (ev) {
    const st = eventJoinState(ev);
    if (st.key === 'scheduled' && st.remainMs < best) best = st.remainMs;
  });
  return best;
}
function isEventsWatchTab() {
  return !state.subview && (state.tab === 'events' || state.tab === 'home');
}
async function refreshEventsQuietly(force) {
  if (eventsRefreshing || !state.store) return;
  eventsRefreshing = true;
  eventsLastPollAt = Date.now();
  try {
    const res = await Promise.all([
      state.store.listEvents(),
      typeof state.store.getServerTime === 'function' ? state.store.getServerTime().catch(function () { return null; }) : Promise.resolve(null),
    ]);
    const next = res[0] || [];
    applyServerTime(res[1]);
    const prevJson = JSON.stringify(state.data.events || []);
    const nextJson = JSON.stringify(next);
    state.data.events = next;
    if ((nextJson !== prevJson || force) && isEventsWatchTab()) {
      /* 시트가 열려 있으면 뒤 화면은 잠시 보류 (입력 중 화면 튐 방지) */
      if (document.body.classList.contains('sheet-open')) eventsRenderPending = true;
      else { eventsRenderPending = false; render(); }
    } else {
      updateEventCountdowns();
    }
  } catch (e) { /* 다음 틱에 재시도 */ }
  finally { eventsRefreshing = false; }
}
function eventsTick() {
  if (document.hidden) return;
  if (!isEventsWatchTab()) return;
  updateEventCountdowns();
  const near = nearestScheduledRemainMs() <= EVENTS_NEAR_MS;
  const gap = near ? EVENTS_POLL_NEAR_MS : EVENTS_POLL_MS;
  if (Date.now() - eventsLastPollAt >= gap) refreshEventsQuietly();
}
function startEventsWatch() {
  stopEventsWatch();
  eventsLastPollAt = Date.now();
  eventsTickTimer = setInterval(eventsTick, 1000);
}
function stopEventsWatch() {
  if (eventsTickTimer) { clearInterval(eventsTickTimer); eventsTickTimer = null; }
}
async function handleEventJoin(eventId) {
  if (!state.member) {
    requireMember('참가하기는 로그인한 학회원만 가능해요.', { type: 'event-join', eventId: eventId });
    return;
  }
  const ev = (state.data.events || []).filter(function (e) { return e.id === eventId; })[0];
  if (!ev) { toast('행사를 찾을 수 없어요.', 'error'); return; }
  const st = eventJoinState(ev);
  if (st.key === 'off') { toast('참여 오픈 전 (비활성) 행사예요.'); return; }
  if (st.key === 'scheduled') {
    toast('🔒 ' + fmtKstOpenLabel(ev.join_open_at) + '에 오픈돼요 · ' + fmtCountdown(st.remainMs) + ' 남음');
    return;
  }
  try {
    const res = await state.store.getEventJoinUrl(eventId);
    if (res && res.server_now) applyServerTime({ server_now: res.server_now });
    if (res && res.ok && res.open && res.url) { openJoinUrl(res.url, ev); return; }
    const reason = (res && res.reason) || 'no_link';
    if (reason === 'not_open_yet') {
      toast('아직 오픈 전이에요 · ' + (res && res.join_open_at ? fmtKstOpenLabel(res.join_open_at) : '예약') + ' 오픈');
    } else if (reason === 'disabled') {
      toast('참여가 비활성화된 행사예요.');
    } else if (reason === 'not_found') {
      toast('행사를 찾을 수 없어요.', 'error');
    } else {
      toast('참가 링크가 아직 등록되지 않았어요.', 'error');
    }
    refreshEventsQuietly(true);
  } catch (err) {
    const low = String((err && err.message) || '').toLowerCase();
    if (low.indexOf('invalid_session') >= 0) {
      state.member = false; state.memberObj = null; state.sessionToken = '';
      try { localStorage.removeItem(LS.session); } catch (e) { /* ignore */ }
      render();
      requireMember('로그인이 만료됐어요. 다시 로그인하면 참가할 수 있어요.', { type: 'event-join', eventId: eventId });
    } else {
      toast('참가 링크를 열지 못했어요: ' + friendlyError(err), 'error');
    }
  }
}
function openJoinUrl(url, ev) {
  let opened = null;
  try { opened = window.open(url, '_blank'); } catch (e) { opened = null; }
  if (opened) { try { opened.opener = null; } catch (e) { /* ignore */ } return; }
  /* 팝업 차단 (iOS Safari 등) → 사용자가 직접 누르는 <a target=_blank> 시트로 열기 */
  const title = (ev && ev.title) ? ev.title : '행사';
  openSheet({
    eyebrow: 'GOOGLE FORM',
    title: '참가 링크 열기',
    bodyHtml: '' +
      '<div class="ev-open-sheet">' +
        '<p class="ev-open-msg"><b>' + esc(title) + '</b> 참가 구글폼이 준비됐어요. 아래 버튼을 누르면 새 창에서 열려요.</p>' +
        '<a class="btn btn-primary btn-block ev-open-link" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">참가 링크 열기 →</a>' +
        '<p class="hint center" style="margin-top:8px">버튼을 누르면 구글폼이 새 탭에서 열려요.</p>' +
      '</div>',
  });
}

function calDetailHtml(ev) {
  const d = parseDate(ev.starts_on);
  const isMonth = ev.date_precision === 'month';
  const timeEl = isMonth
    ? '<div class="event-date is-month"><b>' + (d.getMonth() + 1) + '월</b><span>예정</span></div>'
    : '<div class="event-date"><b>' + pad2(d.getDate()) + '</b><span>' + WEEKDAYS[d.getDay()] + '</span></div>';
  let ddayHtml = '';
  if (!isMonth) {
    const n = daysUntil(ev.starts_on);
    const cls = n < 0 ? 'closed' : (n <= 7 ? 'urgent' : 'open');
    ddayHtml = '<span class="dday dday-' + cls + '">' + esc(ddayLabel(ev.starts_on)) + '</span>';
  }
  const tasks = tasksForEvent(ev.id);
  const done = tasks.filter(function (t) { return !!t.done; }).length;
  const taskHtml = tasks.length ? '<p class="cal-task">준비 체크리스트 ' + done + ' / ' + tasks.length + ' 완료</p>' : '';
  return '' +
    '<article class="event-row">' + timeEl +
      '<div class="event-body">' +
        '<div class="event-tags">' + evStatusBadge(ev.status) + eventCatChip(ev.category) +
          (ev.status_note ? '<span class="status-note">' + esc(ev.status_note) + '</span>' : '') + ddayHtml +
        '</div>' +
        '<h3>' + esc(ev.title) + '</h3>' +
        eventInfoHtml(ev) +
        '<div style="margin-top:10px">' + eventJoinBtnHtml(ev) + '</div>' +
      '</div>' +
    '</article>';
}

function calCardHtml() {
  calInit();
  const ym = state.cal.ym;
  const y = Number(ym.slice(0, 4)), m = Number(ym.slice(5, 7));
  const cells = calMonthCells(ym);
  const evMap = eventsByDateMap();
  /* v2.3.5 — 카테고리 필터: 선택한 카테고리 일정만 달력 칸·선택일 미리보기에 표시 */
  const evCat = state.events.cat || '전체';
  if (evCat !== '전체') {
    Object.keys(evMap).forEach(function (k) {
      evMap[k] = (evMap[k] || []).filter(function (e) { return e && e.category === evCat; });
    });
  }
  const today = todayStr();
  const sel = state.cal.selected;

  const wds = WEEKDAYS.map(function (w, i) {
    const c = i === 0 ? ' sun' : (i === 6 ? ' sat' : '');
    return '<div class="cal-wd' + c + '">' + w + '</div>';
  }).join('');

  const dayCells = cells.map(function (c) {
    const evs = (evMap[c.date] || []).slice().sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); });
    const cls = ['cal-cell'];
    if (!c.inMonth) cls.push('other');
    if (c.dow === 0) cls.push('sun');
    if (c.dow === 6) cls.push('sat');
    if (c.date === today) cls.push('today');
    if (c.date === sel) cls.push('selected');
    const shown = evs.slice(0, 2);
    const chips = shown.map(function (e) {
      const meta = EVENT_META[e.category] || EVENT_META['행사'];
      const adjust = e.status === '조정중';
      return '<span class="ce' + (adjust ? ' ce-adjust' : '') + '" style="--ce:' + meta.color + ';--ce-bg:' + meta.bg + '">' + esc(eventShortName(e)) + '</span>';
    }).join('');
    const more = evs.length > 2 ? '<span class="ce ce-more">+' + (evs.length - 2) + '</span>' : '';
    return '<button type="button" class="' + cls.join(' ') + '" data-action="cal-day" data-date="' + c.date + '" aria-label="' + c.date + ' 일정 보기">' +
      '<span class="cd">' + c.day + '</span>' +
      '<span class="ce-list">' + chips + more + '</span>' +
    '</button>';
  }).join('');

  /* 월 빠른 이동 pills (2월~7월 · 일정이 있는 달) */
  const monthsMap = {};
  eventsInCat(sortedEvents()).forEach(function (e) { monthsMap[String(e.starts_on).slice(0, 7)] = true; });
  const monthPills = ['2027-02', '2027-03', '2027-04', '2027-05', '2027-06', '2027-07'].map(function (k) {
    if (!monthsMap[k]) return '';
    const mm = Number(k.slice(5, 7));
    return '<button type="button" class="cal-jump' + (state.cal.ym === k ? ' active' : '') + '" data-action="cal-month-jump" data-ym="' + k + '">' + mm + '월</button>';
  }).join('');

  const selD = parseDate(sel);
  const selLabel = (selD.getMonth() + 1) + '월 ' + selD.getDate() + '일 (' + WEEKDAYS[selD.getDay()] + ')';
  const selEvents = (evMap[sel] || []).slice().sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); });
  let previewHtml;
  if (selEvents.length) {
    previewHtml = selEvents.map(calDetailHtml).join('');
  } else {
    previewHtml = '<div class="cal-empty">이 날은 일정이 없어요.<div class="cal-jumps">' +
      '<button type="button" class="cal-jump" data-action="cal-month-jump" data-ym="2027-03">3월 개총</button>' +
      '<button type="button" class="cal-jump" data-action="cal-month-jump" data-ym="2027-05">5월 삼성견학</button>' +
    '</div></div>';
  }

  const legend = ['행사', '학술', '견학', '친목'].map(function (k) {
    return '<span><i style="background:' + EVENT_META[k].color + '"></i>' + k + '</span>';
  }).join('') + '<span><i class="lg-adjust"></i>조정중</span>';

  return '<section class="cal-card">' +
    '<div class="cal-head"><h2>HIDRA 달력</h2>' +
      '<div class="cal-head-actions">' +
        '<button class="cal-today" type="button" data-action="cal-today">오늘</button>' +
      '</div>' +
    '</div>' +
    '<div class="cal-month">' +
      '<button class="cal-nav" type="button" data-action="cal-prev" aria-label="이전 달">' + ICON.chevL + '</button>' +
      '<b>' + y + '년 ' + m + '월</b>' +
      '<button class="cal-nav" type="button" data-action="cal-next" aria-label="다음 달">' + ICON.chevR + '</button>' +
    '</div>' +
    (monthPills ? '<div class="cal-months">' + monthPills + '</div>' : '') +
    '<div class="cal-grid cal-grid-lg">' + wds + dayCells + '</div>' +
    '<div class="cal-legend">' + legend + '</div>' +
    '<div class="cal-preview">' +
      '<div class="cal-preview-title"><strong>' + esc(selLabel) + '</strong><span>' + (selEvents.length ? selEvents.length + '개 일정' : '일정 없음') + '</span></div>' +
      previewHtml +
    '</div>' +
    '<button class="cal-all" type="button" data-action="go-tab" data-tab="events" data-seg="progress">히드라 행사판에서 전체 일정 보기 →</button>' +
  '</section>';
}

/* ============================================================
   9. 뷰 — 홈 (HIDRA 오리지널 · IC 설계 클럽 감성)
============================================================ */

const PCB_SVG = '<svg viewBox="0 0 420 230" fill="none" stroke="#8FB4FF" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" opacity="0.34">' +
  '<path d="M-10 38h72l24 24h84l20-20h118l22 22h70"/>' +
  '<path d="M-10 182h48l28-28h92"/>' +
  '<path d="M330-10v42l22 22v54l24 24v46l24 24"/>' +
  '<path d="M430 152h-62l-22 22h-72"/>' +
  '<circle cx="106" cy="62" r="4.2"/><circle cx="304" cy="42" r="4.2"/><circle cx="158" cy="154" r="4.2"/><circle cx="272" cy="174" r="4.2"/><circle cx="344" cy="110" r="4.2"/>' +
  '<rect x="206" y="88" width="36" height="36" rx="5"/>' +
  '<path d="M206 96h-13M206 106h-13M206 116h-13M242 96h13M242 106h13M242 116h13"/>' +
  '</svg>';

function hasUnreadNotif() {
  if (unreadAllNotifCount() > 0) return true;
  const notices = state.data.notices || [];
  if (!notices.length) return false;
  let latest = '';
  notices.forEach(function (n) { const t = String(n.created_at || ''); if (t > latest) latest = t; });
  return latest > (state.notifSeen || '');
}

function tlItemHtml(ev) {
  const d = parseDate(ev.starts_on);
  const meta = EVENT_META[ev.category] || EVENT_META['행사'];
  const isMonth = ev.date_precision === 'month';
  const sub = ev.category + ' · ' + (isMonth ? (ev.status_note || '예정') : ddayLabel(ev.starts_on));
  return '<button class="tl-item" type="button" data-action="go-tab" data-tab="events" data-seg="progress">' +
    '<span class="tl-bar" style="background:' + meta.color + '"></span>' +
    '<span class="tl-date"><b>' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + '</b><small>' + WEEKDAYS[d.getDay()] + '요일</small></span>' +
    '<span class="tl-body"><strong>' + esc(ev.title) + '</strong><small>' + esc(sub) + '</small></span>' +
    evStatusBadge(ev.status) +
  '</button>';
}

function buzzRowHtml(p) {
  return '<button class="buzz-row" type="button" data-action="open-anon" data-id="' + esc(p.id) + '">' +
    '<span class="buzz-top"><span class="anon-tag"><span class="avatar">?</span>' + esc(anonName(p)) + '</span>' + anonCatChip(p.category) + sampleTag(p.is_sample) + '</span>' +
    '<span class="buzz-title">' + esc(p.title) + '</span>' +
    '<span class="buzz-meta">' + ICON.heart + ' ' + (Number(p.likes) || 0) + '  ·  ' + ICON.chat + ' ' + (Number(p.comment_count) || 0) + '</span>' +
  '</button>';
}

/* ============================================================
   v2.0 — 홈 배너 캐러셀 (2슬라이드 · 가로 스와이프 + 5초 자동 넘김)
   · viewHome() 이 다시 그려질 때마다 render() → initHeroCarousel() 이
     이전 setInterval 을 반드시 지우고 새로 시작해요. (타이머 누수 없음)
   · 터치/드래그/스크롤 중에는 9초간 자동 넘김을 멈추고,
     탭이 숨겨졌을 때(document.hidden) · 감속 모션(prefers-reduced-motion) 도 건너뛰어요.
============================================================ */

var HERO_INTERVAL_MS = 4500;
var heroTimer = null;
var heroScrollRaf = 0;
var heroPauseUntil = 0;
var heroVisBound = false;
var heroDrag = { x: 0, moved: false };

function heroReducedMotion() {
  try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
}

function heroSetDots(idx) {
  const dots = document.querySelectorAll('.ob-dots .ob-dot');
  for (let i = 0; i < dots.length; i++) {
    const on = i === idx;
    dots[i].classList.toggle('active', on);
    dots[i].setAttribute('aria-selected', on ? 'true' : 'false');
  }
}

function heroGoTo(idx, instant) {
  const el = document.getElementById('ob-carousel');
  if (!el) return;
  const n = el.querySelectorAll('.ob-slide').length || 1;
  const i = ((toInt(idx) % n) + n) % n;
  state.hero.idx = i;
  const left = i * el.clientWidth;
  if (instant || heroReducedMotion() || typeof el.scrollTo !== 'function') el.scrollLeft = left;
  else { try { el.scrollTo({ left: left, behavior: 'smooth' }); } catch (e) { el.scrollLeft = left; } }
  heroSetDots(i);
}

function heroAdvance() {
  try {
    if (document.hidden) return;
    if (Date.now() < heroPauseUntil) return;
    const el = document.getElementById('ob-carousel');
    if (!el) return;
    const n = el.querySelectorAll('.ob-slide').length;
    if (n < 2) return;
    heroGoTo((Number(state.hero.idx) || 0) + 1);
  } catch (e) { /* ignore */ }
}

function initHeroCarousel() {
  /* 1) 이전 타이머는 언제나 먼저 정리 (재렌더·다른 탭 이동 시 누수 방지) */
  if (heroTimer) { clearInterval(heroTimer); heroTimer = null; }
  const el = document.getElementById('ob-carousel');
  if (!el) return;
  const n = el.querySelectorAll('.ob-slide').length || 1;
  const idx0 = Math.min(Math.max(0, toInt(state.hero && state.hero.idx)), n - 1);
  state.hero.idx = idx0;
  heroSetDots(idx0);
  /* 2) 재렌더로 scrollLeft 가 0 으로 돌아가므로 현재 슬라이드 위치 복원 */
  try { el.scrollLeft = idx0 * el.clientWidth; } catch (e) { /* ignore */ }

  if (el.dataset.heroBound !== '1') {
    el.dataset.heroBound = '1';
    el.addEventListener('scroll', function () {
      if (heroScrollRaf) cancelAnimationFrame(heroScrollRaf);
      heroScrollRaf = requestAnimationFrame(function () {
        const w = el.clientWidth || 1;
        const nn = el.querySelectorAll('.ob-slide').length || 1;
        const clamped = Math.min(Math.max(0, Math.round(el.scrollLeft / w)), nn - 1);
        if (clamped !== state.hero.idx) {
          state.hero.idx = clamped;
          heroSetDots(clamped);
        }
      });
    }, { passive: true });

    const pause = function () { heroPauseUntil = Date.now() + 5000; };
    el.addEventListener('pointerdown', function (e) {
      pause();
      heroDrag.x = e.clientX || 0;
      heroDrag.moved = false;
    }, { passive: true });
    el.addEventListener('pointermove', function (e) {
      if (Math.abs((e.clientX || 0) - heroDrag.x) > 8) heroDrag.moved = true;
    }, { passive: true });
    el.addEventListener('touchstart', function (e) {
      pause();
      heroDrag.x = (e.touches && e.touches[0]) ? e.touches[0].clientX : 0;
      heroDrag.moved = false;
    }, { passive: true });
    el.addEventListener('touchmove', function (e) {
      pause();
      const cx = (e.touches && e.touches[0]) ? e.touches[0].clientX : 0;
      if (Math.abs(cx - heroDrag.x) > 8) heroDrag.moved = true;
    }, { passive: true });
    el.addEventListener('wheel', pause, { passive: true });
    /* 스와이프 직후의 클릭이 슬라이드 1 의 '히드라 행사판 이동' 을 잘못 실행하지 않도록 */
    el.addEventListener('click', function (e) {
      if (heroDrag.moved) {
        e.stopPropagation();
        e.preventDefault();
        heroDrag.moved = false;
      }
    }, true);
  }

  if (!heroVisBound) {
    heroVisBound = true;
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) heroPauseUntil = Date.now() + 2500;
    });
  }

  if (n > 1) heroTimer = setInterval(heroAdvance, HERO_INTERVAL_MS);
}

/* ---------- '개강총회 안내글 바로가기 ›' — 히드라 행사판으로 이동 후 개강총회 안내(공지/행사) 열기 ---------- */

function openEventInfoSheet(ev) {
  const tasks = (state.data.tasks || []).filter(function (t) { return t.event_id === ev.id; });
  const dateTxt = ev.starts_on ? fmtDateKR(ev.starts_on, true) : (ev.date_label || '일정 미정');
  openSheet({
    eyebrow: '27-1 EVENT',
    title: '개강총회 안내',
    bodyHtml: '' +
      '<div class="detail">' +
        '<div class="post-tags">' +
          '<span class="dday dday-open">' + esc(ddayLabel(ev.starts_on || todayStr())) + '</span>' +
          '<span class="chip-ghost">' + esc(ev.category || '행사') + '</span>' +
          '<span class="chip-ghost">' + esc(ev.status || '예정') + '</span>' +
        '</div>' +
        '<h3 class="detail-title">' + esc(ev.title) + '</h3>' +
        '<p class="detail-host">' + esc(dateTxt) + (ev.status_note ? ' · ' + esc(ev.status_note) : '') + '</p>' +
        (ev.description ? '<div class="detail-block"><p class="detail-desc">' + esc(ev.description) + '</p></div>' : '') +
        (tasks.length
          ? '<div class="detail-block"><h4>준비 체크리스트</h4><div class="adm-task-list">' + tasks.map(function (t) {
              return '<div class="adm-task' + (t.done ? ' done' : '') + '"><span class="task-title">' + esc(t.title) + '</span></div>';
            }).join('') + '</div></div>'
          : '') +
        '<div class="detail-actions">' +
          '<button class="btn btn-primary" type="button" data-action="go-tab" data-tab="events" data-seg="progress">히드라 행사판에서 보기</button>' +
          '<button class="btn btn-ghost" type="button" data-action="close-sheet">닫기</button>' +
        '</div>' +
      '</div>',
  });
}

function openGaechongGuide() {
  const events = state.data.events || [];
  const ev = events.filter(function (e) {
    return e.starts_on && String(e.title || '').indexOf('개강총회') >= 0;
  }).sort(function (a, b) { return String(a.starts_on).localeCompare(String(b.starts_on)); })[0] || null;
  const notices = state.data.notices || [];
  let notice = ev ? notices.filter(function (n) { return n.event_id === ev.id; })[0] : null;
  if (!notice) {
    notice = notices.filter(function (n) { return String(n.title || '').indexOf('개강총회') >= 0; })[0] || null;
  }
  if (notice) {
    state.tab = 'events';
    state.subview = null;
    state.events.seg = 'notices';
    try { history.replaceState(null, '', '#events'); } catch (e) { /* ignore */ }
    render();
    window.scrollTo(0, 0);
    openNoticeSheet(notice.id);
    return;
  }
  if (ev) {
    state.tab = 'events';
    state.subview = null;
    state.events.seg = 'progress';
    try { history.replaceState(null, '', '#events'); } catch (e) { /* ignore */ }
    render();
    window.scrollTo(0, 0);
    openEventInfoSheet(ev);
    return;
  }
  switchTab('events', { seg: 'calendar' });
  toast('개강총회 안내글을 찾지 못했어요. 히드라 행사판에서 일정을 확인해 주세요.');
}

function viewHome() {
  const posts = state.data.posts || [];
  const openPosts = posts.filter(function (p) { return postStatus(p).key !== 'closed'; });
  const featured = posts.filter(function (p) { return postStatus(p).key !== 'closed'; })
    .slice().sort(function (a, b) { return String(a.deadline).localeCompare(String(b.deadline)); }).slice(0, 3);
  const notices = sortedNotices().slice(0, 3);
  const upcoming = upcomingEvents(3);
  const anon = (state.data.anonPosts || []).filter(function (p) { return state.hiddenAnon.indexOf(p.id) < 0; })
    .slice().sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); }).slice(0, 2);

  const gaechong = (state.data.events || []).filter(function (e) {
    return e.starts_on && String(e.title || '').indexOf('개강총회') >= 0;
  })[0] || null;
  const gaechongLabel = gaechong ? ddayLabel(gaechong.starts_on) : '—';

  const topBar = '' +
    '<header class="top-bar">' +
      '<div class="top-brand">' +
        '<img class="top-logo top-logo-blue" src="./assets/logo-blue.png" alt="HIDRA 공식 로고" width="40" height="40">' +
        '<img class="top-logo top-logo-white" src="./assets/logo-white.png" alt="HIDRA 공식 로고" width="40" height="40">' +
        '<div class="top-title">HIDRA<span class="top-tag">27-1</span></div>' +
      '</div>' +
      '<div class="top-actions">' +
        '<button class="bell-btn" type="button" data-action="open-notifs" aria-label="알림">' + ICON.bell + (hasUnreadNotif() ? '<i class="bell-dot"></i>' : '') + '</button>' +
        '<button class="acct-btn' + (state.member ? ' on' : '') + '" type="button" data-action="' + (state.member ? 'open-account' : 'open-auth') + '" aria-label="' + (state.member ? '내 계정' : '로그인') + '">' + ICON.user + '<span>' + (state.member ? '내 계정' : '로그인') + '</span>' + (state.member ? '<i class="login-dot"></i>' : '') + '</button>' +
      '</div>' +
    '</header>';

  const stampLen = (state.profile && state.profile.stamps) ? state.profile.stamps.length : 0;
  const userName = (state.member && state.memberObj && state.memberObj.name) ? state.memberObj.name : '학회원';

  const greeting = '' +
    '<section class="ob-greet">' +
      '<p class="ob-hi">안녕하세요, <b>' + esc(userName) + '</b>님</p>' +
      '<h1 class="ob-slogan">사람이 좋다, <span>HIDRA</span>가 좋다</h1>' +
    '</section>';

  /* v2.0 — 홈 흰 카드: 왼쪽 '{YY}학번 {이름}님 ›' → 프로필 · 오른쪽 '30th HIDRA' → 소개 페이지 · 하단 바 → 바로 아래 학회원증·스탬프 열기 */
  const yrTag = formatYearTag((state.memberObj && state.memberObj.student_id) || state.profile.student_id);
  const tierName = state.member ? ((yrTag ? yrTag + ' ' : '') + userName + '님') : '로그인 후 이용 가능';
  const drawerHtml = state.member
    ? '<div class="ob-card-drawer' + (state.homeCardOpen ? ' is-open' : '') + '" id="home-card-drawer" aria-hidden="' + (state.homeCardOpen ? 'false' : 'true') + '">' +
        '<div class="ob-card-drawer-inner">' +
          '<div class="ob-card-drawer-pad">' +
            buildMemberCardFacesHtml() +
            '<div class="card-tools" style="margin-top:12px">' +
              '<button class="btn btn-gold" type="button" data-action="flip-card">' + (state.profile.flipped ? '앞면 보기' : '카드 뒤집기 (스탬프)') + '</button>' +
              '<button class="btn btn-primary" type="button" data-action="open-stamp-add">' + ICON.camera + '<span>스탬프 적립</span></button>' +
            '</div>' +
            '<p class="hint center" style="margin:8px 0 0">' + esc(cardProgressText()) + ' · 임원진이 스티커를 적립해요 · 카드 눌러 뒤집기</p>' +
          '</div>' +
        '</div>' +
      '</div>'
    : '';
  const memberCard = state.member
    ? '<section class="ob-mcard">' +
        '<div class="ob-mcard-top">' +
          '<button class="ob-tier" type="button" data-action="go-tab" data-tab="profile" aria-label="내 프로필 열기">' +
            '<i class="ob-dot"></i><span>' + esc(tierName) + '</span><b>›</b>' +
          '</button>' +
          '<button class="ob-qr" type="button" data-action="open-intro" aria-label="30th HIDRA 히드라 소개 페이지">' + ICON.card + '<span>30th HIDRA</span></button>' +
        '</div>' +
        '<p class="ob-mcard-msg"><span class="ob-dplus">' + esc(memberDplusLabel()) + '</span><span class="ob-next-ev">' + esc(nextEventSummary()) + '</span></p>' +
        '<div class="ob-mcard-stats">' +
          '<button class="ob-stat" type="button" data-action="go-tab" data-tab="recruit"><span>모집</span><b>' + openPosts.length + '</b></button>' +
          '<button class="ob-stat" type="button" data-action="toggle-home-card"><span>스탬프</span><b>' + stampLen + '/10</b></button>' +
          '<button class="ob-stat" type="button" data-action="go-tab" data-tab="events"><span>과방</span><b>B107</b></button>' +
        '</div>' +
        '<button class="ob-freq-bar' + (state.homeCardOpen ? ' is-open' : '') + '" id="home-card-toggle" type="button" data-action="toggle-home-card" aria-expanded="' + (state.homeCardOpen ? 'true' : 'false') + '">' +
          '<span id="home-card-toggle-label">' + (state.homeCardOpen ? '학회원증 · 스탬프 닫기' : '스탬프 · 학회원증 보기') + '</span>' +
          '<span class="ob-chev" aria-hidden="true">⌄</span>' +
        '</button>' +
        drawerHtml +
      '</section>'
    : '<section class="ob-mcard">' +
        '<div class="ob-mcard-top">' +
          '<button class="ob-tier" type="button" data-action="open-auth">' +
            '<i class="ob-dot"></i><span>로그인 후 이용 가능</span><b>›</b>' +
          '</button>' +
          '<button class="ob-qr" type="button" data-action="open-intro" aria-label="30th HIDRA 히드라 소개 페이지">' + ICON.card + '<span>30th HIDRA</span></button>' +
        '</div>' +
        '<p class="ob-mcard-msg"><b>로그인 후 더 많은</b> 활동과 게시판을 이용할 수 있어요.</p>' +
        '<div class="ob-mcard-stats">' +
          '<button class="ob-stat" type="button" data-action="go-tab" data-tab="recruit"><span>모집</span><b>' + openPosts.length + '</b></button>' +
          '<button class="ob-stat" type="button" data-action="go-tab" data-tab="events" data-seg="calendar"><span>개총</span><b>' + esc(gaechongLabel) + '</b></button>' +
          '<button class="ob-stat" type="button" data-action="go-tab" data-tab="events"><span>과방</span><b>B107</b></button>' +
        '</div>' +
        '<button class="ob-freq-bar" type="button" data-action="open-auth">' +
          '<span>로그인하고 스탬프 · 학회원증 보기 <b>›</b></span>' +
          ICON.lock +
        '</button>' +
      '</section>';

  /* v2.0 — 홈 배너 캐러셀: Slide 1 = 30th HIDRA OPENING (그대로) · Slide 2 = 개강총회 배너(artwork) + 안내글 바로가기 */
  const heroIdx = (state.hero && Number(state.hero.idx) === 1) ? 1 : 0;
  const hero = '' +
    '<section class="ob-banner-wrap">' +
      '<div class="ob-carousel" id="ob-carousel" role="region" aria-roledescription="carousel" aria-label="HIDRA 소식 배너 (좌우로 밀어 넘기기)">' +
        '<div class="ob-slide ob-banner" data-action="go-tab" data-tab="events" data-seg="calendar" role="button" tabindex="0" aria-label="2027-1 개강총회 및 연간 일정 보기">' +
          '<img class="ob-banner-emblem" src="./assets/logo-white.png" alt="" aria-hidden="true">' +
          '<span class="ob-new-badge">27-1</span>' +
          '<p class="ob-banner-title">30th<br>HIDRA<br>OPENING</p>' +
          '<p class="ob-banner-sub">개강총회 3/9(화)<br>새내기 환영회 2/25 조정중</p>' +
        '</div>' +
        '<div class="ob-slide ob-banner-meeting" role="group" aria-label="27-1 개강총회 안내 배너">' +
          '<img class="ob-meeting-art" src="./assets/banner-opening-meeting.png" alt="27-1 개강총회 · 3월 9일 (화) · 30th OPENING" decoding="async">' +
          '<div class="ob-meeting-scrim" aria-hidden="true"></div>' +
          '<button class="ob-meeting-cta" type="button" data-action="open-gaechong">개강총회 안내글 바로가기 <span aria-hidden="true">›</span></button>' +
        '</div>' +
      '</div>' +
      '<div class="ob-dots" role="tablist" aria-label="배너 페이지 선택">' +
        '<button class="ob-dot' + (heroIdx === 0 ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (heroIdx === 0) + '" aria-label="1번 배너 · 30th HIDRA OPENING" data-action="hero-dot" data-idx="0"></button>' +
        '<button class="ob-dot' + (heroIdx === 1 ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (heroIdx === 1) + '" aria-label="2번 배너 · 개강총회 안내" data-action="hero-dot" data-idx="1"></button>' +
      '</div>' +
    '</section>';

  /* v2.3.4 — 홈 배너 바로 아래: 대회·대외활동 자동 피드 큰 바로가기 카드 (건수는 opportunities.json 실제 값) */
  const oppCta = '<div class="opp-cta-wrap" id="opp-cta-body">' + oppCtaInnerHtml() + '</div>';

  /* v2.3.5 — 홈 첫 화면 3중 중복 정리: 하단 5탭(조원·행사)과 겹치는 TEAM UP/CALENDAR 타일과 배너 위 흰 알약 제거
     → 하단 탭에 없는 기능만 2칸으로: 소모임(스꺼러·공부방·독서·번개) + CONTACT(임원진 문의)
     → 에리카 라운지의 오늘의 에리카 학식 풀카드는 그대로 유지 (중복 0건) */
  const quick = '' +
    '<section class="ob-grid-2" aria-label="알짜 기능 바로가기">' +
      '<button class="ob-tile" type="button" data-action="open-club" data-club="스꺼러">' +
        '<span class="ob-tile-en">소모임</span><span class="ob-tile-ko ob-tile-ko-long">스꺼러 · 공부방 · 독서 · 번개</span>' +
        '<span class="ob-tile-ic blue">' + ICON.video + '</span>' +
      '</button>' +
      '<button class="ob-tile" type="button" data-action="open-exec-chat">' +
        '<span class="ob-tile-en">CONTACT</span><span class="ob-tile-ko">임원진 문의</span>' +
        '<span class="ob-tile-ic gold">' + ICON.mail + '</span>' +
      '</button>' +
    '</section>';

  const noticeCard = '' +
    '<section class="section">' +
      '<div class="section-head"><h2>공지사항</h2>' +
        '<button class="link-btn" type="button" data-action="go-tab" data-tab="events" data-seg="notices">전체 보기 →</button></div>' +
      (notices.length
        ? '<div class="stack">' + notices.map(noticeRowHtml).join('') + '</div>'
        : '<div class="empty-mini"><strong>등록된 공지가 없어요.</strong>로그인 후 첫 공지를 올려 보세요.</div>') +
    '</section>';

  const recruitSpot = '' +
    '<section class="section">' +
      '<div class="section-head"><h2>모집 중인 대회·공모전</h2>' +
        '<button class="link-btn" type="button" data-action="go-tab" data-tab="recruit">전체 보기 →</button></div>' +
      (featured.length
        ? '<div class="h-scroll">' + featured.map(postCardHtml).join('') + '</div>'
        : '<div class="empty-mini"><strong>모집 중인 팀이 없어요.</strong>첫 조원 모집 글을 올려 보세요.</div>') +
    '</section>';

  const upcomingSec = '' +
    '<section class="section">' +
      '<div class="section-head"><h2>다가오는 27-1 일정</h2>' +
        '<button class="link-btn" type="button" data-action="go-tab" data-tab="events" data-seg="calendar">전체 일정 · 달력 보기 →</button></div>' +
      (upcoming.length
        ? '<div class="tl-list">' + upcoming.map(tlItemHtml).join('') + '</div>'
        : '<div class="empty-mini"><strong>다가오는 일정이 없어요.</strong>히드라 행사판에서 전체 일정을 확인해 보세요.</div>') +
    '</section>';

  const buzzSec = state.member
    ? '<section class="section">' +
        '<div class="section-head"><h2>게시판 <span class="head-lock-inline">학회원 전용</span></h2>' +
          '<button class="link-btn" type="button" data-action="go-tab" data-tab="anon">더 보기 →</button></div>' +
        (anon.length
          ? '<div class="stack">' + anon.map(buzzRowHtml).join('') + '</div>'
          : '<div class="empty-mini"><strong>아직 익명 글이 없어요.</strong>첫 이야기를 남겨 보세요.</div>') +
      '</section>'
    : '<section class="section">' +
        '<div class="section-head"><h2>게시판 <span class="head-lock-inline">학회원 전용</span></h2>' +
          '<button class="link-btn" type="button" data-action="go-tab" data-tab="anon">열기 →</button></div>' +
        '<div class="anon-home-lock">' +
          '<span class="anon-home-lock-ic">' + ICON.lock + '</span>' +
          '<div class="anon-home-lock-copy"><strong>학회원만 볼 수 있는 공간이에요</strong><span>익명 글은 작성자 정보를 표시하지 않아 임원진도 누구인지 알 수 없어요.</span></div>' +
          '<button class="btn btn-primary btn-sm" type="button" data-action="open-auth">로그인</button>' +
        '</div>' +
      '</section>';

  const introLink = '<button class="cal-all" type="button" data-action="open-intro">히드라 소개 · 임원진 · 스터디 보기 →</button>';

  /* v2.3.3 — 에리카 라운지: 오늘의 에리카 학식 (비로그인 공개) · v2.3.4 대회·대외활동 미리보기는 배너 아래 큰 카드(oppCta)로 이동 */
  const loungeSec = loungeSectionHtml();

  return topBar + greeting + memberCard + hero + oppCta + quick + loungeSec + noticeCard + recruitSpot + upcomingSec + buzzSec + introLink;
}

/* ============================================================
   10. 뷰 — 조원 찾기
============================================================ */

function updateNotifBadges() {
  const el = document.getElementById('recruit-tab-badge');
  /* v2.3.3 — 조원 탭 빨간 배지에는 모집·지원 알림만 (채팅 알림은 채팅 탭 배지로) */
  const unread = unreadRecruitNotifCount();
  if (!el) return;
  if (unread > 0) { el.textContent = unread > 99 ? '99+' : String(unread); el.hidden = false; }
  else el.hidden = true;
}


/* ============================================================
   10-b. 알림 분리 (v2.3.3) — 채팅 알림 ↔ 모집·지원 알림
   - 실제 DB notifications.kind: 'application' | 'reset' | 'system' | 'chat'
   - 채팅 알림(kind==='chat', 제목 '새 1:1 채팅 메시지' / 'HIDRA 임원진 새 메시지')은
     조원 탭 배지·내 모집·지원 관리 알림 목록에서 제외하고 채팅 탭/채팅방으로 보낸다.
============================================================ */
function notifIsChat(n) {
  if (!n) return false;
  if (n.kind === 'chat' || n.type === 'chat') return true;
  if (n.chat_room_id || n.related_room_id || n.room_id) return true;
  const t = String(n.title || '');
  return /새 1:1 채팅|임원진 새 메시지|채팅 메시지/.test(t);
}
function notifIsDeadline(n) {
  return !!(n && n.kind === 'deadline');
}
function allNotifItems() {
  return (state.notifications && Array.isArray(state.notifications.items)) ? state.notifications.items : [];
}
function recruitNotifItems() {
  /* v2.3.13 — 시험·과제 알림(kind 'deadline')은 조원 찾기 알림이 아니라 상단 🔔 내 알림에서 */
  return allNotifItems().filter(function (n) { return !notifIsChat(n) && !notifIsDeadline(n); });
}
function chatNotifItems() {
  return allNotifItems().filter(notifIsChat);
}
function unreadRecruitNotifCount() {
  if (!state.member) return 0;
  return recruitNotifItems().filter(function (n) { return !n.is_read; }).length;
}
function unreadAllNotifCount() {
  if (!state.member) return 0;
  return allNotifItems().filter(function (n) { return !n.is_read; }).length;
}
function findNotifById(id) {
  const items = allNotifItems();
  for (let i = 0; i < items.length; i++) if (String(items[i].id) === String(id)) return items[i];
  return null;
}
/* 채팅 알림 1건 → 어느 채팅방인지 추정 (알림에는 room_id가 없어 방 목록의 마지막 메시지·상대 이름으로 찾음) */
function chatRoomForNotification(n) {
  const rooms = ((state.chat && state.chat.rooms) || []).slice();
  if (!rooms.length || !n) return null;
  const body = String(n.body || '');
  const sep = body.indexOf(' · ');
  const sender = sep >= 0 ? body.slice(0, sep).trim() : '';
  const text = sep >= 0 ? body.slice(sep + 3).trim() : body.trim();
  const isDeskNotif = /임원진 새 메시지/.test(String(n.title || ''));
  let best = null, bestScore = 0;
  rooms.forEach(function (r) {
    if (!r || !r.id) return;
    let score = 0;
    const isDesk = r.kind === 'exec_inquiry';
    if (isDeskNotif && isDesk) score += 3;
    if (!isDeskNotif && isDesk) return;
    if (isDeskNotif && !isDesk) return;
    if (!isDesk && r.kind !== 'dm' && r.kind !== 'post' && r.kind !== 'event_board') return; /* HOUSE·그룹은 알림을 만들지 않음 */
    const lt = String(r.last_message_text || '').trim();
    if (lt && text && (lt === text || lt.indexOf(text) === 0 || text.indexOf(lt) === 0)) score += 6;
    else if (lt && text && text.slice(0, Math.min(10, text.length)) === lt.slice(0, Math.min(10, lt.length))) score += 3;
    const title = String(chatRoomTitle(r) || '');
    const peer = String(r.peer_label || '');
    if (sender && (title === sender || (peer && (peer.indexOf(sender) >= 0 || sender.indexOf(peer) >= 0)) || (title && sender.indexOf(title) >= 0))) score += 3;
    if (score > bestScore || (score === bestScore && score > 0 && String(r.last_message_at || '') > String(best && best.last_message_at || ''))) {
      best = r; bestScore = score;
    }
  });
  if (best && bestScore >= 3) return best;
  /* 점수가 같거나 약하면 가장 최근에 메시지가 온 비-하우스 방 하나 (확실하지 않으면 null) */
  return null;
}
function markNotifReadLocally(id) {
  const items = allNotifItems();
  let changed = false;
  items.forEach(function (n) { if (String(n.id) === String(id) && !n.is_read) { n.is_read = true; changed = true; } });
  if (changed && state.notifications) {
    const left = items.filter(function (n) { return !n.is_read; }).length;
    state.notifications.unread = left;
  }
  return changed;
}
async function openChatFromNotification(n) {
  if (!n) { toast('알림을 찾을 수 없어요.'); return; }
  const room = chatRoomForNotification(n);
  /* 알림 읽음 처리 (서버 + 로컬) */
  try { await state.store.markNotificationsRead(n.id); } catch (e) { /* 오프라인이어도 화면은 진행 */ }
  markNotifReadLocally(n.id);
  updateNotifBadges();
  updateChatBadgesDom();
  closeSheet();
  if (!state.member) {
    requireMember('채팅을 열려면 로그인이 필요해요.', { type: 'chat-list' });
    return;
  }
  if (room && room.id) {
    await openChatRoom(room.id);
  } else {
    switchTab('chat');
    toast('채팅 목록에서 새 메시지를 확인해 주세요.');
  }
  loadMyStuff().then(function () { updateNotifBadges(); updateChatBadgesDom(); }).catch(function () {});
}

/* v2.0 — 알림 본문에서 연락처만 뽑기 ('… · 연락처: xxx') */
function notifContact(body) {
  const s = String(body || '');
  const i = s.indexOf('연락처:');
  return i >= 0 ? s.slice(i + 4).trim() : s.trim();
}

function notifRowHtml(n) {
  const unread = !n.is_read;
  const isChat = notifIsChat(n);
  const isDl = notifIsDeadline(n);
  const kindTxt = n.kind === 'application' ? '지원' : (n.kind === 'reset' ? '비밀번호' : (isDl ? '시험·과제' : (isChat ? '채팅' : '알림')));
  const contact = notifContact(n.body);
  return '<article class="notif-row' + (unread ? ' is-unread' : '') + '">' +
    '<div class="notif-top">' +
      '<span class="notif-kind">' + esc(kindTxt) + '</span>' +
      (unread ? '<span class="notif-new">NEW</span>' : '') +
      '<span class="mini-date">' + esc(timeAgo(n.created_at)) + '</span>' +
    '</div>' +
    '<strong class="notif-title">' + esc(n.title) + '</strong>' +
    '<p class="notif-body">' + esc(n.body) + '</p>' +
    '<div class="notif-actions">' +
      (isChat
        ? '<button class="btn btn-primary btn-sm" type="button" data-action="open-chat-notif" data-id="' + esc(n.id) + '">채팅 열기</button>'
        : (isDl
          ? '<button class="btn btn-primary btn-sm" type="button" data-action="go-tab" data-tab="deadlines">시험·과제 알림판 보기</button>'
          : '<button class="btn btn-primary btn-sm" type="button" data-action="copy-notif-text" data-text="' + esc(contact) + '">연락처 복사</button>')) +
      (n.related_post_id ? '<button class="btn btn-ghost btn-sm" type="button" data-action="open-detail" data-id="' + esc(n.related_post_id) + '">모집글 보기</button>' : '') +
      (unread ? '<button class="btn btn-ghost btn-sm" type="button" data-action="mark-notif-read" data-id="' + esc(n.id) + '">읽음</button>' : '') +
    '</div>' +
  '</article>';
}
/* v2.3.13 — 알림받기 켠 시험·과제 임박 카드 (D-day ~ D-3) */
function dlReminderCardHtml(it) {
  const b = dlBadge(it);
  const meta = dlKindMeta(it.kind);
  return '<button class="dl-rem-card' + (b.cls === 'today' ? ' is-today' : (b.cls === 'urgent' ? ' is-urgent' : '')) + '" type="button" data-action="go-tab" data-tab="deadlines">' +
    '<span class="dl-dday ' + b.cls + '">' + esc(b.label) + '</span>' +
    '<span class="dl-rem-main"><strong>' + esc(it.course_name) + '</strong>' + (it.course_code ? ' <small>' + esc(it.course_code) + '</small>' : '') +
      '<span class="dl-rem-title">' + esc(meta.label) + ' · ' + esc(it.title) + '</span>' +
      '<span class="dl-rem-when">' + esc(dlShortWhen(it.due_at)) + ' · ' + esc(it.professor) + '</span></span>' +
    '<span class="dl-rem-go" aria-hidden="true">›</span>' +
  '</button>';
}
function dlRemindersHtml() {
  const rem = state.dl.reminders || [];
  if (!state.member) return '';
  if (!rem.length) return '';
  return '<div class="section-head" style="margin-top:4px"><h2>⏰ 알림 받는 시험·과제</h2><span class="section-meta">D-3 ~ D-day ' + rem.length + '개</span></div>' +
    '<div class="dl-rem-list">' + rem.map(dlReminderCardHtml).join('') + '</div>';
}

function notificationsPanelHtml() {
  /* v2.3.3 — 채팅 알림은 여기(조원 찾기)에 섞지 않는다. 모집·지원 알림만. */
  const items = recruitNotifItems();
  const unread = items.filter(function (n) { return !n.is_read; }).length;
  if (!items.length) return '';
  const chatUnread = chatNotifItems().filter(function (n) { return !n.is_read; }).length;
  return '<section class="section notif-panel" style="margin-top:4px">' +
    '<div class="section-head"><h2>알림</h2><span class="section-meta">안 읽음 ' + unread + '개</span>' +
      (unread ? '<button class="link-btn" type="button" data-action="mark-all-read">모두 읽음</button>' : '') + '</div>' +
    '<div class="stack">' + items.slice(0, 8).map(notifRowHtml).join('') + '</div>' +
    (chatUnread ? '<button class="notif-chat-hint" type="button" data-action="go-tab" data-tab="chat">💬 새 채팅 메시지 ' + chatUnread + '개는 채팅 탭에서 확인하세요 →</button>' : '') +
  '</section>';
}

/* v2.3.3 — 열려 있는 알림 시트를 그대로 다시 그린다 (조원 알림 시트 ↔ 상단 종 알림 패널 구분) */
let notifSheetMode = '';
function reopenNotifSheet() {
  if (notifSheetMode === 'recruit') openNotificationsSheet(); else openNotifsSheet();
}
function openNotificationsSheet() {
  notifSheetMode = 'recruit';
  /* v2.3.3 — 조원 찾기 알림 시트: 모집·지원 알림만 (채팅 알림은 상단 종/채팅 탭으로) */
  const items = recruitNotifItems();
  const unread = items.filter(function (n) { return !n.is_read; }).length;
  openSheet({
    eyebrow: 'TEAM NOTIFICATIONS',
    title: '모집·지원 알림',
    bodyHtml: '' +
      '<div class="notif-sheet">' +
        '<div class="notif-sheet-head"><span>안 읽음 <b>' + unread + '</b>개</span>' +
          (unread ? '<button class="btn btn-soft btn-sm" type="button" data-action="mark-all-read">모두 읽음</button>' : '') +
        '</div>' +
        (items.length
          ? '<div class="stack">' + items.map(notifRowHtml).join('') + '</div>'
          : '<div class="empty-mini"><strong>아직 모집·지원 알림이 없어요.</strong>모집글에 지원이 들어오면 여기에서 바로 알려 드려요.</div>') +
        '<p class="form-hint" style="margin-top:10px">💬 새 채팅 메시지는 <b>채팅</b> 탭과 상단 <b>🔔 알림</b> 패널에서 확인할 수 있어요.</p>' +
      '</div>',
  });
}

async function copyTextValue(value, okMsg) {
  const text = String(value || '');
  if (!text) { toast('복사할 내용이 없어요.', 'error'); return; }
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      toast(okMsg || '복사했어요.', 'success');
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      toast(okMsg || '복사했어요.', 'success');
    }
  } catch (e) {
    toast('복사하지 못했어요. 길게 눌러 직접 복사해 주세요: ' + text, 'error');
  }
}

function viewRecruit() {
  const openCount = state.data.posts.filter(function (p) { return postStatus(p).key !== 'closed'; }).length;
  const sub = state.recruit.sub;
  const actCount = state.member ? (state.myPosts.length + state.myApplications.length) : 0;

  const notifN = unreadRecruitNotifCount();
  const head = '' +
    '<header class="page-head">' +
      '<div><p class="eyebrow">TEAM BUILDING</p><h1>조원 찾기</h1></div>' +
      '<div class="head-actions">' +
        (state.member ? '<button class="bell-btn' + (notifN ? ' has-unread' : '') + '" type="button" data-action="open-notifications" aria-label="지원 알림 ' + notifN + '개">' + ICON.bell + (notifN ? '<i class="bell-dot">' + notifN + '</i>' : '') + '</button>' : '') +
        '<span class="head-chip">' + openCount + '팀 모집 중</span>' +
      '</div>' +
    '</header>';

  const seg = '' +
    '<div class="seg seg-2" role="tablist" aria-label="조원 찾기 하위 메뉴">' +
      '<button class="seg-btn' + (sub === 'board' ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (sub === 'board') + '" data-action="recruit-sub" data-sub="board">모집 게시판</button>' +
      '<button class="seg-btn' + (sub === 'activity' ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (sub === 'activity') + '" data-action="recruit-sub" data-sub="activity">내 모집·지원 관리' + (notifN ? '<i class="badge badge-danger">' + notifN + '</i>' : (actCount ? '<i class="badge">' + actCount + '</i>' : '')) + '</button>' +
    '</div>';

  /* v2.3.3 — 대회·대외활동 자동 피드로 가는 상단 배너 버튼 */
  const oppBanner = '<button class="opp-banner" type="button" data-action="open-opportunities">' +
    '<span class="opp-banner-ic" aria-hidden="true">🏆</span>' +
    '<span class="opp-banner-txt"><strong>대회·대외활동 찾아보기</strong><small>전자·반도체 추천 공고 · 매일 06:30 자동 업데이트</small></span>' +
    '<span class="opp-banner-go" aria-hidden="true">›</span></button>';

  return head + oppBanner + seg + (sub === 'board' ? recruitBoardHtml() : recruitActivityHtml());
}

function recruitBoardHtml() {
  const r = state.recruit;
  const chips = ['전체'].concat(CATEGORIES).map(function (c) {
    return '<button class="chip' + (r.category === c ? ' active' : '') + '" type="button" data-action="chip-cat" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
  }).join('');

  return '' +
    '<div class="search-wrap">' +
      '<span class="search-ic">' + ICON.search + '</span>' +
      '<input id="recruit-search" class="search-input" type="search" placeholder="대회·공모전·역할 검색" value="' + esc(r.q) + '" autocomplete="off" aria-label="모집글 검색">' +
    '</div>' +
    '<div class="chip-scroll chips-wrap" id="recruit-chips">' + chips + '</div>' +
    '<div class="list-controls">' +
      '<label class="switch-inline"><input type="checkbox" id="recruit-open-only"' + (r.onlyOpen ? ' checked' : '') + '><span class="switch-ui" aria-hidden="true"></span><span>모집중만</span></label>' +
      '<select id="recruit-sort" class="sort-select" aria-label="정렬">' +
        '<option value="deadline"' + (r.sort === 'deadline' ? ' selected' : '') + '>마감임박순</option>' +
        '<option value="latest"' + (r.sort === 'latest' ? ' selected' : '') + '>최신순</option>' +
      '</select>' +
    '</div>' +
    '<div id="recruit-list" class="stack">' + recruitListHtml() + '</div>' +
    '<button class="fab" type="button" data-action="open-post-form">' + ICON.plus + '<span>모집글</span></button>';
}

function recruitListHtml() {
  const list = filteredPosts();
  if (!list.length) {
    return '<div class="empty"><strong>조건에 맞는 모집글이 없어요</strong>' +
      '<p>검색어나 필터를 바꿔 보거나, 첫 모집글을 올려 보세요.</p>' +
      '<button class="btn btn-primary btn-sm" type="button" data-action="open-post-form">+ 모집글 쓰기</button></div>';
  }
  return list.map(postCardHtml).join('');
}

function recruitActivityHtml() {
  if (!state.member) {
    return '' +
      '<div class="locked-panel">' +
        '<div class="locked-icon">' + ICON.lock + '</div>' +
        '<strong>내 활동은 로그인 후 볼 수 있어요</strong>' +
        '<p>전화번호·비밀번호로 로그인하면 내가 올린 모집글의 지원자와 내 지원 현황을 확인할 수 있어요.</p>' +
        '<button class="btn btn-primary" type="button" data-action="open-auth">로그인 · 첫 비밀번호 설정</button>' +
      '</div>';
  }

  const myPostsHtml = state.myPosts.length
    ? state.myPosts.map(myPostRowHtml).join('')
    : '<div class="empty-mini"><strong>아직 올린 모집글이 없어요.</strong>팀원을 찾는다면 첫 모집글을 올려 보세요.</div>';

  const myAppsHtml = state.myApplications.length
    ? state.myApplications.map(myAppRowHtml).join('')
    : '<div class="empty-mini"><strong>아직 지원한 팀이 없어요.</strong>모집 게시판에서 마음에 드는 팀에 지원해 보세요.</div>';

  return '' +
    '<div class="activity">' +
      notificationsPanelHtml() +
      '<section class="section" style="margin-top:4px">' +
        '<div class="section-head"><h2>내가 올린 조원 모집</h2><span class="section-meta">' + state.myPosts.length + '개</span></div>' +
        '<div class="stack">' + myPostsHtml + '</div>' +
      '</section>' +
      '<section class="section">' +
        '<div class="section-head"><h2>내 지원 현황</h2><span class="section-meta">' + state.myApplications.length + '건</span></div>' +
        '<div class="stack">' + myAppsHtml + '</div>' +
      '</section>' +
    '</div>';
}

function myPostRowHtml(post) {
  const st = postStatus(post);
  return '' +
    '<article class="mini-card">' +
      '<div class="mini-top">' +
        '<div class="post-tags">' + categoryChip(post.category) + sampleTag(post.is_sample) + '<span class="dday dday-' + st.key + '">' + esc(postDdayText(post)) + '</span></div>' +
      '</div>' +
      '<h3>' + esc(post.title) + '</h3>' +
      '<p class="mini-sub">' + esc(post.host) + ' · 팀원 ' + (Number(post.team_current) || 0) + '/' + (Number(post.team_target) || 0) + '명 · ' + esc(st.label) + '</p>' +
      '<div class="mini-actions">' +
        '<button class="btn btn-soft btn-sm" type="button" data-action="open-manage" data-id="' + esc(post.id) + '">지원자 관리</button>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-action="open-detail" data-id="' + esc(post.id) + '">게시글 보기</button>' +
      '</div>' +
    '</article>';
}

function myAppRowHtml(app) {
  const post = findPost(app.post_id);
  const sm = APP_STATUS[app.status] || APP_STATUS.pending;
  return '' +
    '<article class="mini-card">' +
      '<div class="mini-top">' +
        '<span class="app-status app-' + sm.cls + '">' + esc(sm.label) + '</span>' +
        '<span class="mini-date">' + esc(fmtShortDate(app.created_at)) + '</span>' +
      '</div>' +
      '<h3>' + esc(post ? post.title : '삭제된 모집글') + '</h3>' +
      '<p class="mini-sub">지원 분야: ' + esc(app.role) + (app.notify ? ' · 결과 알림 받기' : '') + '</p>' +
      '<div class="mini-actions">' +
        (post ? '<button class="btn btn-ghost btn-sm" type="button" data-action="open-detail" data-id="' + esc(post.id) + '">게시글 보기</button>' : '') +
        (app.status === 'pending' ? '<button class="btn btn-danger-ghost btn-sm" type="button" data-action="cancel-application" data-id="' + esc(app.id) + '">지원 취소</button>' : '') +
      '</div>' +
    '</article>';
}

/* ============================================================
   11. 뷰 — 히드라 행사판
============================================================ */

function evSegBtn(key, label, cur) {
  return '<button class="seg-btn' + (cur === key ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (cur === key) + '" data-action="ev-seg" data-seg="' + key + '">' + label + '</button>';
}

/* v2.3.5 — 히드라 행사판 카테고리 필터 (실제 events.category 값 기준 · HIDRA 달력 범례 색과 동일) */
const EVENT_CAT_ORDER = ['행사', '학술', '견학', '친목', '상시'];
function eventFilterCats() {
  const have = {};
  (state.data.events || []).forEach(function (e) { if (e && e.category) have[e.category] = true; });
  const out = EVENT_CAT_ORDER.filter(function (c) { return have[c]; });
  Object.keys(have).forEach(function (c) { if (out.indexOf(c) < 0) out.push(c); });
  return ['전체'].concat(out);
}
function eventsInCat(list) {
  const cat = state.events.cat || '전체';
  if (cat === '전체') return (list || []).slice();
  return (list || []).filter(function (e) { return e && e.category === cat; });
}
function eventCatChipsHtml() {
  const cur = state.events.cat || '전체';
  return '<div class="chip-scroll ev-cat-chips" id="ev-cat-chips" role="tablist" aria-label="행사 카테고리 필터">' +
    eventFilterCats().map(function (c) {
      const on = cur === c;
      const meta = EVENT_META[c];
      if (c === '전체' || !meta) {
        return '<button class="chip ev-cat-chip' + (on ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" data-action="event-cat" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
      }
      const dot = '<i class="ev-cat-dot" style="background:' + (on ? '#FFFFFF' : meta.color) + '"></i>';
      const style = on ? (' style="background:' + meta.color + ';border-color:' + meta.color + ';color:#FFFFFF"') : '';
      return '<button class="chip ev-cat-chip is-cat' + (on ? ' active is-tinted' : '') + '" type="button" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" data-action="event-cat" data-cat="' + esc(c) + '"' + style + '>' + dot + esc(c) + '</button>';
    }).join('') +
    '</div>';
}

function viewEvents() {
  const next = nextEvent();
  const seg = state.events.seg;
  const head = '' +
    '<header class="page-head">' +
      '<div><p class="eyebrow">27-1 EVENTS</p><h1>히드라 행사판</h1></div>' +
      (next ? '<span class="head-chip">다음 행사 ' + esc(ddayLabel(next.starts_on)) + '</span>' : '') +
    '</header>';
  const segs = '' +
    '<div class="seg seg-4" role="tablist" aria-label="히드라 행사판 하위 메뉴">' +
      evSegBtn('calendar', '달력', seg) +
      evSegBtn('progress', '진행 현황', seg) +
      evSegBtn('timeline', '타임라인', seg) +
      evSegBtn('notices', '공지', seg) +
    '</div>';
  /* v2.3.5 — 진행 현황 · 달력 · 타임라인 상단에 카테고리 필터 칩 (공지 탭은 자체 분류 칩 사용) — v2.3.6 히드라 행사판 */
  const catChips = seg === 'notices' ? '' : eventCatChipsHtml();
  let body;
  if (seg === 'timeline') body = eventsTimelineHtml();
  else if (seg === 'calendar') body = calCardHtml();
  else if (seg === 'notices') body = eventsNoticesHtml();
  else body = eventProgressHtml();
  return head + segs + catChips + body;
}

function eventProgressHtml() {
  const cat = state.events.cat || '전체';
  const all = (cat === '전체' || cat === '상시') ? sortedEvents().concat(recurringEvents()) : sortedEvents();
  const list = eventsInCat(all);
  const next = (function () {
    if (cat === '전체') return nextEvent();
    const up = eventsInCat(sortedEvents()).filter(function (e) { return e.date_precision !== 'month' && daysUntil(e.starts_on) >= 0; });
    return up.length ? up[0] : null;
  })();
  let html = '';

  if (next) {
    const n = daysUntil(next.starts_on);
    const dd = n === 0 ? 'D-DAY' : 'D-' + n;
    const tasks = tasksForEvent(next.id);
    const done = tasks.filter(function (t) { return !!t.done; }).length;
    const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
    html += '<div class="next-banner">' +
      '<div class="nb-dday">' + esc(dd) + '</div>' +
      '<div class="nb-body">' +
        '<p class="nb-kicker">다음 행사 · ' + esc(fmtShortDate(next.starts_on)) + ' (' + WEEKDAYS[parseDate(next.starts_on).getDay()] + ') · ' + esc(next.status || '예정') + '</p>' +
        '<h3>' + esc(next.title) + '</h3>' +
        (next.status_note ? '<p>' + esc(next.status_note) + '</p>' : '') +

      '</div>' +
    '</div>';
  }

  html += '<p class="hint" style="margin:0 2px 10px">행사별 <b>날짜 · 시간 · 위치 · 내용</b>을 확인하고, 임원진이 참여 버튼을 열면 구글폼으로 바로 신청할 수 있어요.</p>';
  html += sportBannerHtml();

  const cards = list.map(eventCardHtml).join('');
  const empty = cat === '전체'
    ? '<div class="empty"><strong>등록된 행사가 없어요</strong><p>행사가 등록되면 여기에 표시됩니다.</p></div>'
    : '<div class="empty"><strong>' + esc(cat) + ' 카테고리 일정이 없어요</strong><p>다른 카테고리 칩을 눌러 보세요.</p><button class="btn btn-soft btn-sm" type="button" data-action="event-cat" data-cat="전체">전체 일정 보기</button></div>';
  return html + (cards || empty);
}

function eventCardHtml(ev) {
  const d = ev.starts_on ? parseDate(ev.starts_on) : null;
  const isMonth = ev.date_precision === 'month';
  const tasks = tasksForEvent(ev.id);
  const doneCnt = tasks.filter(function (t) { return !!t.done; }).length;
  const pct = tasks.length ? Math.round((doneCnt / tasks.length) * 100) : 0;

  let ddayHtml = '';
  if (d && !isMonth) {
    const n = daysUntil(ev.starts_on);
    const cls = n < 0 ? 'closed' : (n <= 7 ? 'urgent' : 'open');
    ddayHtml = '<span class="dday dday-' + cls + '">' + esc(ddayLabel(ev.starts_on)) + '</span>';
  }

  const dateEl = !d
    ? '<div class="ev-date is-month"><b>상시</b><span>' + esc(ev.status || '진행중') + '</span></div>'
    : (isMonth
      ? '<div class="ev-date is-month"><b>' + (d.getMonth() + 1) + '월</b><span>예정</span></div>'
      : '<div class="ev-date"><b>' + pad2(d.getDate()) + '</b><span>' + WEEKDAYS[d.getDay()] + '</span></div>');

  const tasksHtml = tasks.length
    ? '<div class="ev-bar"><i style="width:' + pct + '%"></i></div>' + tasks.map(taskRowHtml).join('')
    : '<p class="task-empty">아직 체크리스트가 없어요.</p>';

  const linked = (state.data.notices || []).filter(function (n) { return n.event_id === ev.id; });
  const linkedHtml = linked.length
    ? '<div class="ev-linked-wrap">' + linked.map(function (n) {
        return '<button class="ev-linked" type="button" data-action="open-notice" data-id="' + esc(n.id) + '">공지 · ' + esc(n.title) + '</button>';
      }).join('') + '</div>'
    : '';

  const rsvpOn = state.myRsvps.indexOf(ev.id) >= 0;
  const rsvpCount = state.rsvpCounts[ev.id] || 0;

  /* v2.0 — 행사 상태 변경은 임원진 어플에서만 (일반 어플은 읽기 전용) */

  return '' +
    '<article class="ev-card">' +
      '<div class="ev-top">' + dateEl +
        '<div class="ev-main">' +
          '<div class="ev-tags">' + evStatusBadge(ev.status) + eventCatChip(ev.category) +
            (ev.status_note ? '<span class="status-note">' + esc(ev.status_note) + '</span>' : '') + ddayHtml +
          '</div>' +
          '<h3>' + esc(ev.title) + '</h3>' +
        '</div>' +
      '</div>' +
      eventInfoHtml(ev) +
      linkedHtml +
      '<div class="ev-foot">' +
        eventJoinBtnHtml(ev) +
      '</div>' +
    '</article>';
}

/* v2.0 — 준비 체크리스트는 일반 어플에서 읽기 전용 (체크·추가·삭제는 임원진 어플에서) */
function taskRowHtml(t) {
  const done = !!t.done;
  return '<div class="task-row' + (done ? ' done' : '') + '">' +
    '<span class="task-check is-readonly' + (done ? ' is-done' : '') + '" aria-hidden="true">' + (done ? ICON.check : '') + '</span>' +
    '<span class="task-title">' + esc(t.title) + '</span>' +
  '</div>';
}

function eventsTimelineHtml() {
  const cat = state.events.cat || '전체';
  const recurring = eventsInCat(recurringEvents());
  const sorted = eventsInCat(sortedEvents());
  let html = '';

  recurring.forEach(function (ev) {
    html += '<div class="recurring-strip">' +
      '<span class="rec-ic">' + ICON.repeat + '</span>' +
      '<div><strong>' + esc(ev.title) + '</strong><span>' + esc(ev.date_label || '매달 상시') + ' · ' + esc(ev.status || '상시') + '</span></div>' +
    '</div>';
  });

  const groups = [];
  sorted.forEach(function (ev) {
    const ym = String(ev.starts_on).slice(0, 7);
    let g = null;
    for (let i = 0; i < groups.length; i++) { if (groups[i].ym === ym) { g = groups[i]; break; } }
    if (!g) { g = { ym: ym, items: [] }; groups.push(g); }
    g.items.push(ev);
  });

  if (!groups.length) {
    if (cat !== '전체') {
      return html + '<div class="empty"><strong>' + esc(cat) + ' 카테고리 일정이 없어요</strong><p>다른 카테고리 칩을 눌러 보세요.</p><button class="btn btn-soft btn-sm" type="button" data-action="event-cat" data-cat="전체">전체 일정 보기</button></div>';
    }
    return html + '<div class="empty"><strong>등록된 일정이 없어요</strong><p>일정이 등록되면 여기에 표시됩니다.</p></div>';
  }

  groups.forEach(function (g) {
    const y = g.ym.slice(0, 4), m = g.ym.slice(5, 7);
    html += '<section class="month-group">' +
      '<div class="month-head"><span class="m-num">' + esc(m) + '</span><span class="m-label">' + esc(y) + '년</span><span class="m-count">' + g.items.length + '개 일정</span></div>' +
      g.items.map(eventRowHtml).join('') +
    '</section>';
  });

  return html;
}

function eventRowHtml(ev) {
  const d = parseDate(ev.starts_on);
  const isMonth = ev.date_precision === 'month';
  const timeEl = isMonth
    ? '<div class="event-date is-month"><b>' + (d.getMonth() + 1) + '월</b><span>예정</span></div>'
    : '<div class="event-date"><b>' + pad2(d.getDate()) + '</b><span>' + WEEKDAYS[d.getDay()] + '</span></div>';

  let ddayHtml = '';
  if (!isMonth) {
    const n = daysUntil(ev.starts_on);
    const cls = n < 0 ? 'closed' : (n <= 7 ? 'urgent' : 'open');
    ddayHtml = '<span class="dday dday-' + cls + '">' + esc(ddayLabel(ev.starts_on)) + '</span>';
  }

  return '' +
    '<article class="event-row">' +
      timeEl +
      '<div class="event-body">' +
        '<div class="event-tags">' + evStatusBadge(ev.status) + eventCatChip(ev.category) +
          (ev.status_note ? '<span class="status-note">' + esc(ev.status_note) + '</span>' : '') + ddayHtml +
        '</div>' +
        '<h3>' + esc(ev.title) + '</h3>' +
        (ev.description ? '<p>' + esc(ev.description) + '</p>' : '') +
      '</div>' +
    '</article>';
}

function eventsNoticesHtml() {
  if (!state.events.noticeCat) state.events.noticeCat = '전체';
  const chips = NOTICE_CATS.map(function (c) {
    return '<button class="chip' + (state.events.noticeCat === c ? ' active' : '') + '" type="button" data-action="notice-cat" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
  }).join('');
  const list = filteredNotices();
  const listHtml = list.length
    ? list.map(noticeRowHtml).join('')
    : '<div class="empty"><strong>이 분류의 공지가 없어요</strong><p>다른 분류를 눌러 보세요.</p></div>';

  return '' +
    '<div class="chip-scroll">' + chips + '</div>' +
    '<div class="stack">' + listHtml + '</div>' +
    '<p class="hint center" style="margin-top:14px">공지 작성 · 수정 · 삭제는 임원진만 할 수 있어요.</p>';
}

/* ============================================================
   12. 뷰 — 소통 (임원진 연락 · 익명 게시판)
============================================================ */

function viewComm() {
  const head = '' +
    '<header class="page-head">' +
      '<div><p class="eyebrow">CONTACT</p><h1>임원진 연락</h1></div>' +
      '<span class="head-chip">제30대 · 27-1</span>' +
    '</header>';
  return head + contactBodyHtml();
}

function viewAnon() {
  const head = '' +
    '<header class="page-head">' +
      '<div><p class="eyebrow">MEMBERS ONLY</p><h1>게시판</h1></div>' +
      '<span class="head-chip">학회원 전용</span>' +
    '</header>';
  if (!state.member) {
    return head +
      '<div class="locked-panel anon-lock-panel">' +
        '<div class="locked-icon">' + ICON.lock + '</div>' +
        '<strong>게시판은 학회원만 볼 수 있어요</strong>' +
        '<p>글 목록·본문·댓글 모두 로그인한 학회원에게만 공개됩니다.<br><b>익명 글·댓글은 이름·학번을 표시하지 않고, \'익명 쪽지\' 연결 키도 비공개 내부 테이블에만 분리 저장돼 임원진도 작성자를 알 수 없어요.</b></p>' +
        '<div class="anon-lock-actions">' +
          '<button class="btn btn-primary btn-block" type="button" data-action="open-auth">로그인 · 학회원 가입</button>' +
        '</div>' +
        '<p class="hint center" style="margin-top:10px">체험 모드 가입 코드: <b>HIDRA27</b></p>' +
      '</div>';
  }
  const bseg = state.comm.boardSeg === 'event' ? 'event' : 'anon';
  const btabs = '' +
    '<div class="seg seg-2" role="tablist" aria-label="게시판 종류" style="margin-bottom:14px">' +
      '<button class="seg-btn' + (bseg === 'anon' ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (bseg === 'anon') + '" data-action="board-seg" data-seg="anon">익명 게시판</button>' +
      '<button class="seg-btn' + (bseg === 'event' ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (bseg === 'event') + '" data-action="board-seg" data-seg="event">자유 · 이벤트</button>' +
    '</div>';
  return head + btabs + (bseg === 'event' ? eventBoardHtml() : anonBoardHtml());
}

function contactBodyHtml() {
  const deptPick = state.contact.dept || '회장단';

  /* v2.3.0 — 기본 연락 수단: 앱 안 1:1 실시간 문의 채팅 (전화번호 비공개) */
  const chatExec = '' +
    '<section class="section" style="margin-top:12px">' +
      '<button class="chat-exec-card" type="button" data-action="open-exec-chat">' +
        '<span class="chat-avatar desk">' + ICON.chat + '</span>' +
        '<span class="chat-exec-body"><strong>HIDRA 임원진 문의</strong><small>전체 문의 또는 개별 임원진 1:1 DM · 전화번호·학번은 서로에게 보이지 않아요</small></span>' +
        '<span class="channel-arrow">›</span>' +
      '</button>' +
    '</section>';

  const channels = '' +
    '<section class="panel" style="padding:12px">' +
      '<div class="channel-list">' +
        '<a class="channel-row" href="' + IG_URL + '" target="_blank" rel="noopener noreferrer">' +
          '<span class="channel-ic">' + ICON.ig + '</span>' +
          '<span class="channel-body"><span>공식 인스타그램</span><strong>@hidra.__.official</strong></span>' +
          '<span class="channel-arrow">↗</span></a>' +
        '<a class="channel-row" href="mailto:' + CLUB_EMAIL + '">' +
          '<span class="channel-ic alt">' + ICON.mail + '</span>' +
          '<span class="channel-body"><span>공식 메일</span><strong>' + CLUB_EMAIL + '</strong></span>' +
          '<span class="channel-arrow">↗</span></a>' +
        '<div class="channel-row">' +
          '<span class="channel-ic">' + ICON.pin + '</span>' +
          '<span class="channel-body"><span>학회방 · 과방</span><strong>제3공학관 B107</strong></span>' +
        '</div>' +
      '</div>' +
    '</section>';

  const deptCards = '' +
    '<section class="section">' +
      '<div class="section-head"><h2>부서별 문의</h2><span class="section-meta">부서를 누르면 문의 대상이 선택돼요</span></div>' +
      '<div class="dept-pick">' +
        DEPARTMENTS.map(function (d) {
          const chief = d.members.filter(function (m) { return m.role === '부장'; })[0];
          return '<button class="dept-pick-card' + (deptPick === d.name ? ' selected' : '') + '" type="button" data-action="pick-dept" data-dept="' + esc(d.name) + '" style="--dept:' + d.color + '">' +
            '<strong>' + esc(d.name) + '</strong>' +
            '<span>' + (chief ? '부장 ' + esc(chief.name) + ' · ' : '') + d.members.length + '명</span>' +
          '</button>';
        }).join('') +
      '</div>' +
      '<p class="hint">임원진 개인 연락처 대신 이 앱의 문의 폼으로 접수돼요. 접수된 문의는 선택한 부서가 확인합니다.</p>' +
    '</section>';

  let inquirySection;
  if (state.member) {
    inquirySection = '' +
      '<section class="section" id="inquiry-section">' +
        '<div class="section-head"><h2>문의 · 건의 보내기</h2><span class="section-meta">로그인됨</span></div>' +
        '<div class="panel"><form data-form="inquiry">' +
          '<div class="field" style="margin-top:2px"><span>받는 부서 <b>*</b></span><div class="chip-wrap">' +
            DEPT_NAMES.map(function (d) {
              return '<label class="chip-check"><input type="radio" name="dept" value="' + esc(d) + '"' + (deptPick === d ? ' checked' : '') + '><span>' + esc(d) + '</span></label>';
            }).join('') +
          '</div></div>' +
          '<div class="field"><span>분류 <b>*</b></span><div class="chip-wrap">' +
            INQUIRY_CATS.map(function (c, i) {
              return '<label class="chip-check"><input type="radio" name="category" value="' + esc(c) + '"' + (i === 0 ? ' checked' : '') + '><span>' + esc(c) + '</span></label>';
            }).join('') +
          '</div></div>' +
          '<label class="field"><span>제목 <b>*</b></span><input name="title" maxlength="80" placeholder="문의 제목" required></label>' +
          '<label class="field"><span>내용 <b>*</b></span><textarea name="body" maxlength="1500" rows="5" placeholder="문의·건의 내용을 적어 주세요." required></textarea></label>' +
          '<label class="switch-row"><input type="checkbox" id="inquiry-anon" name="anonymous"><span class="switch-ui" aria-hidden="true"></span>' +
            '<span>익명으로 보내기<small>이름·연락처를 남기지 않고 부서에만 전달돼요.</small></span></label>' +
          '<label class="field" id="inquiry-contact-field"><span>연락처 (선택)</span><input name="contact" maxlength="120" placeholder="답변 받을 연락처 (비워도 돼요)"></label>' +
          '<p class="form-error" data-error></p>' +
          '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">문의 보내기</button></div>' +
        '</form></div>' +
      '</section>';
  } else {
    inquirySection = '' +
      '<section class="section" id="inquiry-section">' +
        '<div class="section-head"><h2>문의 · 건의 보내기</h2></div>' +
        '<div class="locked-panel">' +
          '<div class="locked-icon">' + ICON.lock + '</div>' +
          '<strong>문의·건의는 로그인 후 보낼 수 있어요</strong>' +
          '<p>전화번호·비밀번호로 로그인하면 부서를 선택해 문의·건의를 보낼 수 있어요.</p>' +
          '<button class="btn btn-primary" type="button" data-action="open-auth">로그인 · 첫 비밀번호 설정</button>' +
        '</div>' +
      '</section>';
  }

  let inqList;
  if (state.member && state.myInquiries.length) {
    inqList = '<section class="section">' +
      '<div class="section-head"><h2>보낸 문의 내역</h2><span class="section-meta">' + state.myInquiries.length + '건</span></div>' +
      '<div class="stack">' + state.myInquiries.map(inquiryCardHtml).join('') + '</div></section>';
  } else if (state.member) {
    inqList = '<section class="section"><div class="section-head"><h2>보낸 문의 내역</h2></div>' +
      '<div class="empty-mini"><strong>아직 보낸 문의가 없어요.</strong>궁금한 점이나 건의가 있으면 위 폼으로 보내 보세요.</div></section>';
  } else {
    inqList = '';
  }

  return chatExec + channels + deptCards + inquirySection + inqList +
    '<p class="hint center">개인 연락처·개인 메일은 앱에 포함하지 않아요 · 공식 채널만 안내합니다</p>';
}

function inquiryCardHtml(i) {
  const done = !!(i.reply || i.replied_at || i.status === '답변완료' || i.status === 'done');
  return '' +
    '<article class="mini-card">' +
      '<div class="mini-top">' +
        '<div class="post-tags">' +
          '<span class="tag" style="--tag-color:#0038C7;--tag-bg:#E8EFFF">' + esc(i.dept) + '</span>' +
          '<span class="chip-ghost">' + esc(i.category) + '</span>' +
          (i.anonymous ? '<span class="tag tag-sample">익명</span>' : '') +
        '</div>' +
        '<span class="mini-date">' + esc(fmtShortDate(i.created_at)) + '</span>' +
      '</div>' +
      '<h3>' + esc(i.title) + '</h3>' +
      '<p class="mini-sub" style="white-space:pre-line;color:var(--ink-2)">' + esc(i.body) + '</p>' +
      (i.reply
        ? '<div class="inq-reply">' +
            '<div class="inq-reply-head"><strong>임원진 답변</strong><span>' + esc(i.replied_by || '운영진') + (i.replied_at ? ' · ' + esc(fmtShortDate(i.replied_at)) : '') + '</span></div>' +
            '<p>' + esc(i.reply) + '</p>' +
          '</div>'
        : '') +
      '<div class="mini-actions"><span class="app-status ' + (done ? 'app-accepted' : 'app-pending') + '">' + esc(inquiryStatusLabel(i.status, done)) + '</span></div>' +
    '</article>';
}

/* ----- 익명 게시판 ----- */

function anonBoardHtml() {
  const c = state.comm;
  const chips = ['전체'].concat(ANON_CATS).map(function (cat) {
    return '<button class="chip' + (c.anonCat === cat ? ' active' : '') + '" type="button" data-action="anon-cat" data-cat="' + esc(cat) + '">' + esc(cat) + '</button>';
  }).join('');

  return '' +
    '<p class="anon-rule">' + ICON.lock + '<span><b>익명 게시판:</b> 글과 \'익명 쪽지\'는 양쪽 모두 \'익명\'으로만 보이고 임원진도 작성자·쪽지 내용을 볼 수 없어요. 다만 \'익명 쪽지\' 연결을 위해 로그인 상태에서 쓴 글·댓글은 내부 매칭 키(비공개 테이블)에만 분리 저장돼요. (상호 존중 · 실명 비방 금지)</span></p>' +
    '<div class="search-wrap">' +
      '<span class="search-ic">' + ICON.search + '</span>' +
      '<input id="anon-search" class="search-input" type="search" placeholder="게시판 검색" value="' + esc(c.anonQ) + '" autocomplete="off" aria-label="게시판 검색">' +
    '</div>' +
    '<div class="chip-scroll">' + chips + '</div>' +
    '<div id="anon-list" class="stack">' + anonListHtml() + '</div>' +
    '<button class="fab" type="button" data-action="open-anon-form">' + ICON.plus + '<span>익명글</span></button>';
}

function anonListHtml() {
  const list = anonFilteredPosts();
  if (!list.length) {
    return '<div class="empty"><strong>아직 익명 글이 없어요</strong>' +
      '<p>궁금한 점이나 하고 싶은 이야기를 익명으로 남겨 보세요.</p>' +
      '<button class="btn btn-primary btn-sm" type="button" data-action="open-anon-form">+ 익명 글쓰기</button></div>';
  }
  return list.map(anonCardHtml).join('');
}

function anonCardHtml(p) {
  const liked = state.myAnonLikes.indexOf(p.id) >= 0;
  return '' +
    '<article class="anon-card" data-action="open-anon" data-id="' + esc(p.id) + '" role="button" tabindex="0" aria-label="' + esc(p.title) + ' 익명 글 보기">' +
      '<div class="anon-top">' +
        '<span class="anon-tag"><span class="avatar">' + (p.is_anonymous === false ? esc(String(anonName(p)).slice(0, 1)) : '?') + '</span>' + esc(anonName(p)) + '</span>' + (p.is_anonymous === false ? '<span class="chip-ghost">이름 공개</span>' : '') +
        anonCatChip(p.category) + sampleTag(p.is_sample) +
        '<span class="anon-time">' + esc(timeAgo(p.created_at)) + '</span>' +
      '</div>' +
      '<h3>' + esc(p.title) + '</h3>' +
      '<p class="anon-body">' + esc(p.body) + '</p>' +
      '<div class="anon-foot">' +
        '<button class="like-btn' + (liked ? ' on' : '') + '" type="button" data-action="toggle-anon-like" data-id="' + esc(p.id) + '" aria-pressed="' + liked + '" aria-label="공감">' +
          ICON.heart + '<span>' + (Number(p.likes) || 0) + '</span></button>' +
        '<span class="anon-count">' + ICON.chat + '<span>' + (Number(p.comment_count) || 0) + '</span></span>' +
        anonNoteChipHtml(p) +
        '<button class="anon-hide" type="button" data-action="hide-anon" data-id="' + esc(p.id) + '">' + ICON.flag + '<span>숨기기</span></button>' +
      '</div>' +
    '</article>';
}

/* v2.3.7 — 익명 쪽지 (글쓴이·댓글 작성자에게만 · 양쪽 모두 '익명' · 이전 글은 쪽지 불가) */
function anonNoteChipHtml(p) {
  if (!state.member || !p) return '';
  if (p.note_mine) return '';
  if (p.note_available) {
    return '<button class="anon-note-mini" type="button" data-action="anon-note" data-id="' + esc(p.id) + '">' + ICON.chat + '<span>익명 쪽지</span></button>';
  }
  return '<span class="anon-note-off">쪽지 불가(이전 글)</span>';
}

function anonNoteBlockHtml(post) {
  if (!state.member || !post) return '';
  if (post.note_mine) {
    return '<div class="anon-note-mine">' + ICON.lock + '<span><b>내가 쓴 글</b>이에요. 이 글로 온 익명 쪽지는 <b>채팅 › 익명 쪽지</b>에서 확인할 수 있어요.</span></div>';
  }
  if (post.note_available) {
    return '<div class="anon-note-block">' +
      '<button class="btn btn-primary btn-block anon-note-btn" type="button" data-action="anon-note" data-id="' + esc(post.id) + '">' + ICON.chat + '<span>글쓴이에게 익명 쪽지 보내기</span></button>' +
      '<p class="anon-note-hint">' + ICON.lock + '<span>쪽지에서는 양쪽 모두 <b>익명</b>으로만 보여요. 이름·학번·HOUSE·전화번호는 서로에게 보이지 않아요.</span></p>' +
    '</div>';
  }
  return '<div class="anon-note-block">' +
    '<button class="btn btn-ghost btn-block anon-note-btn" type="button" disabled>' + ICON.chat + '<span>쪽지 불가 (이전 글)</span></button>' +
    '<p class="anon-note-hint">' + ICON.lock + '<span>익명 쪽지가 생기기 전에 쓰인 글이에요. 새로 쓴 글·댓글부터 쪽지를 보낼 수 있어요.</span></p>' +
  '</div>';
}

function commentHtml(c, postId) {
  let noteBtn = '';
  if (state.member && postId) {
    if (c.note_mine) noteBtn = '<span class="comment-note-chip">내 댓글</span>';
    else if (c.note_available) noteBtn = '<button class="comment-note-btn" type="button" data-action="anon-note" data-id="' + esc(postId) + '" data-comment="' + esc(c.id) + '" aria-label="댓글 작성자에게 익명 쪽지">' + ICON.chat + '<span>쪽지</span></button>';
  }
  return '<div class="comment">' +
    '<div class="comment-head"><strong>' + esc(anonName(c)) + '</strong>' + (c.is_anonymous === false ? '<span class="chip-ghost">이름 공개</span>' : '') + sampleTag(c.is_sample) +
      '<time>' + esc(timeAgo(c.created_at)) + '</time>' + noteBtn + '</div>' +
    '<p>' + esc(c.body) + '</p>' +
  '</div>';
}

function renderAnonSheet(post) {
  const liked = state.myAnonLikes.indexOf(post.id) >= 0;
  const comments = (state.anonComments && state.anonComments.postId === post.id) ? state.anonComments.list : [];
  const commentsHtml = comments.length
    ? comments.map(function (c) { return commentHtml(c, post.id); }).join('')
    : '<div class="comment-empty">첫 댓글을 남겨 보세요.</div>';

  const formHtml = state.member
    ? '<form data-form="anon-comment" data-post-id="' + esc(post.id) + '" style="margin-top:14px">' +
        '<label class="field"><span>댓글 <b>*</b></span><textarea name="body" maxlength="500" rows="2" placeholder="댓글을 남겨 보세요." required></textarea></label>' +
        '<label class="switch-row"><input type="checkbox" name="is_anonymous" checked><span class="switch-ui" aria-hidden="true"></span>' +
          '<span>익명으로 작성<small>끄면 내 이름(' + esc(displayNameForMember(state.memberObj) || '이름') + ')이 함께 표시돼요.</small></span></label>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">댓글 등록</button></div>' +
      '</form>'
    : '<div class="locked-box" style="margin-top:14px"><span class="lock-ic">' + ICON.lock + '</span>' +
        '<div><strong>댓글은 로그인 후 작성할 수 있어요</strong><p>로그인하면 익명으로 댓글을 남길 수 있어요.</p></div>' +
        '<button class="btn btn-soft btn-sm" type="button" data-action="open-auth" data-pending="anon" data-post="' + esc(post.id) + '">코드 입력</button></div>';

  const bodyHtml = '' +
    '<div class="detail">' +
      '<div class="anon-top">' +
        '<span class="anon-tag"><span class="avatar">' + (post.is_anonymous === false ? esc(String(anonName(post)).slice(0, 1)) : '?') + '</span>' + esc(anonName(post)) + '</span>' + (post.is_anonymous === false ? '<span class="chip-ghost">이름 공개</span>' : '') +
        anonCatChip(post.category) + sampleTag(post.is_sample) +
        '<span class="anon-time">' + esc(timeAgo(post.created_at)) + '</span>' +
      '</div>' +
      '<h3 class="detail-title">' + esc(post.title) + '</h3>' +
      '<div class="detail-block" style="margin-top:10px"><p class="detail-desc">' + esc(post.body) + '</p></div>' +
      (post.is_sample ? '<p class="sample-note">예시 글입니다. 실제 게시판 글이 아니에요.</p>' : '') +
      '<div class="anon-foot" style="border-top:0;padding-top:0;margin-top:12px">' +
        '<button class="like-btn' + (liked ? ' on' : '') + '" type="button" data-action="toggle-anon-like" data-id="' + esc(post.id) + '" aria-pressed="' + liked + '">' +
          ICON.heart + '<span>공감 ' + (Number(post.likes) || 0) + '</span></button>' +
        '<span class="anon-count">' + ICON.chat + '<span>댓글 ' + comments.length + '</span></span>' +
      '</div>' +
      anonNoteBlockHtml(post) +
      '<div class="detail-block"><h4>댓글</h4><div class="comment-list" id="anon-comment-list">' + commentsHtml + '</div>' + formHtml + '</div>' +
      '<div class="detail-actions"><button class="btn btn-ghost" type="button" data-action="close-sheet">닫기</button></div>' +
    '</div>';

  openSheet({ eyebrow: '게시판', title: '익명 글', bodyHtml: bodyHtml });
}

async function openAnonSheet(postId) {
  if (!state.member) {
    requireMember('게시판은 로그인한 학회원만 볼 수 있어요.');
    return;
  }
  const post = findAnonPost(postId);
  if (!post) { toast('글을 찾을 수 없어요.'); return; }
  let comments = [];
  try { comments = await state.store.listAnonComments(postId); } catch (e) { comments = []; }
  state.anonComments = { postId: postId, list: comments || [] };
  renderAnonSheet(post);
}

/* ============================================================
   13. 뷰 — 프로필 (학회원증 · 내 활동)
============================================================ */

function deptColor(dept) {
  for (let i = 0; i < DEPARTMENTS.length; i++) {
    if (DEPARTMENTS[i].name === dept) return DEPARTMENTS[i].color;
  }
  return '#8A6508';
}

function stampHtml(n) {
  const done = state.profile.stamps.indexOf(n) >= 0;
  const special = (n === 4 || n === 7);
  const final = (n === 10);
  const cls = 'stamp' + (special ? ' is-gift' : '') + (final ? ' is-final' : '') + (done ? ' done' : '');
  const tag = special ? '<span class="stamp-tag">상품</span>' : (final ? '<span class="stamp-tag">뱃지</span>' : '');
  return '<div class="' + cls + ' is-readonly" role="img" aria-label="' + n + '번 스탬프 ' + (done ? '적립됨' : '미적립') + '">' +
    '<span class="stamp-num">' + (done ? '✓' : String(n)) + '</span>' + tag +
  '</div>';
}

function cardProgressText() {
  const n = state.profile.stamps.length;
  if (n >= 10) return '스탬프 10 / 10 · 모든 보상 달성! 뱃지 증정 + 정회원 등록 대상';
  if (n >= 7) return '스탬프 ' + n + ' / 10 · 다음 보상: 10번 뱃지 + 정회원 등록까지 ' + (10 - n) + '개';
  if (n >= 4) return '스탬프 ' + n + ' / 10 · 다음 보상: 7번 상품까지 ' + (7 - n) + '개';
  return '스탬프 ' + n + ' / 10 · 다음 보상: 4번 상품까지 ' + (4 - n) + '개';
}

function cardMilestonesHtml() {
  const n = state.profile.stamps.length;
  const items = [
    { at: 4, title: '4번 스탬프 · 상품 증정', desc: '활동 스탬프 4개를 모으면 상품을 드려요.' },
    { at: 7, title: '7번 스탬프 · 상품 증정', desc: '7개를 모으면 상품을 한 번 더 드려요.' },
    { at: 10, title: '10번 스탬프 · 뱃지 증정 + 정회원 등록', desc: '10개를 모두 모으면 뱃지와 함께 정회원으로 등록돼요.' },
  ];
  return items.map(function (it) {
    const done = n >= it.at;
    return '<div class="milestone' + (done ? ' done' : '') + '">' +
      '<span class="ms-check">' + (done ? ICON.check : String(it.at)) + '</span>' +
      '<div><strong>' + it.title + '</strong><p>' + it.desc + '</p></div>' +
    '</div>';
  }).join('');
}

function profileIdLine() {
  const p = state.profile;
  const parts = [];
  if (p.student_id) parts.push('학번 ' + p.student_id + (studentYearTag(p.student_id) ? ' (' + studentYearTag(p.student_id) + ')' : ''));
  if (p.major) parts.push(p.major);
  parts.push(FIXED_COHORT);
  return parts.join(' · ');
}

/* 3D 학회원증 ID 줄 — '30기 · {YY}학번 · 학번' */
function cardIdLine() {
  const p = state.profile;
  const parts = [FIXED_COHORT];
  const yt = studentYearTag(p.student_id);
  if (yt) parts.push(yt);
  if (p.student_id) parts.push(p.student_id);
  return parts.join(' · ');
}

function viewProfile() {
  const p = state.profile;
  const hm = houseMeta(p.house);
  const phoneTxt = (state.member && state.memberObj && state.memberObj.phone) ? formatPhone(state.memberObj.phone) : '';
  const idLine = profileIdLine();
  const metaLine = (phoneTxt ? phoneTxt + (idLine ? ' · ' + idLine : '') : idLine) || '로그인하면 명부의 이름 · 학번이 연동돼요';
  const interestTags = (p.interests || []).map(function (t) { return '<span class="profile-tag">' + esc(t) + '</span>'; }).join('');
  const phoneTag = state.member ? '<span class="profile-tag">전화번호 ' + (p.show_phone ? '공개 허용' : '비공개') + '</span>' : '';
  const houseTag = '<span class="profile-tag house-tag" style="--house:' + hm.color + ';--house-soft:' + hm.soft + '">HOUSE ' + esc(p.house || '미배정') + '</span>';

  const head = '' +
    '<header class="page-head"><div><p class="eyebrow">PROFILE</p><h1>프로필</h1></div>' +
    '<span class="head-chip gold">27-1</span></header>';

  const profileHead = '' +
    '<section class="profile-head">' +
      '<div class="profile-avatar">' + esc(p.name ? p.name.slice(0, 1) : 'H') + '</div>' +
      '<div class="profile-info">' +
        '<p class="profile-eyebrow">HIDRA MEMBER</p>' +
        '<h2 class="profile-name">' + esc(p.name || (state.member ? '이름 미연동' : '로그인해 주세요')) + '</h2>' +
        '<p class="profile-meta">' + esc(metaLine) + '</p>' +
        '<button class="profile-badge' + (state.member ? ' on' : '') + '" type="button" data-action="' + (state.member ? 'open-account' : 'open-auth') + '">' +
          (state.member ? ICON.check : ICON.lock) +
          '<span>' + (state.member ? '로그인됨 · 내 계정' : '로그인 · 첫 비밀번호 설정') + '</span>' +
        '</button>' +
        ((interestTags || phoneTag) ? '<div class="profile-tags">' + houseTag + interestTags + phoneTag + '</div>' : '') +
      '</div>' +
    '</section>' +
    '<div class="quick-actions">' +
      '<button class="qa" type="button" data-action="edit-profile"><span class="qa-ic">' + ICON.edit + '</span><div><strong>프로필 수정</strong><small>전공 · 관심분야 · 공개 설정</small></div></button>' +
      '<button class="qa" type="button" data-action="go-tab" data-tab="recruit" data-sub="activity"><span class="qa-ic">' + ICON.users + '</span><div><strong>내 모집·지원 관리</strong><small>지원자 관리 · 지원 현황</small></div></button>' +
      '<button class="qa qa-chat" type="button" data-action="open-chat-list"><span class="qa-ic">' + ICON.chat + '</span><div><strong>내 1:1 채팅방</strong><small>조원 찾기 · 자유·이벤트 · 임원진 문의 채팅</small></div><i class="chat-unread qa-unread" id="chat-profile-badge"' + (chatUnreadTotal() ? '' : ' hidden') + '>' + (chatUnreadTotal() > 99 ? '99+' : chatUnreadTotal()) + '</i></button>' +
    '</div>';

  /* v2.0 — 임원진 콘솔은 별도 임원진 어플(admin.html)로 분리되어 일반 어플 프로필에는 임원진 인증 링크가 없습니다. */

  const stats = state.member
    ? '<div class="stat-cards">' +
        '<button class="stat-card" type="button" data-action="go-tab" data-tab="recruit" data-sub="activity"><b>' + state.myPosts.length + '</b><span>내가 올린 조원 모집</span></button>' +
        '<button class="stat-card" type="button" data-action="go-tab" data-tab="recruit" data-sub="activity"><b>' + state.myApplications.length + '</b><span>내 지원 현황</span></button>' +
      '</div>'
    : '';

  let summary;
  if (state.member) {
    const myPostsHtml = state.myPosts.length
      ? state.myPosts.slice(0, 2).map(myPostRowHtml).join('')
      : '<div class="empty-mini"><strong>아직 올린 모집글이 없어요.</strong>조원 찾기에서 첫 모집글을 올려 보세요.</div>';
    const myAppsHtml = state.myApplications.length
      ? state.myApplications.slice(0, 2).map(myAppRowHtml).join('')
      : '<div class="empty-mini"><strong>아직 지원한 팀이 없어요.</strong>조원 찾기에서 마음에 드는 팀에 지원해 보세요.</div>';
    summary = '' +
      '<section class="section">' +
        '<div class="section-head"><h2>내가 올린 조원 모집</h2>' +
          '<button class="link-btn" type="button" data-action="go-tab" data-tab="recruit" data-sub="activity">전체 관리 →</button></div>' +
        '<div class="stack">' + myPostsHtml + '</div>' +
      '</section>' +
      '<section class="section">' +
        '<div class="section-head"><h2>내 지원 현황</h2>' +
          '<button class="link-btn" type="button" data-action="go-tab" data-tab="recruit" data-sub="activity">전체 보기 →</button></div>' +
        '<div class="stack">' + myAppsHtml + '</div>' +
      '</section>';
  } else {
    summary = '' +
      '<div class="locked-panel" style="margin-top:16px">' +
        '<div class="locked-icon">' + ICON.lock + '</div>' +
        '<strong>내 활동 요약은 로그인 후 볼 수 있어요</strong>' +
        '<p>로그인하면 내가 올린 모집글과 지원 현황이 여기에 표시돼요.</p>' +
        '<button class="btn btn-primary" type="button" data-action="open-auth">로그인 · 첫 비밀번호 설정</button>' +
      '</div>';
  }

  /* 3D 학회원증 */
  const front = '' +
    '<div class="card-face card-front">' +
      '<div class="card-frame" aria-hidden="true"></div>' +
      '<div class="cf-top">' +
        '<img class="cf-emblem" src="./assets/emblem-gold.png" alt="" width="64" height="64">' +
        '<div class="cf-title">' +
          '<p class="cf-eyebrow">OFFICIAL MEMBER · 30기</p>' +
          '<p class="cf-brand">HIDRA</p>' +
          '<p class="cf-sub">Hanyang IC Design Research Association · 한양대 ERICA 전자공학부</p>' +
        '</div>' +
        '<div class="cf-est"><span class="est-pill">EST. 1998</span><span class="est-sub">30TH ANNIVERSARY</span></div>' +
      '</div>' +
      '<div class="cf-line" aria-hidden="true"></div>' +
      '<div class="cf-mid">' +
        '<div class="cf-name-block">' +
          '<p class="cf-label">MEMBER</p>' +
          '<p class="cf-name' + (p.name ? '' : ' is-empty') + '">' + esc(p.name || '이름 미연동') + '</p>' +
          '<p class="cf-id">' + esc(cardIdLine()) + '</p>' +
        '</div>' +
        '<div class="cf-dept">' +
          '<p class="cf-label">HOUSE</p>' +
          '<span class="cf-dept-badge cf-house-badge" style="--dept:' + hm.color + '">' + esc(p.house || '미배정') + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="cf-bottom"><span>IG @hidra.__.official</span><span>제30대(30기) · HOUSE ' + esc(p.house || '미배정') + '</span></div>' +
    '</div>';

  const back = '' +
    '<div class="card-face card-back">' +
      '<div class="card-frame" aria-hidden="true"></div>' +
      '<div class="cb-top">' +
        '<img class="cb-emblem" src="./assets/emblem-gold.png" alt="" width="36" height="36">' +
        '<div class="cb-title">' +
          '<p class="cb-brand">HIDRA · 27-1</p>' +
          '<p class="cb-eyebrow">ACTIVITY STICKER CARD</p>' +
          '<p class="cb-sub">4·7번 상품 증정 · 10개 달성 시 뱃지 + 정회원 등록</p>' +
        '</div>' +
      '</div>' +
      '<div class="stamp-grid">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(stampHtml).join('') + '</div>' +
      '<div class="cb-bottom" id="card-progress">' + esc(cardProgressText()) + '</div>' +
    '</div>';

  /* 프로필 탭: 학회원증은 홈 카드 드로어로 이동 — 여기는 스탬프 혜택 · 정보 수정 · 적립만 유지 */
  const cardSection = '' +
    '<section class="section" id="member-card-section">' +
      '<div class="section-head"><h2>활동 스탬프 혜택</h2><span class="section-meta" id="stamp-count">' + p.stamps.length + ' / 10</span></div>' +
      '<div class="panel" id="card-milestones">' + cardMilestonesHtml() + '</div>' +
      '<div class="card-tools" style="margin-top:10px">' +
        '<button class="btn btn-primary" type="button" data-action="open-stamp-add">' + ICON.camera + '<span>스탬프 적립 · 사진 인증</span></button>' +
        '<button class="btn btn-ghost" type="button" data-action="edit-profile">정보 수정</button>' +
      '</div>' +
      '<button class="cal-all" type="button" data-action="go-card" style="margin-top:10px">홈에서 학회원증 열기 →</button>' +
    '</section>';

  const introLink = '' +
    '<section class="section">' +
      '<div class="section-head"><h2>히드라 소개 · 홈 화면 추가</h2></div>' +
      '<div class="panel">' +
        '<p class="form-hint" style="margin:0">EST. 1998 · 5개 부서 16명 임원진 · 제3공학관 B107 · 스터디·소모임 안내<br>iPhone: Safari <b>공유 → 홈 화면에 추가</b> · Android: Chrome <b>⋮ → 앱 설치</b></p>' +
        '<button class="cal-all" type="button" data-action="open-intro" data-target="install-guide" style="margin-top:10px">히드라 소개 · 설치 가이드 보기 →</button>' +
      '</div>' +
    '</section>';

  const backup = '' +
    '<section class="section">' +
      '<div class="section-head"><h2>데이터 백업</h2><span class="section-meta">내 데이터</span></div>' +
      (state.member
        ? '<div class="panel">' +
            '<div class="btn-row">' +
              '<button class="btn btn-soft" type="button" data-action="export-json">JSON 백업</button>' +
              '<button class="btn btn-soft" type="button" data-action="export-csv">모집글 CSV</button>' +
            '</div>' +
            (state.store && state.store.mode === 'demo'
              ? '<button class="btn btn-danger-ghost btn-block" type="button" data-action="reset-demo">데모 데이터 초기화</button>'
              : '') +
          '</div>'
        : '<p class="hint">로그인 후 JSON·CSV 백업을 내려받을 수 있어요.</p>') +
    '</section>';

  const settingsCard = '' +
    '<section class="section">' +
      '<div class="section-head"><h2>화면 설정</h2><span class="section-meta">다크모드</span></div>' +
      '<div class="panel">' + themePickerHtml() + '</div>' +
    '</section>';

  return head + profileHead + stats + summary + cardSection + settingsCard + introLink + backup;
}

/* ============================================================
   14. 뷰 — 히드라 소개 (전용 서브뷰)
============================================================ */

/* v2.0 — 30기 HIDRA 소개: 하우스 3종 · 27-1 주요 일정 요약 */
function introHousesHtml() {
  const rows = [
    { key: 'ALPHA', ko: 'Α · 알파 하우스', desc: '제30대(30기) HIDRA 공식 하우스 · 임원진 배정' },
    { key: 'DELTA', ko: 'Δ · 델타 하우스', desc: '제30대(30기) HIDRA 공식 하우스 · 임원진 배정' },
    { key: 'SIGMA', ko: 'Σ · 시그마 하우스', desc: '제30대(30기) HIDRA 공식 하우스 · 임원진 배정' },
  ];
  return '<section class="section intro-houses">' +
    '<div class="section-head"><h2>HOUSE</h2><span class="section-meta">ALPHA · DELTA · SIGMA · 3개 하우스</span></div>' +
    '<p class="hint" style="margin:0 2px 8px">학회원증에 표시되는 <b>HOUSE</b>예요. 프로필 → <b>HOUSE (학회원증 표시)</b>에서 언제든 바꿀 수 있어요.</p>' +
    '<div class="house-grid">' + rows.map(function (h) {
      const hm = houseMeta(h.key);
      return '<article class="house-card" style="--house:' + hm.color + ';--house-soft:' + hm.soft + '">' +
        '<p class="house-card-en">' + esc(h.key) + '</p>' +
        '<p class="house-card-ko">' + esc(h.ko) + '</p>' +
        '<p class="house-card-desc">' + esc(h.desc) + '</p>' +
      '</article>';
    }).join('') + '</div>' +
  '</section>';
}

function introScheduleHtml() {
  const list = (state.data.events || []).filter(function (e) { return !!e.starts_on; })
    .slice().sort(function (a, b) {
      return String(a.starts_on || '9999-12-31').localeCompare(String(b.starts_on || '9999-12-31')) || ((a.sort_order || 0) - (b.sort_order || 0));
    });
  const today = todayStr();
  const upcoming = list.filter(function (e) { return String(e.starts_on).slice(0, 10) >= today; }).slice(0, 6);
  const show = upcoming.length ? upcoming : list.slice(0, 6);
  const rows = show.map(function (e) {
    return '<article class="intro-ev">' +
      '<span class="dday dday-open">' + esc(ddayLabel(e.starts_on)) + '</span>' +
      '<div class="intro-ev-body"><strong>' + esc(e.title) + '</strong>' +
        '<small>' + esc(fmtShortDate(e.starts_on)) + ' · ' + esc(e.category || '행사') + ' · ' + esc(e.status || '예정') + (e.status_note ? ' (' + esc(e.status_note) + ')' : '') + '</small></div>' +
    '</article>';
  }).join('');
  return '<section class="section" id="intro-schedule">' +
    '<div class="section-head"><h2>27-1 주요 일정</h2><span class="section-meta">' + (upcoming.length ? '다가오는 ' + upcoming.length + '개' : '예시 일정') + '</span></div>' +
    '<div class="stack">' + (rows || '<div class="empty-mini"><strong>등록된 일정이 없어요.</strong>히드라 행사판에서 확인해 주세요.</div>') + '</div>' +
    '<button class="cal-all" type="button" data-action="go-tab" data-tab="events" data-seg="calendar" style="margin-top:10px">히드라 행사판 전체 일정 보기 →</button>' +
  '</section>';
}

function introContentHtml() {
  const intro = '' +
    '<section class="panel intro-panel">' +
      '<div class="intro-top">' +
        '<img class="intro-emblem intro-emblem-ivory" src="./assets/emblem-ivory.png" alt="HIDRA 엠블럼" width="70" height="70">' +
        '<div>' +
          '<p class="intro-kicker">EST. 1998 · 30TH ANNIVERSARY · 30주년</p>' +
          '<h2 class="intro-name">HIDRA</h2>' +
          '<p class="intro-full">Hanyang IC Design Research Association</p>' +
          '<p class="intro-sub">한양대 ERICA 전자공학부 IC 설계 전공학회 · 제30대(30기) 임원진 · 27-1</p>' +
        '</div>' +
      '</div>' +
      '<p class="intro-about">1998년 창설된 한양대 ERICA 전자공학부 <b>IC 설계 전공학회</b>예요. 올해 <b>30주년</b>을 맞았고, 회로설계 · FPGA/Verilog · 펌웨어/MCU · AI/SW 스터디와 대회·학술제로 함께 성장해요.</p>' +
      '<div class="focus-row">' + FOCUS_AREAS.map(function (f) { return '<span class="focus">' + esc(f) + '</span>'; }).join('') + '</div>' +
      '<div class="info-rows">' +
        '<div class="info-row"><span class="info-k">학회방 · 과방</span><span class="info-v">제3공학관 B107</span></div>' +
        '<div class="info-row"><span class="info-k">인스타그램</span><a class="info-v link" href="' + IG_URL + '" target="_blank" rel="noopener noreferrer">@hidra.__.official ↗</a></div>' +
      '</div>' +
    '</section>';

  const studies = '' +
    '<section class="section">' +
      '<div class="section-head"><h2>스터디 · 소모임</h2><span class="section-meta">27-1</span></div>' +
      hubStudiesHtml() +
    '</section>';

  const dept = '' +
    '<section class="section">' +
      '<div class="section-head"><h2>제30대(30기) 임원진</h2><span class="section-meta">5개 부서 · 16명</span></div>' +
      '<div class="dept-list">' +
        DEPARTMENTS.map(function (d) {
          const members = d.members.map(function (m) {
            return '<span class="member' + (m.role ? ' is-head' : '') + '">' + esc(m.name) + (m.role ? '<em>' + esc(m.role) + '</em>' : '') + '</span>';
          }).join('');
          return '<article class="dept-card" style="--dept:' + d.color + '">' +
            '<div class="dept-head"><span class="dept-badge">' + esc(d.name) + '</span><span class="dept-count">' + d.members.length + '명</span></div>' +
            '<div class="dept-members">' + members + '</div>' +
          '</article>';
        }).join('') +
      '</div>' +
    '</section>';

  const install = '' +
    '<section class="section" id="install-guide">' +
      '<div class="section-head"><h2>홈 화면에 추가</h2><span class="section-meta">PWA 설치 10초 가이드</span></div>' +
      '<div class="install-grid">' +
        '<article class="install-card">' +
          '<div class="install-os"><span class="os-dot"></span>iPhone · Safari</div>' +
          '<ol class="steps">' +
            '<li>Safari로 이 페이지를 엽니다</li>' +
            '<li>하단 <b>공유</b> 버튼(□↑)을 누릅니다</li>' +
            '<li><b>홈 화면에 추가</b> → <b>추가</b>를 누릅니다</li>' +
          '</ol>' +
        '</article>' +
        '<article class="install-card">' +
          '<div class="install-os"><span class="os-dot android"></span>Android · Chrome</div>' +
          '<ol class="steps">' +
            '<li>Chrome으로 이 페이지를 엽니다</li>' +
            '<li>오른쪽 위 <b>⋮ 메뉴</b>를 누릅니다</li>' +
            '<li><b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 선택합니다</li>' +
          '</ol>' +
        '</article>' +
      '</div>' +
      '<button id="install-cta" class="btn btn-primary btn-block" type="button" data-action="install-pwa" style="margin-top:10px" hidden>앱으로 설치하기</button>' +
      '<p class="hint">한 번 설치하면 주소창 없이 앱처럼 열리고, 아이콘은 HIDRA 엠블럼으로 표시됩니다.</p>' +
    '</section>';

  const member = '' +
    '<section class="section" id="member-section">' +
      '<div class="section-head"><h2>학회원 인증</h2></div>' +
      '<div class="panel member-panel">' +
        '<div class="member-state' + (state.member ? ' on' : '') + '">' +
          '<span class="state-icon">' + (state.member ? ICON.check : ICON.lock) + '</span>' +
          '<div>' +
            '<strong>' + (state.member ? '로그인됨' : '로그아웃 상태') + '</strong>' +
            '<p>' + (state.member
              ? '조원 모집글 작성 · 지원 · 문의 · 게시판 글쓰기·댓글 · 지원자 연락처 확인이 가능해요.'
              : '구경은 누구나! 글쓰기·지원·문의·익명 글쓰기·연락처 확인은 로그인이 필요해요.') + '</p>' +
          '</div>' +
        '</div>' +
        (state.member
          ? '<button class="btn btn-ghost btn-block" type="button" data-action="logout">로그아웃</button>'
          : '<button class="btn btn-primary btn-block" type="button" data-action="open-auth">로그인 · 첫 비밀번호 설정</button>') +
        (state.store && state.store.mode === 'demo'
          ? '<p class="hint hint-code">데모 안내: 로그인 시트의 <b>데모 체험 계정</b>으로 바로 시작하거나 <b>' + esc(CONFIG.DEMO_MEMBER_ID) + '</b> / <b>' + esc(CONFIG.DEMO_MEMBER_PW) + '</b> 으로 로그인해 보세요. <span>— 데모 전용이에요.</span></p>'
          : '<p class="hint">임원진이 명부에 등록한 <b>학번</b>으로 로그인해 주세요. 처음이라면 시트의 <b>첫 로그인 · 비밀번호 설정</b>을 눌러 주세요.</p>') +
      '</div>' +
    '</section>';

  const isSupa = state.store && state.store.mode === 'supabase';
  const server = '' +
    '<section class="section">' +
      '<div class="section-head"><h2>서버 연동 상태</h2></div>' +
      '<div class="panel status-panel">' +
        '<div class="server-row"><span class="dot ' + (isSupa ? 'dot-live' : 'dot-demo') + '"></span><strong>' + (isSupa ? 'Supabase 실시간 모드' : '데모 모드 (이 기기에 저장)') + '</strong></div>' +
        '<p>' + (isSupa
          ? '모든 임원진·학회원이 같은 게시판과 공지를 실시간으로 함께 봐요.'
          : '지금은 이 휴대폰/브라우저에만 저장돼요. config.js에 SUPABASE_URL과 SUPABASE_ANON_KEY를 넣으면 자동으로 실시간 모드로 바뀝니다.') + '</p>' +
        '<div class="status-rows">' +
          '<div><span>모드</span><b>' + esc(CONFIG.MODE) + '</b></div>' +
          '<div><span>연결</span><b>' + (isSupa ? '연결됨' : '키 없음') + '</b></div>' +
          '<div><span>앱 버전</span><b>v' + APP_VERSION + '</b></div>' +
        '</div>' +
      '</div>' +
    '</section>';

  const foot = '' +
    '<footer class="foot">' +
      '<img src="./assets/emblem-ivory.png" alt="" width="34" height="34">' +
      '<p>HIDRA Hub · v' + APP_VERSION + ' · 제30대(30기) 27-1</p>' +
      '<p class="foot-sub">Hanyang IC Design Research Association · EST. 1998</p>' +
      '<p class="foot-sub">' + esc(GITHUB_REPO.replace('https://', '')) + '</p>' +
    '</footer>';

  const emblems = '' +
    '<section class="section">' +
      '<div class="section-head"><h2>HIDRA 공식 로고</h2><span class="section-meta">원본 2종</span></div>' +
      '<div class="emblem-grid" style="grid-template-columns:repeat(2,1fr)">' +
        '<div class="emblem-tile"><img src="./assets/logo-blue.png" alt="HIDRA 공식 로고 블루" style="width:auto;max-width:120px;height:52px;object-fit:contain"><span>공식 블루 (밝은 배경)</span></div>' +
        '<div class="emblem-tile dark"><img src="./assets/logo-white.png" alt="HIDRA 공식 로고 화이트" style="width:auto;max-width:120px;height:52px;object-fit:contain"><span>공식 화이트 (어두운 배경)</span></div>' +
      '</div>' +
    '</section>';

  return intro + introHousesHtml() + dept + introScheduleHtml() + emblems + sportBannerHtml() + studies + install + member + server + foot;
}

function hubStudiesHtml() {
  const studies = state.data.studies || [];
  if (!studies.length) {
    return '<div class="empty"><strong>등록된 스터디가 없어요</strong><p>스터디 정보가 등록되면 여기에 표시됩니다.</p></div>';
  }
  return '<div class="study-list">' + studies.map(function (s) {
    return '<article class="study-card" style="--study:' + esc(s.color || '#0038C7') + '">' +
      '<div class="study-top">' +
        '<span class="study-mark">' + esc(String(s.name || '?').slice(0, 1)) + '</span>' +
        '<div><span class="study-tag">' + esc(s.tag || '') + '</span><h3>' + esc(s.name) + '</h3></div>' +
      '</div>' +
      '<p class="study-sched">' + esc(s.schedule || '') + '</p>' +
      '<p class="study-desc">' + esc(s.description || '') + '</p>' +
    '</article>';
  }).join('') + '</div>';
}

function viewIntro() {
  const head = '' +
    '<header class="page-head">' +
      '<div><p class="eyebrow">ABOUT HIDRA</p><h1>히드라 소개</h1></div>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-action="close-intro">← 돌아가기</button>' +
    '</header>';
  return head + introContentHtml();
}

/* ============================================================
   14-a2. 뷰 — 이벤트 게시판 (v2.0 · 로그인한 학회원 누구나 글 작성 · 연락하기)
   - 글(event_board_posts)은 공개 읽기, 연락처(event_board_contacts)는
     로그인한 학회원만 get_event_board_contact 로 조회할 수 있어요.
============================================================ */

const EVENT_TAGS = ['족보·자료', '밥약', '자유·나눔', '기타'];
const EVENT_CONTACT_TYPES = ['오픈카톡', '카톡 ID', '전화번호', '인스타', '기타'];

function eventTagColor(tag) {
  if (tag === '족보·자료') return { color: '#0038C7', bg: '#E8EFFF' };
  if (tag === '밥약') return { color: '#C85A17', bg: '#FBEEE2' };
  if (tag === '자유·나눔') return { color: '#165345', bg: '#E2F2EB' };
  return { color: '#5B2A86', bg: '#F0E8F9' };
}

function eventPostsFiltered() {
  const tag = state.eventBoard.tag || '전체';
  const list = (state.data.eventPosts || []).slice();
  const out = tag === '전체' ? list : list.filter(function (p) { return p.tag === tag; });
  return out.sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
}

function eventPostCardHtml(p) {
  const tc = eventTagColor(p.tag);
  const closed = p.status === 'closed';
  const mine = !!(state.member && state.memberObj && p.author_member_id && p.author_member_id === state.memberObj.id);
  return '<article class="meetup-card event-card' + (closed ? ' is-closed' : '') + '" style="--club:#8E2448;--club-soft:#F8E6ED">' +
    '<div class="meetup-top">' +
      '<div class="post-tags">' +
        '<span class="tag" style="--tag-color:' + tc.color + ';--tag-bg:' + tc.bg + '">' + esc(p.tag || '기타') + '</span>' +
        '<span class="adm-pill ' + (closed ? 'member' : 'done') + '">' + (closed ? '마감' : '진행중') + '</span>' +
        sampleTag(p.is_sample) +
      '</div>' +
      '<span class="mini-date">' + esc(fmtShortDate(p.created_at)) + '</span>' +
    '</div>' +
    '<h3>' + esc(p.title) + '</h3>' +
    (p.body ? '<p class="meetup-desc">' + esc(p.body) + '</p>' : '') +
    '<p class="meetup-place">' + ICON.user + '<span>' + esc(authorLabel(p.author_name, p.author_year)) + '</span></p>' +
    '<div class="meetup-foot event-foot">' +
      '<div class="event-foot-left">' +
        (closed
          ? '<span class="chip-ghost">마감된 글</span>'
          : '<button class="btn btn-primary btn-sm event-contact-btn" type="button" data-action="event-contact" data-id="' + esc(p.id) + '">' + ICON.mail + '<span>연락하기</span></button>') +
        (mine
          ? '<span class="post-chat-chip">' + ICON.chat + '<span>내 글</span></span>'
          : '<button class="btn btn-soft btn-sm event-chat-btn" type="button" data-action="chat-event-post" data-id="' + esc(p.id) + '">' + ICON.chat + '<span>1:1 채팅</span></button>') +
      '</div>' +
      (mine
        ? '<span class="event-mine">' +
            '<button class="btn btn-ghost btn-sm" type="button" data-action="event-post-status" data-id="' + esc(p.id) + '" data-status="' + (closed ? 'open' : 'closed') + '">' + (closed ? '재오픈' : '마감') + '</button>' +
            '<button class="btn btn-danger-ghost btn-sm" type="button" data-action="event-post-delete" data-id="' + esc(p.id) + '" data-title="' + esc(p.title) + '">삭제</button>' +
          '</span>'
        : '') +
    '</div>' +
  '</article>';
}

function eventBoardHtml() {
  const cfg = CLUBS['이벤트'];
  const tag = state.eventBoard.tag || '전체';
  const list = eventPostsFiltered();
  const hero = '<section class="sport-hero" style="--club:#8E2448;--club-grad:linear-gradient(145deg, #5E1730 0%, #8E2448 58%, #B2456D 100%)">' +
    '<div class="sport-hero-top"><span class="sport-badge">' + esc(cfg.badge) + '</span><span class="sport-leads">' + esc(cfg.leads) + '</span></div>' +
    '<h2>' + esc(cfg.title) + ' <span>' + esc(cfg.sub) + '</span></h2>' +
    '<p>' + esc(cfg.desc) + '</p>' +
  '</section>';
  const pills = '<div class="chip-scroll">' + ['전체'].concat(EVENT_TAGS).map(function (t) {
    return '<button class="chip' + (tag === t ? ' active' : '') + '" type="button" data-action="event-post-tag" data-tag="' + esc(t) + '">' + esc(t) + '</button>';
  }).join('') + '</div>';
  const listHtml = list.length
    ? list.map(eventPostCardHtml).join('')
    : '<div class="empty"><strong>아직 이벤트 글이 없어요</strong><p>첫 글을 올려 족보·밥약·나눔을 시작해 보세요!</p></div>';
  return hero +
    '<section class="section" style="margin-top:14px">' +
      '<div class="section-head"><h2>이벤트 게시판</h2><span class="section-meta">' + list.length + '개</span></div>' +
      pills +
      '<p class="hint" style="margin:0 2px 10px">족보·자료 요청, 밥약, 자유 나눔 — <b>로그인한 학회원 누구나</b> 글을 올리고 <b>1:1 채팅</b>으로 연락해요. 기본은 앱 안 1:1 채팅(번호 비공개)이고, 연락처 메모를 남긴 글만 로그인한 학회원이 <b>연락하기</b>로 볼 수 있어요.</p>' +
      '<div class="stack">' + listHtml + '</div>' +
    '</section>' +
    '<button class="fab fab-orange" type="button" style="background:#8E2448;box-shadow:0 16px 30px -10px #8E2448aa" data-action="open-event-post-form">' + ICON.plus + '<span>글 올리기</span></button>';
}

function openEventPostSheet() {
  openSheet({
    eyebrow: 'EVENT BOARD · NEW',
    title: '이벤트 글 올리기',
    bodyHtml: '' +
      '<form data-form="event-post" autocomplete="off">' +
        '<p class="form-hint" style="margin-top:0">로그인한 학회원 누구나 올릴 수 있어요. <b>기본으로 앱 내 1:1 채팅(번호 비공개)으로 연락돼요.</b></p>' +
        '<div class="field"><span>분류 <b>*</b></span><div class="chip-wrap">' + EVENT_TAGS.map(function (t, i) {
          return '<label class="chip-check"><input type="radio" name="tag" value="' + esc(t) + '"' + (i === 0 ? ' checked' : '') + '><span>' + esc(t) + '</span></label>';
        }).join('') + '</div></div>' +
        '<label class="field"><span>제목 <b>*</b></span><input name="title" maxlength="80" placeholder="예: 25학번 전자기학1 족보 구해요!" required></label>' +
        '<label class="field"><span>내용 (선택)</span><textarea name="body" maxlength="1500" rows="4" placeholder="어떤 자료·모임인지, 언제쯤 연락 가능한지 적어 주세요."></textarea></label>' +
        '<div class="field-row">' +
          '<label class="field"><span>연락 방법 (선택)</span><select name="contact_type">' + EVENT_CONTACT_TYPES.map(function (ct) {
            return '<option value="' + esc(ct) + '">' + esc(ct) + '</option>';
          }).join('') + '</select></label>' +
          '<label class="field"><span>연락 수단 (선택 · 비공개 참고 메모)</span><input name="contact_value" maxlength="120" placeholder="비워도 돼요 (오픈카톡 · 번호 등)"></label>' +
        '</div>' +
        '<p class="form-hint"><b>기본으로 앱 내 1:1 채팅(번호 비공개)으로 연락돼요.</b> 연락 수단을 적으면 게시판에 공개되지 않고 로그인한 학회원이 <b>연락하기</b>를 눌렀을 때만 보여요.</p>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">이벤트 글 올리기</button></div>' +
      '</form>',
  });
}

function openEventContactSheet(post, contact) {
  const type = (contact && contact.contact_type) || '연락처';
  const value = String((contact && contact.contact_value) || '');
  const isUrl = /^https?:\/\//i.test(value);
  const openBtn = isUrl
    ? '<a class="btn btn-primary btn-block" href="' + esc(value) + '" target="_blank" rel="noopener noreferrer">' + esc(type) + ' 열기</a>'
    : (type === '전화번호'
        ? '<a class="btn btn-primary btn-block" href="tel:' + esc(value.replace(/[^0-9+]/g, '')) + '">전화 걸기</a>'
        : '');
  openSheet({
    eyebrow: 'EVENT BOARD · CONTACT',
    title: '연락하기',
    bodyHtml: '' +
      '<div class="detail">' +
        '<p class="detail-host"><b>' + esc(post.title) + '</b></p>' +
        '<p class="detail-host">' + esc(authorLabel(post.author_name, post.author_year)) + '</p>' +
        '<div class="panel" style="box-shadow:none;border-color:var(--line);padding:4px 14px;margin-top:10px">' +
          '<div class="info-row"><span class="info-k">' + esc(type) + '</span><span class="info-v">' + esc(value || '연락처가 없어요') + '</span></div>' +
        '</div>' +
        '<div class="form-actions" style="margin-top:12px">' +
          openBtn +
          '<button class="btn btn-soft btn-block" type="button" data-action="copy-event-contact" data-value="' + esc(value) + '">연락처 복사</button>' +
          '<button class="btn btn-ghost btn-block" type="button" data-action="close-sheet">닫기</button>' +
        '</div>' +
        '<p class="form-hint">연락은 예의 있게! 신입생·학회원 모두가 편하게 쓸 수 있도록 배려해 주세요.</p>' +
      '</div>',
  });
}

async function openEventContact(postId) {
  const post = (state.data.eventPosts || []).filter(function (p) { return p.id === postId; })[0];
  if (!post) { toast('글을 찾을 수 없어요.'); return; }
  try {
    const c = await state.store.getEventBoardContact(postId);
    if (!c || !c.contact_value) { toast('등록된 연락처가 없어요.', 'error'); return; }
    openEventContactSheet(post, c);
  } catch (err) {
    const low = String((err && err.message) || '').toLowerCase();
    if (low.indexOf('not_found') >= 0) { toast('이 글엔 연락처 메모가 없어요. 1:1 채팅 버튼으로 연락해 보세요.', 'error'); return; }
    toast('연락처를 불러오지 못했어요: ' + friendlyError(err), 'error');
  }
}

async function handleEventPostSubmit(form) {
  const fd = new FormData(form);
  const data = {
    tag: str(fd.get('tag')),
    title: str(fd.get('title')),
    body: str(fd.get('body')),
    contact_type: str(fd.get('contact_type')),
    contact_value: str(fd.get('contact_value')),
  };
  if (EVENT_TAGS.indexOf(data.tag) < 0) { showFormError(form, '분류를 선택해 주세요.'); return; }
  if (data.title.length < 2) { showFormError(form, '제목을 2자 이상 적어 주세요.'); return; }
  if (data.contact_value) {
    if (EVENT_CONTACT_TYPES.indexOf(data.contact_type) < 0) { showFormError(form, '연락 방법을 선택해 주세요.'); return; }
    if (data.contact_value.length < 2) { showFormError(form, '연락 수단을 적거나 비워 주세요. (비우면 앱 내 1:1 채팅으로만 연락해요)'); return; }
  }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '올리는 중…');
  try {
    await state.store.createEventBoardPost(data);
    closeSheet();
    await loadAll();
    state.subview = 'sport';
    state.club.seg = '이벤트';
    state.eventBoard.tag = '전체';
    render();
    toast('이벤트 글을 올렸어요!', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

/* ============================================================
   14-b. 뷰 — 스꺼러 (운동·친목 소모임 · 전용 서브뷰)
============================================================ */

function sportBannerHtml() {
  return '<button class="sport-banner" type="button" data-action="open-club" data-club="스꺼러">' +
    '<span class="sport-banner-ic">' + ICON.bolt + '</span>' +
    '<span class="sport-banner-body"><strong>모임 · 스꺼러 · 독서클럽 · 디스코드 공부방 · 번개</strong><small>운동(스꺼러부) · 독서클럽 · 디스코드 공부방(24시간) · 번개 보드</small></span>' +
    '<span class="sport-banner-arrow">›</span>' +
  '</button>';
}

function findMeetup(id) {
  return (state.data.sportMeetups || []).filter(function (m) { return m.id === id; })[0] || null;
}
function meetupClub(m) { return CLUBS[m && m.club] ? m.club : '스꺼러'; }
function sportJoined(m) {
  return (Number(m.joined_base) || 0) + (state.sportRsvpCounts[m.id] || 0);
}
function clubCfg(k) { return CLUBS[k] || CLUBS['스꺼러']; }
function filteredMeetups() {
  const clubKey = state.club.seg;
  const sports = clubCfg(clubKey).sports;
  const f = state.sport.sport;
  return (state.data.sportMeetups || []).filter(function (m) {
    if (meetupClub(m) !== clubKey) return false;
    return (f === '전체' || !sports || f === '전체' || m.sport === f);
  }).slice().sort(function (a, b) {
    return String((a.meet_date || '') + ' ' + (a.meet_time || '')).localeCompare(String((b.meet_date || '') + ' ' + (b.meet_time || '')));
  });
}
function filteredClubNotes() {
  const clubKey = state.club.seg;
  return (state.data.sportNotes || []).filter(function (n) { return meetupClub(n) === clubKey; })
    .slice().sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
}

function meetupCardHtml(m) {
  const clubKey = meetupClub(m);
  const cfg = clubCfg(clubKey);
  const joined = sportJoined(m);
  const cap = Math.max(1, Number(m.capacity) || 6);
  const pct = Math.min(100, Math.round((joined / cap) * 100));
  const mine = state.mySportRsvps.indexOf(m.id) >= 0;
  const dday = m.meet_date ? ddayLabel(m.meet_date) : '';
  const dcls = (m.meet_date && daysUntil(m.meet_date) <= 7) ? 'dday-urgent' : 'dday-open';
  let zoomRow = '';
  if (clubKey === '줌공') {
    zoomRow = state.member && m.zoom_link
      ? '<p class="meetup-place">' + ICON.video + '<span>Discord 초대 링크 · ' + esc(m.zoom_link) + '</span></p>'
      : '<p class="meetup-place">' + ICON.video + '<span>Discord 초대 링크 · 로그인 후 공개</span></p>';
  }
  return '' +
    '<article class="meetup-card" style="--club:' + cfg.color + ';--club-soft:' + cfg.soft + '">' +
      '<div class="meetup-top">' +
        '<div class="post-tags">' +
          '<span class="tag" style="--tag-color:' + cfg.color + ';--tag-bg:' + cfg.soft + '">' + esc(sportLabel(m.sport || cfg.sports[0])) + '</span>' +
          sampleTag(m.is_sample) +
          '<span class="chip-ghost">' + esc(String(m.meet_date || '').slice(5, 7)) + '/' + esc(String(m.meet_date || '').slice(8, 10)) + ' ' + esc(m.meet_time || '') + '</span>' +
        '</div>' +
        (dday ? '<span class="dday ' + dcls + '">' + esc(dday) + '</span>' : '') +
      '</div>' +
      '<h3>' + esc(m.title) + '</h3>' +
      '<p class="meetup-place">' + ICON.pin + '<span>장소 · ' + esc(m.place || '미정') + '</span></p>' +
      (m.creator_name ? '<p class="meetup-place">' + ICON.user + '<span>연 사람 · ' + esc(authorLabel(m.creator_name, m.creator_year || '')) + '</span></p>' : '') +
      zoomRow +
      (m.description ? '<p class="meetup-desc">' + esc(m.description) + '</p>' : '') +
      '<div class="meetup-foot">' +
        '<div class="seat">' +
          '<div class="seat-head"><span>참가</span><strong>' + joined + '/' + cap + '명</strong></div>' +
          '<div class="seat-bar sport-bar"><i style="width:' + pct + '%"></i></div>' +
        '</div>' +
        '<button class="btn ' + (mine ? 'btn-ghost' : 'btn-primary') + ' btn-sm club-btn" type="button" data-action="join-meetup" data-id="' + esc(m.id) + '">' + (mine ? '참가 취소' : '참가 신청') + '</button>' +
      '</div>' +
    '</article>';
}

function sportNoteHtml(n) {
  const clubKey = meetupClub(n);
  const cfg = clubCfg(clubKey);
  const isNotice = n.kind === '공지';
  return '' +
    '<article class="mini-card">' +
      '<div class="mini-top">' +
        '<div class="post-tags">' +
          '<span class="tag" style="--tag-color:' + (isNotice ? cfg.color : '#165345') + ';--tag-bg:' + (isNotice ? cfg.soft : '#E2F2EB') + '">' + esc(n.kind || '기록') + '</span>' +
          sampleTag(n.is_sample) +
        '</div>' +
        '<span class="mini-date">' + esc(fmtShortDate(n.created_at)) + '</span>' +
      '</div>' +
      '<h3>' + esc(n.title) + '</h3>' +
      '<p class="mini-sub" style="white-space:pre-line;color:var(--ink-2)">' + esc(n.body) + '</p>' +
    '</article>';
}

/* v2.0.6 — Discord 공식 서버 위젯 실시간 조회 (24/7 자동 · 봇 서버/토큰 불필요) */
/* v2.3.6 — 보안: 초대 링크는 클라이언트에 절대 하드코딩하지 않음 (로그인 후 서버 RPC get_discord_invite_url 로만 받음) */
const DISCORD_GUILD_ID = '1587824117346734134';
const DISCORD_WIDGET_URL = 'https://discord.com/api/guilds/' + DISCORD_GUILD_ID + '/widget.json';

async function fetchDiscordWidgetLive() {
  const base = {
    demo: false, configured: true, source: 'widget',
    total_count: 0, online_count: 0,
    channels: [], participants: [], updated_at: new Date().toISOString(),
  };
  try {
    const res = await fetch(DISCORD_WIDGET_URL, { cache: 'no-store' });
    if (!res.ok) return base;
    const j = await res.json();
    const chMap = {};
    const chList = Array.isArray(j.channels) ? j.channels : [];
    chList.forEach(function (c) { chMap[String(c.id)] = c.name || '음성 채널'; });
    const members = Array.isArray(j.members) ? j.members : [];
    const voice = members.filter(function (m) { return !!m.channel_id; }).map(function (m) {
      return {
        display_name: m.username || '공부러',
        channel_name: chMap[String(m.channel_id)] || '음성 채널',
        status: m.status || 'online',
        avatar_url: m.avatar_url || '',
      };
    });
    base.channels = chList.map(function (c) { return c.name || '음성 채널'; });
    base.online_count = Number(j.presence_count) || members.length || 0;
    base.participants = voice;
    base.total_count = voice.length;
    return base;
  } catch (_) {
    return base;
  }
}

/* v2.0.6 — 어플 가입일 기준 디데이 (예: HIDRA💙 D+ 00) */
function memberDplusLabel() {
  const m = state.memberObj;
  const raw = m && m.created_at ? Date.parse(m.created_at) : NaN;
  if (!Number.isFinite(raw)) return 'HIDRA💙 D+ 01';
  const kstDay = function (ms) {
    const d = new Date(ms + 9 * 3600000);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  };
  /* 가입한 날이 1일! */
  const diff = Math.max(0, Math.floor((kstDay(Date.now()) - kstDay(raw)) / 86400000)) + 1;
  return 'HIDRA💙 D+ ' + String(diff).padStart(2, '0');
}


/* v2.0.8 — 다음 행사 일정 한 줄 요약 */
function nextEventSummary() {
  const evs = (state.data && Array.isArray(state.data.events)) ? state.data.events : [];
  const today = todayStr();
  const upcoming = evs
    .filter(function (e) { return e && e.starts_on && e.date_precision !== 'month' && String(e.starts_on).slice(0, 10) >= today && e.status !== '취소'; })
    .sort(function (a, b) { return String(a.starts_on).localeCompare(String(b.starts_on)); });
  if (!upcoming.length) return '다가오는 일정이 없어요';
  const ev = upcoming[0];
  const shortTitle = String(ev.title || '').replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  const d = String(ev.starts_on).slice(5, 10);
  const md = d.replace('-', '/').replace(/^0/, '').replace(/\/0/, '/');
  return '다음 일정 ' + shortTitle + ' (' + md + ')';
}
function discordLiveHtml() {
  const live = state.discordLive;
  const on = !!state.zoomMine;
  const cnt = Number(state.zoomCount) || 0;
  const isDemo = !!(live && live.demo);
  const total = (live && live.total_count != null) ? Number(live.total_count) || 0 : 0;
  const parts = (live && Array.isArray(live.participants)) ? live.participants.slice(0, 5) : [];

  let listHtml = '';
  if (parts.length) {
    listHtml = '<div class="discord-live-list">' + parts.map(function (p) {
      const mins = Number(p.minutes) || 0;
      const rightTxt = mins > 0 ? (mins >= 60 ? (Math.floor(mins / 60) + '시간 ' + (mins % 60) + '분') : (mins + '분')) : '공부 중';
      return '<div class="discord-live-row">' +
        '<span class="discord-live-dot" aria-hidden="true"></span>' +
        '<span class="discord-live-name">' + esc(p.display_name || '공부러') + '</span>' +
        '<span class="discord-live-ch">' + esc(p.channel_name || '') + '</span>' +
        '<span class="discord-live-min">' + esc(rightTxt) + '</span>' +
      '</div>';
    }).join('') + '</div>';
  }

  const onlineCnt = Number(live && live.online_count) || 0;
  const headline = total > 0
    ? ('지금 공부 중 <b>' + total + '명</b>')
    : '지금은 공부 중인 사람이 없어요';
  const subline = total > 0
    ? 'Discord 음성 채널에 들어오면 자동으로 집계돼요.'
    : ('서버 온라인 <b>' + onlineCnt + '명</b> · 음성 채널에 들어오면 자동으로 여기에 떠요.');

  /* v2.3.6 — 초대 링크는 로그인한 학회원에게만 서버 RPC 로 받아 열기 (비로그인은 로그인 안내) */
  const joinBtn = state.member
    ? '<button class="btn btn-dark btn-block discord-join-btn" type="button" data-action="discord-join">' + ICON.video + '<span>Discord 공부방 입장</span></button>'
    : '<button class="btn btn-dark btn-block discord-join-btn" type="button" data-action="discord-join">' + ICON.lock + '<span>로그인 후 Discord 공부방 입장</span></button>';

  return '' +
    '<section class="zoom-check discord-card" aria-live="polite">' +
      '<div class="zoom-check-in">' +
        '<span class="zoom-dot' + (total > 0 ? ' on' : '') + '"></span>' +
        '<div><p class="zoom-eye">DISCORD STUDY · 24시간 자동 연동</p>' +
        '<h3>' + headline + '</h3>' +
        '<p class="zoom-sub">' + subline + '</p></div>' +
      '</div>' +
      listHtml +
      joinBtn +
      '<p class="zoom-note">따로 버튼을 누를 필요 없이 <b>음성 채널 입장 시 자동 반영</b>돼요. (오프라인 표시·최대 5분 반영 지연 가능) · 초대 링크는 <b>학회원 로그인 후</b> 열려요.</p>' +
    '</section>';
}

/* ============================================================
   v2.3.6 — 👑 이달의 디공왕 (디스코드 공부방 공부 시간 순위표 · 주/달/학기)
   - get_study_leaderboard (anon 허용 · PII 0건): 연결 회원은 `{YY}학번 {이름} · HOUSE`, 미연결은 디스코드 닉네임만
   - 공부 시간은 5분 단위(실제 음성 채널 channel_id 참가자만) 자동 적립된 값만 표시
============================================================ */
const STUDY_PERIODS = [
  { key: 'week', label: '주' },
  { key: 'month', label: '달' },
  { key: 'semester', label: '학기' },
];
function fmtStudyTime(sec) {
  const mins = Math.max(0, Math.floor((Number(sec) || 0) / 60));
  return Math.floor(mins / 60) + 'h ' + (mins % 60) + 'm';
}
function studyMyNickname() {
  const m = state.memberObj || {};
  return String(m.discord_username || '').trim();
}
function studyRowIsMine(row) {
  const mine = studyMyNickname().toLowerCase();
  if (!mine || !row) return false;
  return String(row.discord_name || '').trim().toLowerCase() === mine;
}
function studyDisplayName(row) {
  if (!row) return '';
  if (row.linked && row.label) return row.label;
  return row.discord_name || '공부러';
}
function studyKingInnerHtml() {
  const st = state.study;
  const period = st.period || 'month';
  const segs = '<div class="seg seg-3 study-seg" role="tablist" aria-label="디공왕 기간">' +
    STUDY_PERIODS.map(function (p) {
      return '<button class="seg-btn' + (period === p.key ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (period === p.key) + '" data-action="study-period" data-period="' + p.key + '">' + p.label + '</button>';
    }).join('') + '</div>';
  const d = st.data;
  let body = '';
  if (st.loading && !d) {
    body = '<div class="study-empty"><span class="spinner"></span>순위표를 불러오는 중…</div>';
  } else if (st.error || !d) {
    body = '<div class="study-empty">순위표를 불러오지 못했어요. 잠시 후 다시 열어 보세요.</div>';
  } else {
    const rows = Array.isArray(d.rows) ? d.rows.slice() : [];
    if (!rows.length) {
      body = '<div class="study-empty"><strong>아직 기록이 없어요.</strong>디스코드 공부방 음성 채널에 들어가 공부하면 5분 단위로 자동 적립돼요.</div>';
    } else {
      const medal = { 1: '🥇', 2: '🥈', 3: '🥉' };
      const podCls = { 1: 'p1', 2: 'p2', 3: 'p3' };
      const top3 = rows.slice(0, 3);
      const podiumOrder = [top3[1], top3[0], top3[2]].filter(Boolean);
      const podiumHtml = '<div class="sk-podium">' + podiumOrder.map(function (r) {
        const mine = studyRowIsMine(r);
        return '<div class="sk-pod ' + (podCls[r.rank] || 'p3') + (mine ? ' mine' : '') + '">' +
          '<span class="sk-pod-rank">' + (medal[r.rank] || ('#' + r.rank)) + '</span>' +
          '<span class="sk-pod-name">' + esc(studyDisplayName(r)) + '</span>' +
          (r.house ? '<span class="sk-house-tag">' + esc(r.house) + '</span>' : '') +
          '<span class="sk-pod-time">' + esc(fmtStudyTime(r.total_seconds)) + '</span>' +
        '</div>';
      }).join('') + '</div>';
      const listHtml = '<div class="sk-list">' + rows.map(function (r) {
        const mine = studyRowIsMine(r);
        return '<div class="sk-row' + (mine ? ' mine' : '') + (r.rank <= 3 ? ' top' : '') + '">' +
          '<span class="sk-rank">' + esc(String(r.rank)) + '</span>' +
          '<span class="sk-name">' + esc(studyDisplayName(r)) + (mine ? ' <em>나</em>' : '') + '</span>' +
          (r.house ? '<span class="sk-house-tag">' + esc(r.house) + '</span>' : '') +
          '<span class="sk-time">' + esc(fmtStudyTime(r.total_seconds)) + '</span>' +
        '</div>';
      }).join('') + '</div>';
      body = podiumHtml + listHtml;
    }
  }
  const nick = studyMyNickname();
  const mineRow = (d && Array.isArray(d.rows)) ? d.rows.filter(studyRowIsMine)[0] : null;
  const linkHtml = '<div class="sk-link-row">' +
    '<div class="sk-link-info">' + (nick
      ? '<strong>' + esc(nick) + '</strong><small>' + (mineRow ? '현재 ' + esc(d.label || '') + ' ' + esc(String(mineRow.rank)) + '위 · ' + esc(fmtStudyTime(mineRow.total_seconds)) : '아직 이 기간 순위 기록이 없어요') + '</small>'
      : '<strong>내 디스코드 닉네임 연결</strong><small>닉네임을 연결하면 순위표에 <b>{YY}학번 이름 · HOUSE</b>로 표시돼요.</small>') + '</div>' +
    '<button class="btn btn-soft btn-sm sk-link-btn" type="button" data-action="study-link">' + (nick ? '변경' : '내 디스코드 닉네임 연결') + '</button>' +
  '</div>';
  const label = d && d.label ? d.label : '';
  return '<section class="study-king" aria-live="polite">' +
    '<div class="sk-head"><span class="sk-crown" aria-hidden="true">👑</span><div class="sk-title"><strong>이달의 디공왕</strong><small>' + esc((label ? label + ' · ' : '') + '디스코드 공부방 음성 채널 공부 시간') + '</small></div></div>' +
    segs + body + linkHtml +
    '<p class="sk-note">음성 채널에 들어가 공부하면 5분마다 자동 적립돼요. (온라인만 표시된 경우·봇 없음)</p>' +
  '</section>';
}
function studyKingHtml() {
  return '<div id="study-king-body">' + studyKingInnerHtml() + '</div>';
}
function patchStudyKingDom() {
  const box = document.getElementById('study-king-body');
  if (box) box.innerHTML = studyKingInnerHtml();
}
let studyBoardLoading = false;
async function loadStudyBoard() {
  if (studyBoardLoading) return;
  if (!state.store || typeof state.store.getStudyLeaderboard !== 'function') return;
  const period = state.study.period || 'month';
  studyBoardLoading = true;
  state.study.loading = true;
  patchStudyKingDom();
  try {
    const res = await state.store.getStudyLeaderboard(period);
    if ((state.study.period || 'month') === period) {
      state.study.data = (res && typeof res === 'object') ? res : null;
      state.study.error = !state.study.data;
    }
  } catch (e) {
    if ((state.study.period || 'month') === period) state.study.error = true;
  } finally {
    studyBoardLoading = false;
    state.study.loading = false;
    patchStudyKingDom();
    /* 로딩 중에 기간 탭을 바꾼 경우 → 바뀐 기간으로 다시 조회 */
    if ((state.study.period || 'month') !== period) loadStudyBoard();
  }
}

function viewSport() {
  const seg = CLUBS[state.club.seg] ? state.club.seg : '스꺼러';
  const cfg = clubCfg(seg);
  const head = '' +
    '<header class="page-head">' +
      '<div><p class="eyebrow" style="color:' + cfg.color + '">HIDRA CLUBS</p><h1>소모임</h1></div>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-action="close-subview">← 돌아가기</button>' +
    '</header>';

  const segs = '' +
    '<div class="seg seg-4 club-seg" role="tablist" aria-label="소모임 선택">' +
      ['스꺼러', '독서클럽', '줌공', '번개'].map(function (k) {
        const c = CLUBS[k];
        return '<button class="seg-btn' + (seg === k ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (seg === k) + '" data-action="club-seg" data-seg="' + esc(k) + '" style="--club-c:' + c.color + '">' + esc(clubTabLabel(k)) + '</button>';
      }).join('') +
    '</div>';

  /* v2.0 — 이벤트 게시판: 로그인한 학회원 누구나 글을 올리는 전용 보드 */
  if (seg === '이벤트') return head + segs + eventBoardHtml();

  const hero = '' +
    '<section class="sport-hero" style="--club:' + cfg.color + ';--club-grad:' + cfg.grad + '">' +
      '<div class="sport-hero-top"><span class="sport-badge">' + esc(cfg.badge) + '</span><span class="sport-leads">' + esc(cfg.leads) + '</span></div>' +
      '<h2>' + esc(cfg.title) + ' <span>' + esc(cfg.sub) + '</span></h2>' +
      '<p>' + esc(cfg.desc) + '</p>' +
    '</section>';

  const sports = cfg.sports || [];
  const chips = sports.length > 1
    ? ['전체'].concat(sports).map(function (sp) {
        return '<button class="chip' + (state.sport.sport === sp ? ' active sport-active' : '') + '" style="' + (state.sport.sport === sp ? 'background:' + cfg.color + ';border-color:' + cfg.color : '') + '" type="button" data-action="sport-filter" data-sport="' + esc(sp) + '">' + esc(sportLabel(sp)) + '</button>';
      }).join('')
    : '';

  const meetups = filteredMeetups();
  const listHtml = meetups.length
    ? meetups.map(meetupCardHtml).join('')
    : '<div class="empty"><strong>' + esc(cfg.emptyText) + '</strong><p>' + esc(cfg.emptySub) + '</p></div>';

  const board = '' +
    '<section class="section" style="margin-top:14px">' +
      '<div class="section-head"><h2>' + esc(cfg.boardTitle) + '</h2><span class="section-meta">' + meetups.length + '개</span></div>' +
      (chips ? '<div class="chip-scroll">' + chips + '</div>' : '') +
      '<div class="stack">' + listHtml + '</div>' +
    '</section>';

  const notes = filteredClubNotes();
  const notesHtml = '' +
    '<section class="section">' +
      '<div class="section-head"><h2>' + esc(cfg.notesTitle) + '</h2><span class="section-meta">' + notes.length + '개</span></div>' +
      (notes.length
        ? '<div class="stack">' + notes.map(sportNoteHtml).join('') + '</div>'
        : '<div class="empty-mini"><strong>아직 기록이 없어요.</strong>' + esc(cfg.noteEmpty) + '</div>') +
      '<p class="hint center" style="margin-top:10px">' + esc(cfg.notesTitle) + '은 임원진이 작성·수정해요. (일반 어플은 읽기 전용)</p>' +
    '</section>';

  /* v2.0 — 독서클럽은 일반 학회원에게 읽기 + 참가 신청만 열어 둡니다. (이달의 책 · 모임 열기는 임원진 어플에서) */
  const clubOnly = seg === '독서클럽';
  const fab = clubOnly
    ? '<div class="club-readonly-note">독서클럽의 이달의 책 · 모임 공지는 <b>임원진</b>이 등록해요. 학회원은 참가 신청만 할 수 있어요.</div>'
    : '<button class="fab fab-orange" type="button" style="background:' + cfg.color + ';box-shadow:0 16px 30px -10px ' + cfg.color + 'aa" data-action="open-meetup-form">' + ICON.plus + '<span>' + esc(cfg.formBtn) + '</span></button>';

  return head + segs + hero + (seg === '줌공' ? (discordLiveHtml() + studyKingHtml()) : '') + board + notesHtml + fab;
}

function openJoinMeetupSheet(m) {
  const cfg = clubCfg(meetupClub(m));
  openSheet({
    eyebrow: cfg.title,
    title: '참가 신청',
    bodyHtml: '' +
      '<p class="form-hint" style="margin-top:4px"><b>' + esc(m.title) + '</b><br>' + esc(m.meet_date) + ' ' + esc(m.meet_time || '') + ' · ' + esc(m.place || '') + ' · ' + sportJoined(m) + '/' + (Number(m.capacity) || 6) + '명</p>' +
      (meetupClub(m) === '줌공' && m.zoom_link ? '<p class="form-hint">Discord · <b>' + esc(m.zoom_link) + '</b></p>' : '') +
      '<form data-form="meetup-join" data-id="' + esc(m.id) + '">' +
        '<label class="switch-row"><input type="checkbox" name="show_phone"' + (state.profile.show_phone ? ' checked' : '') + '><span class="switch-ui" aria-hidden="true"></span>' +
          '<span>전화번호 공개 허용<small>기본 OFF. 켜면 로그인한 학회원에게 내 전화번호가 보여요.</small></span></label>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">참가 신청하기</button></div>' +
      '</form>',
  });
}

function openMeetupFormSheet() {
  const seg = CLUBS[state.club.seg] ? state.club.seg : '스꺼러';
  const cfg = clubCfg(seg);
  const sports = cfg.sports || ['기타'];
  openSheet({
    eyebrow: 'NEW · ' + cfg.title,
    title: cfg.formBtn,
    bodyHtml: '' +
      '<form data-form="meetup" data-club="' + esc(seg) + '">' +
        (sports.length > 1
          ? '<div class="field"><span>분류 <b>*</b></span><div class="chip-wrap">' + sports.map(function (sp, i) {
              return '<label class="chip-check"><input type="radio" name="sport" value="' + esc(sp) + '"' + (i === 0 ? ' checked' : '') + '><span>' + esc(sp) + '</span></label>';
            }).join('') + '</div></div>'
          : '<input type="hidden" name="sport" value="' + esc(sports[0]) + '">') +
        '<label class="field"><span>제목 <b>*</b></span><input name="title" maxlength="60" placeholder="' + esc(cfg.formPlaceholder) + '" required></label>' +
        '<div class="field-row">' +
          '<label class="field"><span>날짜 <b>*</b></span><input name="meet_date" type="date" min="' + todayStr() + '" required></label>' +
          '<label class="field"><span>시간 <b>*</b></span><input name="meet_time" type="time" required></label>' +
        '</div>' +
        '<label class="field"><span>장소 <b>*</b></span><input name="place" maxlength="60" placeholder="' + esc(cfg.placePlaceholder) + '" required></label>' +
        '<label class="field"><span>정원 <b>*</b></span><input name="capacity" type="number" min="2" max="20" value="6" inputmode="numeric" required></label>' +
        (seg === '줌공' ? '<label class="field"><span>Discord 초대 링크 (선택 · 예: https://discord.gg/...)</span><input name="zoom_link" maxlength="300" placeholder="https://discord.gg/..."></label>' : '') +
        '<label class="field"><span>설명 (선택)</span><textarea name="description" maxlength="600" rows="4" placeholder="' + esc(cfg.descPlaceholder) + '"></textarea></label>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">' + esc(cfg.formBtn) + '</button></div>' +
      '</form>',
  });
}

/* ---------- 스탬프 적립 (QR·행사 코드 / 실물 스티커 사진 인증) ---------- */

function nextStampNumber() {
  for (let n = 1; n <= 10; n++) {
    if (state.profile.stamps.indexOf(n) < 0) return n;
  }
  return 0;
}

function readImageThumb(file, maxSide, cb) {
  try {
    const reader = new FileReader();
    reader.onload = function () {
      const img = new Image();
      img.onload = function () {
        try {
          const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
          const w = Math.max(1, Math.round((img.width || 1) * scale));
          const h = Math.max(1, Math.round((img.height || 1) * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          cb(canvas.toDataURL('image/jpeg', 0.72));
        } catch (e) {
          cb(typeof reader.result === 'string' ? reader.result : '');
        }
      };
      img.onerror = function () { cb(''); };
      img.src = String(reader.result);
    };
    reader.onerror = function () { cb(''); };
    reader.readAsDataURL(file);
  } catch (e) {
    cb('');
  }
}

function openStampSheet() {
  if (!state.member) { requireMember('스탬프 적립은 로그인 후 가능해요.', { type: 'stamp-add' }); return; }
  const pending = (state.stampRequests || []).length;
  const demo = state.store && state.store.mode === 'demo';
  openSheet({
    eyebrow: 'STAMP',
    title: '스탬프 적립',
    bodyHtml: '' +
      '<p class="form-hint" style="margin-top:2px">현재 스탬프 <b>' + state.profile.stamps.length + ' / 10</b> · ' + esc(cardProgressText()) + '</p>' +
      '<div class="stamp-opt">' +
        '<h3>QR · 행사 코드 적립 <span class="head-chip">추천</span></h3>' +
        '<p>행사장에 게시된 4자리 코드를 입력하면 적립돼요. 사진 재사용을 막을 수 있어 보상 공정성에 좋아요.</p>' +
        '<form data-form="stamp-code">' +
          '<label class="field"><span>행사 코드 (4자리)</span><input name="code" inputmode="numeric" maxlength="8" placeholder="예: 2701" autocomplete="off" required></label>' +
          (demo
            ? '<p class="form-hint">데모 체험 코드: <b>' + esc(CONFIG.DEMO_STAMP_CODE) + '</b> (데모 전용 · 실제 배포 시 Supabase 코드 테이블 사용)</p>'
            : '<p class="form-hint">행사마다 운영진이 공유하는 코드를 입력해 주세요.</p>') +
          '<p class="form-error" data-error></p>' +
          '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">코드로 적립하기</button></div>' +
        '</form>' +
      '</div>' +
      '<div class="stamp-opt">' +
        '<h3>실물 스티커 사진 인증</h3>' +
        '<p>실물 학회원증 뒷면 스티커를 찍어 올려요. 사진은 자동으로 확정되지 않고 <b>임원진 확인 후 확정</b>돼요. (사진 자동 판별은 위조를 막을 수 없어 참고용으로만 써요)</p>' +
        '<form data-form="stamp-photo">' +
          '<label class="field"><span>스티커 사진</span><input id="stamp-photo-input" name="photo" type="file" accept="image/*" capture="environment"></label>' +
          '<div id="stamp-photo-preview" class="photo-preview" hidden></div>' +
          '<label class="field"><span>메모 (선택)</span><input name="note" maxlength="100" placeholder="예: 3/9 개총 참석 스티커"></label>' +
          (demo ? '<p class="form-hint">데모 모드에서는 사진이 이 기기에만 저장돼요.</p>' : '<p class="form-hint">사진은 기기에만 보관되고, 임원진에게는 확인 요청만 전달돼요.</p>') +
          '<p class="form-error" data-error></p>' +
          '<div class="form-actions"><button class="btn btn-soft btn-block" type="submit">임원진 확인 요청 보내기</button></div>' +
        '</form>' +
      '</div>' +
      (pending ? '<div class="panel" style="margin-top:12px;padding:11px 13px"><p class="form-hint" style="margin:0">확인 대기 중인 사진 인증 <b>' + pending + '건</b> — 임원진이 확인하면 스탬프가 확정돼요.</p></div>' : ''),
  });
}


/* ============================================================
   14-e. 에리카 라운지 — 대회·대외활동 자동 피드 + 오늘의 에리카 학식 (v2.3.3)
   - 로그인 없이 누구나: GitHub Pages 정적 JSON (data/opportunities.json · data/cafeteria.json)
   - Supabase DB 부하 0 · 트래픽 0 · 서버비 0
   - 원문 본문은 저장하지 않음: 제목 · 마감일 · 상태 · 분야 · 출처 · 원문 URL 만 표시
============================================================ */

/* v2.3.6 — 🔖 저장함 N 칩을 맨 앞으로: 저장함 · 전자·반도체 추천 · 전체 · 대회·공모전 · … */
const OPP_FILTERS = [
  { key: 'saved', label: '🔖 저장함' },
  { key: 'ee', label: '전자·반도체 추천' },
  { key: 'all', label: '전체' },
  { key: 'contest', label: '대회·공모전' },
  { key: 'activity', label: '대외활동' },
  { key: 'academic', label: '학술·CDC' },
  { key: 'recruit', label: '인턴·채용' },
  { key: 'education', label: '교육·부트캠프' },
  { key: 'scholarship', label: '장학·지원' },
];
const OPP_CAT_META = {
  contest: { color: '#0038C7', bg: '#E8EFFF' },
  activity: { color: '#165345', bg: '#E2F2EB' },
  academic: { color: '#5B2A86', bg: '#F0E8F9' },
  recruit: { color: '#C85A17', bg: '#FBEEE2' },
  education: { color: '#8E2448', bg: '#F9E7EE' },
  scholarship: { color: '#7A5C0B', bg: '#FBF1D2' },
};
const OPP_STATUS_LABEL = { open: '진행중', soon: '마감임박', upcoming: '접수예정', always: '상시', closed: '마감' };
const CAFE_HANYANGNYANG = 'https://www.hanyang.life/';
const CAFE_OFFICIAL = 'https://www.hanyang.ac.kr/re1';

let campusFeedPromise = null;

function kstTodayStr() {
  try {
    const now = new Date();
    const k = new Date(now.getTime() + (now.getTimezoneOffset() * 60000) + (9 * 3600000));
    return k.getFullYear() + '-' + pad2(k.getMonth() + 1) + '-' + pad2(k.getDate());
  } catch (e) { return todayStr(); }
}
function oppDaysLeft(it) {
  if (!it || !it.deadline) return null;
  const a = kstTodayStr().split('-').map(Number);
  const b = String(it.deadline).split('-').map(Number);
  if (b.length < 3 || isNaN(b[0])) return null;
  const t = Date.UTC(a[0], a[1] - 1, a[2]);
  const d = Date.UTC(b[0], b[1] - 1, b[2]);
  return Math.round((d - t) / 86400000);
}
function oppStatus(it) {
  const d = oppDaysLeft(it);
  if (d === null) return (it && it.status === 'upcoming') ? 'upcoming' : ((it && it.status === 'closed') ? 'closed' : 'always');
  if (d < 0) return 'closed';
  if (it.start) {
    const s = oppDaysLeft({ deadline: it.start });
    if (s !== null && s > 0) return 'upcoming';
  }
  if (d <= 7) return 'soon';
  return 'open';
}
function oppDdayText(it) {
  const d = oppDaysLeft(it);
  const st = oppStatus(it);
  if (d === null) return st === 'upcoming' ? '예정' : '상시';
  if (st === 'closed') return '마감';
  if (d === 0) return 'D-DAY';
  return 'D-' + d;
}
function oppSortRank(it) {
  /* v2.3.14 — soon=0 이 falsy 라서 `|| 5` 로 5위로 밀리던 버그 수정 (D-7 이내 공고가 D-8 이후보다 아래에 있던 문제) */
  const st = oppStatus(it);
  const r = ({ soon: 0, open: 1, upcoming: 2, always: 3, closed: 9 })[st];
  return r === undefined ? 5 : r;
}
function oppSortByDeadline(a, b) {
  const ra = oppSortRank(a), rb = oppSortRank(b);
  if (ra !== rb) return ra - rb;
  return String(a.deadline || '9999-12-31').localeCompare(String(b.deadline || '9999-12-31'));
}
function oppIdNum(it) {
  const m = String(it && it.id || '').match(/(\d+)\s*$/);
  return m ? Number(m[1]) : 0;
}
function oppSortByLatest(a, b) {
  const pa = String(a.posted || ''), pb = String(b.posted || '');
  if (pa !== pb) return pb.localeCompare(pa);
  return oppIdNum(b) - oppIdNum(a);
}
/* v2.3.5 — 저장 수(인기순) 정렬: 공개 저장 수 많은 순 → 같으면 마감 임박순 */
function oppBookmarkCount(id) {
  const n = Number(state.opp.counts[String(id)]);
  return isFinite(n) && n > 0 ? n : 0;
}
function oppIsSaved(id) {
  return (state.opp.mine || []).indexOf(String(id)) >= 0;
}
function savedOppCount() { return (state.opp.mine || []).length; }
function oppSortByPopular(a, b) {
  const ca = oppBookmarkCount(a.id), cb = oppBookmarkCount(b.id);
  if (ca !== cb) return cb - ca;
  return oppSortByDeadline(a, b);
}
function filteredOpps() {
  const data = state.opp.data;
  if (!data || !Array.isArray(data.items)) return [];
  const f = state.opp.filter;
  const q = collapseSpaces(state.opp.q || '').toLowerCase();
  const mine = {};
  (state.opp.mine || []).forEach(function (id) { mine[String(id)] = true; });
  const list = data.items.filter(function (it) {
    if (!it || !it.title) return false;
    if (f === 'saved') {
      /* 저장함: 내가 저장한 공고만 · 마감된 공고도 내가 저장한 것이면 함께 보여 준다 */
      if (!mine[String(it.id)]) return false;
    } else {
      const st = oppStatus(it);
      if (st === 'closed') return false;
      if (f === 'ee') { if (!it.is_ee_semi) return false; }
      else if (f !== 'all') { if (it.category !== f) return false; }
    }
    if (q) {
      const hay = (it.title + ' ' + (it.host || '') + ' ' + (it.source_name || '') + ' ' + ((it.fields || []).join(' ')) + ' ' + ((it.tags || []).join(' '))).toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  });
  if (state.opp.sort === 'latest') list.sort(oppSortByLatest);
  else if (state.opp.sort === 'popular') list.sort(oppSortByPopular);
  else list.sort(oppSortByDeadline);
  return list;
}
function oppCardHtml(it) {
  const st = oppStatus(it);
  const cat = OPP_CAT_META[it.category] || OPP_CAT_META.contest;
  const fields = (it.fields || []).slice(0, 3).map(function (f) { return '<span class="opp-field">' + esc(f) + '</span>'; }).join('');
  const statusCls = st === 'soon' ? 'urgent' : (st === 'upcoming' ? 'wait' : (st === 'always' ? 'always' : 'open'));
  let dateLine = '';
  if (it.deadline) dateLine = '마감 ' + it.deadline + (st === 'upcoming' && it.start ? ' · 접수시작 ' + it.start : '');
  else dateLine = OPP_STATUS_LABEL[st] || '';
  return '<article class="opp-card' + (st === 'soon' ? ' is-soon' : '') + '" data-opp-id="' + esc(it.id) + '">' +
    '<div class="opp-card-top">' +
      '<span class="opp-cat" style="color:' + cat.color + ';background:' + cat.bg + '">' + esc(it.category_label || cat.label || '공고') + '</span>' +
      (it.is_ee_semi ? '<span class="opp-ee">⚡ 전자·반도체</span>' : '') +
      '<span class="opp-dday ' + statusCls + '" title="' + esc(OPP_STATUS_LABEL[st] || '') + '">' + esc(oppDdayText(it)) + '</span>' +
    '</div>' +
    '<h3 class="opp-title">' + esc(it.title) + '</h3>' +
    '<p class="opp-meta">' +
      '<span class="opp-src">' + esc(it.source_name || '') + '</span>' +
      (it.host ? '<span> · ' + esc(it.host) + '</span>' : '') +
      '<span> · ' + esc(dateLine) + '</span>' +
    '</p>' +
    (fields ? '<div class="opp-fields">' + fields + '</div>' : '') +
    '<div class="opp-actions">' +
      oppBookmarkBtnHtml(it) +
      '<a class="opp-btn opp-btn-ghost" href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer">원문 보기 ↗</a>' +
      '<button class="opp-btn opp-btn-primary" type="button" data-action="opp-to-team" data-id="' + esc(it.id) + '">이 공고로 조원 구하기 →</button>' +
    '</div>' +
  '</article>';
}
/* v2.3.5 — 🔖 저장 버튼: 저장 수가 0이면 ‘🔖 저장’, 1 이상이면 ‘🔖 저장 3’ / 저장된 상태 ‘🔖 저장됨 3’ */
function oppBookmarkBtnHtml(it) {
  const id = String(it.id);
  const saved = oppIsSaved(id);
  const n = oppBookmarkCount(id);
  const base = saved ? '🔖 저장됨' : '🔖 저장';
  const label = n > 0 ? base + ' ' + n.toLocaleString() : base;
  return '<button class="opp-btn opp-btn-save' + (saved ? ' is-saved' : '') + '" type="button" data-action="opp-bookmark" data-id="' + esc(id) + '" aria-pressed="' + (saved ? 'true' : 'false') + '" aria-label="' + (saved ? '관심 공고 저장 해제' : '관심 공고 저장') + '" title="' + (saved ? '눌러서 저장 취소' : '눌러서 관심 공고로 저장') + '">' + esc(label) + '</button>';
}
/* v2.3.4 — 홈 배너 바로 아래 큰 CTA 카드: 대회·대외활동 자동 피드 바로가기 (건수는 opportunities.json 에서 동적) */
function oppCtaCounts() {
  const s = state.opp;
  if (!s.ready || s.error || !s.data) return null;
  const items = Array.isArray(s.data.items) ? s.data.items : [];
  const total = Number(s.data.total != null ? s.data.total : items.length) || 0;
  let ee = Number(s.data.ee_count);
  if (!isFinite(ee)) ee = items.filter(function (it) { return it && it.is_ee_semi; }).length;
  return { ee: ee, total: total };
}
function oppCtaSubText() {
  const cnt = oppCtaCounts();
  if (!cnt) return state.opp.ready ? '매일 06:30 자동 업데이트 · 대회·공모전·대외활동 모음' : '대회·공모전 소식을 불러오는 중…';
  return '전자·반도체 추천 ' + cnt.ee.toLocaleString() + '건 · 전체 ' + cnt.total.toLocaleString() + '건 자동 업데이트';
}
function oppCtaInnerHtml() {
  return '<button class="opp-cta" type="button" data-action="open-opportunities" aria-label="대회·대외활동 자동 피드 바로 보기">' +
    '<span class="opp-cta-top">' +
      '<span class="opp-cta-ic" aria-hidden="true">🏆</span>' +
      '<span class="opp-cta-title">대회 · 대외활동</span>' +
      '<span class="opp-cta-go">바로 보기 <b aria-hidden="true">›</b></span>' +
    '</span>' +
    '<span class="opp-cta-sub">' + esc(oppCtaSubText()) + '</span>' +
  '</button>';
}
function mealLabel(t) {
  const s = String(t || '');
  if (/조식|아침/.test(s)) return '아침';
  if (/중식|점심/.test(s)) return '점심';
  if (/석식|저녁/.test(s)) return '저녁';
  return s || '메뉴';
}
function cafeLinksHtml() {
  return '<div class="cafe-links">' +
    '<a class="cafe-link" href="' + CAFE_HANYANGNYANG + '" target="_blank" rel="noopener noreferrer">하냥냥 오늘 학식 보기 ↗</a>' +
    '<a class="cafe-link" href="' + CAFE_OFFICIAL + '" target="_blank" rel="noopener noreferrer">한양대 공식 식단표 ↗</a>' +
  '</div>';
}
function cafeSlotTime(r, slot) {
  const rt = (r && r.running_time) || {};
  if (slot === '아침') return rt.breakfast || '';
  if (slot === '점심') return rt.lunch || '';
  if (slot === '저녁') return rt.dinner || '';
  return '';
}
/* 식당 × 끼니(실제 메뉴가 있는 아침·점심·저녁 슬롯) 묶음 — v2.3.6 */
function cafeSlotsOf(r) {
  const order = ['아침', '점심', '저녁'];
  const map = {};
  (r.menus || []).forEach(function (m) {
    const slot = mealLabel(m.type);
    if (!map[slot]) map[slot] = [];
    map[slot].push(m);
  });
  return Object.keys(map).sort(function (a, b) {
    const ia = order.indexOf(a), ib = order.indexOf(b);
    return (ia < 0 ? 9 : ia) - (ib < 0 ? 9 : ib);
  }).map(function (slot) { return { slot: slot, menus: map[slot] }; });
}
/* v2.3.8 — HYUabot 원본 메뉴 문자열("한글메뉴 English Name, 반찬, …")에서 한글 메뉴와 영문 번역을 분리 */
function cafeFoodSplit(food) {
  const raw = String(food || '').trim();
  const tokens = raw.split(',').map(function (t) { return t.trim(); }).filter(function (t) { return !!t; });
  const ko = [], en = [];
  tokens.forEach(function (tok) {
    const m = tok.match(/[A-Za-z]/);
    if (!m) { ko.push(tok); return; }
    const k = tok.slice(0, m.index).trim();
    const e = tok.slice(m.index).trim();
    if (k) ko.push(k);
    if (e) en.push(e);
  });
  return { ko: ko.length ? ko.join(', ') : raw, en: en.join(' ') };
}
/* v2.3.12 — 🍚 주간 학식(오늘 ~ +6일) 날짜·카운트 유틸 ---------------------------------- */
function cafeParseDate(s) {
  const p = String(s || '').split('-').map(Number);
  if (p.length !== 3 || !p[0] || !p[1] || !p[2]) return null;
  return new Date(Date.UTC(p[0], p[1] - 1, p[2]));
}
function cafeFmtYmd(dt) {
  return dt.getUTCFullYear() + '-' + pad2(dt.getUTCMonth() + 1) + '-' + pad2(dt.getUTCDate());
}
function cafeAddDays(dateStr, n) {
  const dt = cafeParseDate(dateStr) || cafeParseDate(kstTodayStr()) || new Date();
  dt.setUTCDate(dt.getUTCDate() + n);
  return cafeFmtYmd(dt);
}
function cafeWeekdayKo(dateStr) {
  const dt = cafeParseDate(dateStr);
  return dt ? ['일', '월', '화', '수', '목', '금', '토'][dt.getUTCDay()] : '';
}
/* 12/31(목) */
function cafeDateLabel(dateStr) {
  const dt = cafeParseDate(dateStr);
  if (!dt) return String(dateStr || '');
  return (dt.getUTCMonth() + 1) + '/' + dt.getUTCDate() + '(' + cafeWeekdayKo(dateStr) + ')';
}
/* 오늘 12/31(목) · 내일 1/1(금) · 1/2(토) */
function cafeChipLabel(dateStr, offset) {
  const base = cafeDateLabel(dateStr);
  if (offset === 0) return '오늘 ' + base;
  if (offset === 1) return '내일 ' + base;
  return base;
}
/* KST 시각 라벨 — 예: 1/2 00:00 */
function cafeKstDateTime(ts) {
  const d = ts instanceof Date ? ts : new Date(ts);
  if (isNaN(d.getTime())) return '';
  const k = new Date(d.getTime() + 9 * 3600000);
  return (k.getUTCMonth() + 1) + '/' + k.getUTCDate() + ' ' + pad2(k.getUTCHours()) + ':' + pad2(k.getUTCMinutes());
}
/* 대상 날짜 다음 날 00:00 KST = 방 만료 시각 */
function cafeMealExpiresAt(dateStr) {
  const dt = cafeParseDate(dateStr);
  if (!dt) return null;
  return new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate() + 1) - 9 * 3600000);
}
function cafeDayHasMenus(day) {
  return !!(day && Array.isArray(day.restaurants) && day.restaurants.some(function (r) { return r && (r.menus || []).length; }));
}
/* 오늘 ~ +6일 7일 배열 — data.days(주간)가 있으면 날짜별로 매칭, 없으면(구버전) 오늘 하루 데이터만 채움 */
function cafeWeekDays() {
  const d = state.caf.data;
  const today = kstTodayStr();
  const byDate = {};
  if (d && Array.isArray(d.days)) {
    d.days.forEach(function (x) { if (x && x.date) byDate[x.date] = x; });
  }
  if (d && d.date && !byDate[d.date]) byDate[d.date] = { date: d.date, available: !!d.available, restaurants: d.restaurants || [] };
  const out = [];
  for (let i = 0; i < 7; i++) {
    const ds = cafeAddDays(today, i);
    const raw = byDate[ds] || null;
    out.push({
      date: ds, offset: i, hasData: !!raw, error: (raw && raw.error) || '',
      restaurants: (raw && Array.isArray(raw.restaurants)) ? raw.restaurants : [],
      hasMenus: !!(raw && raw.available !== false && cafeDayHasMenus(raw)),
    });
  }
  return out;
}
function cafeSelectedDate() {
  const today = kstTodayStr();
  const s = String(state.caf.selectedDate || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return today;
  if (s < today || s > cafeAddDays(today, 6)) return today;
  return s;
}
const CAFE_DEFAULT_CAFS = ['창의인재원식당', '학생식당', '교직원식당', '창업보육센터'];
/* 메뉴가 없는 날 미리 약속 잡을 때 고를 수 있는 식당 목록 (주간 데이터에 메뉴가 있던 식당 우선 + 대표 4곳 보완) */
function cafeCafeteriaChoices(days) {
  const seen = {};
  (days || []).forEach(function (d) {
    (d.restaurants || []).forEach(function (r) { if (r && r.name && (r.menus || []).length) seen[r.name] = true; });
  });
  const list = [];
  CAFE_DEFAULT_CAFS.forEach(function (n) { if (seen[n]) { list.push(n); delete seen[n]; } });
  Object.keys(seen).forEach(function (n) { if (list.indexOf(n) < 0) list.push(n); });
  CAFE_DEFAULT_CAFS.forEach(function (n) { if (list.indexOf(n) < 0) list.push(n); });
  return list;
}
function cafeEmptyPickState(day, days) {
  const p = state.caf.emptyPick || {};
  const cafs = cafeCafeteriaChoices(days);
  const same = p.date === day.date;
  const caf = (same && p.caf && cafs.indexOf(p.caf) >= 0) ? p.caf : cafs[0];
  const slot = (same && ['아침', '점심', '저녁'].indexOf(p.slot) >= 0) ? p.slot : '점심';
  return { date: day.date, caf: caf, slot: slot, cafs: cafs, slots: ['아침', '점심', '저녁'] };
}
function mealCountKey(caf, slot, date) { return String(date || kstTodayStr()) + '|' + String(caf || '') + '|' + String(slot || ''); }
function mealCountOf(caf, slot, date) {
  const m = state.caf.counts || {};
  return Number(m[mealCountKey(caf, slot, date || cafeSelectedDate())]) || 0;
}
function mealChatBtnHtml(caf, slot, date) {
  const d = date || cafeSelectedDate();
  const n = mealCountOf(caf, slot, d);
  return '<button class="cafe-meal-btn" type="button" data-action="meal-chat" data-caf="' + esc(caf) + '" data-slot="' + esc(slot) + '" data-date="' + esc(d) + '" aria-label="' + esc(cafeDateLabel(d) + ' ' + caf + ' ' + slot + ' 같이먹어요! ' + n + '명') + '">같이먹어요! <b>' + n + '명</b></button>';
}

/* v2.3.10 — 지금 KST 시간대(아침 ~10:30 · 점심 10:30~15:00 · 저녁 15:00~) 판별 */
function cafeSlotNowKst() {
  try {
    const now = new Date();
    const k = new Date(now.getTime() + (now.getTimezoneOffset() * 60000) + (9 * 3600000));
    const mins = k.getHours() * 60 + k.getMinutes();
    if (mins < 10 * 60 + 30) return '아침';
    if (mins < 15 * 60) return '점심';
    return '저녁';
  } catch (e) { return '점심'; }
}
/* v2.3.10 — 끼니 우선순위: 지금 끼니 → 가까운 끼니 순 */
function cafeSlotOrder(nowSlot) {
  if (nowSlot === '아침') return ['아침', '점심', '저녁'];
  if (nowSlot === '점심') return ['점심', '저녁', '아침'];
  return ['저녁', '점심', '아침'];
}
/* v2.3.12 — 선택한 날짜의 슬림 슬라이드 구성
   · 오늘: 지금 끼니 우선 · 그 끼니가 1곳뿐이면 다음 끼니도 함께(밀어서 보기) · 지금 끼니가 0곳이면 가장 가까운 끼니로 자동 폴백
   · 미래 날짜: 운영 중인 끼니(아침·점심·저녁) 순서대로 전체 */
function cafePlanForDate(day) {
  const rs = ((day && day.restaurants) || []).filter(function (r) { return r && (r.menus || []).length; });
  const bySlot = {};
  rs.forEach(function (r) {
    cafeSlotsOf(r).forEach(function (g) {
      if (!bySlot[g.slot]) bySlot[g.slot] = [];
      bySlot[g.slot].push({ r: r, slot: g.slot, menus: g.menus });
    });
  });
  const countOf = function (sl) { return (bySlot[sl] || []).length; };
  const nowSlot = cafeSlotNowKst();
  const isToday = !!(day && day.date === kstTodayStr());
  if (isToday) {
    const order = cafeSlotOrder(nowSlot);
    Object.keys(bySlot).forEach(function (k) { if (order.indexOf(k) < 0) order.push(k); });
    const primary = order.filter(function (sl) { return countOf(sl) > 0; })[0] || '';
    const fallback = !!primary && countOf(nowSlot) === 0;
    const shown = [];
    if (primary) {
      shown.push(primary);
      if (countOf(primary) < 2) {
        const next = order.filter(function (sl) { return sl !== primary && countOf(sl) > 0; })[0];
        if (next) shown.push(next);
      }
    }
    const cards = [];
    shown.forEach(function (sl) { (bySlot[sl] || []).forEach(function (it) { cards.push(it); }); });
    return { isToday: true, nowSlot: nowSlot, primary: primary, fallback: fallback, shown: shown, cards: cards, countOf: countOf };
  }
  const order = ['아침', '점심', '저녁'];
  const shown = order.filter(function (sl) { return countOf(sl) > 0; });
  const cards = [];
  shown.forEach(function (sl) { (bySlot[sl] || []).forEach(function (it) { cards.push(it); }); });
  return { isToday: false, nowSlot: nowSlot, primary: shown[0] || '', fallback: false, shown: shown, cards: cards, countOf: countOf };
}
/* v2.3.12 — 슬림 카드 1장: [끼니 배지 · 식당명 · 같이먹어요 N명(선택 날짜 기준)] + 핵심 한글 메뉴 1줄 말줄임 */
function cafeSlimCardHtml(it, plan, date) {
  const r = it.r;
  const g = it;
  const first = g.menus[0] || {};
  const parts = cafeFoodSplit(first.food || '');
  const koText = parts.ko || first.food || '';
  const n = mealCountOf(r.name, g.slot, date);
  const isNow = plan.isToday && g.slot === plan.nowSlot;
  return '<div class="cafe-slim-card' + (isNow ? ' is-now' : '') + '" data-action="toggle-cafe" aria-label="' + esc(r.name + ' ' + g.slot + ' 메뉴 전체 펼쳐보기') + '">' +
    '<div class="cafe-slim-top">' +
      '<span class="cafe-meal">' + esc(g.slot) + '</span>' +
      '<strong class="cafe-slim-name">' + esc(r.name) + '</strong>' +
      '<button class="cafe-meal-btn cafe-meal-btn-slim" type="button" data-action="meal-chat" data-caf="' + esc(r.name) + '" data-slot="' + esc(g.slot) + '" data-date="' + esc(date) + '" aria-label="' + esc(cafeDateLabel(date) + ' ' + r.name + ' ' + g.slot + ' 같이먹어요! ' + n + '명') + '">같이먹어요 <b>' + n + '명</b></button>' +
    '</div>' +
    '<div class="cafe-slim-menu"><span class="cafe-slim-menu-txt">' + esc(koText) + '</span>' +
      (g.menus.length > 1 ? '<em class="cafe-more">외 ' + (g.menus.length - 1) + '</em>' : '') +
    '</div>' +
  '</div>';
}
function cafeSlimHtml(day) {
  const plan = cafePlanForDate(day);
  const cards = plan.cards;
  if (!cards.length) return '';
  const nowSlot = plan.nowSlot, primary = plan.primary, shown = plan.shown, countOf = plan.countOf;
  let sum = '';
  if (plan.isToday) {
    if (plan.fallback) sum = primary + ' ' + countOf(primary) + '곳 · ' + nowSlot + ' 메뉴 없음';
    else if (shown.length > 1) sum = shown.map(function (sl) { return sl + ' ' + countOf(sl) + '곳'; }).join(' · ');
    else sum = primary + ' ' + countOf(primary) + '곳';
  } else {
    sum = shown.map(function (sl) { return sl + ' ' + countOf(sl) + '곳'; }).join(' · ');
  }
  const pill = plan.isToday ? ('지금 ' + nowSlot) : cafeDateLabel(day.date);
  const bar = '<div class="cafe-slim-bar">' +
    '<span class="cafe-now-pill">' + esc(pill) + '</span>' +
    '<span class="cafe-now-sum">' + esc(sum) + '</span>' +
  '</div>';
  const track = '<div class="cafe-slide" id="cafe-slide" aria-label="' + esc(plan.isToday ? '오늘의 학식 메뉴 카드 가로 슬라이드' : cafeDateLabel(day.date) + ' 학식 메뉴 카드 가로 슬라이드') + '">' +
    cards.map(function (it) { return cafeSlimCardHtml(it, plan, day.date); }).join('') +
  '</div>';
  const hint = cards.length > 1
    ? ('← 옆으로 밀어 더 보기 · ' + cards.length + '곳')
    : '눌러서 전체 메뉴 보기 · 1곳';
  return bar + track + '<div class="cafe-slim-hint">' + esc(hint) + '</div>';
}
/* v2.3.12 — 7일 날짜 칩 바 (오늘 12/31(목) · 내일 1/1(금) · 1/2(토) … · 메뉴 있는 날은 점 표시) */
function cafeDateBarHtml(days, selected) {
  return '<div class="cafe-dates" role="tablist" aria-label="학식 날짜 선택 (오늘부터 7일)">' +
    days.map(function (d) {
      const on = d.date === selected;
      return '<button class="cafe-date-chip' + (on ? ' is-on' : '') + '" type="button" role="tab" aria-selected="' + (on ? 'true' : 'false') +
        '" data-action="cafe-date" data-date="' + esc(d.date) + '">' +
        '<span>' + esc(cafeChipLabel(d.date, d.offset)) + '</span>' +
        (d.hasMenus ? '<i class="cafe-date-dot" aria-hidden="true"></i>' : '') +
      '</button>';
    }).join('') + '</div>';
}
/* v2.3.12 — 메뉴가 없거나 아직 미등록인 날: 정직한 안내 + 그래도 이날 같이먹어요! 방 미리 열기 (식당·끼니 선택) */
function cafeEmptyDayHtml(day, days) {
  const pick = cafeEmptyPickState(day, days);
  const n = mealCountOf(pick.caf, pick.slot, day.date);
  const expTxt = cafeKstDateTime(cafeMealExpiresAt(day.date));
  const title = state.caf.error ? '학식 데이터를 불러오지 못했어요.'
    : (day.hasData ? '휴무이거나 아직 HYUabot에 식단이 올라오지 않았어요.' : '아직 이 날 학식 데이터가 없어요.');
  const sub = state.caf.error ? '인터넷 연결을 확인하고 아래 공식 링크에서 바로 확인해 보세요.'
    : (cafeDateLabel(day.date) + '에 같이 먹을 사람을 미리 모아 둘 수 있어요 · 방은 ' + expTxt + '까지 유지');
  const cafChips = pick.cafs.map(function (c) {
    const on = c === pick.caf;
    return '<button class="cafe-pick-chip' + (on ? ' is-on' : '') + '" type="button" data-action="cafe-empty-pick" data-kind="caf" data-value="' + esc(c) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(c) + '</button>';
  }).join('');
  const slotChips = pick.slots.map(function (sl) {
    const on = sl === pick.slot;
    return '<button class="cafe-pick-chip' + (on ? ' is-on' : '') + '" type="button" data-action="cafe-empty-pick" data-kind="slot" data-value="' + esc(sl) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(sl) + '</button>';
  }).join('');
  const openBtn = state.caf.error ? '' :
    '<button class="cafe-empty-open-btn" type="button" data-action="meal-chat" data-caf="' + esc(pick.caf) + '" data-slot="' + esc(pick.slot) + '" data-date="' + esc(day.date) + '" aria-label="' + esc(cafeDateLabel(day.date) + ' ' + pick.caf + ' ' + pick.slot + ' 같이먹어요 방 미리 열기') + '">' +
      '그래도 이날 같이먹어요! 방 미리 열기 <b>' + n + '명</b></button>';
  return '<div class="cafe-empty-day">' +
    '<strong class="cafe-empty-title">' + esc(title) + '</strong>' +
    '<span class="cafe-empty-sub">' + esc(sub) + '</span>' +
    (state.caf.error ? '' :
      '<div class="cafe-pick-row"><span class="cafe-pick-label">식당</span><div class="cafe-pick-chips">' + cafChips + '</div></div>' +
      '<div class="cafe-pick-row"><span class="cafe-pick-label">끼니</span><div class="cafe-pick-chips">' + slotChips + '</div></div>' +
      openBtn) +
  '</div>';
}
/* v2.3.8/v2.3.12 — 펼친 상태: 선택 날짜의 식당 × 끼니 헤더(시간 + 같이먹어요! N명 버튼) + 전체 메뉴(한글 전체 · 영문 · 가격) */
function cafeExpandedRowsHtml(day) {
  const rs = ((day && day.restaurants) || []).filter(function (r) { return r && (r.menus || []).length; });
  return rs.map(function (r) {
    const slotHtml = cafeSlotsOf(r).map(function (g) {
      const tm = cafeSlotTime(r, g.slot);
      const menus = g.menus.map(function (m) {
        const parts = cafeFoodSplit(m.food || '');
        return '<div class="cafe-menu-line">' +
          '<div class="cafe-food">' +
            '<span class="cafe-food-ko">' + esc(parts.ko) + '</span>' +
            (parts.en ? '<span class="cafe-food-en">' + esc(parts.en) + '</span>' : '') +
          '</div>' +
          (m.price ? '<span class="cafe-price">' + esc(m.price) + '</span>' : '') +
        '</div>';
      }).join('');
      return '<div class="cafe-slot">' +
        '<div class="cafe-slot-head"><span class="cafe-meal">' + esc(g.slot) + '</span>' + (tm ? '<small class="cafe-slot-time">' + esc(tm) + '</small>' : '') + mealChatBtnHtml(r.name, g.slot, day.date) + '</div>' +
        menus + '</div>';
    }).join('');
    return '<div class="cafe-rest"><div class="cafe-rest-head"><strong>' + esc(r.name) + '</strong></div>' + slotHtml + '</div>';
  }).join('');
}
function cafeteriaCardInner() {
  const s = state.caf;
  const today = kstTodayStr();
  if (!s.ready) {
    return '<div class="lounge-card cafe-card cafe-card-slim">' +
      '<div class="lounge-card-head"><span class="lounge-card-ico">🍚</span>' +
      '<div class="lounge-card-title"><strong>에리카 학식</strong><small>불러오는 중…</small></div></div></div>' +
      '<div class="lounge-skel"><span class="skel-line"></span><span class="skel-line short"></span></div></div>';
  }
  const days = cafeWeekDays();
  const sel = cafeSelectedDate();
  const day = days.filter(function (d) { return d.date === sel; })[0] || days[0];
  const isToday = day.date === today;
  const sub = (isToday ? '오늘 ' : '') + cafeDateLabel(day.date) + ' · HYUabot 공개 데이터';
  const toggle = '<button class="cafe-toggle" type="button" data-action="toggle-cafe" aria-expanded="' + (s.open ? 'true' : 'false') + '">' + (s.open ? '접기 ⌃' : '펼쳐보기 ⌄') + '</button>';
  const head = '<div class="lounge-card-head">' +
      '<span class="lounge-card-ico">🍚</span>' +
      '<div class="lounge-card-title"><strong>에리카 학식</strong><small>' + esc(sub) + '</small></div>' +
      (day.hasMenus ? toggle : '') +
    '</div>';
  const datesBar = cafeDateBarHtml(days, day.date);
  if (!day.hasMenus) {
    return '<div class="lounge-card cafe-card cafe-card-slim cafe-card-empty">' + head + datesBar + cafeEmptyDayHtml(day, days) + cafeLinksHtml() + '</div>';
  }
  if (!s.open) {
    return '<div class="lounge-card cafe-card cafe-card-slim">' + head + datesBar + cafeSlimHtml(day) + '</div>';
  }
  return '<div class="lounge-card cafe-card">' + head + datesBar + cafeDateExpandedNote(day) +
    '<div class="cafe-rows">' + cafeExpandedRowsHtml(day) + '</div>' +
    cafeLinksHtml() +
  '</div>';
}
/* 펼친 상태 상단 작은 안내 (미래 날짜면 '미리 약속 가능' 문구) */
function cafeDateExpandedNote(day) {
  if (!day || day.date === kstTodayStr()) return '';
  return '<p class="cafe-exp-note">' + esc(cafeDateLabel(day.date)) + ' 학식이에요 · 같이먹어요! 를 누르면 이 날 밥약 방을 미리 열 수 있어요.</p>';
}
function cafeScrollSelectedChip() {
  try {
    const el = document.querySelector('.cafe-dates .cafe-date-chip.is-on');
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', inline: 'center' });
  } catch (e) { /* ignore */ }
}
function loungeSectionHtml() {
  return '<section class="section lounge" aria-label="에리카 라운지">' +
    '<div class="section-head"><h2>에리카 라운지</h2><span class="section-meta">로그인 없이 누구나</span></div>' +
    '<div class="lounge-body" id="cafe-card-body">' + cafeteriaCardInner() + '</div>' +
    /* v2.3.11 — 오늘의 에리카 학식 슬림 카드 아래: 시험·과제 마감 알림판 슬림 진입 카드 (비로그인도 열람) */
    '<div class="lounge-body" id="dl-cta-body">' + dlHomeCtaHtml() + '</div>' +
  '</section>';
}
function oppCountHtml() {
  const s = state.opp;
  if (!s.ready) return '불러오는 중…';
  if (s.error || !s.data) return '피드를 불러오지 못했어요';
  const list = filteredOpps();
  const total = Number(s.data.total || 0);
  const qtxt = collapseSpaces(s.q || '');
  if (s.filter === 'all' && !qtxt) return '전체 ' + total.toLocaleString() + '건';
  const fl = OPP_FILTERS.filter(function (f) { return f.key === s.filter; })[0];
  let txt = (s.filter === 'all' ? '검색' : (fl ? fl.label : '전체')) + ' ' + list.length.toLocaleString() + '건';
  if (qtxt) txt += ' · "' + esc(qtxt) + '"';
  return esc(txt) + ' / 전체 ' + total.toLocaleString() + '건';
}
/* v2.3.5 — 필터 칩: 전체 · 전자·반도체 추천 · 🔖 저장함 N · 대회·공모전 … */
function oppChipsHtml() {
  const s = state.opp;
  const savedN = savedOppCount();
  return OPP_FILTERS.map(function (f) {
    const label = f.key === 'saved' ? (f.label + (savedN > 0 ? ' ' + savedN : '')) : f.label;
    return '<button class="chip' + (s.filter === f.key ? ' active' : '') + (f.key === 'saved' && s.filter === 'saved' ? ' is-saved-chip' : '') + '" type="button" role="tab" aria-selected="' + (s.filter === f.key) + '" data-action="opp-filter" data-filter="' + f.key + '">' + esc(label) + '</button>';
  }).join('');
}
function oppListHtml() {
  const s = state.opp;
  if (!s.ready) return '<div class="opp-loading"><span class="spinner"></span>대회·대외활동 피드를 불러오는 중…</div>';
  if (s.error || !s.data) {
    return '<div class="empty"><strong>피드를 불러오지 못했어요</strong><p>인터넷 연결을 확인하고 다시 시도해 주세요.</p>' +
      '<button class="btn btn-primary btn-sm" type="button" data-action="retry-campus">다시 불러오기</button></div>';
  }
  /* v2.3.5 — 🔖 저장함 모아보기: 비로그인 로그인 안내 · 0건 빈 상태 */
  if (s.filter === 'saved') {
    if (!state.member) {
      return '<div class="empty"><strong>로그인 후 저장한 공고를 모아 볼 수 있어요</strong><p>마음에 드는 공고의 🔖 저장을 누르면 여기에 모아 보여 드려요.</p>' +
        '<button class="btn btn-primary btn-sm" type="button" data-action="open-auth" data-reason="관심 공고 저장은 로그인 후 가능해요.">로그인하고 모아보기</button></div>' +
        oppFootHtml();
    }
    if (!filteredOpps().length && !collapseSpaces(s.q || '')) {
      return '<div class="empty"><strong>저장한 공고가 아직 없어요</strong><p>마음에 드는 공고의 🔖 저장을 눌러 모아 보세요!</p>' +
        '<button class="btn btn-soft btn-sm" type="button" data-action="opp-filter" data-filter="all">전체 공고 보기</button></div>' +
        oppFootHtml();
    }
  }
  const list = filteredOpps();
  if (!list.length) {
    return '<div class="empty"><strong>조건에 맞는 공고가 없어요</strong><p>검색어나 필터를 바꿔 보세요.</p>' +
      (s.filter !== 'all' ? '<button class="btn btn-soft btn-sm" type="button" data-action="opp-filter" data-filter="all">전체 공고 보기</button>' : '') + '</div>' +
      oppFootHtml();
  }
  const shown = list.slice(0, s.limit || 40);
  return shown.map(oppCardHtml).join('') +
    (list.length > shown.length ? '<button class="btn btn-ghost btn-block" type="button" data-action="opp-more">더 보기 (' + (list.length - shown.length).toLocaleString() + '건 더)</button>' : '') +
    oppFootHtml();
}
function oppFootHtml() {
  const d = state.opp.data;
  if (!d) return '';
  const srcNames = (d.sources || []).filter(function (s2) { return s2 && (s2.count || 0) > 0; }).map(function (s2) { return s2.name; });
  return '<p class="opp-foot">출처: ' + esc(srcNames.join(' · ')) + '<br>' +
    '제목 · 마감일 · 분야 · 원문 링크만 모읍니다. 자세한 내용은 원문에서 확인하세요. · 업데이트 ' + esc(String(d.generated_at || '').replace('T', ' ').slice(0, 16)) + '</p>';
}
function viewOpportunities() {
  const s = state.opp;
  return '' +
    '<header class="page-head opp-head">' +
      '<div><p class="eyebrow">CAMPUS FEED</p><h1>대회·대외활동</h1></div>' +
      '<button class="link-btn" type="button" data-action="go-tab" data-tab="home">‹ 홈으로</button>' +
    '</header>' +
    '<p class="opp-sub">전자·반도체 학생을 위한 <b>대회 · 공모전 · 대외활동 · 장학</b> 소식을 매일 아침 06:30에 자동으로 모아요. 로그인 없이 누구나 볼 수 있고, 🔖 저장은 로그인 후 가능해요.</p>' +
    '<div class="chip-scroll" id="opp-chips" role="tablist" aria-label="공고 필터">' + oppChipsHtml() + '</div>' +
    '<div class="search-wrap">' +
      '<span class="search-ic">' + ICON.search + '</span>' +
      '<input id="opp-search" class="search-input" type="search" placeholder="대회·공모전·주최·분야 검색" value="' + esc(s.q) + '" autocomplete="off" aria-label="공고 검색">' +
    '</div>' +
    '<div class="list-controls">' +
      '<span class="opp-count" id="opp-count">' + oppCountHtml() + '</span>' +
      '<select id="opp-sort" class="sort-select" aria-label="정렬">' +
        '<option value="deadline"' + (s.sort === 'deadline' ? ' selected' : '') + '>마감 임박순</option>' +
        '<option value="latest"' + (s.sort === 'latest' ? ' selected' : '') + '>최신 등록순</option>' +
        '<option value="popular"' + (s.sort === 'popular' ? ' selected' : '') + '>저장 많은순</option>' +
      '</select>' +
    '</div>' +
    '<div id="opp-list" class="stack">' + oppListHtml() + '</div>';
}
function patchCampusDom() {
  const c = document.getElementById('cafe-card-body');
  if (c) c.innerHTML = cafeteriaCardInner();
  const cta = document.getElementById('opp-cta-body');
  if (cta) cta.innerHTML = oppCtaInnerHtml();
  const chips = document.getElementById('opp-chips');
  if (chips) chips.innerHTML = oppChipsHtml();
  const l = document.getElementById('opp-list');
  if (l) {
    l.innerHTML = oppListHtml();
    const cnt = document.getElementById('opp-count');
    if (cnt) cnt.innerHTML = oppCountHtml();
  }
}
/* ------------------------------------------------------------
   v2.3.5 — 대회·대외활동 🔖 저장(북마크)
   · 저장 수(공개) = get_opportunity_bookmark_counts (비로그인 허용 · PII 0건)
   · 내 저장함 = get_my_opportunity_bookmarks(p_token)
   · 저장/해제 = toggle_opportunity_bookmark(p_token, p_opp_id) → { saved, count, opp_id }
   · 낙관적 업데이트 → RPC 결과로 확정 · 실패 시 롤백 + 토스트
   · 데모 샌드박스(demo.html)는 demo-seed.js 의 데모 전용 localStorage 키로 동일하게 동작
------------------------------------------------------------ */
let oppBookmarksPromise = null;
function loadOppBookmarks() {
  const p = (async function () {
    try {
      const rows = await state.store.getOpportunityBookmarkCounts();
      const map = {};
      (Array.isArray(rows) ? rows : []).forEach(function (r) {
        if (r && r.opp_id && Number(r.count) > 0) map[String(r.opp_id)] = Number(r.count);
      });
      state.opp.counts = map;
    } catch (e) { /* 저장 수 조회 실패는 앱을 막지 않음 */ }
    try {
      if (state.member) {
        const mine = await state.store.getMyOpportunityBookmarks();
        state.opp.mine = Array.isArray(mine) ? mine.map(String) : [];
      } else {
        state.opp.mine = [];
      }
    } catch (e) { state.opp.mine = []; }
    patchCampusDom();
    return true;
  })();
  oppBookmarksPromise = p;
  return p;
}
async function toggleOppBookmark(id) {
  const oppId = String(id == null ? '' : id);
  if (!oppId) return;
  if (!state.member) {
    requireMember('관심 공고 저장은 로그인 후 가능해요.', { type: 'opp-bookmark', oppId: oppId });
    return;
  }
  if (state.opp.busy && state.opp.busy[oppId]) return;
  state.opp.busy = state.opp.busy || {};
  state.opp.busy[oppId] = true;
  const wasSaved = oppIsSaved(oppId);
  const prevCount = oppBookmarkCount(oppId);
  const wantSaved = !wasSaved;
  /* 1) 낙관적 업데이트 (버튼 클릭 즉시 UI 전환) */
  if (wantSaved) {
    if (state.opp.mine.indexOf(oppId) < 0) state.opp.mine = state.opp.mine.concat([oppId]);
    state.opp.counts[oppId] = prevCount + 1;
  } else {
    state.opp.mine = state.opp.mine.filter(function (x) { return x !== oppId; });
    if (prevCount > 1) state.opp.counts[oppId] = prevCount - 1;
    else delete state.opp.counts[oppId];
  }
  patchCampusDom();
  try {
    /* 2) 서버(RPC) 결과로 확정 */
    const res = await state.store.toggleOpportunityBookmark(oppId);
    const saved = (res && typeof res.saved === 'boolean') ? res.saved : wantSaved;
    if (saved) {
      if (state.opp.mine.indexOf(oppId) < 0) state.opp.mine = state.opp.mine.concat([oppId]);
    } else {
      state.opp.mine = state.opp.mine.filter(function (x) { return x !== oppId; });
    }
    const c = res && res.count != null ? Number(res.count) : NaN;
    if (isFinite(c)) {
      if (c > 0) state.opp.counts[oppId] = c;
      else delete state.opp.counts[oppId];
    }
    toast(saved ? '관심 공고에 저장했어요.' : '저장을 해제했어요.', 'success');
  } catch (err) {
    /* 3) 실패 → 롤백 + 토스트 */
    if (wasSaved) {
      if (state.opp.mine.indexOf(oppId) < 0) state.opp.mine = state.opp.mine.concat([oppId]);
    } else {
      state.opp.mine = state.opp.mine.filter(function (x) { return x !== oppId; });
    }
    if (prevCount > 0) state.opp.counts[oppId] = prevCount;
    else delete state.opp.counts[oppId];
    toast('저장하지 못했어요: ' + friendlyError(err), 'error');
  } finally {
    state.opp.busy[oppId] = false;
    patchCampusDom();
  }
}
function loadCampusFeed(force) {
  if (campusFeedPromise && !force) return campusFeedPromise;
  state.opp.ready = false; state.caf.ready = false;
  state.opp.error = false; state.caf.error = false;
  campusFeedPromise = Promise.all([
    fetch('./data/opportunities.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .catch(function (e) { state.opp.error = true; return null; }),
    fetch('./data/cafeteria.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .catch(function (e) { state.caf.error = true; return null; })
  ]).then(function (res) {
    state.opp.data = res[0] || null;
    state.caf.data = res[1] || null;
    state.opp.ready = true; state.caf.ready = true;
    state.opp.error = !res[0]; state.caf.error = !res[1];
    /* v2.3.5 — 데모 샌드박스일 때만: 상위 전자·반도체 공고에 가상 저장 수(12·8·5·3) 시드 */
    if (DEMO_SANDBOX && state.opp.data && Array.isArray(state.opp.data.items)) {
      try { seedDemoOppBookmarks(state.opp.data.items); } catch (e) { /* ignore */ }
    }
    patchCampusDom();
    loadMealCounts();
    return loadOppBookmarks().then(function () { return res; });
  });
  return campusFeedPromise;
}
/* v2.3.6/v2.3.12 — 같이먹어요!(밥약 채팅방) 오늘~+6일 식당×끼니×날짜별 참여 인원수 (공개 RPC · PII 0건) */
let mealCountsLoading = false;
function loadMealCounts() {
  if (mealCountsLoading) return Promise.resolve();
  if (!state.store || typeof state.store.getMealRoomCounts !== 'function') return Promise.resolve();
  mealCountsLoading = true;
  const start = kstTodayStr();
  let p;
  if (typeof state.store.getMealRoomCountsRange === 'function') {
    p = state.store.getMealRoomCountsRange(start, 7);
  } else {
    p = state.store.getMealRoomCounts().then(function (rows) {
      return (Array.isArray(rows) ? rows : []).map(function (r) { return Object.assign({ meal_date: start }, r); });
    });
  }
  return p.then(function (rows) {
    const map = {};
    (Array.isArray(rows) ? rows : []).forEach(function (r) {
      if (r && r.cafeteria_name && r.meal_slot) map[mealCountKey(r.cafeteria_name, r.meal_slot, r.meal_date || start)] = Number(r.member_count) || 0;
    });
    state.caf.counts = map;
    patchCampusDom();
  }).catch(function () {}).then(function () { mealCountsLoading = false; });
}
async function mealChatFlow(caf, slot, date) {
  const cafeteria = String(caf || '').trim();
  const mealSlot = String(slot || '').trim();
  const today = kstTodayStr();
  let mealDate = String(date || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(mealDate)) mealDate = today;
  if (mealDate < today || mealDate > cafeAddDays(today, 6)) {
    toast('밥약 방은 오늘부터 7일 안의 날짜만 열 수 있어요.', 'error');
    return;
  }
  if (!cafeteria || !mealSlot) return;
  if (!state.member) {
    requireMember('같이먹기 채팅은 학회원 로그인 후 참여할 수 있어요.', { type: 'meal-chat', caf: cafeteria, slot: mealSlot, date: mealDate });
    return;
  }
  try {
    const room = await state.store.openOrCreateMealChat(cafeteria, mealSlot, mealDate);
    if (room && room.id) {
      loadMealCounts();
      await openChatRoom(room.id);
    }
  } catch (e) {
    toast('밥약 채팅방을 열지 못했어요: ' + friendlyChatError(e), 'error');
    loadMealCounts();
  }
}
function findOpp(id) {
  const items = (state.opp.data && state.opp.data.items) || [];
  for (let i = 0; i < items.length; i++) if (String(items[i].id) === String(id)) return items[i];
  return null;
}
function oppPrefill(it) {
  const st = oppStatus(it);
  let cat = '교외';
  if (it.category === 'contest') cat = '대회';
  else if (it.category === 'academic') cat = '학회';
  const rawTitle = collapseSpaces(it.title || '');
  const title = (rawTitle.length > 46 ? rawTitle.slice(0, 46) + '…' : rawTitle) + ' — 조원 구해요';
  const hostRaw = (it.host ? it.host + ' · ' : '') + rawTitle;
  const host = hostRaw.length > 60 ? hostRaw.slice(0, 60) : hostRaw;
  const lines = [];
  lines.push('[' + (it.category_label || '공고') + '] ' + (it.source_name || '') + ' 자동 피드에서 가져온 공고예요.');
  if (it.deadline) lines.push('· 마감일: ' + it.deadline + (st === 'upcoming' && it.start ? ' (접수 시작 ' + it.start + ')' : ''));
  if (it.host) lines.push('· 주최: ' + it.host);
  if (it.fields && it.fields.length) lines.push('· 분야: ' + it.fields.join(', '));
  lines.push('· 원문: ' + it.url);
  lines.push('');
  lines.push('함께 나갈 팀원을 구합니다! 관심 있는 분은 지원해 주세요.');
  const dl = (it.deadline && oppDaysLeft(it) >= 0) ? it.deadline : '';
  return { category: cat, title: title, host: host, deadline: dl, description: lines.join('\n') };
}
function openOppToTeam(id) {
  const it = findOpp(id);
  if (!it) { toast('공고를 찾을 수 없어요.'); return; }
  const prefill = oppPrefill(it);
  if (!state.member) {
    requireMember('조원 모집 글을 쓰려면 로그인이 필요해요. 로그인하면 이 공고의 제목·분야·원문 링크가 미리 채워진 글쓰기 시트가 열려요.', { type: 'post-form', prefill: prefill });
    return;
  }
  openPostFormSheet(prefill);
}

/* ============================================================
   15. 렌더링 · 탭
============================================================ */

/* ============================================================
   v2.3.11 — 과목·교수님별 시험·과제 알림판 (집단지성 공유판 + .ics 캘린더)
   - 공개 읽기: list_course_deadlines (비로그인 외부인 OK · PII 0건)
   - 쓰기: create_course_deadline · vote_course_deadline · delete_course_deadline (세션 토큰 검증)
   - '내 과목 담기' 구독은 localStorage (로그인 없이도 동작 · 과목명+교수님 조합)
   - 📅 캘린더(.ics): RFC 5545 VEVENT + VALARM 2개(하루 전 -P1D · 3시간 전 -PT3H)를 브라우저에서 즉시 생성
============================================================ */

const DL_KINDS = [
  { key: 'midterm', label: '중간고사', color: '#8E2448', bg: '#F9E7EE', dur: 120 },
  { key: 'final', label: '기말고사', color: '#8E2448', bg: '#F9E7EE', dur: 120 },
  { key: 'hw', label: '과제', color: '#1E4FA3', bg: '#E8EFFF', dur: 30 },
  { key: 'quiz', label: '퀴즈', color: '#5B2A86', bg: '#F0E8F9', dur: 30 },
  { key: 'project', label: '프로젝트', color: '#165345', bg: '#E2F2EB', dur: 60 },
  { key: 'other', label: '기타', color: '#5B6785', bg: '#EBEFF7', dur: 30 },
];
const DL_KIND_META = {};
DL_KINDS.forEach(function (k) { DL_KIND_META[k.key] = k; });
const DL_FILTERS = [
  { key: 'mine', label: '내 과목만' },
  { key: 'all', label: '전체' },
  { key: 'exam', label: '시험' },
  { key: 'hw', label: '과제' },
  { key: 'quiz', label: '퀴즈' },
  { key: 'project', label: '프로젝트' },
  { key: 'other', label: '기타' },
];
const DL_SEMESTERS = ['2026-겨울', '2027-1'];

let dlLoadPromise = null;

function dlKindMeta(kind) { return DL_KIND_META[kind] || DL_KIND_META.other; }

/* ISO 시각 → KST 벽시계 조각 (브라우저 시간대와 무관하게 항상 KST 기준) */
function dlKst(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return null;
  const k = new Date(d.getTime() + 9 * 3600000);
  return {
    y: k.getUTCFullYear(), m: k.getUTCMonth() + 1, d: k.getUTCDate(),
    hh: k.getUTCHours(), mm: k.getUTCMinutes(), dow: k.getUTCDay(), ms: d.getTime(),
  };
}
function dlFmtWhen(iso) {
  const p = dlKst(iso);
  if (!p) return '';
  return p.y + '.' + pad2(p.m) + '.' + pad2(p.d) + ' (' + WEEKDAYS[p.dow] + ') ' + pad2(p.hh) + ':' + pad2(p.mm) + ' KST';
}
function dlShortWhen(iso) {
  const p = dlKst(iso);
  if (!p) return '';
  return p.m + '.' + p.d + ' (' + WEEKDAYS[p.dow] + ') ' + pad2(p.hh) + ':' + pad2(p.mm);
}
/* 오늘(KST) 기준 남은 날짜 수 (오늘 = 0) */
function dlDaysLeft(it) {
  const p = dlKst(it && it.due_at);
  if (!p) return null;
  const t = kstTodayStr().split('-').map(Number);
  return Math.round((Date.UTC(p.y, p.m - 1, p.d) - Date.UTC(t[0], t[1] - 1, t[2])) / 86400000);
}
/* D-N 배지: 지났으면 마감됨 · 오늘이면 D-DAY · 3일 이내는 빨강/주황 강조 */
function dlBadge(it) {
  const p = dlKst(it && it.due_at);
  if (!p) return { label: '', cls: 'normal' };
  if (p.ms < Date.now()) return { label: '마감됨', cls: 'past' };
  const d = dlDaysLeft(it);
  if (d === null) return { label: '', cls: 'normal' };
  if (d <= 0) return { label: 'D-DAY', cls: 'today' };
  if (d <= 3) return { label: 'D-' + d, cls: 'urgent' };
  return { label: 'D-' + d, cls: 'normal' };
}

/* ---------- 내 과목 담기 (localStorage · 로그인 불필요) ---------- */
function dlCourseKey(it) { return str(it && it.course_name) + '|' + str(it && it.professor); }
function dlReadMyCourses() {
  try {
    const raw = localStorage.getItem(LS.myCourses);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.filter(function (x) { return typeof x === 'string' && x; }) : [];
  } catch (e) { return []; }
}
function dlWriteMyCourses() {
  try { localStorage.setItem(LS.myCourses, JSON.stringify(state.dl.myCourses || [])); } catch (e) { /* ignore */ }
}
function dlIsSubscribed(it) { return (state.dl.myCourses || []).indexOf(dlCourseKey(it)) >= 0; }

/* ---------- 필터 · 검색 ---------- */
function dlSemesterOptions() {
  const set = DL_SEMESTERS.slice();
  (state.dl.data || []).forEach(function (it) { if (it && it.semester && set.indexOf(it.semester) < 0) set.push(it.semester); });
  return set;
}
function dlFiltered() {
  const s = state.dl;
  const q = collapseSpaces(s.q || '').toLowerCase();
  return (s.data || []).filter(function (it) {
    if (s.semester && s.semester !== '전체' && it.semester !== s.semester) return false;
    if (s.filter === 'mine' && !dlIsSubscribed(it)) return false;
    if (s.filter === 'exam' && it.kind !== 'midterm' && it.kind !== 'final') return false;
    if (['hw', 'quiz', 'project', 'other'].indexOf(s.filter) >= 0 && it.kind !== s.filter) return false;
    if (q) {
      const hay = [it.course_name, it.professor, it.section, it.course_code, it.title].join(' ').toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  });
}
function dlCountHtml() {
  const s = state.dl;
  if (!s.ready) return '불러오는 중…';
  if (s.error) return '일정을 불러오지 못했어요';
  const all = (s.data || []).length;
  const list = dlFiltered().length;
  if (list === all && !collapseSpaces(s.q || '')) return '전체 ' + all + '건';
  return list + '건 / 전체 ' + all + '건';
}
function dlChipsHtml() {
  const s = state.dl;
  const mineN = (s.data || []).filter(dlIsSubscribed).length;
  return DL_FILTERS.map(function (f) {
    const label = (f.key === 'mine' && mineN > 0) ? (f.label + ' ' + mineN) : f.label;
    return '<button class="chip' + (s.filter === f.key ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (s.filter === f.key) + '" data-action="dl-filter" data-filter="' + f.key + '">' + esc(label) + '</button>';
  }).join('');
}

/* ---------- 홈(에리카 라운지) 슬림 진입 카드 ---------- */
function dlHomeCtaHtml() {
  const s = state.dl;
  const rows = [];
  if (s.ready && !s.error) {
    const now = Date.now();
    const up = (s.data || []).filter(function (it) { return new Date(it.due_at).getTime() >= now; })
      .slice().sort(function (a, b) { return new Date(a.due_at).getTime() - new Date(b.due_at).getTime(); });
    const mineUp = up.filter(dlIsSubscribed);
    const pick = (mineUp.length ? mineUp : up).slice(0, 2);
    pick.forEach(function (it) {
      const b = dlBadge(it);
      rows.push('<div class="dl-cta-row">' +
        '<span class="dl-dday sm ' + b.cls + '">' + esc(b.label) + '</span>' +
        '<span class="dl-cta-main"><b>' + esc(it.course_name) + '</b> ' + esc(it.title) + '</span>' +
        '<span class="dl-cta-when">' + esc(dlShortWhen(it.due_at)) + '</span>' +
      '</div>');
    });
  }
  let body = '';
  if (!s.ready) body = '<div class="dl-cta-empty">일정을 불러오는 중…</div>';
  else if (s.error) body = '<div class="dl-cta-empty">일정을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</div>';
  else if (!rows.length) body = '<div class="dl-cta-empty">아직 올라온 일정이 없어요. 첫 시험·과제 일정을 올려 같은 분반 학우를 도와주세요!</div>';
  else body = '<div class="dl-cta-rows">' + rows.join('') + '</div>';
  return '<div class="lounge-card dl-cta" role="button" tabindex="0" data-action="open-deadlines" aria-label="시험·과제 마감 알림판 열기">' +
    '<div class="lounge-card-head dl-cta-head">' +
      '<span class="lounge-card-ico dl-cta-ico" aria-hidden="true">⏰</span>' +
      '<div class="lounge-card-title"><strong>시험·과제 마감 알림판</strong><small>과목·교수님별 마감 공유 · 캘린더(.ics) 알림</small></div>' +
    '</div>' +
    body +
    '<div class="dl-cta-foot"><span>전체 보기 / 내 과목 담기</span><b aria-hidden="true">→</b></div>' +
  '</div>';
}

/* ---------- 일정 카드 목록 ---------- */
function dlCardHtml(it) {
  const meta = dlKindMeta(it.kind);
  const b = dlBadge(it);
  const sub = dlIsSubscribed(it);
  const cls = 'dl-card' + (b.cls === 'past' ? ' is-past' : '') + ((b.cls === 'urgent' || b.cls === 'today') ? ' is-urgent' : '');
  const canDel = !!(it.is_mine || isExecutive());
  const myVote = it.my_vote || '';
  return '<article class="' + cls + '" data-dl-id="' + esc(it.id) + '">' +
    '<div class="dl-card-top">' +
      '<span class="dl-kind" style="color:' + meta.color + ';background:' + meta.bg + '">' + esc(meta.label) + '</span>' +
      (it.verified ? '<span class="dl-verified">' + ICON.check + '검증됨</span>' : '') +
      (it.is_sample ? '<span class="dl-sample">예시</span>' : '') +
      '<span class="dl-dday ' + b.cls + '">' + esc(b.label) + '</span>' +
    '</div>' +
    '<h3 class="dl-course">' + esc(it.course_name) + (it.course_code ? ' <small>' + esc(it.course_code) + '</small>' : '') + '</h3>' +
    '<p class="dl-prof">' + esc(it.professor) + (it.section ? ' · ' + esc(it.section) : '') + (it.semester ? ' · ' + esc(it.semester) : '') + '</p>' +
    '<p class="dl-title">' + esc(it.title) + '</p>' +
    '<p class="dl-when"><span aria-hidden="true">🕒</span> ' + esc(dlFmtWhen(it.due_at)) + (it.location ? ' · ' + esc(it.location) : '') + '</p>' +
    (it.note ? '<p class="dl-note">' + esc(it.note) + '</p>' : '') +
    '<p class="dl-author">' + esc(it.author_label || '익명 학우') + ' 제보</p>' +
    '<div class="dl-actions">' +
      '<div class="dl-act-row dl-vote-row">' +
        '<button class="dl-btn dl-vote dl-vote-ok' + (myVote === 'confirm' ? ' on' : '') + '" type="button" data-action="dl-vote" data-id="' + esc(it.id) + '" data-vote="confirm" aria-pressed="' + (myVote === 'confirm' ? 'true' : 'false') + '">맞아요 👍 <b>' + (Number(it.confirm_count) || 0) + '</b></button>' +
        '<button class="dl-btn dl-vote dl-vote-no' + (myVote === 'dispute' ? ' on' : '') + '" type="button" data-action="dl-vote" data-id="' + esc(it.id) + '" data-vote="dispute" aria-pressed="' + (myVote === 'dispute' ? 'true' : 'false') + '">날짜 다름 ⚠️ <b>' + (Number(it.dispute_count) || 0) + '</b></button>' +
      '</div>' +
      '<div class="dl-act-row dl-sub-row">' +
        '<button class="dl-btn dl-sub' + (sub ? ' on' : '') + '" type="button" data-action="dl-sub" data-id="' + esc(it.id) + '" aria-pressed="' + (sub ? 'true' : 'false') + '">' + (sub ? '★ 담김' : '☆ 내 과목 담기') + '</button>' +
        '<button class="dl-btn dl-ics" type="button" data-action="dl-ics" data-id="' + esc(it.id) + '" aria-label="' + esc(it.course_name + ' ' + it.title + ' 캘린더(.ics)에 추가') + '">📅 캘린더(.ics)</button>' +
        (canDel ? '<button class="dl-btn dl-del" type="button" data-action="dl-del" data-id="' + esc(it.id) + '" aria-label="' + esc(it.course_name + ' ' + it.title + ' 일정 삭제') + '">삭제</button>' : '') +
      '</div>' +
      '<div class="dl-act-row dl-alert-row">' + dlAlertBtnHtml(it) + '</div>' +
    '</div>' +
  '</article>';
}
/* v2.3.13 — 🔔 알림받기 / 🔕 알림 켜짐 (N명) 토글 버튼 */
function dlAlertBtnHtml(it) {
  const on = !!it.my_alert;
  const n = Number(it.alert_count) || 0;
  const label = on ? '🔕 알림 켜짐' : '🔔 알림받기';
  return '<button class="dl-btn dl-alert' + (on ? ' on' : '') + '" type="button" data-action="dl-alert" data-id="' + esc(it.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + esc(it.course_name + ' ' + it.title + (on ? ' 알림 끄기' : ' 알림받기')) + '">' +
    label + (n > 0 ? ' <b>' + n + '명</b>' : '') + '</button>';
}
/* v2.3.13 — 내가 제보한 일정 (승인 대기 ⏳ / 반려됨 + 사유) — 본인에게만 */
function dlMineCardHtml(it) {
  const meta = dlKindMeta(it.kind);
  const b = dlBadge(it);
  const rejected = it.approval_status === 'rejected';
  return '<article class="dl-card dl-mine-card' + (rejected ? ' is-rejected' : '') + '" data-dl-id="' + esc(it.id) + '">' +
    '<div class="dl-card-top">' +
      '<span class="dl-kind" style="color:' + meta.color + ';background:' + meta.bg + '">' + esc(meta.label) + '</span>' +
      (rejected ? '<span class="dl-appr rejected">반려됨</span>' : '<span class="dl-appr pending">⏳ 승인 대기</span>') +
      '<span class="dl-dday ' + b.cls + '">' + esc(b.label) + '</span>' +
    '</div>' +
    '<h3 class="dl-course">' + esc(it.course_name) + (it.course_code ? ' <small>' + esc(it.course_code) + '</small>' : '') + '</h3>' +
    '<p class="dl-prof">' + esc(it.professor) + (it.section ? ' · ' + esc(it.section) : '') + (it.semester ? ' · ' + esc(it.semester) : '') + '</p>' +
    '<p class="dl-title">' + esc(it.title) + '</p>' +
    '<p class="dl-when"><span aria-hidden="true">🕒</span> ' + esc(dlFmtWhen(it.due_at)) + '</p>' +
    (rejected
      ? '<p class="dl-mine-note dl-mine-reason"><b>반려 사유</b> ' + esc(it.reject_reason || '사유가 적히지 않았어요') + '</p>'
      : '<p class="dl-mine-note">⏳ 임원진이 확인하면 전체 알림판에 올라가요. 승인되면 알림받기도 켤 수 있어요.</p>') +
    '<div class="dl-actions"><div class="dl-act-row">' +
      '<button class="dl-btn dl-del" type="button" data-action="dl-mine-del" data-id="' + esc(it.id) + '" aria-label="' + esc(it.course_name + ' ' + it.title + ' 제보 삭제') + '">제보 삭제</button>' +
    '</div></div>' +
  '</article>';
}
function dlMineHtml() {
  if (!state.member) return '';
  const list = (state.dl.mine || []).filter(function (it) { return it && it.approval_status && it.approval_status !== 'approved'; });
  if (!list.length) return '';
  return '<section class="dl-mine" aria-label="내가 제보한 일정">' +
    '<div class="section-head"><h2>내가 제보한 일정</h2><span class="section-meta">' + list.length + '건 · 승인 대기/반려</span></div>' +
    '<div class="stack">' + list.map(dlMineCardHtml).join('') + '</div>' +
    '<p class="hint" style="margin:8px 2px 0">승인 대기 중인 제보는 나에게만 보여요. 임원진이 승인하면 전체 알림판에 올라가요.</p>' +
  '</section>';
}
function dlListHtml() {
  const s = state.dl;
  if (!s.ready) return '<div class="opp-loading"><span class="spinner"></span>일정을 불러오는 중…</div>';
  if (s.error) {
    return '<div class="empty"><strong>일정을 불러오지 못했어요</strong><p>인터넷 연결을 확인하고 다시 시도해 주세요.</p>' +
      '<button class="btn btn-primary btn-sm" type="button" data-action="dl-retry">다시 불러오기</button></div>';
  }
  const all = s.data || [];
  if (!all.length) {
    return '<div class="empty dl-empty">' +
      '<span class="dl-empty-ic" aria-hidden="true">⏰</span>' +
      '<strong>아직 올라온 일정이 없어요.</strong>' +
      '<p>첫 시험·과제 일정을 올려 같은 분반 학우들을 도와주세요!</p>' +
      '<button class="btn btn-primary btn-sm" type="button" data-action="dl-open-form">+ 일정 제보</button>' +
    '</div>';
  }
  const list = dlFiltered();
  if (!list.length) {
    if (s.filter === 'mine' && !(s.myCourses || []).length) {
      return '<div class="empty"><strong>아직 담아 둔 과목이 없어요</strong><p>일정 카드의 ☆ 내 과목 담기를 누르면 담은 과목·교수님 일정만 모아 보여 드려요. 로그인 없이도 저장돼요!</p>' +
        '<button class="btn btn-soft btn-sm" type="button" data-action="dl-filter" data-filter="all">전체 일정 보기</button></div>';
    }
    return '<div class="empty"><strong>조건에 맞는 일정이 없어요</strong><p>검색어나 필터를 바꿔 보세요.</p>' +
      '<button class="btn btn-soft btn-sm" type="button" data-action="dl-filter" data-filter="all">전체 일정 보기</button></div>';
  }
  return list.map(dlCardHtml).join('');
}

/* ---------- #deadlines 풀페이지 ---------- */
function viewDeadlines() {
  const s = state.dl;
  const opts = dlSemesterOptions();
  const semSelect = '<select id="dl-semester" class="sort-select dl-semester" aria-label="학기 선택">' +
    '<option value="전체"' + (s.semester === '전체' ? ' selected' : '') + '>학기 전체</option>' +
    opts.map(function (v) { return '<option value="' + esc(v) + '"' + (s.semester === v ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join('') +
  '</select>';
  return '' +
    '<div class="dl-top">' +
      '<button class="link-btn dl-back" type="button" data-action="go-tab" data-tab="home">← 뒤로</button>' +
      '<button class="btn btn-primary btn-sm dl-add-btn" type="button" data-action="dl-open-form">+ 일정 제보</button>' +
    '</div>' +
    '<header class="dl-hero">' +
      '<p class="eyebrow">EXAM · ASSIGNMENT BOARD</p>' +
      '<h1>과목·교수님별<br>시험·과제 알림판</h1>' +
      '<p class="dl-hero-sub">같은 과목 학우들과 함께 채우는 마감 달력이에요. <b>🔔 알림받기</b>를 켜면 앱 안 알림과 D-day 강조가 켜지고, <b>📅 캘린더(.ics)</b>를 누르면 <b>하루 전 · 3시간 전 알림</b>과 함께 아이폰·삼성·구글 캘린더에 바로 담겨요.</p>' +
    '</header>' +
    '<div class="search-wrap">' +
      '<span class="search-ic">' + ICON.search + '</span>' +
      '<input id="dl-search" class="search-input" type="search" placeholder="과목·교수님·분반 검색" value="' + esc(s.q) + '" autocomplete="off" aria-label="과목·교수님·분반 검색">' +
    '</div>' +
    '<div class="chip-scroll" id="dl-chips" role="tablist" aria-label="일정 필터">' + dlChipsHtml() + '</div>' +
    '<div class="list-controls dl-controls">' +
      '<span class="opp-count" id="dl-count">' + dlCountHtml() + '</span>' +
      semSelect +
    '</div>' +
    '<button class="dl-export-my" type="button" data-action="dl-export-my">' +
      '<span class="dl-export-t">📅 내 과목 전체(.ics)</span><span class="dl-export-s">담아 둔 과목의 다가오는 일정을 한 파일로</span>' +
    '</button>' +
    '<div id="dl-mine-wrap">' + dlMineHtml() + '</div>' +
    '<div id="dl-list" class="stack">' + dlListHtml() + '</div>' +
    '<p class="opp-foot"><b>누구나 제보할 수 있고, 임원진 승인 후 전체 알림판에 올라가요.</b> (임원진 등록은 바로 공개) 같은 과목·교수님·분반 학우들이 함께 채우는 집단지성 알림판이에요. 임원진이 올렸거나 <b>맞아요 👍</b>가 2명 이상이고 날짜 다름보다 많으면 <b>검증됨</b> 배지가 붙어요. 작성자 표시는 25학번 · HIDRA 임원진처럼 최소한만 공개돼요.</p>';
}

function dlPatchListDom() {
  const list = document.getElementById('dl-list');
  if (list) list.innerHTML = dlListHtml();
  const cnt = document.getElementById('dl-count');
  if (cnt) cnt.innerHTML = dlCountHtml();
}
function dlPatchMineDom() {
  const box = document.getElementById('dl-mine-wrap');
  if (box) box.innerHTML = dlMineHtml();
}
function dlPatchDom() {
  dlPatchListDom();
  const chips = document.getElementById('dl-chips');
  if (chips) chips.innerHTML = dlChipsHtml();
  const cta = document.getElementById('dl-cta-body');
  if (cta) cta.innerHTML = dlHomeCtaHtml();
}

async function loadDeadlines(force) {
  if (dlLoadPromise) return dlLoadPromise;
  if (state.dl.ready && !force) return;
  state.dl.error = false;
  dlLoadPromise = (async function () {
    try {
      const jobs = [state.store.listCourseDeadlines()];
      if (state.member) {
        jobs.push(state.store.listMyCourseDeadlines().catch(function () { return []; }));
        jobs.push(state.store.listMyDeadlineAlerts().catch(function () { return []; }));
        jobs.push(state.store.getMyDeadlineReminders().catch(function () { return []; }));
      }
      const res = await Promise.all(jobs);
      const rows = res[0];
      state.dl.data = Array.isArray(rows) ? rows : [];
      state.dl.ready = true;
      state.dl.error = false;
      if (state.member) {
        /* v2.3.13 — 내 제보(승인 대기·반려) · 내 알림받기 · D-3~D-day 임박 일정 */
        state.dl.mine = Array.isArray(res[1]) ? res[1] : [];
        state.dl.alertIds = Array.isArray(res[2]) ? res[2] : [];
        state.dl.reminders = Array.isArray(res[3]) ? res[3] : [];
        state.dl.mineReady = true;
        const ids = state.dl.alertIds.map(String);
        (state.dl.data || []).forEach(function (it) { if (ids.indexOf(String(it.id)) >= 0) it.my_alert = true; });
      } else {
        state.dl.mine = [];
        state.dl.alertIds = [];
        state.dl.reminders = [];
      }
    } catch (e) {
      state.dl.error = true;
      state.dl.ready = true;
      state.dl.data = state.dl.data || [];
    } finally {
      dlLoadPromise = null;
    }
    dlPatchDom();
    dlPatchMineDom();
  })();
  return dlLoadPromise;
}

/* ---------- 제보 시트 ---------- */
/* ============================================================
   v2.3.13 — 한양대 ERICA 수강편람 과목 선택기 (data/erica-courses.json · 경량 카탈로그)
   - 학기 선택 → 학과 칩(전체 · 전자공학부 · 라이언스컬리지 · 기초·교필) → 과목명/교수님/학수번호 검색
   - 과목을 고르면 과목명 · 교수님 · 학수번호 자동 입력(잠금 칩) · [다시 고르기]
   - 목록에 없는 특수 과목 · 2027-1 신설 과목을 위해 [직접 입력하기] 제공 (기본은 수강편람 선택)
============================================================ */
const DL_CATALOG_URL = './data/erica-courses.json?v=2314';
let dlCatalogPromise = null;
async function loadCourseCatalog() {
  if (state.dl.courses) return state.dl.courses;
  if (dlCatalogPromise) return dlCatalogPromise;
  dlCatalogPromise = (async function () {
    try {
      const res = await fetch(DL_CATALOG_URL, { cache: 'force-cache' });
      if (!res.ok) throw new Error('http_' + res.status);
      const data = await res.json();
      state.dl.courses = data;
      state.dl.coursesError = false;
      return data;
    } catch (e) {
      state.dl.coursesError = true;
      throw e;
    } finally { dlCatalogPromise = null; }
  })();
  return dlCatalogPromise;
}
function dlCatalogTerm(term) {
  const cat = state.dl.courses;
  if (!cat || !Array.isArray(cat.terms)) return null;
  return cat.terms.filter(function (t) { return t.term === term; })[0] || null;
}
function dlPickState() {
  if (!state.dl.pick) {
    state.dl.pick = { term: '2026-겨울', searchTerm: '2026-겨울', refNote: false, group: '전체', q: '', sel: null, manual: false, limit: 30,
      manualName: '', manualProf: '', manualCode: '' };
  }
  return state.dl.pick;
}
function dlPickResults() {
  const p = dlPickState();
  const t = dlCatalogTerm(p.searchTerm);
  if (!t || !t.available) return [];
  const groups = (state.dl.courses && state.dl.courses.groups) || [];
  const gIdx = p.group === '전체' ? -1 : groups.indexOf(p.group);
  const q = collapseSpaces(p.q || '').toLowerCase();
  return (t.courses || []).filter(function (c) {
    if (gIdx >= 0 && (c.g || []).indexOf(gIdx) < 0) return false;
    if (!q) return true;
    const hay = [c.name, c.prof, c.code, c.dept, c.cat].join(' ').toLowerCase();
    return hay.indexOf(q) >= 0;
  });
}
function dlPickCountText() {
  const p = dlPickState();
  const list = dlPickResults();
  const t = dlCatalogTerm(p.searchTerm);
  const shown = Math.min(list.length, p.limit || 30);
  return (t ? t.term + ' ' : '') + list.length + '개' + (list.length > shown ? ' · 상위 ' + shown + '개 표시' : '');
}
function dlPickListHtml() {
  const p = dlPickState();
  const groups = (state.dl.courses && state.dl.courses.groups) || ['전자공학부', '라이언스컬리지', '기초·교필'];
  const list = dlPickResults();
  if (!list.length) {
    return '<div class="dl-pick-empty">검색 결과가 없어요. 다른 검색어를 넣거나 <button class="link-btn" type="button" data-action="dl-pick-manual">직접 입력하기</button></div>';
  }
  const shown = list.slice(0, p.limit || 30);
  const rows = shown.map(function (c) {
    const idx = list.indexOf(c);
    const gtxt = (c.g || []).map(function (i) { return groups[i]; }).filter(Boolean).join(' · ');
    const secs = (c.secs && c.secs.length) ? c.secs.length + '분반' : '';
    return '<button class="dl-pick-item" type="button" data-action="dl-pick-select" data-i="' + idx + '">' +
      '<span class="dl-pick-item-main">' +
        '<span class="dl-pick-name">' + esc(c.name) + '</span>' +
        '<span class="dl-pick-meta">' + esc(c.prof || '교수 미상') + (c.code ? ' · ' + esc(c.code) : '') + (c.cr ? ' · ' + esc(c.cr) + '학점' : '') + (c.cat ? ' · ' + esc(c.cat) : '') + (secs ? ' · ' + esc(secs) : '') + '</span>' +
      '</span>' +
      (gtxt ? '<span class="dl-pick-tag">' + esc(gtxt) + '</span>' : '') +
    '</button>';
  }).join('');
  const more = list.length > shown.length ? '<button class="dl-pick-more" type="button" data-action="dl-pick-more">+ 더 보기 (' + (list.length - shown.length) + '개)</button>' : '';
  return rows + more;
}
function dlPickBodyHtml() {
  const p = dlPickState();
  const cat = state.dl.courses;
  const groups = (cat && cat.groups) || ['전자공학부', '라이언스컬리지', '기초·교필'];
  /* 1) 과목 선택 완료 — 자동 입력 + 잠금 칩 */
  if (p.sel) {
    const c = p.sel;
    const gtxt = (c.g || []).map(function (i) { return groups[i]; }).filter(Boolean).join(' · ');
    return '<div class="dl-picked">' +
        '<div class="dl-picked-main">' +
          '<strong>' + esc(c.name) + '</strong>' +
          '<small>' + esc(c.prof || '교수 미상') + (c.code ? ' · ' + esc(c.code) : '') + (c.cr ? ' · ' + esc(c.cr) + '학점' : '') + (c.cat ? ' · ' + esc(c.cat) : '') + '</small>' +
          (gtxt ? '<small class="dl-picked-g">' + esc(gtxt) + '</small>' : '') +
        '</div>' +
        '<button class="btn btn-soft btn-sm" type="button" data-action="dl-pick-reset">다시 고르기</button>' +
      '</div>' +
      '<input type="hidden" name="course_name" value="' + esc(c.name) + '">' +
      (c.prof
        ? '<input type="hidden" name="professor" value="' + esc(c.prof) + '">'
        : '<label class="field dl-picked-prof"><span>교수님 <b>*</b></span><input name="professor" maxlength="40" placeholder="수강편람에 교수님 표기가 없어요 — 직접 입력" required></label>') +
      '<input type="hidden" name="course_code" value="' + esc(c.code || '') + '">';
  }
  /* 2) 직접 입력 모드 */
  if (p.manual) {
    return '<div class="dl-pick-manual">' +
        '<div class="field-row">' +
          '<label class="field"><span>과목명 <b>*</b></span><input name="course_name" maxlength="60" placeholder="예: 회로이론" required value="' + esc(p.manualName || '') + '"></label>' +
          '<label class="field"><span>교수님 <b>*</b></span><input name="professor" maxlength="40" placeholder="예: 이정훈" required value="' + esc(p.manualProf || '') + '"></label>' +
        '</div>' +
        '<label class="field"><span>학수번호 (선택)</span><input name="course_code" maxlength="20" placeholder="예: ELE2003" value="' + esc(p.manualCode || '') + '"></label>' +
      '</div>' +
      '<button class="link-btn dl-pick-switch" type="button" data-action="dl-pick-catalog">← 수강편람 과목 목록에서 고르기</button>';
  }
  /* 3) 카탈로그 로딩/실패 */
  if (!cat) {
    if (state.dl.coursesError) {
      return '<div class="dl-pick-note">수강편람 목록을 불러오지 못했어요. <button class="link-btn" type="button" data-action="dl-pick-catalog">다시 불러오기</button> · <button class="link-btn" type="button" data-action="dl-pick-manual">직접 입력하기</button></div>';
    }
    return '<div class="dl-pick-loading"><span class="spinner"></span>수강편람 과목 목록을 불러오는 중…</div>';
  }
  /* 4) 학기 미공개 (2027-1) — 정직 안내 + 2026-1 참고 검색 / 직접 입력 */
  const termInfo = dlCatalogTerm(p.searchTerm);
  if (!termInfo || !termInfo.available) {
    return '<div class="dl-pick-note dl-pick-unavail">' +
        '<b>' + esc(p.term) + ' 수강편람은 아직 미공개예요</b> — 2026-1 목록에서 고르거나 직접 입력할 수 있어요.' +
      '</div>' +
      '<div class="dl-pick-actions">' +
        '<button class="btn btn-soft btn-sm" type="button" data-action="dl-pick-ref">2026-1 목록에서 참고 검색</button>' +
        '<button class="btn btn-soft btn-sm" type="button" data-action="dl-pick-manual">직접 입력하기</button>' +
      '</div>';
  }
  /* 5) 수강편람 검색 선택기 */
  const chips = ['전체'].concat(groups).map(function (g) {
    return '<button class="chip' + (p.group === g ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (p.group === g) + '" data-action="dl-pick-group" data-group="' + esc(g) + '">' + esc(g) + '</button>';
  }).join('');
  return (p.refNote ? '<div class="dl-pick-note">' + esc(p.term) + ' 수강편람은 아직 미공개라 <b>2026-1 목록에서 참고 검색</b> 중이에요. 고른 과목은 ' + esc(p.term) + ' 학기로 제보돼요.</div>' : '') +
    '<div class="dl-pick-search">' +
      '<input id="dl-course-q" class="search-input" type="search" placeholder="과목명 · 교수님 · 학수번호 검색 (예: 회로, 이정훈, ELE2003)" value="' + esc(p.q || '') + '" autocomplete="off" aria-label="수강편람 과목 검색">' +
    '</div>' +
    '<div class="chip-scroll dl-pick-groups" role="tablist" aria-label="학과 필터">' + chips + '</div>' +
    '<div class="dl-pick-count" id="dl-course-count">' + esc(dlPickCountText()) + '</div>' +
    '<div class="dl-pick-list" id="dl-course-list">' + dlPickListHtml() + '</div>' +
    '<div class="dl-pick-foot">' +
      '<span>한양대 ERICA 수강편람 기준 · 과목을 고르면 자동으로 채워져요</span>' +
      '<button class="link-btn" type="button" data-action="dl-pick-manual">목록에 없는 과목은 직접 입력하기</button>' +
    '</div>';
}
function dlPickPatch() {
  const box = document.getElementById('dl-pick-body');
  if (box) box.innerHTML = dlPickBodyHtml();
}
function dlPickPatchList() {
  const list = document.getElementById('dl-course-list');
  if (list) list.innerHTML = dlPickListHtml();
  const cnt = document.getElementById('dl-course-count');
  if (cnt) cnt.textContent = dlPickCountText();
}
function dlPickSelect(idx) {
  const p = dlPickState();
  const list = dlPickResults();
  const c = list[idx];
  if (!c) return;
  p.sel = c;
  dlPickPatch();
}
function dlPickManualCapture() {
  /* 직접 입력하던 값이 있으면 기억 (목록 ↔ 직접 입력 전환 시 유실 방지) */
  const p = dlPickState();
  const form = document.querySelector('form[data-form="deadline"]');
  if (!form) return;
  const n = form.querySelector('input[name="course_name"]');
  const pf = form.querySelector('input[name="professor"]');
  const cd = form.querySelector('input[name="course_code"]');
  if (p.manual) {
    p.manualName = n ? n.value : '';
    p.manualProf = pf ? pf.value : '';
    p.manualCode = cd ? cd.value : '';
  }
}
function dlOpenFormSheet() {
  if (!state.member) { requireMember('일정 제보는 로그인 후 가능해요.', { type: 'dl-form' }); return; }
  const defSem = (state.dl.semester && state.dl.semester !== '전체' && state.dl.semester !== '2026-1' && state.dl.semester !== '2026-2') ? state.dl.semester : '2026-겨울';
  const semOpts = ['2026-겨울', '2027-1', '2026-1', '2026-2'];
  state.dl.pick = { term: defSem, searchTerm: defSem, refNote: false, group: '전체', q: '', sel: null, manual: false, limit: 30,
    manualName: '', manualProf: '', manualCode: '' };
  openSheet({
    eyebrow: 'EXAM · ASSIGNMENT BOARD',
    title: '시험·과제 일정 제보',
    bodyHtml: '' +
      '<form data-form="deadline" autocomplete="off" id="dl-form">' +
        '<p class="form-hint" style="margin-top:0">누구나 제보할 수 있고, <b>임원진 승인 후</b> 전체 알림판에 올라가요. (임원진 등록은 바로 공개)<br>작성자 이름·학번·전화번호는 공개되지 않아요(예: 25학번 · HIDRA 임원진만 표시).</p>' +
        '<label class="field"><span>학기 <b>*</b></span><select name="semester" id="dl-f-semester">' +
          semOpts.map(function (v) { return '<option value="' + esc(v) + '"' + (v === defSem ? ' selected' : '') + '>' + esc(v) + (v === '2027-1' ? ' (수강편람 미공개)' : '') + '</option>'; }).join('') +
        '</select></label>' +
        '<div class="field"><span>과목명 <b>*</b> <em class="dl-pick-req">수강편람에서 선택</em></span>' +
          '<div id="dl-pick-body" class="dl-pick">' + dlPickBodyHtml() + '</div>' +
        '</div>' +
        '<div class="field"><span>종류 <b>*</b></span><div class="chip-wrap">' +
          DL_KINDS.map(function (k, i) {
            return '<label class="chip-check"><input type="radio" name="kind" value="' + esc(k.key) + '"' + (i === 0 ? ' checked' : '') + '><span>' + esc(k.label) + '</span></label>';
          }).join('') +
        '</div></div>' +
        '<label class="field"><span>제목 <b>*</b></span><input name="title" maxlength="80" placeholder="예: HW#03 Ch05~06 / 중간고사" required></label>' +
        '<label class="field"><span>마감·시험 일시 (KST) <b>*</b></span><input name="due_local" type="datetime-local" required></label>' +
        '<div class="field-row">' +
          '<label class="field"><span>분반 (선택)</span><input name="section" maxlength="30" placeholder="예: 01분반"></label>' +
          '<label class="field"><span>장소·제출 경로 (선택)</span><input name="location" maxlength="80" placeholder="예: 제1공학관 301호 / LMS"></label>' +
        '</div>' +
        '<label class="field"><span>메모 (선택 · 240자)</span><textarea name="note" maxlength="240" rows="3" placeholder="배점·범위 등"></textarea></label>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">일정 제보하기</button></div>' +
      '</form>',
    after: function () {
      /* 수강편람 카탈로그를 미리 불러와 둔다 (실패해도 직접 입력은 가능) */
      loadCourseCatalog().then(function () { if (state.dl.pick) dlPickPatch(); }).catch(function () { if (state.dl.pick) dlPickPatch(); });
    },
  });
}

async function handleDeadlineSubmit(form) {
  const fd = new FormData(form);
  const btn = form.querySelector('button[type="submit"]');
  const course_name = collapseSpaces(fd.get('course_name') || '');
  const professor = collapseSpaces(fd.get('professor') || '');
  const kind = str(fd.get('kind'));
  const title = collapseSpaces(fd.get('title') || '');
  const dueLocal = str(fd.get('due_local'));
  const semester = str(fd.get('semester')) || '2026-겨울';
  const section = collapseSpaces(fd.get('section') || '');
  const course_code = collapseSpaces(fd.get('course_code') || '');
  const location = collapseSpaces(fd.get('location') || '');
  const note = str(fd.get('note') || '');
  if (!course_name) return showFormError(form, '수강편람에서 과목을 골라 주세요. (목록에 없으면 직접 입력하기)');
  if (!professor) return showFormError(form, '교수님 성함을 입력해 주세요.');
  if (!kind || !DL_KIND_META[kind]) return showFormError(form, '종류를 선택해 주세요.');
  if (!title) return showFormError(form, '제목을 입력해 주세요.');
  if (title.length > 80) return showFormError(form, '제목은 80자 이하로 적어 주세요.');
  if (note.length > 240) return showFormError(form, '메모는 240자 이하로 적어 주세요.');
  if (!dueLocal || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(dueLocal)) return showFormError(form, '마감·시험 일시를 입력해 주세요.');
  const due = new Date(dueLocal + ':00+09:00');
  if (isNaN(due.getTime())) return showFormError(form, '마감·시험 일시를 확인해 주세요.');
  setBusy(btn, true, '올리는 중…');
  try {
    const created = await state.store.createCourseDeadline({
      course_name: course_name, course_code: course_code || null, professor: professor, section: section || null,
      semester: semester, kind: kind, title: title, due_at: due.toISOString(),
      location: location || null, note: note || null,
    });
    setBusy(btn, false);
    closeSheet();
    state.dl.pick = null;
    const pendingApproval = !!(created && created.approval_status === 'pending');
    if (pendingApproval) {
      /* v2.3.13 — 일반 회원 제보 → 승인 대기 (내 제보함에만 표시 · 공개 알림판은 승인 후) */
      state.dl.mine = [created].concat((state.dl.mine || []).filter(function (x) { return x.id !== created.id; }));
      state.dl.mineReady = true;
      render();
      loadDeadlines(true).catch(function () {});
      toast('제보를 보냈어요! 임원진 승인 후 전체 알림판에 올라가요.', 'success');
      return;
    }
    if (state.dl.semester !== '전체' && created && created.semester && created.semester !== state.dl.semester) state.dl.semester = created.semester;
    if (state.dl.filter !== 'all' && state.dl.filter !== 'mine') state.dl.filter = 'all';
    if (created && created.id) {
      state.dl.data = [created].concat((state.dl.data || []).filter(function (x) { return x.id !== created.id; }));
      state.dl.ready = true;
    }
    render();
    loadDeadlines(true).catch(function () {});
    toast('일정을 올렸어요. 같은 분반 학우에게 큰 도움이 돼요!', 'success');
  } catch (err) {
    setBusy(btn, false);
    showFormError(form, friendlyError(err));
  }
}

/* ---------- v2.3.13 🔔 알림받기 토글 · 비로그인 안내 ---------- */
function dlAlertGuestSheet(deadlineId) {
  const it = (state.dl.data || []).filter(function (x) { return x.id === deadlineId; })[0];
  if (!it) return;
  openSheet({
    eyebrow: 'DEADLINE ALERT',
    title: '알림받기',
    bodyHtml: '<p class="form-hint" style="margin-top:4px"><b>' + esc(it.course_name) + ' · ' + esc(it.title) + '</b><br>로그인하면 앱 알림을 받을 수 있어요. 바로 캘린더(.ics)로 폰 알람만 추가할 수도 있어요!</p>' +
      '<div class="form-actions">' +
        '<button class="btn btn-primary btn-block" type="button" data-action="open-auth">로그인하고 알림받기</button>' +
        '<button class="btn btn-soft btn-block" type="button" data-action="dl-ics" data-id="' + esc(deadlineId) + '">📅 캘린더(.ics)로 폰 알람 추가</button>' +
      '</div>',
  });
}
async function dlAlertToggle(id) {
  const it = (state.dl.data || []).filter(function (x) { return x.id === id; })[0];
  if (!it) return;
  if (!state.member) { dlAlertGuestSheet(id); return; }
  try {
    const r = await state.store.toggleCourseDeadlineAlert(id);
    it.my_alert = !!(r && r.subscribed);
    it.alert_count = Number(r && r.alert_count) || 0;
    dlPatchDom();
    if (it.my_alert) {
      const ai = (state.dl.alertIds || []).map(String);
      if (ai.indexOf(String(id)) < 0) state.dl.alertIds = (state.dl.alertIds || []).concat([id]);
      let shown = false;
      const hintKey = LS_PREFIX + '_dl_alert_hint';
      try { shown = localStorage.getItem(hintKey) === '1'; } catch (e) { /* ignore */ }
      if (!shown) {
        try { localStorage.setItem(hintKey, '1'); } catch (e) { /* ignore */ }
        toast('앱 내 알림과 D-day 강조가 켜졌어요! 휴대폰 잠금화면 알림이 필요하면 옆 캘린더(.ics)를 눌러 주세요.', 'success');
      } else {
        toast('알림을 켰어요. D-3 ~ D-day 에 앱 알림으로 알려 드려요.', 'success');
      }
      refreshDeadlineReminders();
    } else {
      state.dl.alertIds = (state.dl.alertIds || []).filter(function (x) { return String(x) !== String(id); });
      toast('알림을 껐어요.');
      refreshDeadlineReminders();
    }
  } catch (err) {
    const m = String((err && err.message) ? err.message : (err || '')).toLowerCase();
    if (m.indexOf('invalid_session') >= 0) { requireMember('알림받기는 로그인 후 가능해요.', null); return; }
    toast('알림을 바꾸지 못했어요: ' + friendlyError(err), 'error');
  }
}
async function dlMineDelete(id) {
  const it = (state.dl.mine || []).filter(function (x) { return x.id === id; })[0];
  if (!it) return;
  if (!window.confirm('"' + it.course_name + ' · ' + it.title + '" 제보를 삭제할까요?')) return;
  try {
    await state.store.deleteCourseDeadline(id);
    state.dl.mine = (state.dl.mine || []).filter(function (x) { return x.id !== id; });
    dlPatchMineDom();
    toast('제보를 삭제했어요.');
  } catch (err) {
    const m = String((err && err.message) ? err.message : (err || '')).toLowerCase();
    if (m.indexOf('forbidden') >= 0) toast('본인이 제보한 일정만 삭제할 수 있어요.', 'error');
    else toast('삭제하지 못했어요: ' + friendlyError(err), 'error');
  }
}

/* ---------- 투표 · 내 과목 담기 · 삭제 ---------- */
async function dlVote(id, vote) {
  const it = (state.dl.data || []).filter(function (x) { return x.id === id; })[0];
  if (!it) return;
  if (!state.member) { requireMember('맞아요·날짜 다름 투표는 로그인 후 가능해요.', { type: 'dl-vote', deadlineId: id, vote: vote }); return; }
  const next = (it.my_vote === vote) ? null : vote;
  try {
    const r = await state.store.voteCourseDeadline(id, next);
    it.my_vote = (r && r.my_vote !== undefined) ? r.my_vote : next;
    it.confirm_count = Number(r && r.confirm_count) || 0;
    it.dispute_count = Number(r && r.dispute_count) || 0;
    it.verified = !!(r && r.verified);
    dlPatchDom();
    if (next === 'confirm') toast('맞아요 👍 표를 남겼어요.');
    else if (next === 'dispute') toast('날짜 다름 ⚠️ 표를 남겼어요.');
    else toast('투표를 취소했어요.');
  } catch (err) {
    toast('투표하지 못했어요: ' + friendlyError(err), 'error');
  }
}
function dlSubscribeToggle(id) {
  const it = (state.dl.data || []).filter(function (x) { return x.id === id; })[0];
  if (!it) return;
  const key = dlCourseKey(it);
  const arr = (state.dl.myCourses || []).slice();
  const i = arr.indexOf(key);
  if (i >= 0) arr.splice(i, 1); else arr.push(key);
  state.dl.myCourses = arr;
  dlWriteMyCourses();
  dlPatchDom();
  if (i >= 0) toast(it.course_name + ' · ' + it.professor + ' 과목을 내 과목에서 뺐어요.');
  else toast(it.course_name + ' · ' + it.professor + ' 과목을 담았어요. 내 과목만에서 모아 볼 수 있어요.');
}
async function dlDeleteFlow(id) {
  const it = (state.dl.data || []).filter(function (x) { return x.id === id; })[0];
  if (!it) return;
  if (!window.confirm('"' + it.course_name + ' · ' + it.title + '" 일정을 삭제할까요? 투표도 함께 지워져요.')) return;
  try {
    await state.store.deleteCourseDeadline(id);
    state.dl.data = (state.dl.data || []).filter(function (x) { return x.id !== id; });
    dlPatchDom();
    toast('일정을 삭제했어요.');
  } catch (err) {
    const m = String((err && err.message) ? err.message : (err || '')).toLowerCase();
    if (m.indexOf('forbidden') >= 0) toast('본인이 올린 일정이나 임원진만 삭제할 수 있어요.', 'error');
    else toast('삭제하지 못했어요: ' + friendlyError(err), 'error');
  }
}

/* ---------- RFC 5545 .ics 생성 (KST → UTC 정확 변환 · VALARM 하루 전 + 3시간 전) ---------- */
function icsEsc(v) {
  return String(v == null ? '' : v)
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}
/* 한 줄 75 octets 초과 시 줄 접기 (UTF-8 바이트 기준 · 이어지는 줄은 공백 1개로 시작) */
function icsFold(line) {
  const enc = new TextEncoder();
  const out = [];
  let cur = '';
  let bytes = 0;
  const chars = Array.from(String(line));
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const b = enc.encode(ch).length;
    if (bytes + b > 75) { out.push(cur); cur = ' ' + ch; bytes = 1 + b; }
    else { cur += ch; bytes += b; }
  }
  out.push(cur);
  return out.join('\r\n');
}
function icsUtc(d) {
  return d.getUTCFullYear() + pad2(d.getUTCMonth() + 1) + pad2(d.getUTCDate()) + 'T' +
    pad2(d.getUTCHours()) + pad2(d.getUTCMinutes()) + pad2(d.getUTCSeconds()) + 'Z';
}
function dlIcsEventLines(it) {
  const meta = dlKindMeta(it.kind);
  const start = new Date(it.due_at);
  const end = new Date(start.getTime() + (Number(meta.dur) || 30) * 60000);
  const summary = '[' + meta.label + '] ' + it.course_name + ' — ' + it.title;
  const desc = [
    it.course_name + (it.course_code ? ' (' + it.course_code + ')' : '') + ' · ' + it.professor + (it.section ? ' · ' + it.section : ''),
    '종류: ' + meta.label + (it.semester ? ' · ' + it.semester : ''),
    '마감·시각(KST): ' + dlFmtWhen(it.due_at),
    it.location ? '장소/제출 경로: ' + it.location : '',
    it.note ? '메모: ' + it.note : '',
    '출처: HIDRA Hub 시험·과제 알림판 · https://hidra-erica.github.io/hidra/',
  ].filter(function (x) { return !!x; }).join('\n');
  const lines = [
    'BEGIN:VEVENT',
    'UID:dl-' + String(it.id) + '@hidra-hub',
    'DTSTAMP:' + icsUtc(new Date()),
    'DTSTART:' + icsUtc(start),
    'DTEND:' + icsUtc(end),
    'SUMMARY:' + icsEsc(summary),
    'DESCRIPTION:' + icsEsc(desc),
  ];
  if (it.location) lines.push('LOCATION:' + icsEsc(it.location));
  lines.push('CATEGORIES:' + icsEsc('HIDRA,' + meta.label));
  lines.push('STATUS:CONFIRMED');
  lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc('⏰ 하루 전 알림 · ' + summary), 'TRIGGER:-P1D', 'END:VALARM');
  lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc('⏰ 3시간 전 알림 · ' + summary), 'TRIGGER:-PT3H', 'END:VALARM');
  lines.push('END:VEVENT');
  return lines;
}
function dlBuildIcs(items) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//HIDRA ERICA//HIDRA Hub v' + APP_VERSION + '//KO',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:' + icsEsc('HIDRA 시험·과제 알림판'),
    'X-WR-TIMEZONE:Asia/Seoul',
  ];
  (items || []).forEach(function (it) { lines.push.apply(lines, dlIcsEventLines(it)); });
  lines.push('END:VCALENDAR');
  return lines.map(icsFold).join('\r\n') + '\r\n';
}
function dlIcsSafeName(v) {
  return String(v == null ? '' : v).replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '_').slice(0, 36);
}
function dlDownloadIcs(id) {
  const it = (state.dl.data || []).filter(function (x) { return x.id === id; })[0];
  if (!it) { toast('일정을 찾을 수 없어요.', 'error'); return; }
  const name = 'HIDRA_' + dlIcsSafeName(it.course_name) + '_' + dlIcsSafeName(it.title) + '.ics';
  downloadFile(name, dlBuildIcs([it]), 'text/calendar;charset=utf-8');
  toast('캘린더 파일(.ics)을 내려받았어요. 열면 하루 전·3시간 전 알림이 함께 등록돼요.', 'success');
}
function dlDownloadMyIcs() {
  if (!(state.dl.myCourses || []).length) { toast('먼저 일정 카드의 ☆ 내 과목 담기로 과목을 담아 주세요.'); return; }
  const now = Date.now();
  const items = (state.dl.data || []).filter(function (it) {
    return dlIsSubscribed(it) && new Date(it.due_at).getTime() >= now;
  }).slice().sort(function (a, b) { return new Date(a.due_at).getTime() - new Date(b.due_at).getTime(); });
  if (!items.length) { toast('담아 둔 과목에 다가오는 일정이 없어요.'); return; }
  const name = 'HIDRA_내과목_시험과제_' + kstTodayStr().replace(/-/g, '') + '.ics';
  downloadFile(name, dlBuildIcs(items), 'text/calendar;charset=utf-8');
  toast('담아 둔 과목 일정 ' + items.length + '건을 한 파일(.ics)로 내려받았어요.', 'success');
}

function render() {
  const view = document.getElementById('view');
  if (!view) return;
  let html = '';
  if (state.subview === 'intro') {
    html = viewIntro();
  } else if (state.subview === 'sport') {
    html = viewSport();
  } else if (state.tab === 'recruit') {
    html = viewRecruit();
  } else if (state.tab === 'events') {
    html = viewEvents();
  } else if (state.tab === 'anon') {
    html = viewAnon();
  } else if (state.tab === 'comm') {
    html = viewComm();
  } else if (state.tab === 'profile') {
    html = viewProfile();
  } else if (state.tab === 'chat') {
    html = viewChat();
  } else if (state.tab === 'opportunities') {
    html = viewOpportunities();
  } else if (state.tab === 'deadlines') {
    html = viewDeadlines();
  } else {
    html = viewHome();
  }
  view.innerHTML = html;
  /* v2.3.1 — 풀화면 채팅방에서는 하단 탭바를 숨김 (입력바가 바닥에 고정) */
  document.body.classList.toggle('chat-room-open', !!(state.tab === 'chat' && state.chatRoom && state.member));
  updateTabbar();
  updateNotifBadges();
  updateChatBadgesDom();
  updateDemoRoleBar();
  initHeroCarousel();
  const cta = document.getElementById('install-cta');
  if (cta) cta.hidden = !deferredInstall;
  /* v2.3.1 — 히드라 행사판·홈이 보일 때만 자동 재조회(10초·예약 오픈 60초 내 2초) + 1초 카운트다운 */
  if (isEventsWatchTab()) startEventsWatch(); else stopEventsWatch();
  /* 채팅 탭이 보일 때만 4초 폴링 유지 (다른 탭이거나 로그아웃이면 즉시 정지) */
  if (state.tab === 'chat' && state.member && !document.hidden) {
    if (!chatPollTimer) startChatPoll();
  } else {
    stopChatPoll();
  }
  /* v2.3.13 — 채팅 탭 밖에서는 20초마다 안 읽은 채팅 배지만 가볍게 갱신 (로그아웃·숨김 시 정지) */
  if (state.member && state.tab !== 'chat' && !document.hidden) startUnreadBadgePoll(); else stopUnreadBadgePoll();
}

function updateTabbar() {
  const btns = document.querySelectorAll('#tabbar .tab-btn');
  for (let i = 0; i < btns.length; i++) {
    const b = btns[i];
    const on = !state.subview && (b.dataset.tab === state.tab || ((state.tab === 'opportunities' || state.tab === 'deadlines') && b.dataset.tab === 'home'));
    b.classList.toggle('active', on);
    if (on) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
}

function switchTab(tab, opts) {
  if (['home', 'recruit', 'anon', 'events', 'comm', 'profile', 'chat', 'opportunities', 'deadlines'].indexOf(tab) < 0) return;
  state.subview = null;
  if (state.tab === 'chat' && tab !== 'chat') state.chatRoom = null;
  if (tab === 'chat') state.chatRoom = null;
  state.tab = tab;
  if (opts) {
    if (tab === 'recruit' && opts.sub) state.recruit.sub = opts.sub;
    if (tab === 'anon') state.comm.anonCat = state.comm.anonCat || '전체';
    if (tab === 'comm' && opts.seg) {
      if (opts.seg === 'anon') { state.tab = 'anon'; tab = 'anon'; state.comm.anonCat = state.comm.anonCat || '전체'; }
      else state.comm.seg = opts.seg;
    }
  }
  try { history.replaceState(null, '', '#' + tab); } catch (e) { /* ignore */ }
  closeSheet();
  stopChatPoll();
  render();
  window.scrollTo(0, 0);
  if (state.tab === 'chat' && state.member) startChatPoll();
  if (tab === 'opportunities') {
    if (!state.opp.ready) loadCampusFeed();
    else loadOppBookmarks().catch(function () {});
  }
  /* v2.3.11 — 시험·과제 알림판 진입 시 최신 일정·투표 다시 조회 */
  if (tab === 'deadlines') loadDeadlines(true).catch(function () {});
}

function leaveChatRoom() {
  state.chatRoom = null;
  stopChatPoll();
  try { history.replaceState(null, '', '#chat'); } catch (e) { /* ignore */ }
  render();
  window.scrollTo(0, 0);
  if (state.member) {
    document.body.classList.remove('chat-room-open');
    startChatPoll();
    refreshChatList().then(function () { renderChatListInto(); updateChatBadgesDom(); }).catch(function () {});
  }
  /* v2.3.9 — 방에서 돌아오면 조원 찾기 글의 모집 인원(팀원 확정 반영)을 조용히 새로고침 */
  if (state.store && typeof state.store.listPosts === 'function') {
    state.store.listPosts().then(function (list) { if (Array.isArray(list)) state.data.posts = list; }).catch(function () {});
  }
}

function openIntro(target) {
  state.subview = 'intro';
  closeSheet();
  render();
  window.scrollTo(0, 0);
  if (target) {
    setTimeout(function () { scrollToId(target); }, 80);
  }
}

function openSport(clubKey) {
  if (clubKey === '이벤트') {
    state.subview = '';
    state.comm.boardSeg = 'event';
    state.tab = 'anon';
    closeSheet();
    try { location.hash = '#anon'; } catch (e) { /* ignore */ }
    render();
    return;
  }
  state.subview = 'sport';
  state.club.seg = CLUBS[clubKey] ? clubKey : '스꺼러';
  state.sport.sport = '전체';
  closeSheet();
  render();
  window.scrollTo(0, 0);
  if (state.club.seg === '줌공') loadStudyBoard();
}

function scrollToId(id) {
  const el = document.getElementById(id);
  if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ============================================================
   16. 시트 (바텀시트)
============================================================ */

/* ============================================================
   14-d. 1:1 인앱 채팅 (v2.3.0)
   - 표시는 `{YY}학번 {이름}` 또는 `HIDRA 임원진` 만 사용 (전화번호·전체 학번 없음)
   - 채팅 화면이 열려 있을 때만 4초 폴링 · 시트가 닫히거나 탭이 숨으면 즉시 정지
============================================================ */

const CHAT_POLL_MS = 4000;
let chatPollTimer = null;

function postOwnerId(post) {
  if (!post) return '';
  return String((state.postOwners && state.postOwners[post.id]) || post.owner_member_id || '');
}
function chatUnreadTotal() {
  return state.member ? (Number(state.chat && state.chat.unread) || 0) : 0;
}
function updateChatBadgesDom() {
  const n = chatUnreadTotal();
  ['chat-tab-badge', 'chat-profile-badge'].forEach(function (id) {
    const el = document.getElementById(id);
    if (!el) return;
    if (n > 0) { el.textContent = n > 99 ? '99+' : String(n); el.hidden = false; }
    else { el.textContent = ''; el.hidden = true; }
  });
}
async function refreshChatSummaryQuietly() {
  if (!state.member) return;
  try {
    const res = await Promise.all([state.store.listMyChatRooms(), state.store.getUnreadChatCount()]);
    state.chat.rooms = res[0] || [];
    state.chat.unread = Number(res[1]) || 0;
    updateChatBadgesDom();
  } catch (e) { /* 조용히 무시 */ }
}
function stopChatPoll() {
  if (chatPollTimer) { clearInterval(chatPollTimer); chatPollTimer = null; }
}
/* v2.3.13 — 채팅 탭 밖(홈·조원·게시판·행사 등)에서도 20초마다 가볍게 안 읽은 채팅 수만 갱신
   · 채팅 탭 안에서는 기존 4초 폴링이 담당 (이중 폴링 금지)
   · document.hidden 이면 즉시 정지 · visibilitychange/focus 복귀 시 즉시 1회 조회 */
const UNREAD_BADGE_POLL_MS = 20000;
let unreadBadgeTimer = null;
let unreadBadgeBusy = false;
function stopUnreadBadgePoll() {
  if (unreadBadgeTimer) { clearInterval(unreadBadgeTimer); unreadBadgeTimer = null; }
}
function startUnreadBadgePoll() {
  if (unreadBadgeTimer) return;
  unreadBadgeTimer = setInterval(function () { unreadBadgeTick(); }, UNREAD_BADGE_POLL_MS);
}
async function unreadBadgeTick() {
  if (document.hidden) return;
  if (!state.member || !state.store || typeof state.store.getUnreadChatCount !== 'function') return;
  if (state.tab === 'chat') return;             /* 채팅 탭은 4초 폴링이 담당 */
  if (unreadBadgeBusy) return;
  unreadBadgeBusy = true;
  try {
    const n = await state.store.getUnreadChatCount();
    state.chat = state.chat || {};
    state.chat.unread = Number(n) || 0;
    updateChatBadgesDom();
  } catch (e) { /* 조용히 무시 */ }
  finally { unreadBadgeBusy = false; }
}
function startChatPoll() {
  stopChatPoll();
  chatPollTimer = setInterval(function () { chatPollTick(); }, CHAT_POLL_MS);
}
async function chatPollTick() {
  if (document.hidden) return;
  if (state.chatRoom && document.getElementById('chat-messages')) {
    try { await pollChatRoom(); } catch (e) { /* 다음 틱에 재시도 */ }
    return;
  }
  if (state.tab === 'chat' && !state.chatRoom && document.getElementById('chat-list-live')) {
    try { await refreshChatList(); renderChatListInto(); updateChatBadgesDom(); } catch (e) { /* 무시 */ }
    return;
  }
  stopChatPoll();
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
/* v2.3.1 — 에타 쪽지함 스타일 목록 시간 (방금 · 10:12 · 어제 · 3/2) */
function fmtChatListTime(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const now = new Date(serverNowMs());
  const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const nowStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const diffDays = Math.round((nowStart - dayStart) / 86400000);
  if (diffDays === 0) {
    const mins = Math.floor((serverNowMs() - d.getTime()) / 60000);
    if (mins < 1) return '방금';
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  if (diffDays === 1) return '어제';
  return (d.getMonth() + 1) + '/' + d.getDate();
}
const CHAT_SOURCE = {
  house: { key: 'house', label: 'HOUSE' },
  meal: { key: 'meal', label: '밥약' },
  group: { key: 'group', label: '그룹' },
  dm: { key: 'dm', label: '1:1 DM' },
  anon: { key: 'anon', label: '익명 쪽지' },
  post: { key: 'post', label: '조원 찾기' },
  event_board: { key: 'event_board', label: '자유·이벤트' },
  exec_inquiry: { key: 'exec_inquiry', label: '임원진' },
};
const CHAT_FILTERS = [
  { key: 'all', label: '전체' },
  { key: 'house', label: 'HOUSE' },
  { key: 'meal', label: '밥약' },
  { key: 'group', label: '그룹' },
  { key: 'dm', label: '1:1 DM' },
  { key: 'anon', label: '익명 쪽지' },
  { key: 'post', label: '조원 찾기' },
  { key: 'event_board', label: '자유·이벤트' },
  { key: 'exec_inquiry', label: '임원진' },
];
const HOUSE_SYMBOL = { ALPHA: 'Α', DELTA: 'Δ', SIGMA: 'Σ' };
const HOUSE_ROOM_TITLE = { ALPHA: 'ALPHA 공식 단톡방', DELTA: 'DELTA 공식 단톡방', SIGMA: 'SIGMA 공식 단톡방' };
const CHAT_HOUSE_RANK = { ALPHA: 1, DELTA: 2, SIGMA: 3 };
function chatRoomTitle(r) {
  if (!r) return '채팅';
  if (r.kind === 'house') return r.title || HOUSE_ROOM_TITLE[r.house] || ((r.house || 'HOUSE') + ' 공식 단톡방');
  if (r.kind === 'meal') return r.title || r.peer_label || ((r.cafeteria_name || '') + ' ' + (r.meal_slot || '') + ' 같이먹어요').trim();
  if (r.kind === 'group') return r.title || r.peer_label || '그룹 채팅';
  if (r.kind === 'exec_inquiry') return r.peer_label || 'HIDRA 임원진';
  if (r.kind === 'anon') return r.ref_title || '익명 쪽지';
  return r.peer_label || '1:1 채팅';
}
function chatSourceOf(kind) { return CHAT_SOURCE[kind] || CHAT_SOURCE.post; }
function chatHouseBadgeHtml(h) {
  const hm = HOUSE_META[h];
  if (!hm) return '';
  return '<span class="house-pill chat-house-pill" style="--house:' + hm.color + ';--house-soft:' + hm.soft + '">' + esc(h) + '</span>';
}
function chatFilteredRooms() {
  const rooms = (state.chat && state.chat.rooms) || [];
  const f = state.chat.filter || 'all';
  const list = f === 'all' ? rooms : rooms.filter(function (r) { return r.kind === f; });
  return list.slice().sort(function (a, b) {
    const pa = a.kind === 'house' ? (CHAT_HOUSE_RANK[a.house] || 9) : (a.kind === 'meal' ? 4 : 10);
    const pb = b.kind === 'house' ? (CHAT_HOUSE_RANK[b.house] || 9) : (b.kind === 'meal' ? 4 : 10);
    if (pa !== pb) return pa - pb;
    return String(b.last_message_at || b.created_at || '').localeCompare(String(a.last_message_at || a.created_at || ''));
  });
}
function chatBubblesHtml(msgs, mode) {
  const list = msgs || [];
  if (!list.length) return '<div class="chat-empty">아직 메시지가 없어요.<br>첫 메시지를 보내 보세요.</div>';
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
    const mine = mode === 'admin' ? !!m.sender_is_exec_desk : !!m.mine;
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
function chatInitial(label) {
  const nm = String(label || '').trim().split(' ').pop() || '';
  return nm.slice(0, 1) || '?';
}
function chatRoomRowHtml(r) {
  const unread = Number(r.unread_count) || 0;
  const isHouse = r.kind === 'house';
  const isGroup = r.kind === 'group';
  const isDesk = r.kind === 'exec_inquiry';
  const isAnon = r.kind === 'anon';
  const src = chatSourceOf(r.kind);
  const title = chatRoomTitle(r);
  const hm = isHouse ? HOUSE_META[r.house] : null;
  const avatarStyle = hm ? ' style="--house:' + hm.color + ';--house-soft:' + hm.soft + '"' : '';
  const avatarCls = 'chat-avatar' + (isDesk ? ' desk' : '') + (isHouse ? ' house' : (isGroup ? ' group' : (isAnon ? ' anon' : '')));
  const avatarTxt = isHouse ? esc(HOUSE_SYMBOL[r.house] || 'H') : (isDesk ? ICON.chat : (isAnon ? '?' : esc(chatInitial(title))));
  const isMeal = r.kind === 'meal';
  const countTxt = (isHouse || isGroup || isMeal || r.kind === 'dm') && Number(r.member_count) > 0
    ? '<span class="chat-row-count">' + Number(r.member_count) + '명</span>' : '';
  /* v2.3.12 — 미래 날짜 방은 '1/1(금) 미리 참여' + 만료 시각, 당일이 되면 '오늘 · 자정 만료' */
  let mealBadge = '';
  if (isMeal) {
    const md = String(r.meal_date || '');
    const todayStr = kstTodayStr();
    const expTxt = r.expires_at ? cafeKstDateTime(r.expires_at) : '';
    if (md && md > todayStr) {
      mealBadge = '<span class="chat-meal-badge is-pre">' + esc(cafeDateLabel(md)) + ' 미리 참여</span>' +
        (expTxt ? '<span class="chat-meal-exp">만료 ' + esc(expTxt) + '</span>' : '');
    } else {
      mealBadge = '<span class="chat-meal-badge">오늘 · 자정 만료</span>';
    }
  }
  const ref = (r.kind === 'post' || r.kind === 'event_board') && r.ref_title
    ? '<span class="chat-row-ref"><span>' + esc(r.ref_title) + '</span></span>' : '';
  return '<button class="chat-room-row chat-inbox-row' + (isHouse ? ' chat-house-row' : '') + '" type="button" data-action="open-chat-room" data-id="' + esc(r.id) + '">' +
    '<span class="' + avatarCls + '"' + avatarStyle + '>' + avatarTxt + '</span>' +
    '<span class="chat-row-main">' +
      '<span class="chat-row-top"><strong>' + esc(title) + '</strong><time>' + esc(fmtChatListTime(r.last_message_at || r.created_at)) + '</time></span>' +
      '<span class="chat-row-tags"><span class="chat-src chat-src-' + src.key + '">' + esc(src.label) + '</span>' + countTxt + mealBadge + ref + '</span>' +
      '<span class="chat-row-last">' + esc(r.last_message_text || '아직 메시지가 없어요.') + '</span>' +
    '</span>' +
    (unread > 0 ? '<i class="chat-unread">' + (unread > 99 ? '99+' : unread) + '</i>' : '') +
  '</button>';
}
function chatListHtml() {
  const rooms = chatFilteredRooms();
  if (!rooms.length) {
    const f = state.chat.filter || 'all';
    const label = (CHAT_FILTERS.filter(function (x) { return x.key === f; })[0] || {}).label || '';
    const msg = f === 'all'
      ? '<strong>아직 채팅방이 없어요.</strong>오른쪽 위 <b>+ 새 채팅</b>으로 학회원을 골라 1:1 · 그룹 채팅을 시작해 보세요.'
      : '<strong>' + esc(label) + ' 채팅방이 없어요.</strong>다른 분류를 눌러 보세요.';
    return '<div class="empty-mini">' + msg + '</div>';
  }
  return '<div class="chat-list">' + rooms.map(chatRoomRowHtml).join('') + '</div>';
}
function renderChatListInto() {
  const box = document.getElementById('chat-list-live');
  if (!box) return;
  const html = chatListHtml();
  /* 4초 폴링마다 같은 내용으로 다시 그리지 않음 (탭이 폴링 순간에 씹히지 않게) */
  if (box.dataset.html === html) return;
  box.dataset.html = html;
  box.innerHTML = html;
}
async function refreshChatList() {
  const res = await Promise.all([state.store.listMyChatRooms(), state.store.getUnreadChatCount()]);
  state.chat.rooms = res[0] || [];
  state.chat.unread = Number(res[1]) || 0;
}

/* v2.3.1 — 에브리타임 쪽지함 스타일 풀페이지 `채팅` 탭 (v2.3.2 HOUSE · 그룹 · DM · + 새 채팅) */
function viewChat() {
  const head = '<header class="page-head chat-page-head">' +
    '<div><p class="eyebrow">DIRECT MESSAGES</p><h1>채팅</h1></div>' +
    (state.member && !state.chatRoom ? '<div class="head-actions"><span class="head-chip">' + chatUnreadTotal() + ' 안 읽음</span>' +
      '<button class="btn btn-primary btn-sm chat-new-btn" type="button" data-action="chat-new">' + ICON.plus + '<span>새 채팅</span></button></div>' : '') +
  '</header>';
  if (!state.member) {
    return head +
      '<div class="locked-panel anon-lock-panel">' +
        '<div class="locked-icon">' + ICON.chat + '</div>' +
        '<strong>채팅은 로그인한 학회원만 이용할 수 있어요</strong>' +
        '<p>HOUSE 공식 단톡방 · 그룹 채팅 · 1:1 DM · 익명 쪽지를 학회원들과 바로 나눌 수 있어요.<br><b>전화번호·학번은 서로에게 보이지 않아요.</b></p>' +
        '<div class="anon-lock-actions"><button class="btn btn-primary btn-block" type="button" data-action="open-auth">로그인 · 학회원 가입</button></div>' +
      '</div>';
  }
  if (state.chatRoom) return chatRoomPageHtml();
  const filt = state.chat.filter || 'all';
  const chips = CHAT_FILTERS.map(function (f) {
    return '<button class="chip chat-filter-chip' + (filt === f.key ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (filt === f.key) + '" data-action="chat-filter" data-filter="' + f.key + '">' + esc(f.label) + '</button>';
  }).join('');
  return head +
    '<div class="chip-scroll chat-filter" role="tablist" aria-label="채팅 분류">' + chips + '</div>' +
    '<p class="chat-privacy">' + ICON.lock + '<span>표시 이름은 <b>{YY}학번 {이름}</b>만 보여요. 전화번호·학번·카톡 ID는 서로에게 보이지 않아요. <b>익명 쪽지</b>는 양쪽 모두 <b>익명</b>으로만 표시돼요.</span></p>' +
    '<div id="chat-list-live" data-html="' + esc(chatListHtml()) + '">' + chatListHtml() + '</div>' +
    '<button class="btn btn-soft btn-block chat-exec-btn" type="button" data-action="open-exec-chat">' + ICON.mail + '<span>HIDRA 임원진 문의 (전체 · 개별 1:1)</span></button>';
}

/* v2.3.9 — 조원 찾기 채팅방 '팀원 확정' 상태 · 상단 바 */
function chatTeamState(room) {
  if (!room || room.kind !== 'post' || room.post_headcount == null || room.post_target == null) return null;
  const cur = Number(room.post_headcount) || 0;
  const target = Number(room.post_target) || 0;
  return {
    cur: cur, target: target,
    full: !!room.post_full || (target > 0 && cur >= target),
    closed: room.post_status === 'closed',
    owner: !!room.is_post_owner,
    peerConfirmed: !!room.confirmed_member,
    meConfirmed: !!room.me_confirmed,
    count: Number(room.confirmed_count) || 0,
  };
}
function chatTeamBarHtml(room) {
  const t = chatTeamState(room);
  if (!t) return '';
  const countTxt = '팀원 ' + t.cur + '/' + t.target + '명';
  if (t.owner) {
    let btn;
    if (t.peerConfirmed) {
      btn = '<button class="btn btn-soft btn-sm chat-team-btn is-on" type="button" data-action="team-confirm" data-id="' + esc(room.id) + '" data-confirm="0">팀원 확정됨 · 취소</button>';
    } else if (t.full) {
      btn = '<button class="btn btn-ghost btn-sm chat-team-btn" type="button" disabled>정원이 찼어요</button>';
    } else if (t.closed) {
      btn = '<button class="btn btn-ghost btn-sm chat-team-btn" type="button" disabled>모집 마감됨</button>';
    } else {
      btn = '<button class="btn btn-primary btn-sm chat-team-btn" type="button" data-action="team-confirm" data-id="' + esc(room.id) + '" data-confirm="1">✅ 팀원 확정</button>';
    }
    const sub = t.peerConfirmed ? '이 대화 상대를 팀원으로 확정했어요'
      : (t.full ? '모집 정원이 다 찼어요 · 취소하면 다시 모집해요'
      : (t.closed ? '모집이 마감된 글이에요' : '확정하면 확정한 사람만큼 팀원 +1'));
    return '<div class="chat-team-bar is-owner' + (t.peerConfirmed ? ' is-confirmed' : '') + '">' +
      '<div class="chat-team-info"><strong class="chat-team-count">' + esc(countTxt) + '</strong>' +
      '<span class="chat-team-sub">' + esc(sub) + '</span></div>' + btn + '</div>';
  }
  if (t.meConfirmed) {
    return '<div class="chat-team-bar is-peer is-confirmed">' +
      '<span class="chat-team-badge">✅ 팀원으로 확정됐어요 (' + esc(t.cur + '/' + t.target) + '명)</span>' +
      '<span class="chat-team-sub">작성자가 나를 팀원으로 확정했어요</span></div>';
  }
  return '<div class="chat-team-bar is-peer">' +
    '<span class="chat-team-badge is-wait">' + esc(countTxt) + '</span>' +
    '<span class="chat-team-sub">작성자가 팀원으로 확정하면 여기에 표시돼요</span></div>';
}
function syncChatTeamBarDom() {
  const wrap = document.getElementById('chat-team-wrap');
  const room = state.chatRoom && state.chatRoom.room;
  if (!wrap || !room) return;
  const html = chatTeamBarHtml(room);
  if (wrap.dataset.html === html) return;
  wrap.dataset.html = html;
  wrap.innerHTML = html;
}
/* 확정·취소 결과의 모집 인원을 조원 찾기 목록/상세(state.data.posts)에도 즉시 반영 */
function applyTeamRoomToPost(room) {
  if (!room || room.kind !== 'post' || !room.ref_id) return;
  const post = state.data.posts.filter(function (p) { return p && p.id === room.ref_id; })[0];
  if (!post) return;
  if (room.post_headcount != null) post.team_current = Number(room.post_headcount) || 0;
  if (room.post_target != null) post.team_target = Number(room.post_target) || 0;
  if (room.post_status) post.status = room.post_status;
}
function friendlyTeamError(err) {
  const low = String((err && err.message) ? err.message : (err || '')).toLowerCase();
  if (low.indexOf('team_full') >= 0) return '모집 정원이 다 찼어요. 팀원을 더 확정할 수 없어요.';
  if (low.indexOf('post_closed') >= 0) return '모집이 마감된 글이에요. 다시 모집한 뒤 확정할 수 있어요.';
  if (low.indexOf('forbidden') >= 0) return '모집글 작성자만 팀원을 확정할 수 있어요.';
  if (low.indexOf('not_post_room') >= 0) return '조원 찾기 채팅방에서만 팀원을 확정할 수 있어요.';
  if (low.indexOf('not_found') >= 0) return '모집글을 찾을 수 없어요.';
  return friendlyError(err);
}
async function toggleTeamConfirm(roomId, confirm) {
  const cr = state.chatRoom;
  if (!cr || cr.roomId !== roomId || cr.teamBusy) return;
  cr.teamBusy = true;
  try {
    const res = await state.store.setTeamMemberConfirmed(roomId, !!confirm);
    if (state.chatRoom && state.chatRoom.roomId === roomId) {
      if (res && res.id) state.chatRoom.room = res;
      applyTeamRoomToPost(state.chatRoom.room);
      syncChatTeamBarDom();
      await pollChatRoom();
    }
    toast(confirm ? '팀원으로 확정했어요. 모집 인원 +1' : '팀원 확정을 취소했어요. 모집 인원 -1', 'success');
  } catch (err) {
    toast(friendlyTeamError(err), 'error');
  } finally {
    cr.teamBusy = false;
  }
}

function chatRoomPageHtml() {
  const cr = state.chatRoom;
  const room = cr && cr.room;
  const kind = room ? room.kind : '';
  const isHouse = kind === 'house';
  const isGroup = kind === 'group';
  const isMeal = kind === 'meal';
  const isDesk = kind === 'exec_inquiry';
  const isAnon = kind === 'anon';
  const src = room ? chatSourceOf(room.kind) : CHAT_SOURCE.post;
  const title = room ? chatRoomTitle(room) : '채팅';
  const count = room && !isAnon && Number(room.member_count) > 0 ? '<span class="chat-room-count">' + Number(room.member_count) + '명</span>' : '';
  const tag = room
    ? '<span class="chat-src chat-src-' + src.key + '">' + esc(src.label) + '</span>' + count +
      (isAnon ? '<span class="chat-room-title-ref">상대 익명</span>' : ((kind === 'post' || kind === 'event_board') && room.ref_title ? '<span class="chat-room-title-ref">' + esc(room.ref_title) + '</span>' : ''))
    : '';
  let notice = '메시지를 불러오는 중…';
  if (room) {
    if (isHouse) notice = (room.house || 'HOUSE') + ' 공식 단톡방이에요. ' + (room.house || 'HOUSE') + ' 학회원만 볼 수 있고, 회장단은 3개 HOUSE 방 모두에 공지를 남길 수 있어요. 전화번호·학번은 서로에게 보이지 않아요.';
    else if (isMeal && room.meal_date && String(room.meal_date) > kstTodayStr()) {
      const expTxt = room.expires_at ? cafeKstDateTime(room.expires_at) : '';
      notice = cafeDateLabel(room.meal_date) + '에 만나는 밥약 채팅방이에요 · ' + (room.cafeteria_name || '') + ' ' + (room.meal_slot || '') + ' · 참여 ' + (Number(room.member_count) || 0) + '명. 미리 참여해 둔 방이라 ' + expTxt + '까지 그대로 유지되고, 당일 하루 종일 이어져요. 전화번호·학번은 서로에게 보이지 않아요.';
    }
    else if (isMeal) notice = '오늘 자정(23:59)에 사라지는 밥약 채팅방이에요 · ' + (room.cafeteria_name || '') + ' ' + (room.meal_slot || '') + ' · 참여 ' + (Number(room.member_count) || 0) + '명. 오늘 안에 만날 사람끼리 이야기해요. 전화번호·학번은 서로에게 보이지 않아요.';
    else if (isGroup) notice = '“' + title + '” 그룹 채팅이에요 · 참여자 ' + (Number(room.member_count) || 0) + '명. 방 제목을 누르면 참여자 목록과 초대·나가기가 있어요.';
    else if (isDesk) notice = 'HIDRA 임원진에게 보내는 1:1 문의 채팅이에요. 임원진이 확인 후 답장해요. 전화번호·학번은 서로에게 보이지 않아요.';
    else if (isAnon) notice = '익명 쪽지방이에요. 글쓴이·보낸 사람 모두 익명으로만 표시되고 이름·학번·HOUSE·전화번호는 서로에게 보이지 않아요. 매너 있게 대화해 주세요.';
    else if (room.ref_title) notice = '“' + room.ref_title + '” 글에서 연결된 1:1 채팅이에요. 전화번호·학번은 서로에게 보이지 않아요.';
    else notice = '1:1 채팅이에요. 전화번호·학번은 서로에게 보이지 않아요.';
  }
  return '<div class="chat-room-page">' +
    '<header class="chat-room-head">' +
      '<button class="chat-back-btn" type="button" data-action="chat-back" aria-label="채팅 목록으로 뒤로가기">' + ICON.chevL + '</button>' +
      '<button class="chat-room-head-main chat-room-head-btn" type="button" data-action="chat-room-info" aria-label="' + (isAnon ? '익명 쪽지 안내 보기' : '참여자 목록 보기') + '">' +
        '<strong>' + esc(title) + '</strong>' +
        '<span class="chat-room-head-sub">' + tag + (room ? '<span class="chat-room-more">' + (isAnon ? '안내' : '참여자') + ' ›</span>' : '') + '</span>' +
      '</button>' +
    '</header>' +
    '<div id="chat-team-wrap" class="chat-team-wrap" data-html="' + esc(chatTeamBarHtml(room)) + '">' + chatTeamBarHtml(room) + '</div>' +
    '<div class="chat-notice">' + ICON.lock + '<span>' + esc(notice) + '</span></div>' +
    '<div class="chat-thread" id="chat-messages">' + (room ? chatBubblesHtml(cr.messages, 'member') : '<div class="chat-empty">메시지를 불러오는 중…</div>') + '</div>' +
    '<div class="chat-compose">' +
      '<form class="chat-form" data-form="chat-send" data-room-id="' + esc(cr.roomId) + '" autocomplete="off">' +
        '<textarea id="chat-input" name="body" rows="1" maxlength="1000" placeholder="' + (isAnon ? '익명으로 메시지를 입력하세요 (1,000자까지)' : '메시지를 입력하세요 (1,000자까지)') + '" enterkeyhint="send" aria-label="메시지 입력"></textarea>' +
        '<button class="chat-send" type="submit" aria-label="보내기">' + ICON.send + '</button>' +
      '</form>' +
      '<div class="chat-meta"><span id="chat-char-count">0 / 1,000</span><span>Enter 전송 · Shift+Enter 줄바꿈</span></div>' +
    '</div>' +
  '</div>';
}

async function openChatListSheet() {
  if (!state.member) { requireMember('1:1 채팅은 로그인한 학회원만 이용할 수 있어요.', { type: 'chat-list' }); return; }
  switchTab('chat');
}
async function openChatRoom(roomId) {
  if (!state.member) { requireMember('1:1 채팅은 로그인한 회원만 볼 수 있어요.', { type: 'chat-room', roomId: roomId }); return; }
  stopChatPoll();
  closeSheet();
  state.subview = null;
  state.tab = 'chat';
  try { history.replaceState(null, '', '#chat'); } catch (e) { /* ignore */ }
  state.chatRoom = { roomId: roomId, room: null, messages: [], after: null, sending: false, mode: 'member', polling: false };
  render();
  window.scrollTo(0, 0);
  try {
    const res = await state.store.listChatMessages(roomId, null);
    if (!state.chatRoom || state.chatRoom.roomId !== roomId) return;
    state.chatRoom.room = (res && res.room) ? res.room : null;
    applyTeamRoomToPost(state.chatRoom.room);
    state.chatRoom.messages = (res && res.messages) || [];
    state.chatRoom.after = state.chatRoom.messages.length ? state.chatRoom.messages[state.chatRoom.messages.length - 1].created_at : null;
    if (!state.chatRoom.room) { toast('채팅방을 찾을 수 없어요.', 'error'); leaveChatRoom(); return; }
    render();
    const box = document.getElementById('chat-messages');
    if (box) box.scrollTop = box.scrollHeight;
    startChatPoll();
    refreshChatSummaryQuietly();
  } catch (e) {
    toast('채팅을 불러오지 못했어요: ' + friendlyError(e), 'error');
    leaveChatRoom();
  }
}

async function pollChatRoom() {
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
        box.innerHTML = chatBubblesHtml(state.chatRoom.messages, 'member');
        box.scrollTop = box.scrollHeight;
      }
    }
    if (res && res.room) {
      state.chatRoom.room = res.room;
      applyTeamRoomToPost(res.room);
      syncChatTeamBarDom();
    }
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
async function handleChatSend(form) {
  const cr = state.chatRoom;
  if (!cr || !cr.roomId || cr.sending) return;
  const input = form.querySelector('#chat-input');
  const body = String(input ? input.value : '').trim();
  if (!body) { toast('메시지를 입력해 주세요.', 'error'); if (input) input.focus(); return; }
  if (body.length > 1000) { toast('메시지는 1,000자까지 보낼 수 있어요.', 'error'); return; }
  cr.sending = true;
  const btn = form.querySelector('button[type="submit"]');
  if (btn) btn.disabled = true;
  try {
    await state.store.sendChatMessage(cr.roomId, body);
    if (input) input.value = '';
    updateChatCharCount();
    await pollChatRoom();
    const box = document.getElementById('chat-messages');
    if (box) box.scrollTop = box.scrollHeight;
  } catch (e) {
    toast('메시지를 보내지 못했어요: ' + friendlyError(e), 'error');
  } finally {
    cr.sending = false;
    if (btn) btn.disabled = false;
  }
}
async function chatWithPost(postId) {
  if (!state.member) { requireMember('1:1 채팅은 로그인 후 이용할 수 있어요.', { type: 'chat-post', postId: postId }); return null; }
  const post = findPost(postId);
  if (!post) { toast('모집글을 찾을 수 없어요.', 'error'); return null; }
  const ownerId = postOwnerId(post);
  const meId = state.memberObj && state.memberObj.id;
  if (!ownerId) { toast('작성자 미연결(예시 글)이라 1:1 채팅을 열 수 없어요.', 'error'); return null; }
  if (ownerId === meId) { toast('내가 올린 글에는 1:1 채팅을 열 수 없어요.'); return null; }
  try {
    const room = await state.store.openOrCreateChatRoom({ kind: 'post', ref_id: String(post.id), peer_member_id: ownerId, ref_title: post.title || '' });
    if (room && room.id) await openChatRoom(room.id);
    return room;
  } catch (err) {
    toast('1:1 채팅방을 열지 못했어요: ' + friendlyError(err), 'error');
    return null;
  }
}
/* v2.3.7 — 익명 게시판 → 글쓴이/댓글 작성자에게 익명 쪽지 (로그인한 학회원만 · 쪽지방에서 양쪽 모두 '익명') */
async function anonNoteToPost(postId, commentId) {
  if (!state.member) {
    requireMember('익명 쪽지는 로그인한 학회원만 보낼 수 있어요.', { type: 'anon-note', postId: postId, commentId: commentId || '' });
    return null;
  }
  try {
    const room = await state.store.openAnonNoteRoom(postId, commentId || null);
    if (room && room.id) { await openChatRoom(room.id); return room; }
    return null;
  } catch (err) {
    const m = String((err && err.message) ? err.message : (err || '')).toLowerCase();
    if (m.indexOf('note_unavailable') >= 0) { toast('쪽지 불가(이전 글): 익명 쪽지가 생기기 전에 쓰인 글이에요.', 'info'); return null; }
    if (m.indexOf('self_note') >= 0) { toast('내가 쓴 글·댓글에는 쪽지를 보낼 수 없어요.', 'info'); return null; }
    if (m.indexOf('invalid_session') >= 0) {
      requireMember('익명 쪽지는 로그인한 학회원만 보낼 수 있어요.', { type: 'anon-note', postId: postId, commentId: commentId || '' });
      return null;
    }
    toast('익명 쪽지를 열지 못했어요: ' + friendlyError(err), 'error');
    return null;
  }
}

async function chatWithEventPost(postId) {
  if (!state.member) { requireMember('1:1 채팅은 로그인 후 이용할 수 있어요.', { type: 'chat-event-post', postId: postId }); return null; }
  const post = (state.data.eventPosts || []).filter(function (p) { return p.id === postId; })[0];
  if (!post) { toast('글을 찾을 수 없어요.', 'error'); return null; }
  const ownerId = post.author_member_id || '';
  const meId = state.memberObj && state.memberObj.id;
  if (!ownerId) { toast('작성자 미연결(예시 글)이라 1:1 채팅을 열 수 없어요.', 'error'); return null; }
  if (ownerId === meId) { toast('내가 쓴 글에는 1:1 채팅을 열 수 없어요.'); return null; }
  try {
    const room = await state.store.openOrCreateChatRoom({ kind: 'event_board', ref_id: String(post.id), peer_member_id: ownerId, ref_title: post.title || '' });
    if (room && room.id) await openChatRoom(room.id);
    return room;
  } catch (err) {
    toast('1:1 채팅방을 열지 못했어요: ' + friendlyError(err), 'error');
    return null;
  }
}
async function openExecChat() {
  if (!state.member) { requireMember('임원진 1:1 문의 채팅은 로그인 후 이용할 수 있어요.', { type: 'exec-chat' }); return; }
  try {
    const room = await state.store.openOrCreateChatRoom({ kind: 'exec_inquiry', ref_id: null, peer_member_id: null, ref_title: '임원진 문의' });
    if (room && room.id) await openChatRoom(room.id);
  } catch (err) {
    toast('임원진 문의 채팅을 열지 못했어요: ' + friendlyError(err), 'error');
  }
}

/* ============================================================
   v2.3.13 — 임원진 문의 선택 시트: 🏢 임원진 전체 문의 vs 👤 개별 임원진 1:1 문의
   - 전체 문의: 기존 exec_inquiry 방 (회장단·부장단·임원진 모두 확인하고 답장)
   - 개별 1:1: list_exec_directory (최소 공개 필드만 · 전화번호·전체 학번 0건)
               → open_or_create_dm 으로 그 임원진에게만 1:1 DM
============================================================ */
let execDirCache = null;
function execDirListHtml() {
  if (!execDirCache) return '<div class="exec-dir-empty"><span class="spinner"></span>임원진 목록을 불러오는 중…</div>';
  if (!execDirCache.length) return '<div class="exec-dir-empty">등록된 임원진이 없어요.</div>';
  return execDirCache.map(function (e) {
    const badge = (e.is_owner ? '대표 · ' : '') + (e.tier_label || '임원진');
    return '<button class="exec-row" type="button" data-action="exec-dm" data-id="' + esc(e.id) + '"' + (e.is_self ? ' disabled aria-disabled="true"' : '') + '>' +
      '<span class="chat-avatar sm">' + esc(chatInitial(e.label)) + '</span>' +
      '<span class="exec-row-main"><strong>' + esc(e.label) + (e.is_self ? ' <em>나</em>' : '') + '</strong>' +
        '<small>' + esc(badge) + (e.dept ? ' · ' + esc(e.dept) : '') + '</small></span>' +
      (e.is_self ? '<span class="exec-row-self">나</span>' : '<span class="channel-arrow">›</span>') +
    '</button>';
  }).join('');
}
async function openExecInquirySheet() {
  if (!state.member) { requireMember('임원진 문의는 로그인 후 이용할 수 있어요.', { type: 'exec-inquiry' }); return; }
  execDirCache = null;
  openSheet({
    eyebrow: 'CONTACT EXECUTIVES',
    title: '임원진 문의',
    bodyHtml: '' +
      '<div class="exec-sheet">' +
        '<button class="exec-opt exec-opt-all" type="button" data-action="exec-all">' +
          '<span class="exec-opt-ic" aria-hidden="true">🏢</span>' +
          '<span class="exec-opt-main"><strong>임원진 전체 문의</strong><small>회장단 · 부장단 · 임원진 모두가 확인하고 답장해요</small></span>' +
          '<span class="channel-arrow" aria-hidden="true">›</span>' +
        '</button>' +
        '<div class="section-head" style="margin-top:14px"><h2>👤 개별 임원진에게 1:1 문의</h2><span class="section-meta">그 임원진에게만</span></div>' +
        '<p class="hint" style="margin:0 2px 8px">누르면 그 임원진과의 1:1 채팅방이 열려요. 전화번호·전체 학번은 서로에게 보이지 않아요.</p>' +
        '<div id="exec-dir-list" class="exec-dir">' + execDirListHtml() + '</div>' +
      '</div>',
  });
  try {
    const list = await state.store.listExecDirectory();
    execDirCache = Array.isArray(list) ? list : [];
  } catch (e) {
    execDirCache = [];
    const box = document.getElementById('exec-dir-list');
    if (box) box.innerHTML = '<div class="exec-dir-empty">임원진 목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</div>';
    return;
  }
  const box = document.getElementById('exec-dir-list');
  if (box) box.innerHTML = execDirListHtml();
}
async function openExecDm(targetId) {
  if (!state.member) { requireMember('개별 임원진 1:1 문의는 로그인 후 이용할 수 있어요.', { type: 'exec-inquiry' }); return; }
  if (!targetId) return;
  try {
    const room = await state.store.openOrCreateDm(targetId);
    if (room && room.id) await openChatRoom(room.id);
  } catch (err) {
    const m = String((err && err.message) ? err.message : (err || '')).toLowerCase();
    if (m.indexOf('cannot_chat_self') >= 0) { toast('본인에게는 1:1 문의를 보낼 수 없어요.'); return; }
    toast('1:1 문의 채팅을 열지 못했어요: ' + friendlyError(err), 'error');
  }
}

/* ============================================================
   v2.3.2 — + 새 채팅 학회원 선택 시트 · 참여자 목록 시트 · 그룹 초대/나가기
   - listChattableMembers 응답은 id · label · house · role_badge · year_tag 만 사용
============================================================ */
let chatPick = null;   /* { mode:'new'|'invite', roomId, members:[], selected:{}, q:'', groupTitle:'', busy, exclude, loading } */
let chatInfoState = null;

function friendlyChatError(err) {
  const m = String((err && err.message) ? err.message : (err || ''));
  const low = m.toLowerCase();
  if (low.indexOf('title_required') >= 0) return '그룹 이름을 입력해 주세요.';
  if (low.indexOf('title_too_long') >= 0) return '그룹 이름은 40자까지 쓸 수 있어요.';
  if (low.indexOf('members_required') >= 0) return '학회원을 2명 이상 선택해 주세요.';
  if (low.indexOf('too_many_members') >= 0) return '한 번에 50명까지 선택할 수 있어요.';
  if (low.indexOf('house_room_locked') >= 0) return 'HOUSE 공식 방은 나갈 수 없어요.';
  if (low.indexOf('cannot_leave_room') >= 0) return '이 채팅방은 나갈 수 없어요.';
  if (low.indexOf('not_group_room') >= 0) return '그룹 채팅방에서만 멤버를 초대할 수 있어요.';
  if (low.indexOf('meal_room_expired') >= 0) return '오늘 밥약 채팅방은 자정에 사라졌어요. 오늘의 밥약 방을 다시 열어 보세요.';
  if (low.indexOf('invalid_meal_date') >= 0) return '밥약 방은 오늘부터 7일 안의 날짜만 열 수 있어요.';
  if (low.indexOf('invalid_cafeteria') >= 0 || low.indexOf('invalid_meal_slot') >= 0) return '밥약 방 정보가 올바르지 않아요.';
  if (low.indexOf('note_unavailable') >= 0) return '쪽지 불가(이전 글): 익명 쪽지가 생기기 전에 쓰인 글이에요.';
  if (low.indexOf('self_note') >= 0) return '내가 쓴 글·댓글에는 쪽지를 보낼 수 없어요.';
  if (low.indexOf('forbidden') >= 0) return '이 채팅방에 접근할 수 없어요.';
  return friendlyError(err);
}
function chatPickSelectedIds() {
  const st = chatPick; if (!st) return [];
  return Object.keys(st.selected).filter(function (k) { return st.selected[k]; });
}
function chatPickFiltered() {
  const st = chatPick; if (!st) return [];
  const q = String(st.q || '').trim().toLowerCase();
  return (st.members || []).filter(function (m) {
    if (!q) return true;
    return String(m.label || '').toLowerCase().indexOf(q) >= 0
      || String(m.house || '').toLowerCase().indexOf(q) >= 0
      || String(m.role_badge || '').toLowerCase().indexOf(q) >= 0
      || String(m.year_tag || '').toLowerCase().indexOf(q) >= 0;
  });
}
function chatPickerListHtml() {
  const st = chatPick;
  if (!st || st.loading) return '<div class="chat-picker-empty">학회원 목록을 불러오는 중…</div>';
  if (st.error) return '<div class="chat-picker-empty">' + esc(st.error) + '</div>';
  const list = chatPickFiltered();
  if (!list.length) return '<div class="chat-picker-empty">조건에 맞는 학회원이 없어요.</div>';
  return list.map(function (m) {
    const on = !!st.selected[m.id];
    const house = m.house ? chatHouseBadgeHtml(m.house) : '';
    const badge = m.role_badge ? '<span class="role-badge">' + esc(m.role_badge) + '</span>' : '';
    return '<label class="chat-pick-row' + (on ? ' on' : '') + '" data-pick-row="' + esc(m.id) + '">' +
      '<input type="checkbox" class="chat-pick-box" data-pick-id="' + esc(m.id) + '"' + (on ? ' checked' : '') + '>' +
      '<span class="chat-pick-check" aria-hidden="true">' + ICON.check + '</span>' +
      '<span class="chat-pick-main"><strong>' + esc(m.label) + '</strong><span class="chat-pick-meta">' + house + badge + '</span></span>' +
    '</label>';
  }).join('');
}
function chatPickerFootHtml() {
  const st = chatPick; if (!st) return '';
  const n = chatPickSelectedIds().length;
  if (st.mode === 'invite') {
    return '<div class="chat-picker-bar"><span class="chat-picker-count">' + n + '명 선택</span>' +
      '<button class="btn btn-primary chat-picker-submit" type="button" data-action="chat-picker-submit"' + ((n < 1 || st.busy) ? ' disabled' : '') + '>' + (st.busy ? '초대하는 중…' : '초대하기') + '</button></div>';
  }
  const isGroup = n >= 2;
  const groupField = isGroup
    ? '<label class="chat-group-field"><span>그룹 이름 <em>(1~40자)</em></span>' +
      '<input id="chat-group-title" type="text" maxlength="40" placeholder="예: 스터디·캡스톤 팀" autocomplete="off" value="' + esc(st.groupTitle || '') + '"></label>'
    : '';
  const hint = n === 1 ? ' · 1명이면 1:1 대화' : (isGroup ? ' · 그룹 채팅' : '');
  return groupField +
    '<div class="chat-picker-bar"><span class="chat-picker-count">' + n + '명 선택' + hint + '</span>' +
    '<button class="btn btn-primary chat-picker-submit" type="button" data-action="chat-picker-submit"' + ((n < 1 || st.busy) ? ' disabled' : '') + '>' +
      (st.busy ? '여는 중…' : (n === 1 ? '1:1 대화 시작' : '그룹 채팅 만들기')) + '</button></div>';
}
function chatPickerHtml() {
  return '<div class="chat-picker">' +
    '<label class="chat-picker-search">' + ICON.search +
      '<input id="chat-member-search" type="search" placeholder="이름 · {YY}학번 · HOUSE 검색" autocomplete="off" aria-label="학회원 검색">' +
    '</label>' +
    '<div class="chat-picker-list" id="chat-picker-list">' + chatPickerListHtml() + '</div>' +
    '<div class="chat-picker-foot" id="chat-picker-foot">' + chatPickerFootHtml() + '</div>' +
  '</div>';
}
function renderChatPickerFoot() {
  const foot = document.getElementById('chat-picker-foot');
  if (foot && chatPick) foot.innerHTML = chatPickerFootHtml();
}
function renderChatPicker() {
  const list = document.getElementById('chat-picker-list');
  if (list) list.innerHTML = chatPickerListHtml();
  renderChatPickerFoot();
}
function chatPickToggle(id, checked) {
  const st = chatPick; if (!st) return;
  if (checked) st.selected[id] = true; else delete st.selected[id];
  const row = document.querySelector('.chat-pick-row[data-pick-row="' + id + '"]');
  if (row) row.classList.toggle('on', !!checked);
  const n = chatPickSelectedIds().length;
  const prev = Number(st.lastCount) || 0;
  st.lastCount = n;
  const foot = document.getElementById('chat-picker-foot');
  if (!foot) return;
  if (st.mode === 'invite' || (n >= 2) !== (prev >= 2)) {
    foot.innerHTML = chatPickerFootHtml();
    return;
  }
  const cnt = foot.querySelector('.chat-picker-count');
  if (cnt) cnt.textContent = n + '명 선택' + (n === 1 ? ' · 1명이면 1:1 대화' : '');
  const btn = foot.querySelector('.chat-picker-submit');
  if (btn) { btn.disabled = n < 1; btn.textContent = n === 1 ? '1:1 대화 시작' : '그룹 채팅 만들기'; }
}
async function openChatPicker(mode, roomId, excludeIds) {
  if (!state.member) { requireMember('새 채팅은 로그인한 학회원만 이용할 수 있어요.', { type: 'chat-new' }); return; }
  chatPick = { mode: mode || 'new', roomId: roomId || null, members: [], selected: {}, q: '', groupTitle: '', busy: false, exclude: {}, loading: true, lastCount: 0 };
  (excludeIds || []).forEach(function (id) { chatPick.exclude[id] = true; });
  openSheet({
    eyebrow: (mode === 'invite') ? 'INVITE' : 'NEW CHAT',
    title: (mode === 'invite') ? '멤버 추가 초대' : '새 채팅',
    label: '학회원 선택',
    bodyHtml: chatPickerHtml(),
  });
  const st = chatPick;
  try {
    const list = await state.store.listChattableMembers(null);
    if (chatPick !== st) return;
    st.members = (list || []).filter(function (m) { return m && !st.exclude[m.id]; });
  } catch (e) {
    if (chatPick === st) { st.members = []; st.error = friendlyChatError(e); }
  }
  st.loading = false;
  renderChatPicker();
}
async function chatPickerSubmit() {
  const st = chatPick; if (!st || st.busy) return;
  const ids = chatPickSelectedIds();
  if (!ids.length) return;
  if (st.mode === 'invite') {
    st.busy = true; renderChatPickerFoot();
    try {
      const res = await state.store.addChatRoomMembers(st.roomId, ids);
      const added = Number((res && res.added) || ids.length);
      const rid = st.roomId;
      chatPick = null;
      closeSheet();
      toast('멤버 ' + added + '명을 초대했어요.', 'success');
      if (state.chatRoom && state.chatRoom.roomId === rid) {
        await refreshChatRoomMeta();
        await openChatRoomInfo();
      }
    } catch (e) {
      st.busy = false; renderChatPickerFoot();
      toast('초대하지 못했어요: ' + friendlyChatError(e), 'error');
    }
    return;
  }
  if (ids.length === 1) {
    st.busy = true; renderChatPickerFoot();
    try {
      const room = await state.store.openOrCreateDm(ids[0]);
      chatPick = null;
      closeSheet();
      if (room && room.id) await openChatRoom(room.id);
    } catch (e) {
      st.busy = false; renderChatPickerFoot();
      toast('1:1 대화를 열지 못했어요: ' + friendlyChatError(e), 'error');
    }
    return;
  }
  const title = String(st.groupTitle || '').trim();
  if (!title) {
    toast('그룹 이름을 입력해 주세요.', 'error');
    const inp = document.getElementById('chat-group-title'); if (inp) inp.focus();
    return;
  }
  if (title.length > 40) { toast('그룹 이름은 40자까지 쓸 수 있어요.', 'error'); return; }
  st.busy = true; renderChatPickerFoot();
  try {
    const room = await state.store.createGroupChat(title, ids);
    chatPick = null;
    closeSheet();
    if (room && room.id) await openChatRoom(room.id);
  } catch (e) {
    st.busy = false; renderChatPickerFoot();
    toast('그룹 채팅을 만들지 못했어요: ' + friendlyChatError(e), 'error');
  }
}
function chatInfoBodyHtml() {
  const st = chatInfoState;
  if (!st) return '';
  const room = st.room || {};
  if (room.kind === 'anon') {
    return '<div class="chat-info-note">' + ICON.lock + '<span>익명 쪽지방이에요. 양쪽 모두 <b>익명</b>으로만 표시되고 이름·학번·HOUSE·전공·전화번호는 서로에게 보이지 않아요.</span></div>' +
      '<p class="chat-info-note">' + ICON.lock + '<span>나가도 대화 기록은 상대에게 남고, 새 쪽지가 오면 다시 보여요.</span></p>' +
      '<div class="chat-info-actions"><button class="btn btn-danger-ghost btn-block" type="button" data-action="chat-leave">채팅방 나가기</button></div>';
  }
  if (!st.members) return '<div class="chat-info-loading">참여자를 불러오는 중…</div>';
  if (!st.members.length) return '<div class="chat-info-loading">' + esc(st.error || '참여자가 없어요.') + '</div>';
  const rows = st.members.map(function (m) {
    const house = m.house ? chatHouseBadgeHtml(m.house) : '';
    const badge = m.role_badge ? '<span class="role-badge">' + esc(m.role_badge) + '</span>' : '';
    return '<div class="chat-info-row">' +
      '<span class="chat-avatar sm' + (m.is_me ? ' me' : '') + '">' + esc(chatInitial(m.label)) + '</span>' +
      '<span class="chat-info-main"><strong>' + esc(m.label) + (m.is_me ? ' <em>나</em>' : '') + '</strong>' +
        '<span class="chat-info-meta">' + house + badge + '</span></span>' +
    '</div>';
  }).join('');
  let foot = '';
  if (room.kind === 'house') {
    foot = '<p class="chat-info-note">' + ICON.lock + '<span>HOUSE 공식 방은 나갈 수 없어요. ' + esc(room.house || 'HOUSE') + ' 학회원만 참여해요.</span></p>';
  } else if (room.kind === 'group') {
    foot = '<div class="chat-info-actions">' +
      '<button class="btn btn-soft btn-block" type="button" data-action="chat-invite">' + ICON.plus + '<span>멤버 추가 초대</span></button>' +
      '<button class="btn btn-danger-ghost btn-block" type="button" data-action="chat-leave">방 나가기</button>' +
    '</div>';
  } else if (room.kind === 'meal') {
    /* v2.3.12 — 미래 날짜 미리 참여 방은 대상 날짜 다음 날 00:00 KST 만료 안내 */
    const mealFuture = !!(room.meal_date && String(room.meal_date) > kstTodayStr());
    const mealExp = room.expires_at ? cafeKstDateTime(room.expires_at) : '';
    const mealNote = mealFuture
      ? (cafeDateLabel(room.meal_date) + '에 만나는 미리 참여 밥약 방이에요. ' + mealExp + '까지 그대로 유지되고, 당일이 되어도 같은 방으로 이어져요. 필요 없으면 나가도 돼요.')
      : '밥약 방은 오늘 자정에 자동으로 사라져요. 오늘 안에 안 만나면 나가도 돼요.';
    foot = '<p class="chat-info-note">' + ICON.lock + '<span>' + esc(mealNote) + '</span></p>' +
      '<div class="chat-info-actions"><button class="btn btn-danger-ghost btn-block" type="button" data-action="chat-leave">방 나가기</button></div>';
  } else if (room.kind === 'dm' || room.kind === 'post' || room.kind === 'event_board' || room.kind === 'exec_inquiry') {
    /* v2.3.13 — 1:1 DM · 조원찾기 · 자유·이벤트 · 임원진 문의: 내 목록에서만 숨김 (상대 대화 유지 · 새 메시지 오면 복귀) */
    foot = '<p class="chat-info-note">' + ICON.lock + '<span>채팅방을 나가면 <b>내 채팅 목록에서만</b> 사라져요. 상대 대화는 그대로 남고, 새 메시지가 오면 다시 보여요.</span></p>' +
      '<div class="chat-info-actions"><button class="btn btn-danger-ghost btn-block" type="button" data-action="chat-leave">채팅방 나가기</button></div>';
  }
  return '<div class="chat-info-list">' + rows + '</div>' + foot;
}
async function openChatRoomInfo() {
  const cr = state.chatRoom;
  const room = cr && cr.room;
  if (!room) return;
  chatInfoState = { roomId: room.id, room: room, members: room.kind === 'anon' ? [{ id: null, label: '익명', house: '', role_badge: '', year_tag: '', is_me: false }] : null, error: '' };
  openSheet({
    eyebrow: room.kind === 'anon' ? 'ANONYMOUS NOTE' : 'PARTICIPANTS',
    title: room.kind === 'anon' ? '익명 쪽지 안내' : (chatRoomTitle(room) + (Number(room.member_count) ? ' · ' + Number(room.member_count) + '명' : '')),
    label: room.kind === 'anon' ? '익명 쪽지 안내' : '참여자 목록',
    bodyHtml: '<div class="chat-info" id="chat-info-body">' + chatInfoBodyHtml() + '</div>',
  });
  const st = chatInfoState;
  if (room.kind === 'anon') return;
  try {
    const list = await state.store.listChatRoomMembers(st.roomId);
    if (chatInfoState !== st) return;
    st.members = list || [];
  } catch (e) {
    if (chatInfoState !== st) return;
    st.members = [];
    st.error = friendlyChatError(e);
  }
  const box = document.getElementById('chat-info-body');
  if (box) box.innerHTML = chatInfoBodyHtml();
}
async function openChatInvite() {
  const cr = state.chatRoom;
  const room = cr && cr.room;
  if (!room || room.kind !== 'group') return;
  let exclude = [];
  try {
    const list = await state.store.listChatRoomMembers(room.id);
    exclude = (list || []).map(function (m) { return m.id; });
  } catch (e) { /* ignore */ }
  await openChatPicker('invite', room.id, exclude);
}
async function refreshChatRoomMeta() {
  const cr = state.chatRoom;
  if (!cr || !cr.roomId) return;
  try { await pollChatRoom(); } catch (e) { /* ignore */ }
  render();
  const box = document.getElementById('chat-messages');
  if (box) box.scrollTop = box.scrollHeight;
}
async function chatLeaveRoomFlow() {
  const cr = state.chatRoom;
  const room = cr && cr.room;
  if (!room || room.kind === 'house') return;
  const groupLike = (room.kind === 'group' || room.kind === 'meal');
  /* v2.3.13 — 그룹·밥약은 참여자에서 빠지고, 1:1·조원찾기·자유·이벤트·익명 쪽지·임원진 문의는 내 목록에서만 숨김 */
  const ask = groupLike
    ? (room.kind === 'meal' ? '이 밥약 채팅방에서 나갈까요?' : '이 그룹 채팅방에서 나갈까요?')
    : '채팅방을 나갈까요?\n\n내 채팅 목록에서만 사라지고 상대 대화는 유지돼요. 새 메시지가 오면 다시 보여요.';
  if (!window.confirm(ask)) return;
  try {
    await state.store.leaveChatRoom(room.id);
    closeSheet();
    if (groupLike) toast(room.kind === 'meal' ? '밥약 채팅방에서 나왔어요.' : '그룹 채팅에서 나왔어요.', 'success');
    else toast('채팅방을 나갔어요. 새 메시지가 오면 다시 보여요.', 'success');
    loadMealCounts();
    leaveChatRoom();
  } catch (e) {
    toast('방을 나가지 못했어요: ' + friendlyChatError(e), 'error');
  }
}

/* ============================================================
   v2.3.1 — 데모 샌드박스 역할 전환 바 (demo.html · ?demo=1 전용!)
   - CONFIG.DEMO_SANDBOX === true 일 때만 DOM 에 생성됩니다.
   - 일반 index.html · 실서버(Supabase) 모드에서는 절대 렌더링되지 않음.
============================================================ */
function demoRoleOfCurrent() {
  if (!state.member) return 'guest';
  const m = state.memberObj || {};
  if (m.role === 'executive') {
    if (m.is_owner || m.exec_tier === 'president') return 'owner';
    return 'exec';
  }
  return 'member';
}
function ensureDemoRoleBar() {
  if (!DEMO_SANDBOX) return;
  document.body.classList.add('demo-sandbox');
  if (document.getElementById('demo-role-bar')) return;
  const bar = document.createElement('div');
  bar.id = 'demo-role-bar';
  bar.className = 'demo-role-bar';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', '데모 역할 전환 (로그인 없이)');
  bar.innerHTML = '' +
    '<span class="demo-role-tag">DEMO</span>' +
    '<div class="demo-role-btns">' +
      '<button type="button" class="demo-role-btn" data-action="demo-role" data-role="guest">비로그인</button>' +
      '<button type="button" class="demo-role-btn" data-action="demo-role" data-role="member">학회원(게스트)</button>' +
      '<button type="button" class="demo-role-btn" data-action="demo-role" data-role="exec">임원진</button>' +
      '<button type="button" class="demo-role-btn" data-action="demo-role" data-role="owner">회장단(대표)</button>' +
    '</div>' +
    '<a class="demo-role-link" href="./admin.html?demo=1&v=232">임원진 앱 ↗</a>';
  document.body.appendChild(bar);
}
function updateDemoRoleBar() {
  if (!DEMO_SANDBOX) return;
  const cur = demoRoleOfCurrent();
  const btns = document.querySelectorAll('#demo-role-bar .demo-role-btn');
  for (let i = 0; i < btns.length; i++) {
    const on = btns[i].dataset.role === cur;
    btns[i].classList.toggle('active', on);
    btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
  }
}
async function demoSwitchRole(role) {
  if (!DEMO_SANDBOX) return;
  if (role === 'guest') {
    if (state.member) await logoutMember();
    else render();
    updateDemoRoleBar();
    return;
  }
  const acct = DEMO_SANDBOX_ACCOUNTS.filter(function (a) { return a.key === role; })[0];
  if (!acct) return;
  try {
    state.chatRoom = null;
    chatPick = null; chatInfoState = null;
    stopChatPoll();
    if (state.sessionToken) { try { await state.store.logout(state.sessionToken); } catch (e) { /* ignore */ } }
    const res = await state.store.loginMemberByStudentId(acct.student_id, DEMO_SANDBOX_PASSWORD);
    await applySession(res);
    updateDemoRoleBar();
    toast('데모 역할: ' + acct.label + '(으)로 전환했어요.', 'success');
  } catch (err) {
    toast('데모 역할 전환에 실패했어요: ' + friendlyError(err), 'error');
  }
}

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
  root.classList.remove('open');
  document.body.classList.remove('sheet-open');
  /* v2.3.1 — 채팅방은 이제 시트가 아니라 풀페이지(#chat)라서 시트를 닫아도 채팅방 상태를 건드리지 않음 */
  if (eventsRenderPending && isEventsWatchTab() && !state.chatRoom) {
    eventsRenderPending = false;
    render();
  }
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
  if (low.indexOf('already_applied') >= 0) return '이미 지원한 모집글이에요.';
  if (low.indexOf('post_closed') >= 0) return '모집이 마감된 글이에요.';
  if (low.indexOf('not_found') >= 0) return '대상을 찾을 수 없어요. 이미 삭제됐을 수 있어요.';
  /* v2.3.11 시험·과제 알림판 */
  if (low.indexOf('course_required') >= 0) return '과목명을 입력해 주세요.';
  if (low.indexOf('professor_required') >= 0) return '교수님 성함을 입력해 주세요.';
  if (low.indexOf('title_required') >= 0) return '제목을 입력해 주세요.';
  if (low.indexOf('due_required') >= 0 || low.indexOf('invalid_due_at') >= 0) return '마감·시험 일시를 입력해 주세요.';
  if (low.indexOf('title_too_long') >= 0) return '제목은 80자 이하로 적어 주세요.';
  if (low.indexOf('note_too_long') >= 0) return '메모는 240자 이하로 적어 주세요.';
  if (low.indexOf('course_too_long') >= 0) return '과목명은 60자 이하로 적어 주세요.';
  if (low.indexOf('professor_too_long') >= 0) return '교수님 성함은 40자 이하로 적어 주세요.';
  if (low.indexOf('location_too_long') >= 0) return '장소·제출 경로는 80자 이하로 적어 주세요.';
  if (low.indexOf('section_too_long') >= 0) return '분반은 30자 이하로 적어 주세요.';
  if (low.indexOf('semester_too_long') >= 0) return '학기는 20자 이하로 적어 주세요.';
  if (low.indexOf('course_code_too_long') >= 0) return '학수번호는 20자 이하로 적어 주세요.';
  if (low.indexOf('invalid_deadline_kind') >= 0) return '종류를 선택해 주세요.';
  if (low.indexOf('invalid_vote') >= 0) return '투표 값을 다시 확인해 주세요.';
  if (low.indexOf('invalid_credentials') >= 0) return '학번 또는 비밀번호가 올바르지 않아요.';
  if (low.indexOf('invalid_session') >= 0) return '로그인이 만료됐어요. 다시 로그인해 주세요.';
  if (low.indexOf('invalid_phone') >= 0) return '전화번호를 010-0000-0000 형식으로 입력해 주세요.';
  if (low.indexOf('phone_taken') >= 0) return '이미 다른 계정에서 쓰고 있는 전화번호예요.';
  if (low.indexOf('weak_password') >= 0) return '비밀번호는 6자 이상으로 정해 주세요.';
  if (low.indexOf('password_reset_required') >= 0) return "임원진이 비밀번호를 초기화했어요! '첫 로그인 · 비밀번호 설정'에서 새 비밀번호를 다시 설정해 주세요.";
  if (low.indexOf('not_registered') >= 0) return "아직 비밀번호를 설정하지 않은 학번이에요. '첫 로그인 · 비밀번호 설정'에서 먼저 비밀번호를 만들어 주세요.";
  if (low.indexOf('roster_mismatch') >= 0 || low.indexOf('roster_not_found') >= 0) return '명부 정보(학번·이름·전화번호)와 일치하는 학회원을 찾지 못했어요.';
  if (low.indexOf('already_registered') >= 0) return "이미 가입 완료된 학번이에요. '로그인' 탭으로 들어가거나 비밀번호 분실 요청을 이용해 주세요.";
  if (low.indexOf('invalid_student_id') >= 0) return '학번은 숫자 8~10자리로 입력해 주세요.';
  if (low.indexOf('invalid_house') >= 0) return 'HOUSE는 ALPHA · DELTA · SIGMA 중에서 골라 주세요.';
  if (low.indexOf('invalid_tag') >= 0) return '분류를 선택해 주세요.';
  if (low.indexOf('invalid_contact_type') >= 0) return '연락 방법을 선택해 주세요.';
  if (low.indexOf('invalid_contact') >= 0) return '연락처를 입력해 주세요.';
  if (low.indexOf('body_too_long') >= 0) return '내용은 1500자 이하로 적어 주세요.';
  if (low.indexOf('student_id_taken') >= 0) return '이미 다른 계정에 연결된 학번이에요.';
  if (low.indexOf('rate_limited') >= 0) return '잠시 후 다시 시도해 주세요.';
  if (low.indexOf('forbidden') >= 0) return '임원진만 사용할 수 있어요.';
  if (low.indexOf('last_executive') >= 0) return '마지막 남은 임원진은 회원으로 변경할 수 없어요.';
  if (low.indexOf('invalid_code') >= 0) return '4자리 숫자 스탬프 코드를 입력해 주세요.';
  if (low.indexOf('weak_code') >= 0) return '코드가 너무 짧아요. (학회원 4자 이상 · 임원진 6자 이상)';
  if (low.indexOf('code_too_long') >= 0) return '코드가 너무 길어요. (64자 이하)';
  if (low.indexOf('invalid_reply') >= 0) return '답변 내용을 적어 주세요.';
  if (low.indexOf('peer_required') >= 0) return '채팅 상대를 찾지 못했어요.';
  if (low.indexOf('cannot_chat_self') >= 0) return '나 자신과는 1:1 채팅을 열 수 없어요.';
  if (low.indexOf('peer_not_found') >= 0) return '상대 학회원을 찾을 수 없어요.';
  if (low.indexOf('no_author') >= 0) return '작성자 미연결(예시 글)이라 1:1 채팅을 열 수 없어요.';
  if (low.indexOf('invalid_kind') >= 0 || low.indexOf('invalid_ref') >= 0 || low.indexOf('ref_required') >= 0) return '1:1 채팅방을 열 수 없어요.';
  if (low.indexOf('empty_message') >= 0) return '메시지를 입력해 주세요.';
  if (low.indexOf('message_too_long') >= 0) return '메시지는 1,000자까지 보낼 수 있어요.';
  if (low.indexOf('invalid_role') >= 0) return '변경할 역할이 올바르지 않아요.';
  if (low.indexOf('invalid_decision') >= 0) return '승인·반려 중 하나를 선택해 주세요.';
  if (low.indexOf('failed to fetch') >= 0 || low.indexOf('networkerror') >= 0) return '네트워크에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.';
  return m || '알 수 없는 오류가 발생했어요.';
}

/* ---------- 토스트 ---------- */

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

/* ---------- 로그인 · 첫 로그인(비밀번호 설정) · 비밀번호 분실 요청 (v2.0 학번 명부 기반) ---------- */

function openAuthSheet(opts) {
  const o = opts || {};
  if (o.mode) state.authMode = o.mode;
  if (o.reason != null) state.authReason = o.reason;
  if (o.notice != null) state.authNotice = o.notice;
  renderAuthSheet();
}

function authSegBtn(mode, cur, label) {
  return '<button class="seg-btn' + (cur === mode ? ' active' : '') + '" type="button" data-action="auth-tab" data-mode="' + mode + '">' + label + '</button>';
}

function renderAuthSheet() {
  const mode = (state.authMode === 'claim' || state.authMode === 'reset') ? state.authMode : 'login';
  const demo = state.store && state.store.mode === 'demo';
  const reason = state.authReason || '';
  const notice = state.authNotice || '';
  const deptOptions = '<option value="">선택 안 함</option>' + FOCUS_AREAS.map(function (d) { return '<option value="' + esc(d) + '">' + esc(d) + '</option>'; }).join('');
  let body = '';
  if (reason) body += '<p class="sample-note" style="margin-top:0">' + esc(reason) + '</p>';
  if (notice) body += '<p class="auth-notice">' + esc(notice) + '</p>';
  body += '<div class="seg seg-3 seg-auth" role="tablist" aria-label="로그인 방법">' +
    authSegBtn('login', mode, '로그인') +
    authSegBtn('claim', mode, '첫 로그인 · 비밀번호 설정') +
    authSegBtn('reset', mode, '비밀번호 분실 요청') +
  '</div>';

  if (mode === 'login') {
    body += '' +
      '<form data-form="login" autocomplete="off">' +
        '<label class="field"><span>학번 <b>*</b></span>' +
          '<input id="auth-student-id" name="student_id" type="text" inputmode="numeric" maxlength="12" placeholder="예: 2025000001" autocomplete="username" required></label>' +
        '<label class="field"><span>비밀번호 <b>*</b></span>' +
          '<input name="password" type="password" maxlength="72" placeholder="비밀번호" autocomplete="current-password" required></label>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">로그인</button></div>' +
      '</form>' +
      '<button class="auth-forgot" type="button" data-action="auth-tab" data-mode="reset">비밀번호를 잊으셨나요? 분실 요청 →</button>' +
      '<p class="form-hint">임원진이 명부에 등록해 둔 <b>학번</b>으로 로그인해요. 아직 비밀번호를 설정하지 않았다면 <b>첫 로그인 · 비밀번호 설정</b>을 눌러 주세요.</p>' +
      (demo
        ? '<p class="hint hint-code" style="margin-top:10px">체험 로그인: <b>2025000001</b> / <b>123456</b> · 첫 설정 체험: <b>2025000002</b> / 이서연(예시) / 010-0000-0002</p>' +
          '<button class="btn btn-soft btn-block" type="button" data-action="demo-quick-login" style="margin-top:8px">데모 체험 계정으로 바로 시작</button>'
        : '');
  } else if (mode === 'claim') {
    body += '' +
      '<form data-form="claim" autocomplete="off">' +
        '<p class="form-hint" style="margin-top:0">임원진이 명부에 등록해 둔 학회원이라면 이름·학번·전화번호 확인 후 비밀번호를 설정해 바로 들어갈 수 있어요.</p>' +
        '<label class="field"><span>학번 <b>*</b></span>' +
          '<input id="claim-student-id" name="student_id" type="text" inputmode="numeric" maxlength="12" placeholder="예: 2025000002" autocomplete="username" required></label>' +
        '<label class="field"><span>이름 <b>*</b></span><input name="name" maxlength="20" placeholder="명부에 등록된 이름" autocomplete="name" required></label>' +
        '<label class="field"><span>전화번호 <b>*</b></span>' +
          '<input id="claim-phone" name="phone" type="tel" inputmode="numeric" maxlength="13" placeholder="010-0000-0000" autocomplete="tel" required></label>' +
        '<label class="field"><span>비밀번호 설정 <b>*</b> (6자 이상)</span><input name="password" type="password" minlength="6" maxlength="72" placeholder="6자 이상" autocomplete="new-password" required></label>' +
        '<label class="field"><span>비밀번호 확인 <b>*</b></span><input name="password_confirm" type="password" minlength="6" maxlength="72" placeholder="같은 비밀번호를 한 번 더" autocomplete="new-password" required></label>' +
        '<label class="field"><span>세부 트랙 / 관심 분야 (선택)</span><select name="dept">' + deptOptions + '</select></label>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">비밀번호 설정하고 시작하기</button></div>' +
      '</form>' +
      '<p class="form-hint">가입 완료 상태는 임원진 어플의 <b>학회원 명부</b>에 바로 표시돼요.</p>' +
      (demo
        ? '<p class="hint hint-code" style="margin-top:10px">첫 설정 체험: <b>2025000002</b> / 이서연(예시) / 010-0000-0002 · 초기화 후 재등록 체험: <b>2025000004</b> / 최수아(예시) / 010-0000-0004</p>'
        : '');
  } else {
    body += '' +
      '<form data-form="password-reset" autocomplete="off">' +
        '<p class="form-hint" style="margin-top:0">학번·이름·전화번호가 명부와 일치하면 <b>비밀번호 분실 요청</b>이 임원진 어플에 바로 표시돼요. 임원진이 확인 후 초기화하면 <b>첫 로그인 · 비밀번호 설정</b>에서 새 비밀번호를 다시 만들 수 있어요.</p>' +
        '<label class="field"><span>학번 <b>*</b></span>' +
          '<input id="reset-student-id" name="student_id" type="text" inputmode="numeric" maxlength="12" placeholder="예: 2025000003" autocomplete="username" required></label>' +
        '<label class="field"><span>이름 <b>*</b></span><input name="name" maxlength="20" placeholder="명부에 등록된 이름" autocomplete="name" required></label>' +
        '<label class="field"><span>전화번호 <b>*</b></span>' +
          '<input id="reset-phone" name="phone" type="tel" inputmode="numeric" maxlength="13" placeholder="010-0000-0000" autocomplete="tel" required></label>' +
        '<label class="field"><span>임원진에게 남길 메모 (선택)</span><textarea name="note" maxlength="200" rows="3" placeholder="예: 기기 변경"></textarea></label>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">비밀번호 분실 요청 보내기</button></div>' +
      '</form>' +
      '<p class="form-hint">비밀번호 분실 요청은 <b>임원진 어플 → 학회원 명부 → 비번 분실 요청</b>에 표시돼요.</p>' +
      (demo
        ? '<p class="hint hint-code" style="margin-top:10px">분실 요청 체험: <b>2025000003</b> / 박지훈(예시) / 010-0000-0003</p>'
        : '');
  }

  const title = mode === 'claim' ? '첫 로그인 · 비밀번호 설정' : (mode === 'reset' ? '비밀번호 분실 요청' : '로그인');
  openSheet({ eyebrow: 'HIDRA ACCOUNT', title: title, bodyHtml: body });
}

function openAccountSheet() {
  const m = state.memberObj;
  if (!m) { openAuthSheet({ mode: 'login', reason: '' }); return; }
  const phoneTxt = formatPhone(m.phone || '');
  const body = '' +
    '<div class="panel" style="box-shadow:none;border-color:var(--line);padding:4px 14px">' +
      '<div class="info-row"><span class="info-k">이름</span><span class="info-v">' + esc(m.name || '-') + '</span></div>' +
      '<div class="info-row"><span class="info-k">전화번호</span><span class="info-v">' + esc(phoneTxt || '-') + '</span></div>' +
      '<div class="info-row"><span class="info-k">학번</span><span class="info-v">' + esc(m.student_id || '미입력') + '</span></div>' +
      '<div class="info-row"><span class="info-k">전화번호 공개</span><span class="info-v">' + (m.show_phone ? '공개 허용' : '비공개 (기본)') + '</span></div>' +
    '</div>' +
    '<p class="form-hint">로그인 상태는 이 기기의 세션 토큰으로 유지돼요. 비밀번호는 저장되지 않아요.</p>' +
    '<div class="field" style="margin-top:12px"><span>화면 테마</span>' + themePickerHtml() + '</div>' +
    '<div class="form-actions">' +
      '<button class="btn btn-primary btn-block" type="button" data-action="go-tab" data-tab="profile">내 프로필 · 학회원증 보기</button>' +
      '<button class="btn btn-ghost btn-block" type="button" data-action="open-profile-edit">프로필 · 전화번호 공개 설정</button>' +
      '<button class="btn btn-danger-ghost btn-block" type="button" data-action="logout">로그아웃</button>' +
    '</div>';
  openSheet({ eyebrow: 'ACCOUNT', title: '내 계정', bodyHtml: body });
}

async function applySession(result) {
  if (!result || !result.token || !result.member) throw new Error('invalid_session');
  state.sessionToken = result.token;
  state.memberObj = result.member;
  state.member = true;
  try { localStorage.setItem(LS.session, result.token); } catch (e) { /* ignore */ }
  const p = state.profile;
  if (result.member.name) p.name = result.member.name;
  if (result.member.student_id) p.student_id = result.member.student_id;
  if (result.member.dept) p.dept = result.member.dept;
  p.house = result.member.house || '';
  p.cohort = FIXED_COHORT;
  p.show_phone = !!result.member.show_phone;
  if (Array.isArray(result.member.sticker_slots)) {
    p.stamps = result.member.sticker_slots.map(Number).filter(function (n) { return Number.isInteger(n) && n >= 1 && n <= 10; })
      .filter(function (n, i, arr) { return arr.indexOf(n) === i; })
      .sort(function (a, b) { return a - b; });
  } else if (!isDemo()) { p.stamps = []; }
  saveProfile();
  await loadMyStuff();
  /* v2.3.8 — 비로그인으로 열었다가 그 화면에서 로그인해도 익명 게시판 목록이 비어 보이지 않도록 로그인 직후 익명 글 다시 로드 */
  try { await loadAnon(); } catch (e) { /* ignore */ }
  /* v2.3.5 — 로그인 직후 내 🔖 저장한 공고 갱신 */
  try { await loadOppBookmarks(); } catch (e) { /* ignore */ }
  /* v2.3.11 — 로그인 직후 내 투표·내가 쓴 시험·과제 일정 갱신 */
  try { await loadDeadlines(true); } catch (e) { /* ignore */ }
  /* v2.3.1 — 로그인 직후 조원 찾기 글 작성자 매핑을 바로 갱신 (1:1 채팅 상대 찾기) */
  if (typeof state.store.listPostOwners === 'function') {
    try { state.postOwners = (await state.store.listPostOwners()) || {}; } catch (e) { /* ignore */ }
  }
  const pending = state.pending;
  state.pending = null;
  state.authReason = '';
  state.authNotice = '';
  closeSheet();
  render();
  runPending(pending);
}

async function handleLogin(form) {
  const fd = new FormData(form);
  const studentId = normalizeStudentId(fd.get('student_id'));
  const password = String(fd.get('password') || '');
  if (!/^\d{6,12}$/.test(studentId)) { showFormError(form, '학번을 숫자로 입력해 주세요. (예: 2025000001)'); return; }
  if (password.length < 1) { showFormError(form, '비밀번호를 입력해 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '로그인 중…');
  try {
    const res = await state.store.loginMemberByStudentId(studentId, password);
    await applySession(res);
    toast('로그인됐어요. 환영합니다!', 'success');
  } catch (err) {
    setBusy(btn, false);
    const low = String(err && err.message ? err.message : '').toLowerCase();
    if (low.indexOf('password_reset_required') >= 0) showFormError(form, "임원진이 비밀번호를 초기화했어요! '첫 로그인 · 비밀번호 설정'에서 새 비밀번호를 다시 설정해 주세요.");
    else if (low.indexOf('not_registered') >= 0) showFormError(form, "아직 비밀번호를 설정하지 않은 학번이에요. '첫 로그인 · 비밀번호 설정'에서 먼저 비밀번호를 만들어 주세요.");
    else if (low.indexOf('invalid_credentials') >= 0) showFormError(form, '학번 또는 비밀번호가 올바르지 않아요.');
    else showFormError(form, friendlyError(err));
  }
}

async function handleClaim(form) {
  const fd = new FormData(form);
  const studentId = normalizeStudentId(fd.get('student_id'));
  const name = collapseSpaces(fd.get('name'));
  const phone = normalizePhone(fd.get('phone'));
  const password = String(fd.get('password') || '');
  const passwordConfirm = String(fd.get('password_confirm') || '');
  const dept = str(fd.get('dept'));
  if (!/^\d{8,10}$/.test(studentId)) { showFormError(form, '학번은 숫자 8~10자리로 입력해 주세요. (예: 2025XXXXXX)'); return; }
  if (name.length < 1) { showFormError(form, '이름을 입력해 주세요.'); return; }
  if (!isValidPhone(phone)) { showFormError(form, '전화번호를 010-0000-0000 형식으로 입력해 주세요.'); return; }
  if (password.length < 6) { showFormError(form, '비밀번호는 6자 이상으로 정해 주세요.'); return; }
  if (password !== passwordConfirm) { showFormError(form, '비밀번호와 비밀번호 확인이 서로 달라요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '확인 중…');
  try {
    const res = await state.store.claimRosterMember({ student_id: studentId, name: name, phone: phone, password: password, dept: dept || '' });
    await applySession(res);
    toast('환영해요! 가입 완료 · 비밀번호 설정이 끝났어요.', 'success');
  } catch (err) {
    setBusy(btn, false);
    const low = String(err && err.message ? err.message : '').toLowerCase();
    if (low.indexOf('roster_not_found') >= 0 || low.indexOf('roster_mismatch') >= 0) showFormError(form, '명부 정보(학번·이름·전화번호)와 일치하는 학회원을 찾지 못했어요. 오타가 있거나 아직 임원진 명부에 등록되지 않았을 수 있어요.');
    else if (low.indexOf('already_registered') >= 0) showFormError(form, "이미 가입 완료된 학번이에요. '로그인' 탭으로 들어가거나 비밀번호 분실 요청을 이용해 주세요.");
    else if (low.indexOf('weak_password') >= 0) showFormError(form, '비밀번호는 6자 이상으로 정해 주세요.');
    else if (low.indexOf('phone_taken') >= 0) showFormError(form, '이미 다른 계정에서 쓰고 있는 전화번호예요. 임원진에게 문의해 주세요.');
    else if (low.indexOf('student_id_taken') >= 0) showFormError(form, '이미 다른 계정에 연결된 학번이에요. 임원진에게 문의해 주세요.');
    else showFormError(form, friendlyError(err));
  }
}

async function handlePasswordReset(form) {
  const fd = new FormData(form);
  const studentId = normalizeStudentId(fd.get('student_id'));
  const name = collapseSpaces(fd.get('name'));
  const phone = normalizePhone(fd.get('phone'));
  const note = str(fd.get('note'));
  if (!/^\d{6,12}$/.test(studentId)) { showFormError(form, '학번을 숫자로 입력해 주세요.'); return; }
  if (name.length < 1) { showFormError(form, '이름을 입력해 주세요.'); return; }
  if (!isValidPhone(phone)) { showFormError(form, '전화번호를 010-0000-0000 형식으로 입력해 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '보내는 중…');
  try {
    const res = await state.store.requestPasswordReset({ student_id: studentId, name: name, phone: phone, note: note });
    const msg = (res && res.already_reset)
      ? "이미 임원진이 비밀번호를 초기화했어요! '첫 로그인 · 비밀번호 설정'에서 새 비밀번호를 다시 설정해 주세요."
      : "비밀번호 분실 요청이 임원진 어플에 전달됐어요! 임원진이 확인 후 초기화하면 '첫 로그인 · 비밀번호 설정'에서 새 비밀번호를 다시 만들 수 있어요.";
    state.authMode = 'reset';
    state.authNotice = msg;
    state.authReason = '';
    renderAuthSheet();
    toast('비밀번호 분실 요청을 보냈어요.', 'success');
  } catch (err) {
    setBusy(btn, false);
    const low = String(err && err.message ? err.message : '').toLowerCase();
    if (low.indexOf('roster_mismatch') >= 0 || low.indexOf('roster_not_found') >= 0) showFormError(form, '명부 정보(학번·이름·전화번호)와 일치하는 학회원을 찾지 못했어요. 오타가 있거나 아직 임원진 명부에 등록되지 않았을 수 있어요.');
    else if (low.indexOf('not_registered') >= 0) showFormError(form, "아직 가입 전이에요. '첫 로그인 · 비밀번호 설정'에서 먼저 비밀번호를 설정해 주세요.");
    else showFormError(form, friendlyError(err));
  }
}

async function demoQuickLogin() {
  if (!state.store || state.store.mode !== 'demo') return;
  try {
    const res = await state.store.loginMemberByStudentId(CONFIG.DEMO_MEMBER_ID, CONFIG.DEMO_MEMBER_PW);
    await applySession(res);
    toast('데모 체험 계정으로 로그인했어요.', 'success');
  } catch (err) {
    toast('체험 로그인에 실패했어요: ' + friendlyError(err), 'error');
  }
}

async function logoutMember() {
  const token = state.sessionToken;
  if (token) {
    try { await state.store.logout(token); } catch (e) { /* ignore */ }
  }
  state.sessionToken = '';
  state.member = false;
  state.memberObj = null;
  state.myPosts = [];
  state.myApplications = [];
  state.myInquiries = [];
  if (!isDemo()) state.profile.stamps = [];
  state.myRsvps = [];
  state.myAnonLikes = [];
  state.mySportRsvps = [];
  state.stampRequests = [];
  state.zoomMine = false;
  state.chat = { rooms: [], unread: 0 };
  state.chatRoom = null;
  state.postOwners = {};
  state.opp.mine = [];
  stopChatPoll();
  try { localStorage.removeItem(LS.session); } catch (e) { /* ignore */ }
  closeSheet();
  toast('로그아웃했어요.');
  render();
  try { loadOppBookmarks(); } catch (e) { /* ignore */ }
  try { loadDeadlines(true); } catch (e) { /* ignore */ }
}

function requireMember(reason, pending) {
  if (state.member) { runPending(pending); return; }
  state.pending = pending || null;
  openAuthSheet({ reason: reason || '' });
}

function runPending(pending) {
  if (!pending) return;
  if (pending.type === 'apply') openApplySheet(pending.postId);
  else if (pending.type === 'post-form') openPostFormSheet(pending.prefill || null);
  else if (pending.type === 'manage') openManageSheet(pending.postId);
  else if (pending.type === 'rsvp') toggleRsvp(pending.eventId);
  else if (pending.type === 'anon-form') openAnonFormSheet();
  else if (pending.type === 'anon') openAnonSheet(pending.postId);
  else if (pending.type === 'anon-note') anonNoteToPost(pending.postId, pending.commentId || '');
  else if (pending.type === 'detail') openDetailSheet(pending.postId);
  else if (pending.type === 'inquiry') scrollToId('inquiry-section');
  else if (pending.type === 'meetup-join') joinMeetupFlow(pending.meetupId);
  else if (pending.type === 'meetup-form') openMeetupFormSheet();
  else if (pending.type === 'zoom-checkin') handleZoomCheckin();
  else if (pending.type === 'stamp-add') openStampSheet();
  else if (pending.type === 'edit-profile') openProfileSheet();
  else if (pending.type === 'event-post-form') openEventPostSheet();
  else if (pending.type === 'event-contact') openEventContact(pending.postId);
  else if (pending.type === 'chat-new') openChatPicker('new');
  else if (pending.type === 'chat-list') openChatListSheet();
  else if (pending.type === 'chat-room') openChatRoom(pending.roomId);
  else if (pending.type === 'chat-post') chatWithPost(pending.postId);
  else if (pending.type === 'chat-event-post') chatWithEventPost(pending.postId);
  else if (pending.type === 'exec-chat') openExecChat();
  else if (pending.type === 'exec-inquiry') openExecInquirySheet();
  else if (pending.type === 'event-join') handleEventJoin(pending.eventId);
  else if (pending.type === 'opp-bookmark') toggleOppBookmark(pending.oppId);
  else if (pending.type === 'discord-join') discordJoinFlow();
  else if (pending.type === 'meal-chat') mealChatFlow(pending.caf, pending.slot, pending.date);
  else if (pending.type === 'study-link') openDiscordLinkSheet();
  else if (pending.type === 'dl-form') dlOpenFormSheet();
  else if (pending.type === 'dl-vote') dlVote(pending.deadlineId, pending.vote);
}

/* ---------- 알림 시트 ---------- */

function openNotifsSheet() {
  notifSheetMode = 'all';
  state.notifSeen = new Date().toISOString();
  try { localStorage.setItem(LS.notifSeen, state.notifSeen); } catch (e) { /* ignore */ }
  const up = upcomingEvents(3);
  const ns = sortedNotices().slice(0, 3);
  const upHtml = up.length
    ? up.map(function (e) {
        const meta = EVENT_META[e.category] || EVENT_META['행사'];
        return '<button class="notif-item" type="button" data-action="go-tab" data-tab="events">' +
          '<span class="prev-ev-date" style="border-color:' + meta.color + '">' + (parseDate(e.starts_on).getMonth() + 1) + '/' + parseDate(e.starts_on).getDate() + '</span>' +
          '<span class="prev-ev-body"><b>' + esc(e.title) + '</b><small>' + esc((e.status || '예정') + ' · ' + ddayLabel(e.starts_on)) + '</small></span></button>';
      }).join('')
    : '<div class="cal-empty">다가오는 일정이 없어요.</div>';
  const nHtml = ns.length
    ? ns.map(function (n) {
        return '<button class="notif-item" type="button" data-action="open-notice" data-id="' + esc(n.id) + '">' +
          '<span class="prev-ev-date">' + (n.category === '행사' ? '행' : (n.category === '학술' ? '학' : '모')) + '</span>' +
          '<span class="prev-ev-body"><b>' + esc(n.title) + '</b><small>' + esc(fmtShortDate(n.created_at)) + ' · ' + esc(n.author || '운영진') + '</small></span></button>';
      }).join('')
    : '<div class="cal-empty">등록된 공지가 없어요.</div>';
  render();
  /* v2.3.3 — 상단 종(🔔) 패널: 내 알림(모집·지원 + 채팅) 모두 보여 주고, 채팅 알림은 해당 채팅방으로 이동 */
  const myNotifs = allNotifItems();
  const myUnread = myNotifs.filter(function (n) { return !n.is_read; }).length;
  const myHtml = myNotifs.length
    ? '<div class="stack">' + myNotifs.slice(0, 8).map(notifRowHtml).join('') + '</div>'
    : '<div class="cal-empty">새 알림이 없어요.</div>';
  openSheet({
    eyebrow: 'NOTIFICATIONS',
    title: '알림',
    bodyHtml: '' +
      (state.member ? '<div id="dl-rem-wrap">' + dlRemindersHtml() + '</div>' : '') +
      (state.member
        ? '<div class="section-head" style="margin-top:4px"><h2>내 알림</h2><span class="section-meta">안 읽음 ' + myUnread + '개</span>' +
          (myUnread ? '<button class="link-btn" type="button" data-action="mark-all-read">모두 읽음</button>' : '') + '</div>' +
          '<div class="notif-list">' + myHtml + '</div>'
        : '') +
      '<div class="section-head" style="margin-top:16px"><h2>다가오는 일정</h2><span class="section-meta">' + up.length + '개</span></div>' +
      '<div class="notif-list">' + upHtml + '</div>' +
      '<div class="section-head" style="margin-top:16px"><h2>최신 공지</h2><span class="section-meta">' + ns.length + '개</span></div>' +
      '<div class="notif-list">' + nHtml + '</div>',
  });
  /* v2.3.13 — 알림 시트를 열면 내가 알림받기 켠 일정의 D-3 ~ D-day 임박 카드를 최신으로 조용히 갱신 */
  if (state.member) refreshDeadlineReminders();
}
/* v2.3.13 — 임박 알림 카드 갱신 (알림 시트의 #dl-rem-wrap 만 패치) */
async function refreshDeadlineReminders() {
  if (!state.member) return;
  try {
    const res = await state.store.getMyDeadlineReminders();
    state.dl.reminders = Array.isArray(res) ? res : [];
    const box = document.getElementById('dl-rem-wrap');
    if (box) box.innerHTML = dlRemindersHtml();
  } catch (e) { /* 조용히 무시 */ }
}

function openMemberMenuSheet() {
  let body = '';
  if (state.member) {
    body = '<p class="form-hint" style="margin-top:4px">로그인되어 있어요. 조원 모집글 작성·지원·문의·게시판 글쓰기·댓글이 가능합니다.</p>' +
      '<div class="form-actions">' +
        '<button class="btn btn-ghost btn-block" type="button" data-action="go-tab" data-tab="profile">프로필로 이동</button>' +
        '<button class="btn btn-danger-ghost btn-block" type="button" data-action="logout">로그아웃</button>' +
      '</div>';
  } else {
    body = '<p class="form-hint" style="margin-top:4px">구경은 누구나! 글쓰기·지원·문의·게시판 글쓰기는 로그인하면 열려요.</p>' +
      '<div class="form-actions"><button class="btn btn-primary btn-block" type="button" data-action="open-auth">로그인 · 첫 비밀번호 설정</button></div>' +
      (state.store && state.store.mode === 'demo' ? '<p class="hint hint-code">데모 체험 로그인: <b>' + esc(CONFIG.DEMO_MEMBER_ID) + '</b> / <b>' + esc(CONFIG.DEMO_MEMBER_PW) + '</b> (데모 전용)</p>' : '');
  }
  openSheet({ eyebrow: 'MEMBER MODE', title: '회원 모드', bodyHtml: body });
}

/* ---------- 모집글 상세 시트 ---------- */

function openDetailSheet(postId) {
  const post = findPost(postId);
  if (!post) { toast('모집글을 찾을 수 없어요.'); return; }
  const st = postStatus(post);
  const pct = seatPct(post);
  const mine = isMyPost(post.id);
  const myApp = findMyActiveApp(post.id);
  const rolesHtml = (post.roles || []).map(function (r) { return '<span class="role">' + esc(r) + '</span>'; }).join('');

  const contactHtml = state.member
    ? '<div class="contact-box" id="detail-contact">불러오는 중…</div>'
    : '<div class="locked-box"><span class="lock-ic">' + ICON.lock + '</span>' +
        '<div><strong>로그인이 필요해요</strong><p>로그인하면 오픈채팅·연락처가 보여요.</p></div>' +
        '<button class="btn btn-soft btn-sm" type="button" data-action="open-auth" data-pending="detail" data-post="' + esc(post.id) + '">로그인</button></div>';

  let actionBtn = '';
  if (mine) {
    actionBtn = '<button class="btn btn-dark" type="button" data-action="open-manage" data-id="' + esc(post.id) + '">지원자 관리</button>';
  } else if (st.key === 'closed') {
    actionBtn = '<button class="btn btn-ghost" type="button" disabled>모집이 마감됐어요</button>';
  } else if (myApp) {
    const sm = APP_STATUS[myApp.status] || APP_STATUS.pending;
    actionBtn = '<button class="btn btn-soft" type="button" disabled>이미 지원했어요 · ' + esc(sm.label) + '</button>';
  } else {
    actionBtn = '<button class="btn btn-primary" type="button" data-action="apply-post" data-id="' + esc(post.id) + '">지원하기</button>';
  }

  /* v2.3.7 — 1:1 채팅 강조: 모집 상세 하단에 큰 주 버튼 (전화번호 비공개 · 작성자 미연결 예시 글은 안내만) */
  const ownerId = postOwnerId(post);
  const chatBlock = mine ? '' :
    '<div class="detail-chat-block">' +
      (ownerId
        ? '<button class="btn btn-primary btn-block chat-cta-btn" type="button" data-action="chat-post" data-id="' + esc(post.id) + '"><span>💬 작성자와 1:1 채팅하기</span></button>'
        : '<button class="btn btn-ghost btn-block chat-cta-btn" type="button" disabled><span>💬 작성자와 1:1 채팅하기 (미연결)</span></button>') +
      '<p class="chat-cta-hint">' + ICON.lock + '<span>' + (ownerId ? '앱 안 1:1 채팅이에요. 전화번호·학번은 서로에게 보이지 않아요.' : '작성자 미연결(예시 글)이라 1:1 채팅을 열 수 없어요.') + '</span></p>' +
    '</div>';

  const bodyHtml = '' +
    '<div class="detail">' +
      '<div class="post-tags">' + categoryChip(post.category) + sampleTag(post.is_sample) +
        '<span class="chip-ghost">' + esc(post.level) + '</span>' +
        '<span class="dday dday-' + st.key + '">' + esc(st.key === 'closed' ? '모집마감' : ddayLabel(post.deadline)) + '</span></div>' +
      '<h3 class="detail-title">' + esc(post.title) + '</h3>' +
      '<p class="detail-host">' + esc(post.host) + '</p>' +
      '<div class="meta-grid">' +
        '<div class="meta-cell"><span>마감일</span><strong>' + esc(fmtDateKR(post.deadline, true)) + '</strong>' +
          '<span class="dday dday-' + st.key + '">' + esc(st.label) + '</span></div>' +
        '<div class="meta-cell"><span>모집 현황</span><strong>' + (Number(post.team_current) || 0) + ' / ' + (Number(post.team_target) || 0) + '명</strong>' +
          '<div class="seat-bar"><i style="width:' + pct + '%"></i></div></div>' +
        '<div class="meta-cell"><span>모집자</span><strong>' + esc(authorLabel(post.leader_name, post.leader_year)) + '</strong></div>' +
        '<div class="meta-cell"><span>난이도</span><strong>' + esc(post.level) + '</strong></div>' +
      '</div>' +
      '<div class="detail-block"><h4>모집 역할</h4><div class="role-row" style="margin-top:0">' + rolesHtml + '</div></div>' +
      '<div class="detail-block"><h4>상세 설명</h4><p class="detail-desc">' + esc(post.description) + '</p></div>' +
      '<div class="detail-block"><h4>연락처 · 오픈채팅</h4>' + contactHtml + '</div>' +
      (post.is_sample ? '<p class="sample-note">예시 게시글입니다. 실제 모집 공고나 마감일이 아니에요.</p>' : '') +
      '<div class="detail-actions">' + actionBtn +
        '<button class="btn btn-ghost" type="button" data-action="close-sheet">닫기</button></div>' +
      chatBlock +
    '</div>';

  openSheet({
    eyebrow: '모집 상세',
    title: '팀원 모집',
    bodyHtml: bodyHtml,
    after: function (root) {
      if (!state.member) return;
      const box = root.querySelector('#detail-contact');
      if (!box) return;
      Promise.resolve().then(function () { return state.store.getContact(post.id); })
        .then(function (c) {
          const text = (c && String(c).trim()) ? String(c) : '등록된 연락처가 없어요.';
          box.innerHTML = linkify(text);
        })
        .catch(function () {
          box.textContent = '연락처를 불러오지 못했어요. 잠시 후 다시 열어 주세요.';
        });
    },
  });
}

/* ---------- 지원서 시트 ---------- */

function openApplySheet(postId) {
  const post = findPost(postId);
  if (!post) { toast('모집글을 찾을 수 없어요.'); return; }
  if (postStatus(post).key === 'closed') { toast('모집이 마감된 글이에요.', 'error'); return; }
  if (findMyActiveApp(post.id)) { toast('이미 지원한 모집글이에요.'); return; }

  const roleOptions = (post.roles || []).map(function (r) {
    return '<option value="' + esc(r) + '">' + esc(r) + '</option>';
  }).join('');

  openSheet({
    eyebrow: '지원하기',
    title: '팀원 지원서',
    bodyHtml: '' +
      '<p class="form-hint" style="margin-top:6px"><b>' + esc(post.title) + '</b> 팀에 지원합니다. 지원 후에는 앱 안 <b>1:1 채팅</b>으로 작성자와 바로 대화할 수 있어요.</p>' +
      '<form data-form="apply" data-post-id="' + esc(post.id) + '">' +
        '<label class="field"><span>지원 분야 <b>*</b></span><select name="role">' + roleOptions + '</select></label>' +
        '<div class="field-row">' +
          '<label class="field"><span>이름 <b>*</b></span><input name="name" maxlength="20" placeholder="이름" value="' + esc(state.profile.name || '') + '" required></label>' +
          '<label class="field"><span>학번</span><input name="student_id" maxlength="16" inputmode="numeric" placeholder="2027xxxx" value="' + esc(state.profile.student_id || '') + '"></label>' +
        '</div>' +
        '<label class="field"><span>한 줄 소개 <b>*</b></span><textarea name="intro" maxlength="300" rows="3" placeholder="관심 분야, 할 수 있는 것, 함께 하고 싶은 이야기를 적어 주세요." required></textarea></label>' +
        '<label class="field"><span>연락처 (선택)</span><input name="contact" maxlength="120" placeholder="카카오톡 오픈채팅 링크 또는 연락처 (비워도 돼요)"></label>' +
        '<p class="form-hint" style="margin:-2px 2px 8px">앱 안 <b>1:1 채팅</b>으로도 바로 연락할 수 있어요. 연락처를 비워도 지원할 수 있어요.</p>' +
        '<label class="switch-row"><input type="checkbox" name="notify" checked><span class="switch-ui" aria-hidden="true"></span>' +
          '<span>결과 알림 받기<small>수락·거절 결과를 알려 달라고 표시해요.</small></span></label>' +
        '<label class="switch-row"><input type="checkbox" name="show_phone"' + (state.profile.show_phone ? ' checked' : '') + '><span class="switch-ui" aria-hidden="true"></span>' +
          '<span>전화번호 공개 허용<small>켜면 로그인한 학회원에게 내 전화번호가 보여요. 끄면 연락처 메모만 보여요. (기본 OFF)</small></span></label>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">지원서 보내기</button></div>' +
      '</form>',
  });
}

/* ---------- 모집글 작성 시트 ---------- */

function openPostFormSheet(prefill) {
  /* v2.3.3 — 자동 피드 공고에서 넘어오면 제목 · 주최 · 마감일 · 분야 · 원문 링크를 미리 채운다 */
  const pf = prefill || null;
  const preCat = pf && CATEGORIES.indexOf(pf.category) >= 0 ? pf.category : CATEGORIES[0];
  const preTitle = pf ? String(pf.title || '').slice(0, 60) : '';
  const preHost = pf ? String(pf.host || '').slice(0, 60) : '';
  const preDeadline = (pf && /^\d{4}-\d{2}-\d{2}$/.test(String(pf.deadline || '')) && String(pf.deadline) >= todayStr()) ? String(pf.deadline) : '';
  const preDesc = pf ? String(pf.description || '').slice(0, 1200) : '';
  openSheet({
    eyebrow: pf ? 'NEW RECRUITMENT · FROM FEED' : 'NEW RECRUITMENT',
    title: '조원 모집 글쓰기',
    bodyHtml: '' +
      (pf ? '<p class="sample-note" style="margin-top:0">자동 피드 공고에서 제목·분야·원문 링크를 미리 채웠어요. 내용을 다듬어 올려 주세요.</p>' : '') +
      '<form data-form="post">' +
        '<div class="field"><span>카테고리 <b>*</b></span>' +
          '<div class="chip-wrap">' + CATEGORIES.map(function (c, i) {
            return '<label class="chip-check"><input type="radio" name="category" value="' + esc(c) + '"' + (c === preCat ? ' checked' : '') + '><span>' + esc(c) + '</span></label>';
          }).join('') + '</div>' +
        '</div>' +
        '<label class="field"><span>제목 <b>*</b></span><input name="title" maxlength="60" value="' + esc(preTitle) + '" placeholder="예: 2027 반도체 경진대회 — 회로 설계 1명 구해요" required></label>' +
        '<label class="field"><span>주최 · 대회명 <b>*</b></span><input name="host" maxlength="60" value="' + esc(preHost) + '" placeholder="예: 대한전자공학회 학생 경진대회" required></label>' +
        '<div class="field-row">' +
          '<label class="field"><span>마감일 <b>*</b></span><input name="deadline" type="date" min="' + todayStr() + '" value="' + esc(preDeadline) + '" required></label>' +
          '<label class="field"><span>난이도 <b>*</b></span><select name="level">' + LEVELS.map(function (l) {
            return '<option value="' + esc(l) + '">' + esc(l) + '</option>';
          }).join('') + '</select></label>' +
        '</div>' +
        '<div class="field-row">' +
          '<label class="field"><span>모집 정원 <b>*</b></span><input name="team_target" type="number" min="2" max="20" value="4" inputmode="numeric" required></label>' +
          '<label class="field"><span>현재 인원 <b>*</b></span><input name="team_current" type="number" min="1" max="20" value="1" inputmode="numeric" required></label>' +
        '</div>' +
        '<div class="field"><span>모집 역할 <b>*</b> (여러 개 선택)</span>' +
          '<div class="chip-wrap">' + ROLES.map(function (r) {
            return '<label class="chip-check"><input type="checkbox" name="roles" value="' + esc(r) + '"><span>' + esc(r) + '</span></label>';
          }).join('') + '</div>' +
        '</div>' +
        '<div class="panel profile-locked" style="box-shadow:none;border-color:var(--line);padding:8px 14px;margin:2px 0 8px">' +
          '<div class="info-row"><span class="info-k">모집자 (올린 사람)</span><span class="info-v">' + esc(authorLabel((state.memberObj && state.memberObj.name) || state.profile.name, formatYearTag((state.memberObj && state.memberObj.student_id) || state.profile.student_id))) + '</span></div>' +
        '</div>' +
        '<p class="form-hint" style="margin-top:0">올린 사람은 <b>내 계정 이름 · {YY}학번</b>으로 자동 표시돼요. (다른 이름으로 바꿀 수 없어요)</p>' +
        '<label class="field"><span>상세 설명 <b>*</b></span><textarea name="description" maxlength="1200" rows="5" placeholder="주제, 준비물, 회의 일정, 원하는 팀원을 자유롭게 적어 주세요." required>' + esc(preDesc) + '</textarea></label>' +
        '<label class="field"><span>오픈채팅 · 연락처 <b>*</b></span><input name="contact_info" maxlength="120" placeholder="카카오톡 오픈채팅 링크 또는 연락처" required></label>' +
        '<label class="switch-row"><input type="checkbox" name="show_phone"' + (state.profile.show_phone ? ' checked' : '') + '><span class="switch-ui" aria-hidden="true"></span>' +
          '<span>전화번호 공개 허용<small>끄면 오픈채팅·연락처만 보여요. 켜면 로그인한 학회원에게 내 전화번호가 보여요. (기본 OFF)</small></span></label>' +
        '<p class="form-hint">연락처는 로그인한 학회원에게만 보이고, 게시판에는 노출되지 않아요. 지원서가 들어오면 <b>알림</b>으로 알려 드려요.</p>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">모집글 올리기</button></div>' +
      '</form>',
  });
}

/* v2.3.7 — 지원 완료 안내 시트: 바로 작성자와 1:1 채팅을 시작할 수 있는 큰 버튼 */
function openApplyDoneSheet(post, canChat) {
  if (!post) return;
  const bodyHtml = '' +
    '<div class="apply-done">' +
      '<div class="apply-done-ic" aria-hidden="true">' + ICON.check + '</div>' +
      '<strong class="apply-done-title">지원서를 보냈어요!</strong>' +
      '<p class="apply-done-desc"><b>' + esc(post.title) + '</b> 팀에 지원서가 전달됐어요. 모집자에게 알림이 가요.</p>' +
      (canChat
        ? '<button class="btn btn-primary btn-block chat-cta-btn apply-done-chat" type="button" data-action="chat-post" data-id="' + esc(post.id) + '"><span>💬 작성자에게 1:1 채팅 보내기</span></button>' +
          '<p class="chat-cta-hint">' + ICON.lock + '<span>앱 안 1:1 채팅이에요. 전화번호·학번은 서로에게 보이지 않아요.</span></p>'
        : '<p class="chat-cta-hint">' + ICON.lock + '<span>작성자 미연결(예시 글)이라 1:1 채팅을 열 수 없어요.</span></p>') +
      '<div class="detail-actions"><button class="btn btn-ghost" type="button" data-action="close-sheet">닫기</button></div>' +
    '</div>';
  openSheet({ eyebrow: '지원 완료', title: '지원서를 보냈어요', bodyHtml: bodyHtml });
}

/* ---------- 프로필 · 학회원증 정보 시트 (v2.0 — 이름·학번·전화번호·기수는 명부 연동 읽기 전용) ---------- */

/* v2.3.6 — 디스코드 공부방 입장 (로그인 필수 · 초대 링크는 서버 RPC get_discord_invite_url 로만) */
async function discordJoinFlow() {
  if (!state.member) {
    requireMember('디스코드 공부방 입장은 학회원 로그인 후 가능해요.', { type: 'discord-join' });
    return;
  }
  try {
    const res = await state.store.getDiscordInviteUrl();
    if (res && res.demo) {
      toast('데모 샌드박스에서는 실제 디스코드 초대 링크를 열지 않아요. (실서버는 학회원 로그인 후 열림)', 'info');
      return;
    }
    const url = String((res && res.invite_url) || '');
    if (/^https:\/\/(discord\.gg|discord\.com\/invite)\//i.test(url)) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    toast('아직 Discord 공부방 초대 링크가 설정되지 않았어요. 임원진에게 문의해 주세요.', 'error');
  } catch (e) {
    const low = String((e && e.message) || e).toLowerCase();
    if (low.indexOf('invalid_session') >= 0) {
      requireMember('디스코드 공부방 입장은 학회원 로그인 후 가능해요.', { type: 'discord-join' });
      return;
    }
    toast('초대 링크를 불러오지 못했어요: ' + friendlyError(e), 'error');
  }
}

/* v2.3.6 — 내 디스코드 닉네임 연결 시트 (이달의 디공왕 순위표 이름 매칭) */
function openDiscordLinkSheet() {
  if (!state.member) { requireMember('디스코드 닉네임 연결은 로그인 후 가능해요.', { type: 'study-link' }); return; }
  const nick = studyMyNickname();
  openSheet({
    eyebrow: 'DISCORD STUDY',
    title: '내 디스코드 닉네임 연결',
    bodyHtml: '' +
      '<p class="form-hint" style="margin-top:6px">디스코드 공부방에서 쓰는 <b>표시 이름</b>을 적어 주세요. 같으면 순위표에 <b>{YY}학번 이름 · HOUSE</b>로 보여요. (대소문자 무시)</p>' +
      '<form data-form="discord-link">' +
        '<label class="field"><span>디스코드 닉네임</span><input name="discord_username" maxlength="40" autocomplete="off" placeholder="예: gildong" value="' + esc(nick) + '"></label>' +
        '<p class="form-hint">비워서 저장하면 연결을 해제해요.</p>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">저장하기</button></div>' +
      '</form>',
  });
}
async function handleDiscordLinkSubmit(form) {
  if (!state.member) { showFormError(form, '로그인 후 연결할 수 있어요.'); return; }
  const fd = new FormData(form);
  const value = str(fd.get('discord_username'));
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '저장 중…');
  try {
    const res = await state.store.setMyDiscordUsername(value);
    const saved = String((res && res.discord_username) || '');
    if (state.memberObj) state.memberObj.discord_username = saved;
    closeSheet();
    patchStudyKingDom();
    loadStudyBoard();
    toast(saved ? '디스코드 닉네임을 연결했어요: ' + saved : '디스코드 닉네임 연결을 해제했어요.', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyDiscordError(e));
  }
}
function friendlyDiscordError(err) {
  const low = String((err && err.message) ? err.message : (err || '')).toLowerCase();
  if (low.indexOf('username_too_long') >= 0) return '닉네임은 40자까지 쓸 수 있어요.';
  if (low.indexOf('invalid_username') >= 0) return '닉네임에 쓸 수 없는 문자가 있어요.';
  if (low.indexOf('invalid_session') >= 0) return '로그인이 만료됐어요. 다시 로그인해 주세요.';
  return friendlyError(err);
}

function openProfileSheet() {
  const p = state.profile;
  const m = (state.member && state.memberObj) ? state.memberObj : null;
  const yt = studentYearTag(m ? m.student_id : p.student_id);
  const lockedRows = m
    ? '<div class="info-row"><span class="info-k">이름</span><span class="info-v">' + esc(m.name || '-') + '</span></div>' +
      '<div class="info-row"><span class="info-k">학번</span><span class="info-v">' + esc(m.student_id || '-') + (yt ? ' (' + esc(yt) + ')' : '') + '</span></div>' +
      '<div class="info-row"><span class="info-k">전화번호</span><span class="info-v">' + esc(formatPhone(m.phone || '') || '-') + '</span></div>' +
      '<div class="info-row"><span class="info-k">HOUSE</span><span class="info-v">' + esc(m.house || p.house || '미배정') + '</span></div>' +
      '<div class="info-row"><span class="info-k">기수</span><span class="info-v">' + esc(FIXED_COHORT) + '</span></div>'
    : '<div class="info-row"><span class="info-k">이름 · 학번 · 전화번호 · HOUSE</span><span class="info-v">로그인 후 임원진 명부와 연동</span></div>' +
      '<div class="info-row"><span class="info-k">기수</span><span class="info-v">' + esc(FIXED_COHORT) + '</span></div>';
  openSheet({
    eyebrow: 'PROFILE',
    title: '프로필 · 학회원증 정보',
    bodyHtml: '' +
      '<div class="panel profile-locked" style="box-shadow:none;border-color:var(--line);padding:2px 14px;margin-top:10px">' + lockedRows + '</div>' +
      '<p class="form-hint" style="margin-top:8px">이름 · 학번 · 전화번호 · <b>HOUSE</b> · 기수는 <b>임원진이 명부에서 배정하는 값</b>이라 회원은 변경할 수 없어요.</p>' +
      '<form data-form="profile">' +
        '<label class="field"><span>전공</span><select name="major">' +
          ['', '전자공학부', '라이언스컬리지 (전계열)', '라이언스컬리지 (자연계열)'].map(function (m) {
            return '<option value="' + esc(m) + '"' + ((p.major || '') === m ? ' selected' : '') + '>' + (m ? esc(m) : '전공을 선택해 주세요') + '</option>';
          }).join('') +
        '</select></label>' +
        '<div class="field"><span>관심분야</span><div class="chip-wrap">' + ROLES.map(function (r) {
          return '<label class="chip-check"><input type="checkbox" name="interests" value="' + esc(r) + '"' + (p.interests.indexOf(r) >= 0 ? ' checked' : '') + '><span>' + esc(r) + '</span></label>';
        }).join('') + '</div></div>' +
        '<label class="field"><span>디스코드 닉네임 <em>(이달의 디공왕 순위표 연결 · 선택)</em></span><input name="discord_username" maxlength="40" autocomplete="off" placeholder="디스코드 공부방에서 쓰는 표시 이름" value="' + esc(m ? (m.discord_username || '') : '') + '"' + (m ? '' : ' disabled') + '></label>' +
        '<label class="switch-row"><input type="checkbox" name="show_phone"' + (p.show_phone ? ' checked' : '') + '><span class="switch-ui" aria-hidden="true"></span>' +
          '<span>전화번호 공개 허용<small>기본 OFF. 켜면 조원 모집·지원 시 로그인한 학회원에게 내 전화번호가 보여요.</small></span></label>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">저장하기</button></div>' +
      '</form>',
  });
}

/* ---------- 지원자 관리 시트 ---------- */

async function openManageSheet(postId) {
  const post = findPost(postId);
  if (!post) { toast('모집글을 찾을 수 없어요.'); return; }
  let apps = [];
  try { apps = await state.store.listApplications(postId); } catch (e) { toast('지원자 목록을 불러오지 못했어요.', 'error'); }
  state.manage = { postId: postId, apps: apps || [] };
  openSheet({
    eyebrow: 'APPLICANTS',
    title: '지원자 관리',
    bodyHtml: manageSheetHtml(post, state.manage.apps),
  });
}

function manageSheetHtml(post, apps) {
  const st = postStatus(post);
  return '' +
    '<div class="manage-toolbar">' +
      '<div style="min-width:0">' +
        '<p class="detail-title" style="font-size:16px;margin:0">' + esc(post.title) + '</p>' +
        '<p class="mini-sub">' + esc(post.host) + ' · 팀원 ' + (Number(post.team_current) || 0) + '/' + (Number(post.team_target) || 0) + '명 · ' + esc(st.label) + '</p>' +
      '</div>' +
    '</div>' +
    '<div id="manage-list">' + manageListHtml(apps) + '</div>' +
    '<div class="manage-actions">' +
      '<button class="btn ' + (st.key === 'closed' ? 'btn-primary' : 'btn-ghost') + '" type="button" data-action="toggle-post-closed" data-id="' + esc(post.id) + '">' + (st.key === 'closed' ? '다시 모집하기' : '모집 마감하기') + '</button>' +
      '<button class="btn btn-danger-ghost" type="button" data-action="delete-post" data-id="' + esc(post.id) + '">글 삭제</button>' +
    '</div>' +
    '<p class="form-hint">지원자 연락처는 회원 모드에서만 보여요.</p>';
}

function manageListHtml(apps) {
  if (!apps || !apps.length) {
    return '<div class="manage-empty">아직 지원자가 없어요.<br>지원서가 들어오면 여기에서 수락·거절할 수 있어요.</div>';
  }
  return apps.map(applicantHtml).join('');
}

function applicantHtml(a) {
  const sm = APP_STATUS[a.status] || APP_STATUS.pending;
  return '' +
    '<article class="applicant">' +
      '<div class="applicant-head">' +
        '<div class="applicant-name"><span class="avatar">' + esc(String(a.name || '?').slice(0, 1)) + '</span>' +
          '<div><strong>' + esc(a.name) + '</strong><small>' + esc(a.student_id || '학번 미입력') + ' · ' + esc(a.role) + '</small></div></div>' +
        '<span class="app-status app-' + sm.cls + '">' + esc(sm.label) + '</span>' +
      '</div>' +
      (a.intro ? '<p class="applicant-intro">' + esc(a.intro) + '</p>' : '') +
      '<div class="applicant-contact"><span>연락처</span><b>' + linkify(a.contact_info || '') + '</b>' +
        (a.contact_info ? '<button class="btn btn-soft btn-sm" type="button" data-action="copy-applicant-contact" data-value="' + esc(a.contact_info) + '">연락처 복사</button>' : '') + '</div>' +
      '<div class="applicant-foot"><time>' + esc(fmtDateTime(a.created_at)) + '</time><span>' + (a.notify ? '결과 알림 요청' : '알림 없음') + '</span></div>' +
      '<div class="applicant-actions">' +
        (a.status !== 'accepted' ? '<button class="btn btn-primary btn-sm" type="button" data-action="app-status" data-id="' + esc(a.id) + '" data-status="accepted">수락</button>' : '') +
        (a.status !== 'rejected' ? '<button class="btn btn-ghost btn-sm" type="button" data-action="app-status" data-id="' + esc(a.id) + '" data-status="rejected">거절</button>' : '') +
        (a.status !== 'pending' ? '<button class="btn btn-ghost btn-sm" type="button" data-action="app-status" data-id="' + esc(a.id) + '" data-status="pending">대기로 되돌리기</button>' : '') +
      '</div>' +
    '</article>';
}

/* ---------- 공지 상세 시트 ---------- */

function openNoticeSheet(noticeId) {
  const notice = state.data.notices.filter(function (n) { return n.id === noticeId; })[0];
  if (!notice) { toast('공지를 찾을 수 없어요.'); return; }
  const evTitle = noticeEventLabel(notice);
  const bodyHtml = '' +
    '<div class="detail">' +
      '<div class="post-tags">' + noticeCatChip(notice.category) + sampleTag(notice.is_sample) +
        (notice.pinned ? '<span class="pin">고정</span>' : '') + '</div>' +
      '<h3 class="detail-title">' + esc(notice.title) + '</h3>' +
      '<p class="detail-host">' + esc(notice.author || '운영진') + ' · ' + esc(fmtShortDate(notice.created_at)) + '</p>' +
      (evTitle ? '<span class="notice-ev">관련 행사 · ' + esc(evTitle) + '</span>' : '') +
      '<div class="detail-block"><p class="detail-desc">' + esc(notice.body) + '</p></div>' +
      (notice.is_sample ? '<p class="sample-note">예시 공지입니다. 실제 공지는 임원진이 작성해요.</p>' : '') +
      '<div class="detail-actions">' +
        '<button class="btn btn-ghost" type="button" data-action="close-sheet">닫기</button>' +
      '</div>' +
    '</div>';
  openSheet({ eyebrow: '공지사항', title: '공지', bodyHtml: bodyHtml });
}

/* ---------- 익명 글쓰기 시트 ---------- */

function openAnonFormSheet() {
  openSheet({
    eyebrow: 'ANONYMOUS',
    title: '익명 글쓰기',
    bodyHtml: '' +
      '<p class="anon-rule" style="margin-top:4px">' + ICON.mask + '<span>이름·학번은 글에 표시되지 않아요. \'익명 쪽지\' 연결 키만 비공개 내부 테이블에 분리 저장돼요. 작성자 태그는 글마다 자동으로 붙어요.</span></p>' +
      '<form data-form="anon">' +
        '<div class="field"><span>분류 <b>*</b></span><div class="chip-wrap">' + ANON_CATS.map(function (c, i) {
          return '<label class="chip-check"><input type="radio" name="category" value="' + esc(c) + '"' + (i === 0 ? ' checked' : '') + '><span>' + esc(c) + '</span></label>';
        }).join('') + '</div></div>' +
        '<label class="field"><span>제목 <b>*</b></span><input name="title" maxlength="80" placeholder="제목을 적어 주세요" required></label>' +
        '<label class="field"><span>내용 <b>*</b></span><textarea name="body" maxlength="1500" rows="6" placeholder="자유롭게 적어 주세요. 실명·비방은 삼가 주세요." required></textarea></label>' +
        '<label class="switch-row"><input type="checkbox" name="is_anonymous" checked><span class="switch-ui" aria-hidden="true"></span>' +
          '<span>익명으로 작성 (기본)<small>끄면 내 이름(' + esc(displayNameForMember(state.memberObj) || '이름') + ')이 함께 표시돼요. 언제든 직접 켜고 끌 수 있어요.</small></span></label>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">게시글 올리기</button></div>' +
      '</form>',
  });
}

/* ---------- 카드 토글 ---------- */

function buildMemberCardFacesHtml() {
  const p = state.profile;
  const hm = houseMeta(p.house);
  const front = '' +
    '<div class="card-face card-front">' +
      '<div class="card-frame" aria-hidden="true"></div>' +
      '<div class="cf-top">' +
        '<img class="cf-emblem" src="./assets/emblem-gold.png" alt="" width="64" height="64">' +
        '<div class="cf-title">' +
          '<p class="cf-eyebrow">OFFICIAL MEMBER · 30기</p>' +
          '<p class="cf-brand">HIDRA</p>' +
          '<p class="cf-sub">Hanyang IC Design Research Association · 한양대 ERICA 전자공학부</p>' +
        '</div>' +
        '<div class="cf-est"><span class="est-pill">EST. 1998</span><span class="est-sub">30TH ANNIVERSARY</span></div>' +
      '</div>' +
      '<div class="cf-line" aria-hidden="true"></div>' +
      '<div class="cf-mid">' +
        '<div class="cf-name-block">' +
          '<p class="cf-label">MEMBER</p>' +
          '<p class="cf-name' + (p.name ? '' : ' is-empty') + '">' + esc(p.name || '이름 미연동') + '</p>' +
          '<p class="cf-id">' + esc(cardIdLine()) + '</p>' +
        '</div>' +
        '<div class="cf-dept">' +
          '<p class="cf-label">HOUSE</p>' +
          '<span class="cf-dept-badge cf-house-badge" style="--dept:' + hm.color + '">' + esc(p.house || '미배정') + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="cf-bottom"><span>IG @hidra.__.official</span><span>제30대(30기) · HOUSE ' + esc(p.house || '미배정') + '</span></div>' +
    '</div>';

  const back = '' +
    '<div class="card-face card-back">' +
      '<div class="card-frame" aria-hidden="true"></div>' +
      '<div class="cb-top">' +
        '<img class="cb-emblem" src="./assets/emblem-gold.png" alt="" width="36" height="36">' +
        '<div class="cb-title">' +
          '<p class="cb-brand">HIDRA · 27-1</p>' +
          '<p class="cb-eyebrow">ACTIVITY STICKER CARD</p>' +
          '<p class="cb-sub">4·7번 상품 증정 · 10개 달성 시 뱃지 + 정회원 등록</p>' +
        '</div>' +
      '</div>' +
      '<div class="stamp-grid">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(stampHtml).join('') + '</div>' +
      '<div class="cb-bottom" id="card-progress">' + esc(cardProgressText()) + '</div>' +
    '</div>';

  return '<div class="card-scene"><div class="card3d' + (p.flipped ? ' flipped' : '') + '" id="member-card" data-action="flip-card" title="눌러서 앞면·뒷면 뒤집기">' + front + back + '</div></div>';
}

function toggleFlip() {
  state.profile.flipped = !state.profile.flipped;
  const card = document.getElementById('member-card');
  if (card) card.classList.toggle('flipped', state.profile.flipped);
  const btns = document.querySelectorAll('.btn[data-action="flip-card"]');
  for (let i = 0; i < btns.length; i++) {
    btns[i].textContent = state.profile.flipped ? '앞면 보기' : '카드 뒤집기 (스탬프)';
  }
}

function updateCardProgressDom() {
  const p = document.getElementById('card-progress');
  if (p) p.textContent = cardProgressText();
  const c = document.getElementById('stamp-count');
  if (c) c.textContent = state.profile.stamps.length + ' / 10';
  const m = document.getElementById('card-milestones');
  if (m) m.innerHTML = cardMilestonesHtml();
}

function toggleStamp() {
  toast('스탬프는 임원진만 적립·수정할 수 있어요.', 'info');
  return;
}
function _unusedToggleStamp(n) {
  if (!(n >= 1 && n <= 10)) return;
  const idx = state.profile.stamps.indexOf(n);
  if (idx >= 0) state.profile.stamps.splice(idx, 1);
  else state.profile.stamps.push(n);
  state.profile.stamps.sort(function (a, b) { return a - b; });
  saveProfile();
  const el = document.querySelector('.stamp[data-n="' + n + '"]');
  const done = state.profile.stamps.indexOf(n) >= 0;
  if (el) {
    el.classList.toggle('done', done);
    el.setAttribute('aria-pressed', done ? 'true' : 'false');
    const num = el.querySelector('.stamp-num');
    if (num) num.textContent = done ? '✓' : String(n);
  }
  updateCardProgressDom();
}

/* ============================================================
   17. 폼 제출 처리
============================================================ */

async function handlePostSubmit(form) {
  const fd = new FormData(form);
  const data = {
    title: str(fd.get('title')),
    host: str(fd.get('host')),
    category: str(fd.get('category')),
    deadline: str(fd.get('deadline')),
    team_target: toInt(fd.get('team_target')),
    team_current: toInt(fd.get('team_current')),
    roles: fd.getAll('roles').map(String),
    level: str(fd.get('level')),
    /* v2.0 — 올린 사람은 계정에서 자동 (이름 · {YY}학번). 다른 이름으로 바꿔 쓸 수 없어요 */
    leader_name: (state.memberObj && state.memberObj.name) || state.profile.name || '',
    leader_year: formatYearTag((state.memberObj && state.memberObj.student_id) || state.profile.student_id) || '',
    description: str(fd.get('description')),
    contact_info: str(fd.get('contact_info')),
    show_phone: !!fd.get('show_phone'),
  };
  const err = validatePost(data);
  if (err) { showFormError(form, err); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '등록 중…');
  try {
    await state.store.createPost(data);
    applyShowPhone(data.show_phone);
    closeSheet();
    await loadAll();
    state.recruit.sub = 'board';
    state.recruit.category = '전체';
    state.recruit.onlyOpen = false;
    state.recruit.q = '';
    state.recruit.sort = 'deadline';
    switchTab('recruit');
    toast('모집글이 등록됐어요!', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

function validatePost(d) {
  if (CATEGORIES.indexOf(d.category) < 0) return '카테고리를 선택해 주세요.';
  if (d.title.length < 2) return '제목을 2자 이상 적어 주세요.';
  if (d.host.length < 1) return '주최 · 대회명을 적어 주세요.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.deadline)) return '마감일을 선택해 주세요.';
  if (daysUntil(d.deadline) < 0) return '마감일은 오늘 이후로 정해 주세요.';
  if (!(d.team_target >= 2 && d.team_target <= 20)) return '모집 정원은 2~20명으로 정해 주세요.';
  if (!(d.team_current >= 1 && d.team_current <= d.team_target)) return '현재 인원은 1명 이상, 모집 정원 이하로 정해 주세요.';
  if (!d.roles.length) return '모집 역할을 1개 이상 선택해 주세요.';
  if (LEVELS.indexOf(d.level) < 0) return '난이도를 선택해 주세요.';
  if (d.leader_name.length < 1) return '로그인 후 모집글을 올려 주세요. (모집자 이름은 계정 이름으로 표시돼요)';
  if (d.description.length < 10) return '상세 설명을 10자 이상 적어 주세요.';
  if (d.contact_info.length < 2) return '오픈채팅 링크나 연락처를 적어 주세요.';
  return '';
}

async function handleApplySubmit(form) {
  const postId = form.dataset.postId || '';
  const fd = new FormData(form);
  const data = {
    post_id: postId,
    role: str(fd.get('role')),
    name: str(fd.get('name')),
    student_id: str(fd.get('student_id')),
    intro: str(fd.get('intro')),
    contact_info: str(fd.get('contact')),
    notify: !!fd.get('notify'),
    show_phone: !!fd.get('show_phone'),
  };
  if (!data.role) { showFormError(form, '지원 분야를 선택해 주세요.'); return; }
  if (data.name.length < 1) { showFormError(form, '이름을 적어 주세요.'); return; }
  if (data.intro.length < 2) { showFormError(form, '한 줄 소개를 적어 주세요.'); return; }
  /* v2.3.7 — 연락처는 선택 입력 (앱 안 1:1 채팅으로 바로 연락할 수 있어요) */
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '보내는 중…');
  try {
    await state.store.applyToPost(data);
    applyShowPhone(data.show_phone);
    closeSheet();
    await loadAll();
    render();
    toast('지원서를 보냈어요! 모집자에게 알림이 전달돼요.', 'success');
    /* v2.3.7 — 지원 직후 완료 안내 시트에 "💬 작성자에게 1:1 채팅 보내기" 버튼 (작성자 미연결 예시 글이면 안내만) */
    const appliedPost = findPost(postId);
    const appliedOwner = postOwnerId(appliedPost);
    const canChat = !!(appliedPost && appliedOwner && appliedOwner !== (state.memberObj && state.memberObj.id));
    openApplyDoneSheet(appliedPost, canChat);
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

async function handleProfileSubmit(form) {
  const fd = new FormData(form);
  const p = state.profile;
  /* v2.0.4 — 이름 · 학번 · 전화번호 · HOUSE 는 명부 연동 고정 값이라 여기서 수정하지 않아요. */
  p.major = str(fd.get('major')).slice(0, 24);
  p.interests = fd.getAll('interests').map(String).filter(function (x) { return ROLES.indexOf(x) >= 0; });
  p.show_phone = !!fd.get('show_phone');
  p.cohort = FIXED_COHORT;
  saveProfile();
  if (state.member && state.memberObj) {
    try {
      const m = await state.store.updateMemberProfile({ dept: state.memberObj.dept || '', show_phone: p.show_phone });
      if (m && m.id) {
        state.memberObj = m;
        p.house = m.house || '';
        p.show_phone = !!m.show_phone;
        if (m.name) p.name = m.name;
        if (m.student_id) p.student_id = m.student_id;
        saveProfile();
      }
      /* v2.3.6 — 디스코드 닉네임도 함께 저장 (바뀐 경우에만 RPC) */
      const newNick = str(fd.get('discord_username')).slice(0, 40);
      const oldNick = String((state.memberObj && state.memberObj.discord_username) || '').trim();
      if (newNick !== oldNick) {
        const res = await state.store.setMyDiscordUsername(newNick);
        const saved = String((res && res.discord_username) || '');
        if (state.memberObj) state.memberObj.discord_username = saved;
        loadStudyBoard();
      }
    } catch (e) {
      toast('계정 정보를 저장하지 못했어요: ' + friendlyDiscordError(e), 'error');
    }
  }
  closeSheet();
  render();
  toast('프로필 · 학회원증 정보를 저장했어요.', 'success');
}

function applyShowPhone(show) {
  state.profile.show_phone = !!show;
  if (state.memberObj) state.memberObj.show_phone = !!show;
  saveProfile();
}

async function handleInquirySubmit(form) {
  const fd = new FormData(form);
  const anonymous = !!fd.get('anonymous');
  const data = {
    dept: str(fd.get('dept')),
    category: str(fd.get('category')),
    title: str(fd.get('title')),
    body: str(fd.get('body')),
    anonymous: anonymous,
    contact: anonymous ? '' : str(fd.get('contact')),
    sender_name: anonymous ? '' : (state.profile.name || ''),
  };
  if (DEPT_NAMES.indexOf(data.dept) < 0) { showFormError(form, '받는 부서를 선택해 주세요.'); return; }
  if (INQUIRY_CATS.indexOf(data.category) < 0) { showFormError(form, '분류를 선택해 주세요.'); return; }
  if (data.title.length < 2) { showFormError(form, '제목을 2자 이상 적어 주세요.'); return; }
  if (data.body.length < 5) { showFormError(form, '내용을 5자 이상 적어 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '보내는 중…');
  try {
    await state.store.createInquiry(data);
    await loadMyStuff();
    render();
    toast('문의가 접수됐어요. 해당 부서가 확인할게요.', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

async function handleAnonSubmit(form) {
  const fd = new FormData(form);
  const data = { category: str(fd.get('category')), title: str(fd.get('title')), body: str(fd.get('body')), is_anonymous: !!fd.get('is_anonymous') };
  if (ANON_CATS.indexOf(data.category) < 0) { showFormError(form, '분류를 선택해 주세요.'); return; }
  if (data.title.length < 2) { showFormError(form, '제목을 2자 이상 적어 주세요.'); return; }
  if (data.body.length < 5) { showFormError(form, '내용을 5자 이상 적어 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '올리는 중…');
  try {
    await state.store.createAnonPost(data);
    closeSheet();
    await loadAnon();
    state.comm.seg = 'anon';
    state.comm.anonCat = '전체';
    state.comm.anonQ = '';
    render();
    toast('익명 글이 등록됐어요.', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

async function handleAnonCommentSubmit(form) {
  const postId = form.dataset.postId || '';
  const fd = new FormData(form);
  const body = str(fd.get('body'));
  if (body.length < 1) { showFormError(form, '댓글 내용을 적어 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '등록 중…');
  try {
    await state.store.createAnonComment(postId, body.slice(0, 500), !!fd.get('is_anonymous'));
    await loadAnon();
    let comments = [];
    try { comments = await state.store.listAnonComments(postId); } catch (e) { comments = []; }
    state.anonComments = { postId: postId, list: comments || [] };
    const post = findAnonPost(postId);
    if (post) renderAnonSheet(post);
    else closeSheet();
    toast('댓글을 등록했어요.', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

/* ============================================================
   18. 액션 처리
============================================================ */

async function handleAction(action, el) {
  const id = el.dataset.id || '';

  if (action === 'close-sheet') { state.pending = null; closeSheet(); return; }

  /* 탭 이동 */
  if (action === 'go-tab') {
    switchTab(el.dataset.tab, { seg: el.dataset.seg || '', sub: el.dataset.sub || '' });
    return;
  }
  if (action === 'tab') { switchTab(el.dataset.tab); return; }

  /* 서브뷰 — 히드라 소개 */
  if (action === 'open-intro') { openIntro(el.dataset.target || ''); return; }
  if (action === 'open-sport') { openSport('스꺼러'); return; }
  if (action === 'board-seg') { state.comm.boardSeg = el.dataset.seg === 'event' ? 'event' : 'anon'; render(); return; }
  if (action === 'open-club') {
    if ((el.dataset.club || '') === '이벤트') {
      state.subview = '';
      state.comm.boardSeg = 'event';
      state.tab = 'anon';
      try { location.hash = '#anon'; } catch (e) { /* ignore */ }
      render();
      return;
    }
    openSport(el.dataset.club || '스꺼러');
    return;
  }
  if (action === 'club-seg') {
    const k = CLUBS[el.dataset.seg] ? el.dataset.seg : '스꺼러';
    state.club.seg = k;
    state.sport.sport = '전체';
    render();
    if (k === '줌공') loadStudyBoard();
    return;
  }
  if (action === 'sport-filter') { state.sport.sport = el.dataset.sport || '전체'; render(); return; }
  if (action === 'zoom-checkin') { requireMember('공부방 참여 표시는 로그인 후 가능해요.', { type: 'zoom-checkin' }); return; }
  if (action === 'discord-join') { await discordJoinFlow(); return; }
  if (action === 'meal-chat') { await mealChatFlow(el.dataset.caf || '', el.dataset.slot || '', el.dataset.date || ''); return; }
  if (action === 'cafe-date') {
    const d = String(el.dataset.date || '');
    if (/^\d{4}-\d{2}-\d{2}$/.test(d) && d >= kstTodayStr() && d <= cafeAddDays(kstTodayStr(), 6)) {
      state.caf.selectedDate = d;
      patchCampusDom();
      requestAnimationFrame(cafeScrollSelectedChip);
    }
    return;
  }
  if (action === 'cafe-empty-pick') {
    const selD = cafeSelectedDate();
    const kind = el.dataset.kind === 'slot' ? 'slot' : 'caf';
    const val = String(el.dataset.value || '');
    const daysNow = cafeWeekDays();
    const dayNow = daysNow.filter(function (x) { return x.date === selD; })[0] || daysNow[0];
    const cur = cafeEmptyPickState(dayNow, daysNow);
    state.caf.emptyPick = { date: selD, caf: kind === 'caf' ? val : cur.caf, slot: kind === 'slot' ? val : cur.slot };
    patchCampusDom();
    return;
  }
  if (action === 'study-period') {
    const p = el.dataset.period === 'week' || el.dataset.period === 'semester' ? el.dataset.period : 'month';
    if (state.study.period !== p) {
      state.study.period = p;
      state.study.data = null;
      state.study.error = false;
      state.study.loading = true;
      patchStudyKingDom();
      loadStudyBoard();
    }
    return;
  }
  if (action === 'study-link') { requireMember('디스코드 닉네임 연결은 로그인 후 가능해요.', { type: 'study-link' }); return; }
  if (action === 'close-intro' || action === 'close-subview') {
    state.subview = null;
    try { history.replaceState(null, '', '#' + state.tab); } catch (e) { /* ignore */ }
    render();
    window.scrollTo(0, 0);
    return;
  }
  /* 소모임 (스꺼러 · 독서클럽 · 줌공 · 번개) */
  if (action === 'join-meetup') { requireMember('참가 신청은 로그인 후 가능해요.', { type: 'meetup-join', meetupId: id }); return; }
  if (action === 'open-meetup-form') { requireMember('번개를 열려면 로그인 후 가능해요.', { type: 'meetup-form' }); return; }
  if (action === 'open-stamp-add') { requireMember('스탬프 적립은 로그인 후 가능해요.', { type: 'stamp-add' }); return; }

  /* 홈 배너 캐러셀 · 개강총회 안내글 바로가기 (v2.0) */
  if (action === 'hero-dot') { heroPauseUntil = Date.now() + 9000; heroGoTo(toInt(el.dataset.idx)); return; }
  if (action === 'open-gaechong') { heroPauseUntil = Date.now() + 9000; openGaechongGuide(); return; }

  /* 지원 알림 (v2.0) */
  if (action === 'open-notifications') { openNotificationsSheet(); return; }
  /* v2.3.3 — 채팅 알림 '채팅 열기': 해당 채팅방으로 이동 + 알림 읽음 처리 */
  if (action === 'open-chat-notif') {
    const nt = findNotifById(id);
    await openChatFromNotification(nt);
    return;
  }
  /* v2.3.3 — 에리카 라운지: 대회·대외활동 자동 피드 */
  if (action === 'open-opportunities') { switchTab('opportunities'); return; }
  /* v2.3.11 — ⏰ 과목·교수님별 시험·과제 알림판 */
  if (action === 'open-deadlines') { switchTab('deadlines'); return; }
  if (action === 'dl-filter') { state.dl.filter = el.dataset.filter || 'all'; render(); return; }
  if (action === 'dl-open-form') { dlOpenFormSheet(); return; }
  if (action === 'dl-vote') { await dlVote(id, el.dataset.vote || ''); return; }
  if (action === 'dl-sub') { dlSubscribeToggle(id); return; }
  if (action === 'dl-ics') { dlDownloadIcs(id); return; }
  if (action === 'dl-export-my') { dlDownloadMyIcs(); return; }
  if (action === 'dl-del') { await dlDeleteFlow(id); return; }
  if (action === 'dl-retry') { loadDeadlines(true).catch(function () {}); return; }
  /* v2.3.13 — 알림받기 · 내 제보 삭제 · 수강편람 과목 선택기 */
  if (action === 'dl-alert') { await dlAlertToggle(id); return; }
  if (action === 'dl-mine-del') { await dlMineDelete(id); return; }
  if (action === 'dl-pick-group') { const p = dlPickState(); p.group = el.dataset.group || '전체'; p.limit = 30; dlPickPatch(); return; }
  if (action === 'dl-pick-select') { dlPickSelect(toInt(el.dataset.i)); return; }
  if (action === 'dl-pick-more') { const p = dlPickState(); p.limit = (p.limit || 30) + 30; dlPickPatchList(); return; }
  if (action === 'dl-pick-reset') { const p = dlPickState(); p.sel = null; p.limit = 30; dlPickPatch(); return; }
  if (action === 'dl-pick-manual') { const p = dlPickState(); dlPickManualCapture(); p.sel = null; p.manual = true; dlPickPatch(); return; }
  if (action === 'dl-pick-ref') { const p = dlPickState(); p.searchTerm = '2026-1'; p.refNote = true; p.q = ''; p.group = '전체'; p.limit = 30; dlPickPatch(); return; }
  if (action === 'dl-pick-catalog') {
    const p = dlPickState(); dlPickManualCapture(); p.manual = false;
    const t = dlCatalogTerm(p.term);
    if (!t || !t.available) { p.searchTerm = null; } else { p.searchTerm = p.term; p.refNote = false; }
    dlPickPatch();
    if (!state.dl.courses) loadCourseCatalog().then(function () { dlPickPatch(); }).catch(function () { dlPickPatch(); });
    return;
  }
  /* v2.3.13 — 임원진 문의: 전체 문의 vs 개별 임원진 1:1 DM */
  if (action === 'open-exec-inquiry') { await openExecInquirySheet(); return; }
  if (action === 'exec-dm') { await openExecDm(el.dataset.id || ''); return; }
  if (action === 'opp-filter') {
    state.opp.filter = el.dataset.filter || 'all';
    state.opp.limit = 40;
    render();
    return;
  }
  if (action === 'opp-more') { state.opp.limit = (state.opp.limit || 40) + 40; patchCampusDom(); return; }
  if (action === 'opp-to-team') { openOppToTeam(id); return; }
  /* v2.3.5 — 🔖 저장(북마크) 토글: 낙관적 업데이트 → RPC 확정(실패 시 롤백 + 토스트) */
  if (action === 'opp-bookmark') { await toggleOppBookmark(id); return; }
  if (action === 'toggle-cafe') { state.caf.open = !state.caf.open; patchCampusDom(); loadMealCounts(); return; }
  if (action === 'retry-campus') {
    campusFeedPromise = null;
    state.opp.ready = false; state.caf.ready = false;
    patchCampusDom();
    loadCampusFeed(true);
    return;
  }
  if (action === 'mark-all-read') {
    try {
      await state.store.markNotificationsRead(null);
      await loadMyStuff();
      const root = document.getElementById('sheet-root');
      if (root && root.classList.contains('open')) reopenNotifSheet(); else render();
      toast('알림을 모두 읽음 처리했어요.');
    } catch (err) { toast('읽음 처리하지 못했어요: ' + friendlyError(err), 'error'); }
    return;
  }
  if (action === 'mark-notif-read') {
    try {
      await state.store.markNotificationsRead(id);
      await loadMyStuff();
      const root = document.getElementById('sheet-root');
      if (root && root.classList.contains('open')) reopenNotifSheet(); else render();
    } catch (err) { toast('읽음 처리하지 못했어요: ' + friendlyError(err), 'error'); }
    return;
  }
  if (action === 'copy-notif-text') { await copyTextValue(el.dataset.text || '', '연락처를 복사했어요.'); return; }
  if (action === 'copy-applicant-contact') { await copyTextValue(el.dataset.value || '', '지원자 연락처를 복사했어요.'); return; }

  /* 이벤트 게시판 (v2.0 — 로그인한 학회원 누구나 글 작성 · 연락하기) */
  if (action === 'event-post-tag') { state.eventBoard.tag = el.dataset.tag || '전체'; render(); return; }
  if (action === 'open-event-post-form') { requireMember('이벤트 글을 쓰려면 로그인이 필요해요.', { type: 'event-post-form' }); return; }
  if (action === 'event-contact') { requireMember('연락처를 보려면 로그인이 필요해요.', { type: 'event-contact', postId: id }); return; }
  if (action === 'copy-event-contact') {
    const value = el.dataset.value || '';
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(value);
        toast('연락처를 복사했어요.', 'success');
      } else {
        const ta = document.createElement('textarea');
        ta.value = value;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        toast('연락처를 복사했어요.', 'success');
      }
    } catch (e) {
      toast('복사하지 못했어요. 연락처를 길게 눌러 직접 복사해 주세요: ' + value, 'error');
    }
    return;
  }
  if (action === 'event-post-status') {
    const next = el.dataset.status === 'closed' ? 'closed' : 'open';
    try {
      await state.store.updateEventBoardPostStatus(id, next);
      await loadAll();
      render();
      toast(next === 'closed' ? '글을 마감 처리했어요.' : '글을 다시 열었어요.', 'success');
    } catch (err) {
      toast('변경하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }
  if (action === 'event-post-delete') {
    if (!window.confirm('이 이벤트 글을 삭제할까요? 연락처도 함께 삭제돼요.')) return;
    try {
      await state.store.deleteEventBoardPost(id);
      await loadAll();
      render();
      toast('이벤트 글을 삭제했어요.');
    } catch (err) {
      toast('삭제하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }

  /* 테마 (라이트 / 다크 / 시스템) */
  if (action === 'set-theme') {
    applyTheme(el.dataset.theme || 'light', true);
    render();
    const btns = document.querySelectorAll('.theme-opt[data-theme]');
    for (let i = 0; i < btns.length; i++) {
      const on = btns[i].dataset.theme === state.theme;
      btns[i].classList.toggle('active', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    return;
  }

  /* 로그인 · 계정 */
  if (action === 'open-auth') {
    if (el.dataset.pending === 'anon' && el.dataset.post) state.pending = { type: 'anon', postId: el.dataset.post };
    else if (el.dataset.pending === 'detail' && el.dataset.post) state.pending = { type: 'detail', postId: el.dataset.post };
    else if (el.dataset.pending === 'inquiry') state.pending = { type: 'inquiry' };
    else state.pending = null;
    openAuthSheet({ reason: el.dataset.reason || '', mode: el.dataset.mode || 'login' });
    return;
  }
  if (action === 'open-account') { openAccountSheet(); return; }
  if (action === 'open-profile-edit') { closeSheet(); openProfileSheet(); return; }
  if (action === 'auth-tab') {
    state.authMode = (el.dataset.mode === 'claim' || el.dataset.mode === 'reset') ? el.dataset.mode : 'login';
    state.authNotice = '';
    renderAuthSheet();
    return;
  }
  if (action === 'demo-quick-login') { await demoQuickLogin(); return; }
  if (action === 'logout') { await logoutMember(); return; }
  if (action === 'open-notifs') { openNotifsSheet(); return; }

  /* 홈 — 학회원증 부드러운 아코디언 (스크롤 이동 없음) / 캘린더 */
  if (action === 'toggle-home-card') {
    state.homeCardOpen = !state.homeCardOpen;
    const drawer = document.getElementById('home-card-drawer');
    const toggleBtn = document.getElementById('home-card-toggle');
    const toggleLbl = document.getElementById('home-card-toggle-label');
    if (drawer) {
      drawer.classList.toggle('is-open', state.homeCardOpen);
      drawer.setAttribute('aria-hidden', state.homeCardOpen ? 'false' : 'true');
      if (toggleBtn) {
        toggleBtn.classList.toggle('is-open', state.homeCardOpen);
        toggleBtn.setAttribute('aria-expanded', state.homeCardOpen ? 'true' : 'false');
      }
      if (toggleLbl) toggleLbl.textContent = state.homeCardOpen ? '학회원증 · 스탬프 닫기' : '스탬프 · 학회원증 보기';
    } else {
      render();
    }
    return;
  }
  if (action === 'go-card') {
    state.homeCardOpen = true;
    switchTab('home');
    return;
  }
  if (action === 'go-stamp') {
    state.homeCardOpen = true;
    state.profile.flipped = true;
    switchTab('home');
    return;
  }
  if (action === 'cal-day') { state.cal.selected = el.dataset.date; render(); return; }
  if (action === 'cal-prev') { shiftCal(-1); return; }
  if (action === 'cal-next') { shiftCal(1); return; }
  if (action === 'cal-today') {
    calInit();
    const n = new Date();
    state.cal.ym = n.getFullYear() + '-' + pad2(n.getMonth() + 1);
    state.cal.selected = todayStr();
    render();
    return;
  }
  if (action === 'cal-jump') {
    const date = el.dataset.date || '';
    if (date) { state.cal.ym = date.slice(0, 7); state.cal.selected = date; render(); }
    return;
  }
  if (action === 'cal-month-jump') {
    const k = el.dataset.ym || '';
    if (k) {
      const evs = sortedEvents().filter(function (e) { return String(e.starts_on).slice(0, 7) === k; });
      const firstDay = evs.filter(function (e) { return e.date_precision !== 'month'; })[0] || evs[0];
      state.cal.ym = k;
      state.cal.selected = firstDay ? String(firstDay.starts_on).slice(0, 10) : (k + '-01');
      render();
      window.scrollTo(0, 0);
    }
    return;
  }

  /* 조원 찾기 */
  if (action === 'open-post-form') { requireMember('모집글을 쓰려면 로그인이 필요해요.', { type: 'post-form' }); return; }
  if (action === 'open-detail') { openDetailSheet(id); return; }
  if (action === 'apply-post') { requireMember('지원하려면 로그인이 필요해요.', { type: 'apply', postId: id }); return; }
  if (action === 'recruit-sub') { state.recruit.sub = el.dataset.sub; render(); return; }
  if (action === 'chip-cat') { state.recruit.category = el.dataset.cat; render(); return; }
  if (action === 'open-manage') { requireMember('지원자 관리는 로그인이 필요해요.', { type: 'manage', postId: id }); return; }
  if (action === 'app-status') { await setAppStatus(id, el.dataset.status); return; }
  if (action === 'toggle-post-closed') { await togglePostClosed(id); return; }
  if (action === 'delete-post') { await deletePostFlow(id); return; }
  if (action === 'cancel-application') { await cancelApplicationFlow(id); return; }

  /* 히드라 행사판 */
  if (action === 'ev-seg') { state.events.seg = el.dataset.seg; render(); return; }
  if (action === 'event-cat') { state.events.cat = el.dataset.cat || '전체'; render(); return; }
  if (action === 'toggle-rsvp') { requireMember('참여 관심 표시는 로그인 후 가능해요.', { type: 'rsvp', eventId: id }); return; }
  if (action === 'notice-cat') { state.events.noticeCat = el.dataset.cat; render(); return; }
  if (action === 'open-notice') { openNoticeSheet(id); return; }

  /* 소통 — 임원진 연락 */
  if (action === 'comm-seg') { state.comm.seg = el.dataset.seg; render(); return; }
  if (action === 'pick-dept') { pickDept(el.dataset.dept || ''); return; }

  /* v2.3.0 — 1:1 채팅 */
  if (action === 'open-chat-list') { await openChatListSheet(); return; }
  if (action === 'open-chat-room') { await openChatRoom(id); return; }
  if (action === 'chat-post') { await chatWithPost(id); return; }
  if (action === 'chat-event-post') { await chatWithEventPost(id); return; }
  /* v2.3.13 — 임원진 문의 진입: 전체 문의 vs 개별 임원진 1:1 선택 시트 */
  if (action === 'open-exec-chat') { await openExecInquirySheet(); return; }
  if (action === 'exec-all') { await openExecChat(); return; }
  /* v2.3.1 — 풀페이지 채팅함 필터/뒤로가기 · 정시 예약 오픈 참가하기 */
  if (action === 'chat-back') { leaveChatRoom(); return; }
  if (action === 'chat-filter') { state.chat.filter = el.dataset.filter || 'all'; render(); return; }
  /* v2.3.2 — + 새 채팅 · 참여자 목록 · 그룹 초대/나가기 */
  if (action === 'chat-new') { await openChatPicker('new'); return; }
  if (action === 'chat-room-info') { await openChatRoomInfo(); return; }
  if (action === 'chat-invite') { await openChatInvite(); return; }
  if (action === 'chat-leave') { await chatLeaveRoomFlow(); return; }
  if (action === 'chat-picker-submit') { await chatPickerSubmit(); return; }
  /* v2.3.9 — 조원 찾기 채팅방 '팀원 확정' 토글 (작성자만) */
  if (action === 'team-confirm') { await toggleTeamConfirm(id, el.dataset.confirm === '1'); return; }
  if (action === 'event-join') { await handleEventJoin(id); return; }
  /* v2.3.1 — 데모 샌드박스 역할 전환 (DEMO_SANDBOX 일 때만 동작) */
  if (action === 'demo-role') { await demoSwitchRole(el.dataset.role || 'guest'); return; }

  /* 소통 — 익명 게시판 */
  if (action === 'anon-cat') { state.comm.anonCat = el.dataset.cat; render(); return; }
  if (action === 'open-anon') { openAnonSheet(id); return; }
  if (action === 'open-anon-form') { requireMember('익명 글쓰기는 회원 모드에서 가능해요.', { type: 'anon-form' }); return; }
  if (action === 'toggle-anon-like') { await toggleAnonLike(id); return; }
  if (action === 'hide-anon') { hideAnon(id); return; }
  if (action === 'anon-note') { await anonNoteToPost(id, el.dataset.comment || ''); return; }

  /* 프로필 */
  if (action === 'flip-card') { toggleFlip(); return; }
  if (action === 'toggle-stamp') { toast('스탬프는 임원진만 적립·수정할 수 있어요.', 'info'); return; }
  if (action === 'edit-profile') { requireMember('프로필 수정은 로그인 후 가능해요.', { type: 'edit-profile' }); return; }

  /* 백업 · 설치 */
  if (action === 'export-json') { exportJson(); return; }
  if (action === 'export-csv') { exportCsv(); return; }
  if (action === 'reset-demo') { await resetDemoFlow(); return; }
  if (action === 'install-pwa') { await promptInstall(); return; }
}

function shiftCal(delta) {
  calInit();
  const y = Number(state.cal.ym.slice(0, 4)), m = Number(state.cal.ym.slice(5, 7));
  const d = new Date(y, m - 1 + delta, 1);
  state.cal.ym = d.getFullYear() + '-' + pad2(d.getMonth() + 1);
  const n = new Date();
  const curYm = n.getFullYear() + '-' + pad2(n.getMonth() + 1);
  state.cal.selected = (state.cal.ym === curYm) ? todayStr() : (state.cal.ym + '-01');
  render();
}

function pickDept(dept) {
  if (DEPT_NAMES.indexOf(dept) < 0) return;
  state.contact.dept = dept;
  const cards = document.querySelectorAll('.dept-pick-card');
  for (let i = 0; i < cards.length; i++) {
    cards[i].classList.toggle('selected', cards[i].dataset.dept === dept);
  }
  const radios = document.querySelectorAll('form[data-form="inquiry"] input[name="dept"]');
  for (let i = 0; i < radios.length; i++) {
    radios[i].checked = (radios[i].value === dept);
  }
  if (state.member) {
    setTimeout(function () { scrollToId('inquiry-section'); }, 40);
  }
}

async function toggleRsvp(eventId) {
  try {
    const res = await state.store.toggleRsvp(eventId);
    await refreshRsvps();
    render();
    toast(res && res.interested ? '참여 관심을 표시했어요.' : '참여 관심을 취소했어요.', res && res.interested ? 'success' : undefined);
  } catch (err) {
    toast('표시하지 못했어요: ' + friendlyError(err), 'error');
  }
}

async function toggleAnonLike(postId) {
  try {
    const res = await state.store.toggleAnonLike(postId);
    await loadAnon();
    render();
    const post = findAnonPost(postId);
    if (state.anonComments && state.anonComments.postId === postId && post) {
      renderAnonSheet(post);
    }
    toast(res && res.liked ? '공감을 눌렀어요.' : '공감을 취소했어요.');
  } catch (err) {
    toast('공감을 누르지 못했어요: ' + friendlyError(err), 'error');
  }
}

function hideAnon(postId) {
  if (!postId) return;
  if (!window.confirm('이 글을 숨길까요? 이 기기에서만 보이지 않아요.')) return;
  if (state.hiddenAnon.indexOf(postId) < 0) state.hiddenAnon.push(postId);
  saveHiddenAnon();
  toast('이 글을 숨겼어요.');
  render();
}

async function setAppStatus(appId, status) {
  if (['pending', 'accepted', 'rejected'].indexOf(status) < 0) return;
  try {
    await state.store.setApplicationStatus(appId, status);
    if (state.manage) {
      try { state.manage.apps = await state.store.listApplications(state.manage.postId); } catch (e) { /* ignore */ }
      const list = document.getElementById('manage-list');
      if (list) list.innerHTML = manageListHtml(state.manage.apps);
    }
    await loadMyStuff();
    render();
    const msg = status === 'accepted' ? '수락했어요.' : (status === 'rejected' ? '거절했어요.' : '대기 상태로 되돌렸어요.');
    toast(msg, 'success');
  } catch (err) {
    toast('상태를 바꾸지 못했어요: ' + friendlyError(err), 'error');
  }
}

async function togglePostClosed(postId) {
  const post = findPost(postId);
  if (!post) return;
  const willClose = postStatus(post).key !== 'closed';
  try {
    await state.store.setPostClosed(postId, willClose);
    await loadAll();
    toast(willClose ? '모집을 마감했어요.' : '다시 모집을 시작했어요.', 'success');
    render();
    if (state.manage && state.manage.postId === postId) {
      const p = findPost(postId);
      const body = document.querySelector('#sheet-root .sheet-body');
      if (p && body) body.innerHTML = manageSheetHtml(p, state.manage.apps);
    }
  } catch (err) {
    toast('변경하지 못했어요: ' + friendlyError(err), 'error');
  }
}

async function deletePostFlow(postId) {
  if (!window.confirm('이 모집글을 삭제할까요? 지원서도 함께 삭제돼요.')) return;
  try {
    await state.store.deletePost(postId);
    state.manage = null;
    closeSheet();
    await loadAll();
    render();
    toast('모집글을 삭제했어요.');
  } catch (err) {
    toast('삭제하지 못했어요: ' + friendlyError(err), 'error');
  }
}

async function cancelApplicationFlow(appId) {
  if (!window.confirm('이 지원을 취소할까요?')) return;
  try {
    await state.store.cancelApplication(appId);
    await loadAll();
    render();
    toast('지원을 취소했어요.');
  } catch (err) {
    toast('취소하지 못했어요: ' + friendlyError(err), 'error');
  }
}

async function resetDemoFlow() {
  if (!window.confirm('데모 데이터를 처음 상태로 되돌릴까요? 내가 쓴 모집글·지원서·익명 글과 체험 계정·명부도 처음 시드로 돌아가요.')) return;
  try { await state.store.reset(); } catch (e) { /* ignore */ }
  state.member = false;
  state.memberObj = null;
  state.sessionToken = '';
  try { localStorage.removeItem(LS.session); } catch (e) { /* ignore */ }
  await loadAll();
  await loadAnon();
  render();
  toast('데모 데이터를 초기화했어요.');
}

/* ---------- 스꺼러 · 스탬프 처리 ---------- */

async function syncShowPhone(show) {
  applyShowPhone(show);
  if (state.member && state.memberObj) {
    try {
      const m = await state.store.updateMemberProfile({
        dept: state.profile.dept, house: state.profile.house, show_phone: show,
      });
      if (m && m.id) {
        state.memberObj = m;
        state.profile.show_phone = !!m.show_phone;
        saveProfile();
      }
    } catch (e) { /* ignore */ }
  }
}

async function joinMeetupFlow(meetupId) {
  const m = findMeetup(meetupId);
  if (!m) { toast('번개를 찾을 수 없어요.'); return; }
  if (state.mySportRsvps.indexOf(meetupId) >= 0) {
    if (!window.confirm('이 번개 참가를 취소할까요?')) return;
    try {
      await state.store.toggleSportRsvp(meetupId);
      await loadSport();
      render();
      toast('참가를 취소했어요.');
    } catch (err) {
      toast('취소하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }
  openJoinMeetupSheet(m);
}

async function handleMeetupJoinSubmit(form) {
  const meetupId = form.dataset.id || '';
  const fd = new FormData(form);
  const show = !!fd.get('show_phone');
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '신청 중…');
  try {
    await syncShowPhone(show);
    await state.store.toggleSportRsvp(meetupId);
    await loadSport();
    closeSheet();
    render();
    toast('참가 신청 완료! 운동장에서 만나요.', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

async function handleMeetupSubmit(form) {
  const fd = new FormData(form);
  const club = CLUBS[form.dataset.club] ? form.dataset.club : '스꺼러';
  const data = {
    club: club, sport: str(fd.get('sport')), title: str(fd.get('title')),
    meet_date: str(fd.get('meet_date')), meet_time: str(fd.get('meet_time')),
    place: str(fd.get('place')), capacity: toInt(fd.get('capacity')), description: str(fd.get('description')),
    zoom_link: str(fd.get('zoom_link')).slice(0, 300),
  };
  if (clubCfg(club).sports.indexOf(data.sport) < 0) { showFormError(form, '분류를 선택해 주세요.'); return; }
  if (data.title.length < 2) { showFormError(form, '제목을 2자 이상 적어 주세요.'); return; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.meet_date)) { showFormError(form, '날짜를 선택해 주세요.'); return; }
  if (!data.meet_time) { showFormError(form, '시간을 입력해 주세요.'); return; }
  if (data.place.length < 1) { showFormError(form, '장소를 적어 주세요.'); return; }
  if (!(data.capacity >= 2 && data.capacity <= 20)) { showFormError(form, '정원은 2~20명으로 정해 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '여는 중…');
  try {
    await state.store.createSportMeetup(data);
    closeSheet();
    await loadSport();
    state.club.seg = club;
    state.sport.sport = '전체';
    render();
    toast(club + ' 모임을 열었어요!', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

async function handleStampCodeSubmit(form) {
  if (!state.member) { requireMember('스탬프 적립은 로그인 후 가능해요.', { type: 'stamp-add' }); return; }
  const code = str(new FormData(form).get('code'));
  if (code.replace(/\D/g, '').length < 4) { showFormError(form, '4자리 행사 코드를 입력해 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '확인 중…');
  try {
    const res = await state.store.verifyStampCode(code);
    if (!res || !res.ok) throw new Error('invalid_stamp_code');
    const next = nextStampNumber();
    if (!next) { setBusy(btn, false); showFormError(form, '스탬프가 이미 10개로 가득 찼어요.'); return; }
    state.profile.stamps.push(next);
    state.profile.stamps.sort(function (a, b) { return a - b; });
    saveProfile();
    closeSheet();
    render();
    toast(next + '번 스탬프 적립 완료! (' + (res.label || '행사 코드') + ')', 'success');
  } catch (e) {
    setBusy(btn, false);
    const low = String(e && e.message ? e.message : '').toLowerCase();
    if (low.indexOf('invalid_stamp_code') >= 0) showFormError(form, '행사 코드가 올바르지 않거나 만료됐어요.');
    else showFormError(form, friendlyError(e));
  }
}

function handleStampPhotoSubmit(form) {
  if (!state.member) { requireMember('스탬프 적립은 로그인 후 가능해요.', { type: 'stamp-add' }); return; }
  const fd = new FormData(form);
  const note = str(fd.get('note'));
  const input = document.getElementById('stamp-photo-input');
  const file = input && input.files && input.files[0];
  if (!file) { showFormError(form, '스티커 사진을 선택해 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '올리는 중…');
  readImageThumb(file, 360, function (thumb) {
    Promise.resolve()
      .then(function () { return state.store.requestStampReview(note, thumb); })
      .then(function () { return loadStampRequests(); })
      .then(function () {
        setBusy(btn, false);
        closeSheet();
        render();
        toast('사진 인증을 보냈어요. 임원진 확인 후 확정돼요.', 'success');
      })
      .catch(function (e) {
        setBusy(btn, false);
        showFormError(form, friendlyError(e));
      });
  });
}

async function handleZoomCheckin() {
  const btn = null;
  try {
    const on = await state.store.toggleZoomCheckin();
    state.zoomMine = !!on;
    state.zoomCount = Number(await state.store.listZoomCheckinCount()) || 0;
    render();
    toast(on ? '지금 공부방 참여중으로 표시했어요!' : '참여 표시를 해제했어요.');
  } catch (e) {
    toast('참여 표시를 바꾸지 못했어요: ' + friendlyError(e), 'error');
  }
}

/* ---------- 내보내기 ---------- */

function csvCell(v) {
  const s = String(v == null ? '' : v).replace(/"/g, '""');
  return '"' + s + '"';
}

function downloadFile(name, content, type) {
  try {
    const blob = new Blob([content], { type: type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      if (a.parentNode) a.parentNode.removeChild(a);
      URL.revokeObjectURL(url);
    }, 400);
  } catch (e) {
    toast('파일을 만들지 못했어요.', 'error');
  }
}

function exportJson() {
  const data = {
    app: 'HIDRA Hub',
    version: APP_VERSION,
    exported_at: new Date().toISOString(),
    posts: state.data.posts,
    notices: state.data.notices,
    events: state.data.events,
    event_tasks: state.data.tasks,
    studies: state.data.studies,
    anon_posts: state.data.anonPosts,
    my_posts_count: state.myPosts.length,
    my_applications: state.myApplications,
    my_inquiries: state.myInquiries,
  };
  downloadFile('hidra-hub-backup-' + todayStamp() + '.json', JSON.stringify(data, null, 2), 'application/json;charset=utf-8');
  toast('JSON 백업을 내려받았어요.', 'success');
}

function exportCsv() {
  const cols = ['id', 'title', 'host', 'category', 'deadline', 'status', 'team', 'roles', 'level', 'leader', 'sample', 'created_at'];
  const rows = state.data.posts.map(function (p) {
    const st = postStatus(p);
    return {
      id: p.id, title: p.title, host: p.host, category: p.category, deadline: p.deadline,
      status: st.label,
      team: (Number(p.team_current) || 0) + '/' + (Number(p.team_target) || 0),
      roles: (p.roles || []).join(' / '),
      level: p.level,
      leader: ((p.leader_name || '') + ' ' + (p.leader_year || '')).trim(),
      sample: p.is_sample ? '예시' : '',
      created_at: p.created_at || '',
    };
  });
  const lines = [cols.join(',')];
  rows.forEach(function (r) {
    lines.push(cols.map(function (c) { return csvCell(r[c]); }).join(','));
  });
  downloadFile('hidra-hub-posts-' + todayStamp() + '.csv', '\uFEFF' + lines.join('\r\n'), 'text/csv;charset=utf-8');
  toast('모집글 CSV를 내려받았어요.', 'success');
}

async function promptInstall() {
  if (!deferredInstall) return;
  try {
    deferredInstall.prompt();
    const choice = await deferredInstall.userChoice;
    if (choice && choice.outcome === 'accepted') toast('앱이 설치됐어요!', 'success');
    deferredInstall = null;
    render();
  } catch (e) { /* ignore */ }
}

/* ============================================================
   19. 데이터 로드 · 초기화
============================================================ */

function loadTheme() {
  let m = 'light';
  try {
    const saved = localStorage.getItem('hidra_theme');
    if (saved === 'light' || saved === 'dark' || saved === 'system') m = saved;
  } catch (e) { /* ignore */ }
  applyTheme(m, false);
}

function applyTheme(mode, save) {
  const m = (mode === 'dark' || mode === 'system') ? mode : 'light';
  state.theme = m;
  if (save) {
    try { localStorage.setItem('hidra_theme', m); } catch (e) { /* ignore */ }
  }
  const sysDark = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const dark = m === 'dark' || (m === 'system' && sysDark);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  const mt = document.getElementById('meta-theme-color');
  if (mt) mt.setAttribute('content', dark ? '#0A101E' : '#EBF1FA');
}

function themePickerHtml() {
  const cur = state.theme || 'light';
  const opts = [
    { id: 'light', label: '라이트' },
    { id: 'dark', label: '다크' },
    { id: 'system', label: '시스템' },
  ];
  return '<div class="theme-seg" role="group" aria-label="화면 테마 선택">' +
    opts.map(function (o) {
      const on = cur === o.id;
      return '<button type="button" class="theme-opt' + (on ? ' active' : '') + '" data-action="set-theme" data-theme="' + o.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(o.label) + '</button>';
    }).join('') +
  '</div>';
}

function loadProfile() {
  try {
    const raw = localStorage.getItem(LS.profile);
    if (!raw) return;
    const c = JSON.parse(raw);
    const p = state.profile;
    if (typeof c.name === 'string') p.name = c.name.slice(0, 12);
    if (typeof c.student_id === 'string') p.student_id = c.student_id.slice(0, 16);
    if (typeof c.major === 'string') p.major = c.major.slice(0, 24);
    if (typeof c.cohort === 'string') p.cohort = c.cohort.slice(0, 16);
    if (typeof c.dept === 'string') p.dept = c.dept;
    if (typeof c.house === 'string') p.house = HOUSES.indexOf(c.house) >= 0 ? c.house : '';
    p.cohort = FIXED_COHORT;
    if (Array.isArray(c.interests)) p.interests = c.interests.filter(function (x) { return ROLES.indexOf(x) >= 0; });
    if (Array.isArray(c.stamps)) {
      p.stamps = c.stamps.filter(function (n) { return Number.isInteger(n) && n >= 1 && n <= 10; })
        .filter(function (n, i, arr) { return arr.indexOf(n) === i; })
        .sort(function (a, b) { return a - b; });
    }
  } catch (e) { /* ignore */ }
}

function saveProfile() {
  try {
    localStorage.setItem(LS.profile, JSON.stringify({
      name: state.profile.name,
      student_id: state.profile.student_id,
      major: state.profile.major,
      cohort: FIXED_COHORT,
      dept: state.profile.dept,
      house: state.profile.house,
      interests: state.profile.interests,
      stamps: state.profile.stamps,
    }));
  } catch (e) { /* ignore */ }
}

function loadHiddenAnon() {
  try {
    const raw = localStorage.getItem(LS.hiddenAnon);
    const arr = raw ? JSON.parse(raw) : [];
    state.hiddenAnon = Array.isArray(arr) ? arr.filter(function (x) { return typeof x === 'string'; }) : [];
  } catch (e) {
    state.hiddenAnon = [];
  }
}
function saveHiddenAnon() {
  try { localStorage.setItem(LS.hiddenAnon, JSON.stringify(state.hiddenAnon)); } catch (e) { /* ignore */ }
}

function getDeviceKey() {
  try {
    let k = localStorage.getItem(LS.deviceKey);
    if (!k) { k = uid(); localStorage.setItem(LS.deviceKey, k); }
    return k;
  } catch (e) {
    return uid();
  }
}

async function loadTasks() {
  try { state.data.tasks = (await state.store.listEventTasks()) || []; } catch (e) { /* ignore */ }
}

async function refreshRsvps() {
  try {
    const results = await Promise.all([
      state.store.listMyRsvps(),
      state.store.listRsvpCounts(),
    ]);
    state.myRsvps = state.member ? (results[0] || []) : [];
    const map = {};
    (results[1] || []).forEach(function (r) { map[r.event_id] = Number(r.cnt) || 0; });
    state.rsvpCounts = map;
  } catch (e) { /* ignore */ }
}

async function loadAnon() {
  try {
    state.data.anonPosts = (await state.store.listAnonPosts()) || [];
    state.myAnonLikes = state.member ? ((await state.store.listMyAnonLikes()) || []) : [];
  } catch (err) {
    console.error(err);
  }
}

async function loadMyStuff() {
  try {
    const results = await Promise.all([
      state.store.listMyPosts(),
      state.store.listMyApplications(),
      state.store.listMyInquiries(),
      state.store.listMyRsvps(),
      state.store.listMyAnonLikes(),
      state.store.listMySportRsvps(),
      state.store.listStampRequests(),
      state.store.listMyNotifications(),
      state.store.listMyChatRooms(),
      state.store.getUnreadChatCount(),
    ]);
    state.myPosts = results[0] || [];
    state.myApplications = results[1] || [];
    state.myInquiries = results[2] || [];
    state.myRsvps = results[3] || [];
    state.myAnonLikes = results[4] || [];
    state.mySportRsvps = results[5] || [];
    state.stampRequests = results[6] || [];
    const nt = results[7] || {};
    state.notifications = { items: nt.items || [], unread: Number(nt.unread_count) || 0 };
    state.chat = { rooms: results[8] || [], unread: Number(results[9]) || 0 };
  } catch (err) {
    state.myPosts = [];
    state.myApplications = [];
    state.myInquiries = [];
    state.myRsvps = [];
    state.myAnonLikes = [];
    state.mySportRsvps = [];
    state.stampRequests = [];
    state.notifications = { items: [], unread: 0 };
    state.chat = { rooms: [], unread: 0 };
    console.error(err);
  }
}

async function loadSport() {
  try {
    const results = await Promise.all([
      state.store.listSportMeetups(),
      state.store.listSportNotes(),
      state.store.listSportRsvpCounts(),
      state.member ? state.store.listMySportRsvps() : Promise.resolve([]),
      state.store.listZoomCheckinCount(),
      state.member ? state.store.getMyZoomCheckin() : Promise.resolve(false),
    ]);
    state.data.sportMeetups = results[0] || [];
    state.data.sportNotes = results[1] || [];
    const map = {};
    (results[2] || []).forEach(function (r) { map[r.meetup_id] = Number(r.cnt) || 0; });
    state.sportRsvpCounts = map;
    state.mySportRsvps = results[3] || [];
    state.zoomCount = Number(results[4]) || 0;
    state.zoomMine = !!results[5];
  } catch (e) {
    console.error(e);
  }
}

async function loadStampRequests() {
  try { state.stampRequests = (await state.store.listStampRequests()) || []; } catch (e) { /* ignore */ }
}

async function loadAll() {
  const results = await Promise.all([
    state.store.listPosts(),
    state.store.listNotices(),
    state.store.listEvents(),
    state.store.listStudies(),
    state.store.listEventTasks(),
    state.store.listRsvpCounts(),
    state.store.listAnonPosts(),
    state.store.listSportMeetups(),
    state.store.listSportNotes(),
    state.store.listSportRsvpCounts(),
    state.store.listZoomCheckinCount(),
    state.store.listEventBoardPosts('전체'),
    typeof state.store.getServerTime === 'function' ? state.store.getServerTime().catch(function () { return null; }) : Promise.resolve(null),
  ]);
  state.data.posts = results[0] || [];
  state.data.notices = results[1] || [];
  state.data.events = results[2] || [];
  state.data.studies = results[3] || [];
  state.data.tasks = results[4] || [];
  state.data.anonPosts = results[6] || [];
  state.data.sportMeetups = results[7] || [];
  state.data.sportNotes = results[8] || [];
  /* v2.3.1 — 서버 시각 오프셋 (클라이언트 시계가 틀려도 정확한 카운트다운·오픈 판정) */
  applyServerTime(results[12]);
  const map = {};
  (results[5] || []).forEach(function (r) { map[r.event_id] = Number(r.cnt) || 0; });
  state.rsvpCounts = map;
  const smap = {};
  (results[9] || []).forEach(function (r) { smap[r.meetup_id] = Number(r.cnt) || 0; });
  state.sportRsvpCounts = smap;
  state.zoomCount = Number(results[10]) || 0;
  state.data.eventPosts = results[11] || [];
  /* v2.3.0 — 조원 찾기 글 작성자(member uuid) 매핑: 1:1 채팅 상대를 찾기 위해 (로그인 시에만) */
  state.postOwners = {};
  if (state.member && typeof state.store.listPostOwners === 'function') {
    try { state.postOwners = (await state.store.listPostOwners()) || {}; } catch (e) { state.postOwners = {}; }
  }
  /* v2.0 — Discord 공부방 라이브 카드: 마이그레이션 전(404 등)이어도 조용히 넘어감 */
  state.discordLive = null;
  if (state.store && typeof state.store.getDiscordStudyLive === 'function') {
    try {
      const live = await state.store.getDiscordStudyLive();
      state.discordLive = (live && typeof live === 'object') ? live : null;
    } catch (e) { state.discordLive = null; }
  }
  if (state.member) await loadMyStuff();
}

async function restoreSession() {
  let token = '';
  try { token = localStorage.getItem(LS.session) || ''; } catch (e) { /* ignore */ }
  state.sessionToken = token;
  state.member = false;
  state.memberObj = null;
  if (!token) return;
  try {
    const m = await state.store.getSession(token);
    if (m && m.id) {
      state.member = true;
      state.memberObj = m;
      state.profile.show_phone = !!m.show_phone;
      if (m.name) state.profile.name = m.name;
      if (m.student_id) state.profile.student_id = m.student_id;
      if (m.dept) state.profile.dept = m.dept;
      state.profile.house = m.house || '';
      state.profile.cohort = FIXED_COHORT;
      if (Array.isArray(m.sticker_slots)) {
        state.profile.stamps = m.sticker_slots.map(Number).filter(function (n) { return Number.isInteger(n) && n >= 1 && n <= 10; })
          .filter(function (n, i, arr) { return arr.indexOf(n) === i; })
          .sort(function (a, b) { return a - b; });
      } else if (!isDemo()) { state.profile.stamps = []; }
    } else {
      state.sessionToken = '';
      try { localStorage.removeItem(LS.session); } catch (e) { /* ignore */ }
    }
  } catch (e) {
    state.member = false;
    state.memberObj = null;
  }
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('./sw.js').catch(function () { /* 정적 미리보기 등에서 실패해도 앱은 정상 동작 */ });
  });
}

/* ============================================================
   20. 이벤트 바인딩
============================================================ */

function bindEvents() {
  const tabbar = document.getElementById('tabbar');
  if (tabbar) {
    tabbar.addEventListener('click', function (e) {
      const btn = e.target.closest ? e.target.closest('[data-tab]') : null;
      if (btn) switchTab(btn.dataset.tab);
    });
  }

  /* v2.3.10 — 학식 가로 슬라이드: 스와이프(드래그) 직후 발생한 click 은 카드 펼침으로 처리하지 않음 */
  let cafeSlideDown = null;
  let cafeSlideSwipedAt = 0;
  document.addEventListener('pointerdown', function (e) {
    const track = e.target.closest ? e.target.closest('.cafe-slide') : null;
    cafeSlideDown = track ? { x: e.clientX, y: e.clientY } : null;
  }, true);
  document.addEventListener('pointerup', function (e) {
    if (cafeSlideDown && Math.abs(e.clientX - cafeSlideDown.x) > 8) cafeSlideSwipedAt = Date.now();
    cafeSlideDown = null;
  }, true);
  document.addEventListener('pointercancel', function () { cafeSlideDown = null; }, true);

  document.addEventListener('click', function (e) {
    if (cafeSlideSwipedAt && Date.now() - cafeSlideSwipedAt < 350) return;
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
    if (kind === 'login') handleLogin(form);
    else if (kind === 'claim') handleClaim(form);
    else if (kind === 'password-reset') handlePasswordReset(form);
    else if (kind === 'post') handlePostSubmit(form);
    else if (kind === 'apply') handleApplySubmit(form);
    else if (kind === 'profile') handleProfileSubmit(form);
    else if (kind === 'discord-link') handleDiscordLinkSubmit(form);
    else if (kind === 'inquiry') handleInquirySubmit(form);
    else if (kind === 'anon') handleAnonSubmit(form);
    else if (kind === 'anon-comment') handleAnonCommentSubmit(form);
    else if (kind === 'meetup') handleMeetupSubmit(form);
    else if (kind === 'meetup-join') handleMeetupJoinSubmit(form);
    else if (kind === 'stamp-code') handleStampCodeSubmit(form);
    else if (kind === 'stamp-photo') handleStampPhotoSubmit(form);
    else if (kind === 'event-post') handleEventPostSubmit(form);
    else if (kind === 'chat-send') handleChatSend(form);
    else if (kind === 'deadline') handleDeadlineSubmit(form);
  });

  document.addEventListener('input', function (e) {
    const t = e.target;
    if (!t) return;
    if (t.id === 'recruit-search') {
      state.recruit.q = t.value;
      const list = document.getElementById('recruit-list');
      if (list) list.innerHTML = recruitListHtml();
    } else if (t.id === 'anon-search') {
      state.comm.anonQ = t.value;
      const list = document.getElementById('anon-list');
      if (list) list.innerHTML = anonListHtml();
    } else if (t.id === 'chat-input') {
      updateChatCharCount();
    } else if (t.id === 'chat-member-search') {
      if (chatPick) {
        chatPick.q = t.value;
        const list = document.getElementById('chat-picker-list');
        if (list) list.innerHTML = chatPickerListHtml();
      }
    } else if (t.id === 'chat-group-title') {
      if (chatPick) chatPick.groupTitle = t.value;
    } else if (t.id === 'opp-search') {
      state.opp.q = t.value;
      state.opp.limit = 40;
      patchCampusDom();
    } else if (t.id === 'dl-search') {
      state.dl.q = t.value;
      dlPatchListDom();
    } else if (t.id === 'dl-course-q') {
      /* v2.3.13 — 수강편람 과목 검색 (결과 목록만 패치 → 입력 포커스 유지) */
      if (state.dl.pick) {
        state.dl.pick.q = t.value;
        state.dl.pick.limit = 30;
        dlPickPatchList();
      }
    }
  });

  document.addEventListener('change', function (e) {
    const t = e.target;
    if (!t) return;
    if (t.id === 'opp-sort') {
      state.opp.sort = t.value;
      state.opp.limit = 40;
      patchCampusDom();
    } else if (t.id === 'dl-semester') {
      state.dl.semester = t.value || '전체';
      render();
    } else if (t.id === 'dl-f-semester') {
      /* v2.3.13 — 제보 시트 학기 변경 → 수강편람 선택기도 그 학기로 */
      const p = dlPickState();
      p.term = t.value || '2026-겨울';
      p.sel = null; p.q = ''; p.group = '전체'; p.limit = 30; p.manual = false;
      const info = dlCatalogTerm(p.term);
      if (info && info.available) { p.searchTerm = p.term; p.refNote = false; }
      else { p.searchTerm = null; p.refNote = false; }
      dlPickPatch();
      if (!state.dl.courses) loadCourseCatalog().then(function () { dlPickPatch(); }).catch(function () { dlPickPatch(); });
    } else if (t.id === 'recruit-sort') {
      state.recruit.sort = t.value;
      const list = document.getElementById('recruit-list');
      if (list) list.innerHTML = recruitListHtml();
    } else if (t.id === 'recruit-open-only') {
      state.recruit.onlyOpen = !!t.checked;
      const list = document.getElementById('recruit-list');
      if (list) list.innerHTML = recruitListHtml();
    } else if (t.id === 'stamp-photo-input') {
      const file = t.files && t.files[0];
      const box = document.getElementById('stamp-photo-preview');
      if (file && box) {
        readImageThumb(file, 320, function (thumb) {
          box.innerHTML = '';
          if (!thumb) { box.hidden = true; return; }
          box.hidden = false;
          const img = document.createElement('img');
          img.src = thumb;
          img.alt = '스티커 사진 미리보기';
          box.appendChild(img);
        });
      }
    } else if (t.id === 'claim-phone' || t.id === 'reset-phone') {
      const formatted = formatPhone(t.value);
      if (t.value !== formatted) t.value = formatted;
    } else if (t.dataset && t.dataset.pickId) {
      chatPickToggle(t.dataset.pickId, !!t.checked);
    } else if (t.id === 'inquiry-anon') {
      const field = document.getElementById('inquiry-contact-field');
      if (field) field.style.display = t.checked ? 'none' : '';
      const inp = field ? field.querySelector('input') : null;
      if (inp) inp.disabled = !!t.checked;
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      const root = document.getElementById('sheet-root');
      if (root && root.classList.contains('open')) closeSheet();
      return;
    }
    /* v2.3.0 채팅 — Enter 로 바로 전송 (Shift+Enter 줄바꿈 · 한글 조합 중 Enter 제외) */
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target && e.target.id === 'chat-input') {
      e.preventDefault();
      const form = e.target.closest ? e.target.closest('form[data-form="chat-send"]') : null;
      if (form) { if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      const t = e.target;
      if (t && t.getAttribute && t.getAttribute('role') === 'button' && t.dataset && t.dataset.action) {
        e.preventDefault();
        t.click();
      }
    }
  });

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredInstall = e;
    const cta = document.getElementById('install-cta');
    if (cta) cta.hidden = false;
  });

  /* v2.3.0~2.3.1 채팅 폴링 — 탭이 숨으면 즉시 정지, 다시 보이면 채팅/행사 자동 재조회 */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { stopChatPoll(); stopUnreadBadgePoll(); return; }
    if (state.tab === 'chat' && (state.chatRoom || document.getElementById('chat-list-live'))) { startChatPoll(); chatPollTick(); }
    else if (state.member) { startUnreadBadgePoll(); unreadBadgeTick(); }
    if (isEventsWatchTab()) { eventsLastPollAt = 0; eventsTick(); }
  });

  /* v2.3.1 — 앱 복귀/포커스 즉시 행사 재조회 (임원진 앱에서 켜면 새로고침 없이 바로 반영) */
  window.addEventListener('focus', function () {
    if (document.hidden) return;
    if (isEventsWatchTab()) { eventsLastPollAt = 0; eventsTick(); }
    if (state.member && state.tab !== 'chat') unreadBadgeTick();
  });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && state.tab === 'chat' && state.member && !state.chatRoom) {
      refreshChatList().then(function () { renderChatListInto(); updateChatBadgesDom(); }).catch(function () {});
    }
  });

  window.addEventListener('appinstalled', function () {
    deferredInstall = null;
    toast('HIDRA Hub 가 홈 화면에 추가됐어요!', 'success');
  });

  /* #admin 같은 해시 직접 입력·뒤로가기 대응 */
  window.addEventListener('hashchange', function () {
    const h = String(location.hash || '').replace('#', '');
    if (h === 'admin') {
      /* v2.0 — 옛 #admin 북마크 → 회장단·부장단 전용 어플 */
      location.href = './admin.html';
    } else if (['home', 'recruit', 'anon', 'events', 'comm', 'profile', 'chat', 'opportunities', 'deadlines'].indexOf(h) >= 0) {
      if (state.subview || state.tab !== h) switchTab(h);
    }
  });
}

/* ============================================================
   21. 부트
============================================================ */

async function boot() {
  loadTheme();
  if (DEMO_SANDBOX) ensureDemoRoleBar();
  try {
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
        if (state.theme === 'system') applyTheme('system', false);
      });
    }
  } catch (e) { /* ignore */ }
  loadProfile();
  loadHiddenAnon();
  state.dl.myCourses = dlReadMyCourses();
  state.deviceKey = getDeviceKey();
  try { state.notifSeen = localStorage.getItem(LS.notifSeen) || ''; } catch (e) { /* ignore */ }

  const hashTab = String(location.hash || '').replace('#', '');
  if (hashTab === 'admin') {
    /* v2.0 — 임원진 콘솔은 별도 임원진 어플(admin.html)로 분리. 옛 #admin 북마크도 그대로 동작 */
    location.replace('./admin.html');
    return;
  }
  if (['home', 'recruit', 'anon', 'events', 'comm', 'profile', 'chat', 'opportunities', 'deadlines'].indexOf(hashTab) >= 0) {
    state.tab = hashTab;
  }

  state.store = createStore();
  try {
    await state.store.init();
  } catch (err) {
    console.error(err);
    state.store = new DemoStore();
    try { await state.store.init(); } catch (e2) { /* ignore */ }
    toast('서버에 연결하지 못해 데모 모드로 열었어요.', 'error');
  }

  try {
    await restoreSession();
    await loadAll();
  } catch (err) {
    console.error(err);
    toast('데이터를 불러오지 못했어요. 잠시 후 다시 열어 주세요.', 'error');
  }

  bindEvents();
  render();
  registerServiceWorker();
  /* v2.3.3 — 정적 JSON(대회·대외활동 피드 · 오늘의 학식) 백그라운드 로드 (실패해도 앱은 정상) */
  loadCampusFeed().catch(function () {});
  /* v2.3.6 — 이달의 디공왕 순위표 백그라운드 로드 */
  loadStudyBoard();
  /* v2.3.11 — 시험·과제 마감 알림판 백그라운드 로드 (홈 슬림 카드 미리보기) */
  loadDeadlines().catch(function () {});
}

boot();
