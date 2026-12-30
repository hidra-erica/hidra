/* ============================================================
   HIDRA Hub · app.js
   Hanyang IC Design Research Association — 통합 웹앱 (PWA)
   - Zero build step. Vanilla ES Module.
   - 5 tabs: 홈 / 조원 찾기 / 익명 게시판 / 행사판 / 프로필 (+ 임원진 전용 콘솔 #admin)
   - 로그인: 전화번호 + 비밀번호 (데모: SHA-256 해시 / Supabase: bcrypt + 세션 토큰)
   - DataStore: 데모(localStorage) ↔ Supabase(REST/RPC) 자동 전환
   - 모든 사용자 입력은 esc() 로 이스케이프해 렌더링합니다.
   - 익명 게시판 글·댓글에는 이름/학번/전화번호/회원 id를 저장하지 않습니다.
============================================================ */

import { CONFIG } from './config.js?v=171';

const APP_VERSION = '1.7.0';

/* ============================================================
   1. 정적 메타데이터 (브랜드 · 카테고리 · 부서)
============================================================ */

const CATEGORIES = ['IC·반도체', 'FPGA·MCU', 'AI·SW', '창업·아이디어', '학술제·교내'];
const CATEGORY_META = {
  'IC·반도체': { color: '#0038C7', bg: '#E8EFFF' },
  'FPGA·MCU': { color: '#165345', bg: '#E2F2EB' },
  'AI·SW': { color: '#5B2A86', bg: '#F0E8F9' },
  '창업·아이디어': { color: '#8E2448', bg: '#F9E7EE' },
  '학술제·교내': { color: '#C85A17', bg: '#FBEEE2' },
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
    category: 'IC·반도체',
    deadline: '2027-01-04',
    team_target: 4,
    team_current: 3,
    roles: ['회로설계', '발표·기획'],
    level: '전공 기초',
    leader_name: '예시 리더',
    leader_year: '3학년',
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
    category: 'FPGA·MCU',
    deadline: '2027-01-22',
    team_target: 4,
    team_current: 2,
    roles: ['FPGA/Verilog', '펌웨어/MCU'],
    level: '초보 환영',
    leader_name: '예시 리더',
    leader_year: '2학년',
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
    category: 'AI·SW',
    deadline: '2027-02-06',
    team_target: 4,
    team_current: 2,
    roles: ['AI/SW', '펌웨어/MCU'],
    level: '전공 기초',
    leader_name: '예시 리더',
    leader_year: '3학년',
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
    category: '창업·아이디어',
    deadline: '2027-02-20',
    team_target: 5,
    team_current: 3,
    roles: ['발표·기획', '디자인'],
    level: '초보 환영',
    leader_name: '예시 리더',
    leader_year: '2학년',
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
    category: '학술제·교내',
    deadline: '2027-03-12',
    team_target: 5,
    team_current: 2,
    roles: ['회로설계', '디자인'],
    level: '초보 환영',
    leader_name: '예시 리더',
    leader_year: '3학년',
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
    category: 'IC·반도체',
    deadline: '2026-12-20',
    team_target: 3,
    team_current: 3,
    roles: ['회로설계', 'FPGA/Verilog'],
    level: '심화',
    leader_name: '예시 리더',
    leader_year: '4학년',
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
    body: '2027학년도 1학기 개강총회가 3월 9일(화)에 열립니다. 27-1 전체 일정은 [행사판 → 연간 일정]에서 확인할 수 있어요. (예시 공지입니다)',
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
  { id: 'seed-ev-recurring', title: '히드라 줌스터디', starts_on: null, date_precision: 'month', date_label: '매달 상시', category: '상시', status: '진행중', status_note: null, description: '매달 한 번 줌으로 모여 공부한 내용과 관심 기술을 공유합니다.', sort_order: 0 },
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
  { id: 'seed-study-3', name: '히드라 줌스터디', tag: '매달 상시', schedule: '매달 · Zoom', description: '매달 한 번, 줌으로 모여 각자 공부한 내용이나 관심 기술을 짧게 공유하는 상시 스터디예요. 학회원 누구나 자유롭게 참여합니다.', color: '#5B2A86', sort_order: 3 },
  { id: 'seed-study-4', name: '스꺼러 (운동부)', tag: '친목 · 운동', schedule: '비정기 · 농구 / 풋살 등', description: '스꺼러는 히드라의 운동부예요. 학회원끼리 가볍게 땀 흘리며 친해지는 시간을 가집니다.', color: '#C85A17', sort_order: 4 },
  { id: 'seed-study-5', name: '히드라온 (멘토·멘티)', tag: '3/17 시작', schedule: '3/17(수) 시작 · 학기 중', description: '27-1학기 멘토·멘티 프로그램이에요. 선배가 후배의 수업·진로 고민을 함께 나눠 줍니다.', color: '#8E2448', sort_order: 5 },
];

/* 소모임 (스꺼러 · 독서클럽 · 줌공 · 번개) 설정 & 예시 데이터 — 실제 일정 아님 ([예시] 배지) */
const CLUBS = {
  '스꺼러': {
    color: '#C85A17', soft: '#FBEEE2', grad: 'linear-gradient(145deg, #8A3608 0%, #C85A17 58%, #E07B35 100%)', badge: 'HIDRA CLUBS · 운동', title: '스꺼러', sub: '운동 · 스꺼러 (친목·운동 모임)',
    leads: '정태성(부장) · 김태희 · 문서연',
    desc: '학회원 누구나 자유롭게 참여하는 운동 번개예요. 종목을 골라 참가 신청하거나 직접 번개를 열어 보세요.',
    sports: ['러닝', '배드민턴', '풋살', '농구', '기타'],
    boardTitle: '번개 · 운동 모집', formBtn: '번개 열기', notesTitle: '활동 기록 · 공지', noteFormBtn: '기록 · 공지 작성',
    emptyText: '이 종목의 번개가 없어요', emptySub: '다른 종목을 골라 보거나 첫 번개를 열어 보세요.',
    noteEmpty: '첫 운동 기록을 남겨 보세요.',
    formPlaceholder: '예: 주중 저녁 러닝 5km 번개', placePlaceholder: '예: ERICA 체육관',
    descPlaceholder: '코스, 준비물, 페이스 등을 자유롭게 적어 주세요.', notePlaceholder: '운동 후기나 공지 내용을 적어 주세요.',
  },
  '독서클럽': {
    color: '#165345', soft: '#E2F2EB', grad: 'linear-gradient(145deg, #0E3A2F 0%, #165345 58%, #237A63 100%)', badge: 'HIDRA BOOK CLUB', title: '독서클럽', sub: 'HIDRA 독서 소모임',
    leads: '매달 한 권 · 함께 읽고 한 줄 평',
    desc: '매달 한 권의 책을 함께 읽고 모여서 이야기해요. 읽고 난 뒤의 한 줄 평과 독서 노트를 자유롭게 남겨 주세요.',
    sports: ['소설', '에세이', '전공·기술서', '인문·교양'],
    boardTitle: '이달의 책 · 독서 모임', formBtn: '책 픽 열기', notesTitle: '한 줄 평 · 독서 노트', noteFormBtn: '한 줄 평 · 노트 작성',
    emptyText: '이 분야의 책 픽이 없어요', emptySub: '다른 분야를 골라 보거나 첫 책 픽을 열어 보세요.',
    noteEmpty: '첫 한 줄 평을 남겨 보세요.',
    formPlaceholder: '예: 이달의 책 《클린 코드》 함께 읽기', placePlaceholder: '예: 온라인 Zoom / 과방 B107',
    descPlaceholder: '책 소개, 읽는 범위, 모임 방식 등을 적어 주세요.', notePlaceholder: '한 줄 평이나 독서 노트를 적어 주세요.',
  },
  '줌공': {
    color: '#0038C7', soft: '#E8EFFF', grad: 'linear-gradient(145deg, #0B1B44 0%, #12307E 55%, #0038C7 100%)', badge: 'HIDRA ZOOM STUDY', title: '줌공 (줌스터디)', sub: '매달 상시 · 온라인',
    leads: '매달 한 번 · Zoom 스터디',
    desc: '매달 한 번 줌으로 모여 각자 공부한 내용과 관심 기술을 짧게 공유하는 상시 스터디예요. 언제든 참여 중 버튼으로 함께할 수 있어요.',
    sports: ['줌스터디'],
    boardTitle: '다음 줌공 일정', formBtn: '줌공 일정 열기', notesTitle: '세션 메모 · 공지', noteFormBtn: '세션 메모 · 공지 작성',
    emptyText: '예정된 줌공이 없어요', emptySub: '첫 줌공 일정을 열어 보세요.',
    noteEmpty: '첫 세션 메모를 남겨 보세요.',
    formPlaceholder: '예: 3월 줌공 · 2월 공부 공유', placePlaceholder: '예: Zoom 온라인',
    descPlaceholder: '공유할 주제나 준비물을 적어 주세요.', notePlaceholder: '세션에서 공유한 내용을 메모해 주세요.',
  },
  '번개': {
    color: '#8E2448', soft: '#F8E6ED', grad: 'linear-gradient(145deg, #5E1730 0%, #8E2448 58%, #B2456D 100%)', badge: 'HIDRA SPONTANEOUS', title: '번개', sub: '즉흥 모임 · 밥약·카공·영화·산책',
    leads: '밥약 · 카공 · 영화 · 산책 · 기타',
    desc: '갑자기 생각난 약속을 바로 여는 즉흥 모임 게시판이에요. 밥약, 카공, 영화, 산책 무엇이든 자유롭게 열어 보세요.',
    sports: ['밥약', '카공', '영화', '산책', '기타'],
    boardTitle: '번개 모집', formBtn: '모임 열기', notesTitle: '번개 후기 · 공지', noteFormBtn: '후기 · 공지 작성',
    emptyText: '이 분류의 번개가 없어요', emptySub: '다른 분류를 골라 보거나 첫 모임을 열어 보세요.',
    noteEmpty: '첫 번개 후기를 남겨 보세요.',
    formPlaceholder: '예: 오늘 저녁 학식 같이 먹을 사람', placePlaceholder: '예: 학생회관 식당 앞',
    descPlaceholder: '만날 장소, 시간, 인원 등을 적어 주세요.', notePlaceholder: '번개 후기나 공지 내용을 적어 주세요.',
  },
};
const SPORTS = CLUBS['스꺼러'].sports;

const SEED_SPORT_MEETUPS = [
  /* 스꺼러 */
  { id: 'seed-sport-1', club: '스꺼러', sport: '러닝', title: '한강 저녁 러닝 5km 번개', meet_date: '2027-03-11', meet_time: '19:30', place: '한강공원 반포지구 (예시)', capacity: 6, joined_base: 3, description: '예시 번개입니다. 실제 일정이 아니에요.\n• 코스: 5km 천천히\n• 페이스: 말하면서 뛸 수 있는 속도\n• 준비물: 운동화, 물', is_sample: true, created_at: '2026-12-28T20:00:00+09:00' },
  { id: 'seed-sport-2', club: '스꺼러', sport: '배드민턴', title: '교내 체육관 배드민턴 2시간', meet_date: '2027-03-18', meet_time: '18:00', place: 'ERICA 체육관 (예시)', capacity: 8, joined_base: 5, description: '예시 번개입니다. 실제 일정이 아니에요.\n• 라켓은 과방에 여분 있어요\n• 초보도 환영!', is_sample: true, created_at: '2026-12-27T13:00:00+09:00' },
  { id: 'seed-sport-3', club: '스꺼러', sport: '풋살', title: '주말 풋살 3:3 번개', meet_date: '2027-03-21', meet_time: '15:00', place: '풋살장 (예시)', capacity: 6, joined_base: 4, description: '예시 번개입니다. 실제 일정이 아니에요.\n• 인원 맞춰서 팀 나눠요\n• 운동화만 있으면 돼요', is_sample: true, created_at: '2026-12-26T18:30:00+09:00' },
  { id: 'seed-sport-4', club: '스꺼러', sport: '농구', title: '농구 반코트 3:3 (초보 환영)', meet_date: '2027-04-03', meet_time: '16:00', place: '교내 농구장 (예시)', capacity: 6, joined_base: 2, description: '예시 번개입니다. 실제 일정이 아니에요.\n• 가볍게 뛰고 싶은 분 환영\n• 공은 과방에 있어요', is_sample: true, created_at: '2026-12-25T10:00:00+09:00' },
  /* 독서클럽 */
  { id: 'seed-book-1', club: '독서클럽', sport: '전공·기술서', title: '이달의 책 《클린 코드》 함께 읽기 (예시)', meet_date: '2027-03-15', meet_time: '21:00', place: '온라인 Zoom (예시)', capacity: 8, joined_base: 3, description: '예시 독서 모임입니다. 실제 일정이 아니에요.\n• 범위: 1~3장\n• 모임 전 한 줄 평 남기기', is_sample: true, created_at: '2026-12-28T18:00:00+09:00' },
  { id: 'seed-book-2', club: '독서클럽', sport: '에세이', title: '이달의 책 《어떻게 살 것인가》 한 줄 평 (예시)', meet_date: '2027-04-12', meet_time: '21:00', place: '온라인 Zoom (예시)', capacity: 8, joined_base: 1, description: '예시 독서 모임입니다. 실제 일정이 아니에요.', is_sample: true, created_at: '2026-12-24T18:00:00+09:00' },
  /* 줌공 */
  { id: 'seed-zoom-1', club: '줌공', sport: '줌스터디', title: '1월 줌공 · 12월 공부 공유 (예시)', meet_date: '2027-01-16', meet_time: '21:00', place: 'Zoom 온라인', capacity: 20, joined_base: 5, zoom_link: 'https://zoom.us/j/00000000000', description: '예시 줌공입니다. 실제 일정이 아니에요. 매달 한 번 줌으로 모여 각자 공부한 내용을 짧게 공유해요.', is_sample: true, created_at: '2026-12-28T22:00:00+09:00' },
  { id: 'seed-zoom-2', club: '줌공', sport: '줌스터디', title: '2월 줌공 · 싱글사이클 CPU 톺아보기 (예시)', meet_date: '2027-02-13', meet_time: '21:00', place: 'Zoom 온라인', capacity: 20, joined_base: 2, zoom_link: 'https://zoom.us/j/00000000000', description: '예시 줌공입니다. 실제 일정이 아니에요.', is_sample: true, created_at: '2026-12-20T22:00:00+09:00' },
  /* 번개 (즉흥 모임) */
  { id: 'seed-imp-1', club: '번개', sport: '밥약', title: '개강 전 학식 같이 먹을 사람 (예시)', meet_date: '2027-03-05', meet_time: '12:30', place: '학생회관 식당 앞 (예시)', capacity: 4, joined_base: 2, description: '예시 번개입니다. 실제 약속이 아니에요. 가볍게 밥 먹고 헤어져요.', is_sample: true, created_at: '2026-12-28T12:00:00+09:00' },
  { id: 'seed-imp-2', club: '번개', sport: '카공', title: '중앙도서관 카공 2시간 (예시)', meet_date: '2027-03-10', meet_time: '14:00', place: '중앙도서관 3층 (예시)', capacity: 5, joined_base: 1, description: '예시 번개입니다. 실제 약속이 아니에요. 조용히 각자 공부해요.', is_sample: true, created_at: '2026-12-27T12:00:00+09:00' },
  { id: 'seed-imp-3', club: '번개', sport: '영화', title: '주말 영화 한 편 같이 (예시)', meet_date: '2027-03-13', meet_time: '18:00', place: '영화관 (예시)', capacity: 4, joined_base: 0, description: '예시 번개입니다. 실제 약속이 아니에요. 보고 싶은 영화는 같이 정해요.', is_sample: true, created_at: '2026-12-26T12:00:00+09:00' },
  { id: 'seed-imp-4', club: '번개', sport: '산책', title: '저녁 캠퍼스 산책 30분 (예시)', meet_date: '2027-03-08', meet_time: '19:00', place: '제3공학관 로비 (예시)', capacity: 6, joined_base: 2, description: '예시 번개입니다. 실제 약속이 아니에요. 가볍게 걷고 이야기해요.', is_sample: true, created_at: '2026-12-25T12:00:00+09:00' },
];

const SEED_SPORT_NOTES = [
  { id: 'seed-snote-1', club: '스꺼러', kind: '공지', title: '스꺼러 27-1 운동 번개 시작해요', body: '예시 공지입니다. 스꺼러는 학회원 누구나 자유롭게 참여하는 운동·친목 소모임이에요. 종목과 시간은 매번 번개로 열려요.', is_sample: true, created_at: '2026-12-28T09:00:00+09:00' },
  { id: 'seed-snote-2', club: '스꺼러', kind: '기록', title: '26-2 스꺼러 풋살 번개 후기', body: '예시 기록입니다. 12명이 모여 2시간 동안 풋살을 했어요. 다음에는 농구도 열어 보려고 합니다.', is_sample: true, created_at: '2026-12-20T21:00:00+09:00' },
  { id: 'seed-snote-3', club: '스꺼러', kind: '기록', title: '스꺼러 첫 배드민턴 모임', body: '예시 기록입니다. 라켓을 처음 잡아 본 학회원도 함께했어요.', is_sample: true, created_at: '2026-12-12T20:00:00+09:00' },
  { id: 'seed-bnote-1', club: '독서클럽', kind: '공지', title: '독서클럽 27-1 운영 안내 (예시)', body: '예시 공지입니다. 매달 한 권을 정해 함께 읽고, 모임 전에 한 줄 평을 남겨요.', is_sample: true, created_at: '2026-12-28T10:00:00+09:00' },
  { id: 'seed-bnote-2', club: '독서클럽', kind: '기록', title: '《클린 코드》 1장 한 줄 평 (예시)', body: '예시 기록입니다. 이름 짓는 데 시간을 쓰는 것이 센스다 — 짧게, 의미 있게.', is_sample: true, created_at: '2026-12-22T22:00:00+09:00' },
  { id: 'seed-znote-1', club: '줌공', kind: '공지', title: '줌공(줌스터디) 진행 방식 (예시)', body: '예시 공지입니다. 매달 한 번 줌으로 모여 각자 공부한 내용을 5분씩 공유해요. 참여 중 버튼으로 오늘 함께하는 사람을 알 수 있어요.', is_sample: true, created_at: '2026-12-28T11:00:00+09:00' },
  { id: 'seed-znote-2', club: '줌공', kind: '기록', title: '1월 줌공 세션 메모 (예시)', body: '예시 메모입니다. Verilog always_ff와 blocking/non-blocking 차이를 다시 정리했어요.', is_sample: true, created_at: '2026-12-18T21:30:00+09:00' },
  { id: 'seed-inote-1', club: '번개', kind: '공지', title: '번개 게시판 이용 안내 (예시)', body: '예시 공지입니다. 밥약·카공·영화·산책 등 즉흥 모임을 자유롭게 열어 보세요. 참가 신청은 로그인 후 가능해요.', is_sample: true, created_at: '2026-12-28T12:30:00+09:00' },
];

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
  }
  async listPosts() { return this.read(LS.posts, []); }
  async listNotices() { return this.read(LS.notices, []); }
  async listEvents() { return this.read(LS.events, []); }
  async listStudies() { return this.read(LS.studies, []); }
  async listEventTasks() { return this.read(LS.tasks, []); }

  /* ----- 계정 (데모 모드 · 비밀번호는 SHA-256 해시로만 저장) ----- */
  _publicMember(m) {
    return {
      id: m.id, name: m.name || '', student_id: m.student_id || '', dept: m.dept || '',
      role: m.role || 'member', show_phone: !!m.show_phone, phone: m.phone || '',
      created_at: m.created_at || '',
    };
  }
  _findMember(id) {
    return this.read(LS.members, []).filter(function (m) { return m.id === id; })[0] || null;
  }
  /* 데모 모드 설정 (가입코드·임원진 코드 해시) — 평문 코드는 저장하지 않음 */
  _settings() { return this.read(LS.settings, {}); }
  _saveSettings(s) { this.write(LS.settings, s); }
  async _checkCode(kind, input, fallback) {
    const s = this._settings();
    if (s[kind + '_hash'] && s[kind + '_salt']) {
      return await verifyPassword(String(input || '').trim(), s[kind + '_salt'], s[kind + '_hash']);
    }
    const b = String(fallback || '').trim().toUpperCase();
    return !!b && String(input || '').trim().toUpperCase() === b;
  }
  _requireExec() {
    if (!isExecutive()) throw new Error('forbidden');
    return state.memberObj;
  }
  async register(p) {
    const a = String(p.club_code || '').trim();
    const codeOk = await this._checkCode('member_code', a, CONFIG.DEMO_CODE);
    if (!codeOk) throw new Error('invalid_member_code');
    const phone = normalizePhone(p.phone);
    if (!isValidPhone(phone)) throw new Error('invalid_phone');
    const name = String(p.name || '').trim();
    if (name.length < 1) throw new Error('invalid_name');
    if (!p.password || String(p.password).length < 8) throw new Error('weak_password');
    const members = this.read(LS.members, []);
    if (members.some(function (m) { return m.phone === phone; })) throw new Error('phone_taken');
    const salt = randomHex(16);
    const hash = await hashPassword(p.password, salt);
    const member = {
      id: uid(), phone: phone, password_hash: hash, password_salt: salt,
      name: name.slice(0, 20), student_id: String(p.student_id || '').trim().slice(0, 16),
      dept: '', role: 'member', show_phone: false, created_at: new Date().toISOString(),
    };
    members.push(member);
    this.write(LS.members, members);
    const token = await this._newSession(member.id);
    return { token: token, member: this._publicMember(member) };
  }
  async login(phone, password) {
    const digits = normalizePhone(phone);
    const members = this.read(LS.members, []);
    const m = members.filter(function (x) { return x.phone === digits; })[0];
    if (!m) throw new Error('invalid_credentials');
    const ok = await verifyPassword(password, m.password_salt, m.password_hash);
    if (!ok) throw new Error('invalid_credentials');
    const token = await this._newSession(m.id);
    return { token: token, member: this._publicMember(m) };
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
    const members = this.read(LS.members, []);
    let out = null;
    members.forEach(function (m) {
      if (m.id === me.id) {
        if (data.name != null) m.name = String(data.name).trim().slice(0, 20);
        if (data.student_id != null) m.student_id = String(data.student_id).trim().slice(0, 16);
        if (data.dept != null) m.dept = String(data.dept).trim();
        if (data.show_phone != null) m.show_phone = !!data.show_phone;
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
      leader_name: p.leader_name, leader_year: p.leader_year,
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
    return app;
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

  /* ----- 공지 ----- */
  async createNotice(p) {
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
    const notices = this.read(LS.notices, []).filter(function (n) { return n.id !== id; });
    this.write(LS.notices, notices);
    return true;
  }

  /* ----- 행사 진행판 ----- */
  async createEventTask(eventId, title) {
    const tasks = this.read(LS.tasks, []);
    let maxSort = 0;
    tasks.forEach(function (t) { if (t.event_id === eventId && (t.sort_order || 0) > maxSort) maxSort = t.sort_order || 0; });
    const task = { id: uid(), event_id: eventId, title: title, done: false, sort_order: maxSort + 1, created_at: new Date().toISOString() };
    tasks.push(task);
    this.write(LS.tasks, tasks);
    return task;
  }
  async setEventTaskDone(taskId, done) {
    const tasks = this.read(LS.tasks, []);
    let found = null;
    tasks.forEach(function (t) { if (t.id === taskId) { t.done = !!done; found = t; } });
    this.write(LS.tasks, tasks);
    if (!found) throw new Error('not_found');
    return found;
  }
  async deleteEventTask(taskId) {
    const tasks = this.read(LS.tasks, []).filter(function (t) { return t.id !== taskId; });
    this.write(LS.tasks, tasks);
    return true;
  }
  async setEventStatus(eventId, status) {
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

  /* ----- 익명 게시판 ----- */
  async listAnonPosts() {
    const comments = this.read(LS.anonComments, []);
    return this.read(LS.anonPosts, []).map(function (p) {
      const copy = Object.assign({}, p);
      copy.comment_count = comments.filter(function (c) { return c.post_id === p.id; }).length;
      return copy;
    });
  }
  async listAnonComments(postId) {
    return this.read(LS.anonComments, []).filter(function (c) { return c.post_id === postId; });
  }
  async createAnonPost(p) {
    const posts = this.read(LS.anonPosts, []);
    const id = uid();
    const isAnon = p.is_anonymous !== false;
    /* 익명(기본)은 개인 정보를 일절 저장하지 않아요. 이름 공개는 opt-in */
    const item = {
      id: id, category: p.category, title: p.title, body: p.body,
      auto_tag: autoTag(id), likes: 0, comment_count: 0, is_sample: false,
      is_anonymous: isAnon,
      display_name: isAnon ? '익명' : (displayNameForMember(state.memberObj) || '이름 공개'),
      created_at: new Date().toISOString(),
    };
    posts.unshift(item);
    this.write(LS.anonPosts, posts);
    return item;
  }
  async createAnonComment(postId, body, isAnonymous) {
    const comments = this.read(LS.anonComments, []);
    const id = uid();
    const isAnon = isAnonymous !== false;
    const item = {
      id: id, post_id: postId, auto_tag: autoTag(id), body: body,
      is_sample: false, is_anonymous: isAnon,
      display_name: isAnon ? '익명' : (displayNameForMember(state.memberObj) || '이름 공개'),
      created_at: new Date().toISOString(),
    };
    comments.push(item);
    this.write(LS.anonComments, comments);
    const posts = this.read(LS.anonPosts, []);
    posts.forEach(function (p) { if (p.id === postId) p.comment_count = (p.comment_count || 0) + 1; });
    this.write(LS.anonPosts, posts);
    return item;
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
    const list = this.read(LS.sportMeetups, []);
    const me = state.memberObj || null;
    const item = {
      id: uid(), club: p.club || '스꺼러', sport: p.sport, title: p.title,
      meet_date: p.meet_date, meet_time: p.meet_time,
      place: p.place, capacity: p.capacity, joined_base: 1, description: p.description || '',
      zoom_link: p.zoom_link || '', is_sample: false,
      creator_name: me ? me.name : '', creator_member_id: me ? me.id : null,
      created_at: new Date().toISOString(),
    };
    list.unshift(item);
    this.write(LS.sportMeetups, list);
    return item;
  }
  async createSportNote(p) {
    const list = this.read(LS.sportNotes, []);
    const item = { id: uid(), club: p.club || '스꺼러', kind: p.kind, title: p.title, body: p.body, is_sample: false, created_at: new Date().toISOString() };
    list.unshift(item);
    this.write(LS.sportNotes, list);
    return item;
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

  /* ----- 임원진 콘솔 (데모 모드 · state.memberObj.role 로 권한 검사) ----- */
  async adminOverview() {
    this._requireExec();
    const members = this.read(LS.members, []);
    const posts = this.read(LS.posts, []);
    const notices = this.read(LS.notices, []);
    const anonPosts = this.read(LS.anonPosts, []);
    const anonComments = this.read(LS.anonComments, []);
    const meetups = this.read(LS.sportMeetups, []);
    const snotes = this.read(LS.sportNotes, []);
    const inqs = this.read(LS.inquiries, []);
    const sreqs = this.read(LS.stampRequests, []);
    const settings = this._settings();
    return {
      total_members: members.length,
      executive_count: members.filter(function (m) { return m.role === 'executive'; }).length,
      open_posts: posts.filter(function (p) { return p.status === 'recruiting'; }).length,
      pending_inquiries: inqs.filter(function (i) { return !i.replied_at && i.status !== '답변완료' && i.status !== 'done'; }).length,
      pending_stamp_requests: sreqs.filter(function (r) { return r.status === '확인 대기'; }).length,
      anon_post_count: anonPosts.length,
      sample_posts: posts.filter(function (p) { return !!p.is_sample; }).length,
      sample_notices: notices.filter(function (n) { return !!n.is_sample; }).length,
      sample_anon_posts: anonPosts.filter(function (p) { return !!p.is_sample; }).length,
      sample_anon_comments: anonComments.filter(function (c) { return !!c.is_sample; }).length,
      sample_sport_meetups: meetups.filter(function (m) { return !!m.is_sample; }).length,
      sample_sport_notes: snotes.filter(function (n) { return !!n.is_sample; }).length,
      has_member_code: !!settings.member_code_hash,
      has_exec_code: !!settings.exec_code_hash,
    };
  }
  async purgeSamples() {
    this._requireExec();
    const self = this;
    const out = {};
    const keys = [
      ['posts', LS.posts],
      ['notices', LS.notices],
      ['anon_posts', LS.anonPosts],
      ['anon_comments', LS.anonComments],
      ['sport_meetups', LS.sportMeetups],
      ['sport_notes', LS.sportNotes],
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
  async listMembersAdmin() {
    this._requireExec();
    const members = this.read(LS.members, []).slice();
    members.sort(function (a, b) {
      const ar = a.role === 'executive' ? 0 : 1, br = b.role === 'executive' ? 0 : 1;
      if (ar !== br) return ar - br;
      return String(b.created_at || '').localeCompare(String(a.created_at || ''));
    });
    return members.map(function (m) {
      return {
        id: m.id, name: m.name || '', student_id: m.student_id || '', dept: m.dept || '',
        phone_masked: maskPhone(m.phone), role: m.role || 'member', show_phone: !!m.show_phone,
        created_at: m.created_at || '',
      };
    });
  }
  async setMemberRole(memberId, role) {
    this._requireExec();
    if (role !== 'member' && role !== 'executive') throw new Error('invalid_role');
    const members = this.read(LS.members, []);
    const target = members.filter(function (m) { return m.id === memberId; })[0];
    if (!target) throw new Error('not_found');
    if (target.role === 'executive' && role === 'member') {
      const execCount = members.filter(function (m) { return m.role === 'executive'; }).length;
      if (execCount <= 1) throw new Error('last_executive');
    }
    target.role = role;
    target.updated_at = new Date().toISOString();
    this.write(LS.members, members);
    return this._publicMember(target);
  }
  async setMemberCode(code) {
    this._requireExec();
    const c = String(code || '').trim();
    if (c.length < 4) throw new Error('weak_code');
    const salt = randomHex(16);
    const hash = await hashPassword(c, salt);
    const s = this._settings();
    s.member_code_hash = hash;
    s.member_code_salt = salt;
    this._saveSettings(s);
    return true;
  }
  async setExecCode(code) {
    this._requireExec();
    const c = String(code || '').trim();
    if (c.length < 6) throw new Error('weak_code');
    const salt = randomHex(16);
    const hash = await hashPassword(c, salt);
    const s = this._settings();
    s.exec_code_hash = hash;
    s.exec_code_salt = salt;
    this._saveSettings(s);
    return true;
  }
  async promoteWithExecCode(code) {
    if (!state.member || !state.memberObj) throw new Error('invalid_session');
    const ok = await this._checkCode('exec_code', code, CONFIG.DEMO_EXEC_CODE);
    if (!ok) throw new Error('invalid_exec_code');
    const members = this.read(LS.members, []);
    let updated = null;
    members.forEach(function (m) {
      if (m.id === state.memberObj.id) {
        if (m.role !== 'executive') { m.role = 'executive'; m.updated_at = new Date().toISOString(); }
        updated = m;
      }
    });
    if (!updated) throw new Error('not_found');
    this.write(LS.members, members);
    const pub = this._publicMember(updated);
    state.memberObj = pub;
    state.member = true;
    return pub;
  }
  async listAllInquiries() {
    this._requireExec();
    return this.read(LS.inquiries, []).slice().sort(function (a, b) {
      return String(b.created_at || '').localeCompare(String(a.created_at || ''));
    });
  }
  async replyInquiry(id, reply) {
    const exec = this._requireExec();
    const text = String(reply || '').trim();
    if (text.length < 1) throw new Error('invalid_reply');
    const list = this.read(LS.inquiries, []);
    let found = null;
    list.forEach(function (i) {
      if (i.id === id) {
        i.reply = text.slice(0, 2000);
        i.replied_at = new Date().toISOString();
        i.replied_by = (exec && exec.name) ? exec.name : '운영진';
        i.status = '답변완료';
        found = i;
      }
    });
    if (!found) throw new Error('not_found');
    this.write(LS.inquiries, list);
    return found;
  }
  async createNoticeAdmin(p) {
    this._requireExec();
    return this.createNotice(p);
  }
  async setNoticePinned(id, pinned) {
    this._requireExec();
    const list = this.read(LS.notices, []);
    let found = null;
    list.forEach(function (n) { if (n.id === id) { n.pinned = !!pinned; found = n; } });
    if (!found) throw new Error('not_found');
    this.write(LS.notices, list);
    return found;
  }
  async deleteNoticeAdmin(id) {
    this._requireExec();
    return this.deleteNotice(id);
  }
  async updateEvent(id, data) {
    this._requireExec();
    const list = this.read(LS.events, []);
    let found = null;
    list.forEach(function (e) {
      if (e.id !== id) return;
      if (data.status) e.status = data.status;
      e.status_note = data.status_note ? data.status_note : null;
      if (data.starts_on) e.starts_on = data.starts_on;
      e.date_label = data.date_label ? data.date_label : null;
      e.description = data.description ? data.description : null;
      found = e;
    });
    if (!found) throw new Error('not_found');
    this.write(LS.events, list);
    return found;
  }
  async addEventTask(eventId, title) {
    this._requireExec();
    return this.createEventTask(eventId, title);
  }
  async setAdminEventTaskDone(taskId, done) {
    this._requireExec();
    return this.setEventTaskDone(taskId, done);
  }
  async deleteAdminEventTask(taskId) {
    this._requireExec();
    return this.deleteEventTask(taskId);
  }
  async listStampCodes() {
    this._requireExec();
    return this.read(LS.stampCodes, []).slice().sort(function (a, b) {
      return String(b.created_at || '').localeCompare(String(a.created_at || ''));
    });
  }
  async createStampCode(code, label, expiresAt) {
    this._requireExec();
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
    this._requireExec();
    const list = this.read(LS.stampCodes, []);
    let found = null;
    list.forEach(function (x) { if (x.code === code) { x.is_active = !!active; found = x; } });
    if (!found) throw new Error('not_found');
    this.write(LS.stampCodes, list);
    return found;
  }
  async deleteStampCode(code) {
    this._requireExec();
    this.write(LS.stampCodes, this.read(LS.stampCodes, []).filter(function (x) { return x.code !== code; }));
    this.write(LS.stampClaims, this.read(LS.stampClaims, []).filter(function (x) { return x.code !== code; }));
    return true;
  }
  async listAllStampRequests() {
    this._requireExec();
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
    const exec = this._requireExec();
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
      req.reviewed_by = (exec && exec.name) ? exec.name : '운영진';
    } else if (dec === '반려' || dec === 'reject' || dec === 'rejected') {
      req.status = '반려';
      req.reviewed_at = new Date().toISOString();
      req.reviewed_by = (exec && exec.name) ? exec.name : '운영진';
    } else {
      throw new Error('invalid_decision');
    }
    this.write(LS.stampRequests, list);
    const out = Object.assign({}, req);
    delete out.photo;
    return out;
  }
  async listAnonCommentsAdmin(postId) {
    this._requireExec();
    return this.read(LS.anonComments, []).filter(function (c) { return c.post_id === postId; })
      .slice().sort(function (a, b) { return String(a.created_at || '').localeCompare(String(b.created_at || '')); });
  }
  async deletePostAdmin(id) {
    this._requireExec();
    return this.deletePost(id);
  }
  async deleteAnonPost(id) {
    this._requireExec();
    this.write(LS.anonPosts, this.read(LS.anonPosts, []).filter(function (p) { return p.id !== id; }));
    this.write(LS.anonComments, this.read(LS.anonComments, []).filter(function (c) { return c.post_id !== id; }));
    this.write(LS.anonLikes, this.read(LS.anonLikes, []).filter(function (x) { return x !== id; }));
    return true;
  }
  async deleteAnonComment(id) {
    this._requireExec();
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
    this._requireExec();
    this.write(LS.sportMeetups, this.read(LS.sportMeetups, []).filter(function (m) { return m.id !== id; }));
    this.write(LS.sportRsvps, this.read(LS.sportRsvps, []).filter(function (r) { return r.meetup_id !== id; }));
    return true;
  }

  reset() {
    [LS.posts, LS.notices, LS.events, LS.studies, LS.tasks, LS.applications, LS.rsvps,
      LS.inquiries, LS.anonPosts, LS.anonComments, LS.anonLikes, LS.sportMeetups, LS.sportNotes, LS.sportRsvps, LS.stampRequests, LS.zoomCheckins,
      LS.stampCodes, LS.stampClaims, LS.settings].forEach(function (k) {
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
  listEvents() { return this.rest('events?select=*&order=sort_order.asc'); }
  listStudies() { return this.rest('studies?select=*&order=sort_order.asc'); }
  listEventTasks() { return this.rest('event_tasks?select=*&order=sort_order.asc'); }

  /* ----- 계정 (전화번호 + 비밀번호 · bcrypt + 세션 토큰) ----- */
  register(p) {
    return this.rpc('register_member', {
      p_code: p.club_code, p_name: p.name, p_student_id: p.student_id || '',
      p_phone: p.phone, p_password: p.password,
    });
  }
  login(phone, password) {
    return this.rpc('login_member', { p_phone: phone, p_password: password });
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
    return this.rpc('update_member_profile', {
      p_token: this.token(), p_name: data.name || '', p_student_id: data.student_id || '',
      p_dept: data.dept || '', p_show_phone: !!data.show_phone,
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

  /* ----- 행사 진행판 ----- */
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

  /* ----- 임원진 콘솔 (#admin) — 모든 RPC 는 서버에서 role = 'executive' 검증 ----- */
  adminOverview() { return this.rpc('admin_overview', { p_token: this.token() }); }
  purgeSamples() { return this.rpc('admin_purge_samples', { p_token: this.token() }); }
  listMembersAdmin() { return this.rpc('admin_list_members', { p_token: this.token() }); }
  setMemberRole(memberId, role) {
    return this.rpc('admin_set_member_role', { p_token: this.token(), p_member_id: memberId, p_role: role });
  }
  setMemberCode(code) {
    return this.rpc('admin_set_member_code', { p_token: this.token(), p_code: code });
  }
  setExecCode(code) {
    return this.rpc('admin_set_exec_code', { p_token: this.token(), p_code: code });
  }
  promoteWithExecCode(code) {
    return this.rpc('promote_with_exec_code', { p_token: this.token(), p_code: code });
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
  updateEvent(id, data) {
    return this.rpc('admin_update_event', {
      p_token: this.token(), p_event_id: id, p_status: data.status || null,
      p_status_note: data.status_note || '', p_starts_on: data.starts_on || null,
      p_date_label: data.date_label || '', p_description: data.description || '',
    });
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
  deviceKey: '',
  data: { posts: [], notices: [], events: [], studies: [], tasks: [], anonPosts: [], sportMeetups: [], sportNotes: [] },
  sportRsvpCounts: {},
  mySportRsvps: [],
  stampRequests: [],
  sport: { sport: '전체' },
  club: { seg: '스꺼러' },
  zoomCount: 0,
  zoomMine: false,
  rsvpCounts: {},
  myRsvps: [],
  myPosts: [],
  myApplications: [],
  myInquiries: [],
  myAnonLikes: [],
  hiddenAnon: [],
  notifSeen: '',
  recruit: { q: '', category: '전체', onlyOpen: false, sort: 'deadline', sub: 'board' },
  events: { seg: 'progress' },
  comm: { seg: 'contact', anonCat: '전체', anonQ: '' },
  profile: { name: '', student_id: '', major: '', cohort: '', dept: '', interests: [], show_phone: false, flipped: false, stamps: [] },
  cal: { ym: '', selected: '' },
  contact: { dept: '회장단' },
  manage: null,
  anonComments: null,
  pending: null,
  admin: {
    seg: 'overview', loading: false, loadedSeg: '', overview: null,
    members: [], inquiries: [], stampCodes: [], stampRequests: [],
    anonComments: {}, openAnon: '', inqFilter: 'all', postTab: 'recruit',
  },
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
        '<div class="leader"><span class="avatar">' + esc(String(post.leader_name || '?').slice(0, 1)) + '</span><span>' + esc(post.leader_name) + (post.leader_year ? ' · ' + esc(post.leader_year) : '') + '</span></div>' +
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

/* ---------- 월간 달력 (행사판 → 달력) ---------- */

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
        (ev.description ? '<p>' + esc(ev.description) + '</p>' : '') +
        taskHtml +
      '</div>' +
    '</article>';
}

function calCardHtml() {
  calInit();
  const ym = state.cal.ym;
  const y = Number(ym.slice(0, 4)), m = Number(ym.slice(5, 7));
  const cells = calMonthCells(ym);
  const evMap = eventsByDateMap();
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
  sortedEvents().forEach(function (e) { monthsMap[String(e.starts_on).slice(0, 7)] = true; });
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
    '<button class="cal-all" type="button" data-action="go-tab" data-tab="events" data-seg="progress">행사 진행판에서 체크리스트 보기 →</button>' +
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
        '<img class="top-logo top-logo-ivory" src="./assets/emblem-ivory.png" alt="HIDRA 엠블럼" width="40" height="40">' +
        '<div class="top-title">HIDRA<span class="top-tag">27-1</span></div>' +
      '</div>' +
      '<div class="top-actions">' +
        '<button class="bell-btn" type="button" data-action="open-notifs" aria-label="알림">' + ICON.bell + (hasUnreadNotif() ? '<i class="bell-dot"></i>' : '') + '</button>' +
        '<button class="bell-btn' + (state.member ? ' on' : '') + '" type="button" data-action="' + (state.member ? 'open-account' : 'open-auth') + '" aria-label="' + (state.member ? '내 계정' : '로그인') + '">' + ICON.user + (state.member ? '<i class="login-dot"></i>' : '') + '</button>' +
      '</div>' +
    '</header>';

  const stampLen = (state.profile && state.profile.stamps) ? state.profile.stamps.length : 0;
  const userName = (state.member && state.memberObj && state.memberObj.name) ? state.memberObj.name : '학회원';

  const greeting = '' +
    '<section class="ob-greet">' +
      '<p class="ob-hi">안녕하세요, <b>' + esc(userName) + '</b>님</p>' +
      '<h1 class="ob-slogan">사람이 좋다, <span>HIDRA</span>가 좋다</h1>' +
    '</section>';

  const memberCard = state.member
    ? '<section class="ob-mcard">' +
        '<div class="ob-mcard-top">' +
          '<button class="ob-tier" type="button" data-action="go-tab" data-tab="profile">' +
            '<i class="ob-dot"></i><span>27-1 MEMBER</span><b>›</b>' +
          '</button>' +
          '<button class="ob-qr" type="button" data-action="go-card">' + ICON.card + '<span>학회원증</span></button>' +
        '</div>' +
        '<p class="ob-mcard-msg">현재 모집중 <b>' + openPosts.length + '팀</b> · 개총 <b>' + esc(gaechongLabel) + '</b>입니다.</p>' +
        '<div class="ob-mcard-stats">' +
          '<button class="ob-stat" type="button" data-action="go-tab" data-tab="recruit"><span>모집</span><b>' + openPosts.length + '</b></button>' +
          '<button class="ob-stat" type="button" data-action="go-card"><span>스탬프</span><b>' + stampLen + '/10</b></button>' +
          '<button class="ob-stat" type="button" data-action="go-tab" data-tab="events"><span>과방</span><b>B107</b></button>' +
        '</div>' +
        '<button class="ob-freq-bar" type="button" data-action="go-card">' +
          '<span>스탬프 · 학회원증 보기 <b>›</b></span>' +
          ICON.bolt +
        '</button>' +
      '</section>'
    : '<section class="ob-mcard">' +
        '<div class="ob-mcard-top">' +
          '<button class="ob-tier" type="button" data-action="open-auth">' +
            '<i class="ob-dot"></i><span>HIDRA 27-1</span><b>›</b>' +
          '</button>' +
          '<button class="ob-qr" type="button" data-action="open-auth">' + ICON.user + '<span>로그인 · 가입</span></button>' +
        '</div>' +
        '<p class="ob-mcard-msg"><b>로그인 후 더 많은</b> 활동과 익명 게시판을 이용할 수 있어요.</p>' +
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

  const hero = '' +
    '<section class="ob-banner-wrap">' +
      '<div class="ob-banner" data-action="go-tab" data-tab="events" data-seg="calendar" role="button" tabindex="0" aria-label="2027-1 개강총회 및 연간 일정 보기">' +
        '<img class="ob-banner-emblem" src="./assets/emblem-gold.png" alt="" aria-hidden="true">' +
        '<span class="ob-new-badge">27-1</span>' +
        '<p class="ob-banner-title">30th<br>HIDRA<br>OPENING</p>' +
        '<p class="ob-banner-sub">개강총회 3/9(화)<br>새내기 환영회 2/25 조정중</p>' +
      '</div>' +
      '<div class="ob-floats">' +
        '<button class="ob-float-pill" type="button" data-action="go-tab" data-tab="recruit">' + ICON.users + '<span>조원 찾기</span></button>' +
        '<button class="ob-float-pill" type="button" data-action="go-tab" data-tab="events" data-seg="calendar">' + ICON.calendar + '<span>행사 일정</span></button>' +
      '</div>' +
    '</section>';

  const quick = '' +
    '<section class="ob-grid-2" aria-label="주요 메뉴">' +
      '<button class="ob-tile" type="button" data-action="go-tab" data-tab="recruit">' +
        '<span class="ob-tile-en">TEAM UP</span><span class="ob-tile-ko">조원 찾기</span>' +
        '<span class="ob-tile-ic blue">' + ICON.users + '</span>' +
      '</button>' +
      '<button class="ob-tile" type="button" data-action="go-tab" data-tab="events">' +
        '<span class="ob-tile-en">CALENDAR</span><span class="ob-tile-ko">행사판 · 일정</span>' +
        '<span class="ob-tile-ic navy">' + ICON.calendar + '</span>' +
      '</button>' +
      '<button class="ob-tile" type="button" data-action="go-tab" data-tab="anon">' +
        '<span class="ob-tile-en">ANONYMOUS</span><span class="ob-tile-ko">익명 게시판 · 회원</span>' +
        '<span class="ob-tile-ic gold">' + ICON.lock + '</span>' +
      '</button>' +
      '<button class="ob-tile" type="button" data-action="open-club" data-club="스꺼러">' +
        '<span class="ob-tile-en">CLUBS</span><span class="ob-tile-ko">모임 · 스꺼러</span>' +
        '<span class="ob-tile-ic orange">' + ICON.bolt + '</span>' +
      '</button>' +
    '</section>' +
    '<section class="ob-subgrid-4" aria-label="소모임 및 연락">' +
      '<button class="ob-mini q-pill-book" type="button" data-action="open-club" data-club="독서클럽"><span class="q-ic">' + ICON.book + '</span><span>독서클럽</span></button>' +
      '<button class="ob-mini q-pill-zoom" type="button" data-action="open-club" data-club="줌공"><span class="q-ic">' + ICON.video + '</span><span>줌공</span></button>' +
      '<button class="ob-mini q-pill-imp" type="button" data-action="open-club" data-club="번개"><span class="q-ic">' + ICON.chat + '</span><span>번개</span></button>' +
      '<button class="ob-mini" type="button" data-action="go-tab" data-tab="comm" data-seg="contact"><span class="q-ic">' + ICON.mail + '</span><span>임원진 연락</span></button>' +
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
        : '<div class="empty-mini"><strong>다가오는 일정이 없어요.</strong>행사판에서 전체 일정을 확인해 보세요.</div>') +
    '</section>';

  const buzzSec = state.member
    ? '<section class="section">' +
        '<div class="section-head"><h2>익명 게시판 <span class="head-lock-inline">학회원 전용</span></h2>' +
          '<button class="link-btn" type="button" data-action="go-tab" data-tab="anon">더 보기 →</button></div>' +
        (anon.length
          ? '<div class="stack">' + anon.map(buzzRowHtml).join('') + '</div>'
          : '<div class="empty-mini"><strong>아직 익명 글이 없어요.</strong>첫 이야기를 남겨 보세요.</div>') +
      '</section>'
    : '<section class="section">' +
        '<div class="section-head"><h2>익명 게시판 <span class="head-lock-inline">학회원 전용</span></h2>' +
          '<button class="link-btn" type="button" data-action="go-tab" data-tab="anon">열기 →</button></div>' +
        '<div class="anon-home-lock">' +
          '<span class="anon-home-lock-ic">' + ICON.lock + '</span>' +
          '<div class="anon-home-lock-copy"><strong>학회원만 볼 수 있는 공간이에요</strong><span>작성자 정보는 저장되지 않아 임원진도 누구인지 알 수 없어요.</span></div>' +
          '<button class="btn btn-primary btn-sm" type="button" data-action="open-auth">로그인</button>' +
        '</div>' +
      '</section>';

  const introLink = '<button class="cal-all" type="button" data-action="open-intro">히드라 소개 · 임원진 · 스터디 보기 →</button>';

  return topBar + greeting + memberCard + hero + quick + noticeCard + recruitSpot + upcomingSec + buzzSec + introLink;
}

/* ============================================================
   10. 뷰 — 조원 찾기
============================================================ */

function viewRecruit() {
  const openCount = state.data.posts.filter(function (p) { return postStatus(p).key !== 'closed'; }).length;
  const sub = state.recruit.sub;
  const actCount = state.member ? (state.myPosts.length + state.myApplications.length) : 0;

  const head = '' +
    '<header class="page-head">' +
      '<div><p class="eyebrow">TEAM BUILDING</p><h1>조원 찾기</h1></div>' +
      '<span class="head-chip">' + openCount + '팀 모집 중</span>' +
    '</header>';

  const seg = '' +
    '<div class="seg seg-2" role="tablist" aria-label="조원 찾기 하위 메뉴">' +
      '<button class="seg-btn' + (sub === 'board' ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (sub === 'board') + '" data-action="recruit-sub" data-sub="board">모집 게시판</button>' +
      '<button class="seg-btn' + (sub === 'activity' ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (sub === 'activity') + '" data-action="recruit-sub" data-sub="activity">내 모집·지원 관리' + (actCount ? '<i class="badge">' + actCount + '</i>' : '') + '</button>' +
    '</div>';

  return head + seg + (sub === 'board' ? recruitBoardHtml() : recruitActivityHtml());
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
    '<div class="chip-scroll" id="recruit-chips">' + chips + '</div>' +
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
        '<button class="btn btn-primary" type="button" data-action="open-auth">로그인 · 회원 가입</button>' +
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
   11. 뷰 — 행사판 (행사 진행판)
============================================================ */

function evSegBtn(key, label, cur) {
  return '<button class="seg-btn' + (cur === key ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (cur === key) + '" data-action="ev-seg" data-seg="' + key + '">' + label + '</button>';
}

function viewEvents() {
  const next = nextEvent();
  const seg = state.events.seg;
  const head = '' +
    '<header class="page-head">' +
      '<div><p class="eyebrow">27-1 EVENTS</p><h1>행사 진행판</h1></div>' +
      (next ? '<span class="head-chip">다음 행사 ' + esc(ddayLabel(next.starts_on)) + '</span>' : '') +
    '</header>';
  const segs = '' +
    '<div class="seg seg-4" role="tablist" aria-label="행사 진행판 하위 메뉴">' +
      evSegBtn('progress', '진행 현황', seg) +
      evSegBtn('timeline', '타임라인', seg) +
      evSegBtn('calendar', '달력', seg) +
      evSegBtn('notices', '공지', seg) +
    '</div>';
  let body;
  if (seg === 'timeline') body = eventsTimelineHtml();
  else if (seg === 'calendar') body = calCardHtml();
  else if (seg === 'notices') body = eventsNoticesHtml();
  else body = eventProgressHtml();
  return head + segs + body;
}

function eventProgressHtml() {
  const next = nextEvent();
  const list = sortedEvents();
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
        (tasks.length
          ? '<div class="nb-progress"><i style="width:' + pct + '%"></i></div><p>준비 체크리스트 ' + done + ' / ' + tasks.length + ' 완료</p>'
          : '') +
      '</div>' +
    '</div>';
  }

  html += '<p class="hint" style="margin:0 2px 10px">행사별 준비 체크리스트와 참여 관심을 확인해요. 체크·관심 표시와 상태 변경은 로그인 후 가능해요.</p>';
  html += sportBannerHtml();

  const cards = list.map(eventCardHtml).join('');
  return html + (cards || '<div class="empty"><strong>등록된 행사가 없어요</strong><p>행사가 등록되면 여기에 표시됩니다.</p></div>');
}

function eventCardHtml(ev) {
  const d = parseDate(ev.starts_on);
  const isMonth = ev.date_precision === 'month';
  const tasks = tasksForEvent(ev.id);
  const doneCnt = tasks.filter(function (t) { return !!t.done; }).length;
  const pct = tasks.length ? Math.round((doneCnt / tasks.length) * 100) : 0;

  let ddayHtml = '';
  if (!isMonth) {
    const n = daysUntil(ev.starts_on);
    const cls = n < 0 ? 'closed' : (n <= 7 ? 'urgent' : 'open');
    ddayHtml = '<span class="dday dday-' + cls + '">' + esc(ddayLabel(ev.starts_on)) + '</span>';
  }

  const dateEl = isMonth
    ? '<div class="ev-date is-month"><b>' + (d.getMonth() + 1) + '월</b><span>예정</span></div>'
    : '<div class="ev-date"><b>' + pad2(d.getDate()) + '</b><span>' + WEEKDAYS[d.getDay()] + '</span></div>';

  const tasksHtml = tasks.length
    ? '<div class="ev-bar"><i style="width:' + pct + '%"></i></div>' + tasks.map(taskRowHtml).join('')
    : '<p class="task-empty">아직 체크리스트가 없어요.' + (state.member ? ' 아래에서 할 일을 추가해 보세요.' : '') + '</p>';

  const linked = (state.data.notices || []).filter(function (n) { return n.event_id === ev.id; });
  const linkedHtml = linked.length
    ? '<div class="ev-linked-wrap">' + linked.map(function (n) {
        return '<button class="ev-linked" type="button" data-action="open-notice" data-id="' + esc(n.id) + '">공지 · ' + esc(n.title) + '</button>';
      }).join('') + '</div>'
    : '';

  const rsvpOn = state.myRsvps.indexOf(ev.id) >= 0;
  const rsvpCount = state.rsvpCounts[ev.id] || 0;

  const statusSel = state.member
    ? '<select class="ev-status-select" data-status-select="' + esc(ev.id) + '" aria-label="행사 상태 변경">' +
        EVENT_STATUSES.map(function (s) {
          return '<option value="' + esc(s) + '"' + (ev.status === s ? ' selected' : '') + '>' + esc(s) + '</option>';
        }).join('') +
      '</select>'
    : '';

  return '' +
    '<article class="ev-card">' +
      '<div class="ev-top">' + dateEl +
        '<div class="ev-main">' +
          '<div class="ev-tags">' + evStatusBadge(ev.status) + eventCatChip(ev.category) +
            (ev.status_note ? '<span class="status-note">' + esc(ev.status_note) + '</span>' : '') + ddayHtml +
          '</div>' +
          '<h3>' + esc(ev.title) + '</h3>' +
          (ev.description ? '<p class="ev-desc">' + esc(ev.description) + '</p>' : '') +
        '</div>' +
      '</div>' +
      '<div class="ev-tasks">' +
        '<div class="ev-tasks-head"><strong>준비 체크리스트</strong><span>' + doneCnt + ' / ' + tasks.length + ' 완료</span></div>' +
        tasksHtml +
        (state.member ? '<button class="task-add" type="button" data-action="open-task-form" data-id="' + esc(ev.id) + '">+ 할 일 추가</button>' : '') +
      '</div>' +
      linkedHtml +
      '<div class="ev-foot">' +
        '<button class="rsvp-btn' + (rsvpOn ? ' on' : '') + '" type="button" data-action="toggle-rsvp" data-id="' + esc(ev.id) + '" aria-pressed="' + rsvpOn + '">' +
          ICON.star + '<span>참여 관심 ' + rsvpCount + '</span>' +
        '</button>' + statusSel +
      '</div>' +
    '</article>';
}

function taskRowHtml(t) {
  const done = !!t.done;
  return '<div class="task-row' + (done ? ' done' : '') + '">' +
    '<button class="task-check" type="button" data-action="toggle-task" data-id="' + esc(t.id) + '" aria-pressed="' + done + '" aria-label="' + esc(t.title) + ' 완료 체크">' + (done ? ICON.check : '') + '</button>' +
    '<span class="task-title">' + esc(t.title) + '</span>' +
    (state.member ? '<button class="task-del" type="button" data-action="delete-task" data-id="' + esc(t.id) + '" aria-label="할 일 삭제">' + ICON.close + '</button>' : '') +
  '</div>';
}

function eventsTimelineHtml() {
  const recurring = recurringEvents();
  const sorted = sortedEvents();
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
    '<div style="margin-top:14px">' +
      (state.member
        ? '<button class="btn btn-primary btn-block" type="button" data-action="open-notice-form">+ 공지 작성</button>'
        : '<p class="hint center">공지 작성은 로그인 후 가능해요.</p>') +
    '</div>';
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
      '<div><p class="eyebrow">MEMBERS ONLY</p><h1>익명 게시판</h1></div>' +
      '<span class="head-chip">학회원 전용</span>' +
    '</header>';
  if (!state.member) {
    return head +
      '<div class="locked-panel anon-lock-panel">' +
        '<div class="locked-icon">' + ICON.lock + '</div>' +
        '<strong>익명 게시판은 학회원만 볼 수 있어요</strong>' +
        '<p>글 목록·본문·댓글 모두 로그인한 학회원에게만 공개됩니다.<br><b>익명 작성 시 이름·학번·계정 정보가 아예 저장되지 않아 임원진·운영자 누구도 작성자를 알 수 없어요.</b></p>' +
        '<div class="anon-lock-actions">' +
          '<button class="btn btn-primary btn-block" type="button" data-action="open-auth">로그인 · 학회원 가입</button>' +
        '</div>' +
        '<p class="hint center" style="margin-top:10px">체험 모드 가입 코드: <b>HIDRA27</b></p>' +
      '</div>';
  }
  return head + anonBoardHtml();
}

function contactBodyHtml() {
  const deptPick = state.contact.dept || '회장단';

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
          '<button class="btn btn-primary" type="button" data-action="open-auth">로그인 · 회원 가입</button>' +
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

  return channels + deptCards + inquirySection + inqList +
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
    '<p class="anon-rule">' + ICON.lock + '<span><b>완전 익명 보장:</b> 익명 작성 시 이름·학번·계정 정보가 저장되지 않아 임원진·운영자 누구도 작성자를 알 수 없어요. (상호 존중 · 실명 비방 금지)</span></p>' +
    '<div class="search-wrap">' +
      '<span class="search-ic">' + ICON.search + '</span>' +
      '<input id="anon-search" class="search-input" type="search" placeholder="익명 게시판 검색" value="' + esc(c.anonQ) + '" autocomplete="off" aria-label="익명 게시판 검색">' +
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
        '<button class="anon-hide" type="button" data-action="hide-anon" data-id="' + esc(p.id) + '">' + ICON.flag + '<span>숨기기</span></button>' +
      '</div>' +
    '</article>';
}

function commentHtml(c) {
  return '<div class="comment">' +
    '<div class="comment-head"><strong>' + esc(anonName(c)) + '</strong>' + (c.is_anonymous === false ? '<span class="chip-ghost">이름 공개</span>' : '') + sampleTag(c.is_sample) +
      '<time>' + esc(timeAgo(c.created_at)) + '</time></div>' +
    '<p>' + esc(c.body) + '</p>' +
  '</div>';
}

function renderAnonSheet(post) {
  const liked = state.myAnonLikes.indexOf(post.id) >= 0;
  const comments = (state.anonComments && state.anonComments.postId === post.id) ? state.anonComments.list : [];
  const commentsHtml = comments.length
    ? comments.map(commentHtml).join('')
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
      (post.is_sample ? '<p class="sample-note">예시 글입니다. 실제 익명 게시판 글이 아니에요.</p>' : '') +
      '<div class="anon-foot" style="border-top:0;padding-top:0;margin-top:12px">' +
        '<button class="like-btn' + (liked ? ' on' : '') + '" type="button" data-action="toggle-anon-like" data-id="' + esc(post.id) + '" aria-pressed="' + liked + '">' +
          ICON.heart + '<span>공감 ' + (Number(post.likes) || 0) + '</span></button>' +
        '<span class="anon-count">' + ICON.chat + '<span>댓글 ' + comments.length + '</span></span>' +
      '</div>' +
      '<div class="detail-block"><h4>댓글</h4><div class="comment-list" id="anon-comment-list">' + commentsHtml + '</div>' + formHtml + '</div>' +
      '<div class="detail-actions"><button class="btn btn-ghost" type="button" data-action="close-sheet">닫기</button></div>' +
    '</div>';

  openSheet({ eyebrow: '익명 게시판', title: '익명 글', bodyHtml: bodyHtml });
}

async function openAnonSheet(postId) {
  if (!state.member) {
    requireMember('익명 게시판은 로그인한 학회원만 볼 수 있어요.');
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
  return '<button type="button" class="' + cls + '" data-action="toggle-stamp" data-n="' + n + '" aria-label="' + n + '번 스탬프" aria-pressed="' + done + '">' +
    '<span class="stamp-num">' + (done ? '✓' : String(n)) + '</span>' + tag +
  '</button>';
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
  if (p.student_id) parts.push('학번 ' + p.student_id);
  if (p.major) parts.push(p.major);
  if (p.cohort) parts.push(p.cohort);
  return parts.join(' · ');
}

function viewProfile() {
  const p = state.profile;
  const dc = deptColor(p.dept);
  const phoneTxt = (state.member && state.memberObj && state.memberObj.phone) ? formatPhone(state.memberObj.phone) : '';
  const idLine = profileIdLine();
  const metaLine = (phoneTxt ? phoneTxt + (idLine ? ' · ' + idLine : '') : idLine) || '학번 · 전공 · 기수를 입력해 보세요';
  const interestTags = (p.interests || []).map(function (t) { return '<span class="profile-tag">' + esc(t) + '</span>'; }).join('');
  const phoneTag = state.member ? '<span class="profile-tag">전화번호 ' + (p.show_phone ? '공개 허용' : '비공개') + '</span>' : '';

  const head = '' +
    '<header class="page-head"><div><p class="eyebrow">PROFILE</p><h1>프로필</h1></div>' +
    '<span class="head-chip gold">27-1</span></header>';

  const profileHead = '' +
    '<section class="profile-head">' +
      '<div class="profile-avatar">' + esc(p.name ? p.name.slice(0, 1) : 'H') + '</div>' +
      '<div class="profile-info">' +
        '<p class="profile-eyebrow">HIDRA MEMBER</p>' +
        '<h2 class="profile-name">' + esc(p.name || '이름을 설정해 주세요') + '</h2>' +
        '<p class="profile-meta">' + esc(metaLine) + '</p>' +
        '<button class="profile-badge' + (state.member ? ' on' : '') + '" type="button" data-action="' + (state.member ? 'open-account' : 'open-auth') + '">' +
          (state.member ? ICON.check : ICON.lock) +
          '<span>' + (state.member ? '로그인됨 · 내 계정' : '로그인 · 회원 가입') + '</span>' +
        '</button>' +
        ((interestTags || phoneTag) ? '<div class="profile-tags">' + interestTags + phoneTag + '</div>' : '') +
      '</div>' +
    '</section>' +
    '<div class="quick-actions">' +
      '<button class="qa" type="button" data-action="edit-profile"><span class="qa-ic">' + ICON.edit + '</span><div><strong>프로필 수정</strong><small>이름·학번·전공·관심분야</small></div></button>' +
      '<button class="qa" type="button" data-action="go-tab" data-tab="recruit" data-sub="activity"><span class="qa-ic">' + ICON.users + '</span><div><strong>내 모집·지원 관리</strong><small>지원자 관리 · 지원 현황</small></div></button>' +
    '</div>';

  /* 임원진 콘솔 입장 — 임원진은 바로 입장, 일반 회원은 조용한 인증 링크만 */
  const adminEntry = isExecutive()
    ? '<button class="admin-entry" type="button" data-action="open-admin">' +
        '<span class="admin-entry-ic">' + ICON.shield + '</span>' +
        '<span class="admin-entry-body"><strong>임원진 관리</strong><small>회원 · 문의 · 공지 · 행사 · 스탬프 · 글 관리</small></span>' +
        '<span class="admin-entry-badge">EXECUTIVE</span>' +
      '</button>'
    : (state.member
        ? '<button class="admin-quiet-link" type="button" data-action="open-admin">' + ICON.lock + '<span>임원진 인증 · 승격 코드 입력</span></button>'
        : '');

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
        '<button class="btn btn-primary" type="button" data-action="open-auth">로그인 · 회원 가입</button>' +
      '</div>';
  }

  /* 3D 학회원증 */
  const front = '' +
    '<div class="card-face card-front">' +
      '<div class="card-frame" aria-hidden="true"></div>' +
      '<div class="cf-top">' +
        '<img class="cf-emblem" src="./assets/emblem-gold.png" alt="" width="64" height="64">' +
        '<div class="cf-title">' +
          '<p class="cf-eyebrow">OFFICIAL MEMBER · 27-1</p>' +
          '<p class="cf-brand">HIDRA</p>' +
          '<p class="cf-sub">Hanyang IC Design Research Association · 한양대 ERICA 전자공학부</p>' +
        '</div>' +
        '<div class="cf-est"><span class="est-pill">EST. 1998</span><span class="est-sub">30TH ANNIVERSARY</span></div>' +
      '</div>' +
      '<div class="cf-line" aria-hidden="true"></div>' +
      '<div class="cf-mid">' +
        '<div class="cf-name-block">' +
          '<p class="cf-label">MEMBER</p>' +
          '<p class="cf-name' + (p.name ? '' : ' is-empty') + '">' + esc(p.name || '이름을 입력하세요') + '</p>' +
          '<p class="cf-id">' + esc(profileIdLine() || '학번 · 전공 · 기수 미입력') + '</p>' +
        '</div>' +
        '<div class="cf-dept">' +
          '<p class="cf-label">DEPARTMENT</p>' +
          '<span class="cf-dept-badge" style="--dept:' + dc + '">' + esc(p.dept || '부서 미선택') + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="cf-bottom"><span>IG @hidra.__.official</span><span>제30대(30기) 임원진 · 27-1</span></div>' +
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

  const cardSection = '' +
    '<section class="section" id="member-card-section">' +
      '<div class="section-head"><h2>27-1 디지털 학회원증</h2><span class="section-meta">제30대(30기)</span></div>' +
      '<div class="card-scene">' +
        '<div class="card3d' + (p.flipped ? ' flipped' : '') + '" id="member-card" data-action="flip-card" title="눌러서 앞면·뒷면 뒤집기">' +
          front + back +
        '</div>' +
      '</div>' +
      '<div class="card-tools">' +
        '<button class="btn btn-gold" type="button" data-action="flip-card">' + (p.flipped ? '앞면 보기' : '카드 뒤집기 (스탬프)') + '</button>' +
        '<button class="btn btn-ghost" type="button" data-action="edit-profile">정보 수정</button>' +
      '</div>' +
      '<button class="btn btn-primary btn-block" type="button" data-action="open-stamp-add" style="margin-top:8px">' + ICON.camera + '<span>스탬프 적립 · 사진 인증</span></button>' +
      '<p class="hint center">앞면·뒷면을 눌러 뒤집고, 뒷면 스탬프를 눌러 활동을 기록해 보세요. 스탬프는 이 기기에 저장돼요.</p>' +
    '</section>' +
    '<section class="section">' +
      '<div class="section-head"><h2>활동 스탬프 혜택</h2><span class="section-meta" id="stamp-count">' + p.stamps.length + ' / 10</span></div>' +
      '<div class="panel" id="card-milestones">' + cardMilestonesHtml() + '</div>' +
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
      '<div class="section-head"><h2>데이터 백업</h2><span class="section-meta">운영진용</span></div>' +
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

  return head + profileHead + stats + adminEntry + summary + cardSection + introLink + backup;
}

/* ============================================================
   14. 뷰 — 히드라 소개 (전용 서브뷰)
============================================================ */

function introContentHtml() {
  const intro = '' +
    '<section class="panel intro-panel">' +
      '<div class="intro-top">' +
        '<img class="intro-emblem intro-emblem-ivory" src="./assets/emblem-ivory.png" alt="HIDRA 엠블럼" width="70" height="70">' +
        '<div>' +
          '<p class="intro-kicker">EST. 1998 · 30TH ANNIVERSARY</p>' +
          '<h2 class="intro-name">HIDRA</h2>' +
          '<p class="intro-full">Hanyang IC Design Research Association</p>' +
          '<p class="intro-sub">한양대 ERICA 전자공학부 전공학회 · 제30대(30기) 임원진 · 27-1</p>' +
        '</div>' +
      '</div>' +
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
      '<div class="section-head"><h2>부서 · 임원진</h2><span class="section-meta">5개 부서 · 16명</span></div>' +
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
              ? '조원 모집글 작성 · 지원 · 문의 · 익명 게시판 글쓰기·댓글 · 지원자 연락처 확인이 가능해요.'
              : '구경은 누구나! 글쓰기·지원·문의·익명 글쓰기·연락처 확인은 로그인이 필요해요.') + '</p>' +
          '</div>' +
        '</div>' +
        (state.member
          ? '<button class="btn btn-ghost btn-block" type="button" data-action="logout">로그아웃</button>'
          : '<button class="btn btn-primary btn-block" type="button" data-action="open-auth">로그인 · 회원 가입</button>') +
        (state.store && state.store.mode === 'demo'
          ? '<p class="hint hint-code">데모 안내: 로그인 시트의 <b>데모 체험 계정</b>으로 바로 시작하거나 가입 코드 <b>' + esc(CONFIG.DEMO_CODE) + '</b> 로 가입하세요. <span>— 데모 전용이에요. 실제 배포 전에 Supabase에서 새 코드로 바꿔 주세요.</span></p>'
          : '<p class="hint">초대 코드는 운영진이 공유한 코드를 입력해 주세요.</p>') +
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
      '<div class="section-head"><h2>HIDRA 공식 엠블럼</h2><span class="section-meta">30주년 · 4종</span></div>' +
      '<div class="emblem-grid">' +
        '<div class="emblem-tile dark"><img src="./assets/emblem-round.png" alt="A안 네이비·골드 엠블럼" width="76" height="76"><span>A안 · 네이비×골드</span></div>' +
        '<div class="emblem-tile"><img src="./assets/emblem-ivory.png" alt="B안 아이보리·네이비 엠블럼" width="76" height="76"><span>B안 · 아이보리×네이비</span></div>' +
        '<div class="emblem-tile sky"><img src="./assets/emblem-navy-line.png" alt="C안 투명 네이비 라인 엠블럼" width="76" height="76"><span>C안 · 투명 네이비</span></div>' +
        '<div class="emblem-tile dark"><img src="./assets/emblem-gold.png" alt="D안 투명 골드 라인 엠블럼" width="76" height="76"><span>D안 · 투명 골드</span></div>' +
      '</div>' +
    '</section>';

  return intro + emblems + sportBannerHtml() + studies + dept + install + member + server + foot;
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
   14-b. 뷰 — 스꺼러 (운동·친목 소모임 · 전용 서브뷰)
============================================================ */

function sportBannerHtml() {
  return '<button class="sport-banner" type="button" data-action="open-club" data-club="스꺼러">' +
    '<span class="sport-banner-ic">' + ICON.bolt + '</span>' +
    '<span class="sport-banner-body"><strong>모임 · 스꺼러 · 독서클럽 · 줌공 · 번개</strong><small>운동(스꺼러) · 독서클럽 · 줌공 · 번개 모집 보드</small></span>' +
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
      ? '<p class="meetup-place">' + ICON.video + '<span>Zoom · ' + esc(m.zoom_link) + '</span></p>'
      : '<p class="meetup-place">' + ICON.video + '<span>Zoom 링크 · 로그인 후 공개</span></p>';
  }
  return '' +
    '<article class="meetup-card" style="--club:' + cfg.color + ';--club-soft:' + cfg.soft + '">' +
      '<div class="meetup-top">' +
        '<div class="post-tags">' +
          '<span class="tag" style="--tag-color:' + cfg.color + ';--tag-bg:' + cfg.soft + '">' + esc(m.sport || cfg.sports[0]) + '</span>' +
          sampleTag(m.is_sample) +
          '<span class="chip-ghost">' + esc(String(m.meet_date || '').slice(5, 7)) + '/' + esc(String(m.meet_date || '').slice(8, 10)) + ' ' + esc(m.meet_time || '') + '</span>' +
        '</div>' +
        (dday ? '<span class="dday ' + dcls + '">' + esc(dday) + '</span>' : '') +
      '</div>' +
      '<h3>' + esc(m.title) + '</h3>' +
      '<p class="meetup-place">' + ICON.pin + '<span>장소 · ' + esc(m.place || '미정') + '</span></p>' +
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

function zoomCheckinCardHtml() {
  const on = !!state.zoomMine;
  const cnt = Number(state.zoomCount) || 0;
  return '' +
    '<section class="zoom-check" aria-live="polite">' +
      '<div class="zoom-check-in">' +
        '<span class="zoom-dot' + (on ? ' on' : '') + '"></span>' +
        '<div><p class="zoom-eye">ZOOM LIVE · 매달 상시</p>' +
        '<h3>' + (on ? '지금 줌공 참여중' : '오늘 줌공에 참여 중인가요?') + '</h3>' +
        '<p class="zoom-sub">오늘 참여중 <b>' + cnt + '명</b> · 버튼을 눌러 참여 상태를 표시해요.</p></div>' +
      '</div>' +
      '<button class="btn ' + (on ? 'btn-ghost' : 'btn-primary') + ' btn-block" type="button" data-action="zoom-checkin">' + (on ? '참여 해제하기' : '지금 줌공 참여중') + '</button>' +
      '<p class="zoom-note">줌 링크는 운영진이 공지로 공유해요. 로그인하면 각 일정 카드의 Zoom 링크 자리도 볼 수 있어요.</p>' +
    '</section>';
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
        return '<button class="seg-btn' + (seg === k ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (seg === k) + '" data-action="club-seg" data-seg="' + esc(k) + '" style="--club-c:' + c.color + '">' + esc(k === '줌공' ? '줌공' : k) + '</button>';
      }).join('') +
    '</div>';

  const hero = '' +
    '<section class="sport-hero" style="--club:' + cfg.color + ';--club-grad:' + cfg.grad + '">' +
      '<div class="sport-hero-top"><span class="sport-badge">' + esc(cfg.badge) + '</span><span class="sport-leads">' + esc(cfg.leads) + '</span></div>' +
      '<h2>' + esc(cfg.title) + ' <span>' + esc(cfg.sub) + '</span></h2>' +
      '<p>' + esc(cfg.desc) + '</p>' +
    '</section>';

  const sports = cfg.sports || [];
  const chips = sports.length > 1
    ? ['전체'].concat(sports).map(function (sp) {
        return '<button class="chip' + (state.sport.sport === sp ? ' active sport-active' : '') + '" style="' + (state.sport.sport === sp ? 'background:' + cfg.color + ';border-color:' + cfg.color : '') + '" type="button" data-action="sport-filter" data-sport="' + esc(sp) + '">' + esc(sp) + '</button>';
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
      (state.member
        ? '<button class="btn btn-soft btn-block" type="button" data-action="open-sport-note-form" style="margin-top:10px">+ ' + esc(cfg.noteFormBtn) + '</button>'
        : '<p class="hint center">' + esc(cfg.noteFormBtn) + '은 로그인 후 가능해요.</p>') +
    '</section>';

  const fab = '<button class="fab fab-orange" type="button" style="background:' + cfg.color + ';box-shadow:0 16px 30px -10px ' + cfg.color + 'aa" data-action="open-meetup-form">' + ICON.plus + '<span>' + esc(cfg.formBtn) + '</span></button>';

  return head + segs + hero + (seg === '줌공' ? zoomCheckinCardHtml() : '') + board + notesHtml + fab;
}

function openJoinMeetupSheet(m) {
  const cfg = clubCfg(meetupClub(m));
  openSheet({
    eyebrow: cfg.title,
    title: '참가 신청',
    bodyHtml: '' +
      '<p class="form-hint" style="margin-top:4px"><b>' + esc(m.title) + '</b><br>' + esc(m.meet_date) + ' ' + esc(m.meet_time || '') + ' · ' + esc(m.place || '') + ' · ' + sportJoined(m) + '/' + (Number(m.capacity) || 6) + '명</p>' +
      (meetupClub(m) === '줌공' && m.zoom_link ? '<p class="form-hint">Zoom · <b>' + esc(m.zoom_link) + '</b></p>' : '') +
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
        '<label class="field"><span>설명 (선택)</span><textarea name="description" maxlength="600" rows="4" placeholder="' + esc(cfg.descPlaceholder) + '"></textarea></label>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">' + esc(cfg.formBtn) + '</button></div>' +
      '</form>',
  });
}

function openSportNoteFormSheet() {
  const seg = CLUBS[state.club.seg] ? state.club.seg : '스꺼러';
  const cfg = clubCfg(seg);
  openSheet({
    eyebrow: 'CLUB NOTE · ' + cfg.title,
    title: cfg.noteFormBtn,
    bodyHtml: '' +
      '<form data-form="sport-note" data-club="' + esc(seg) + '">' +
        '<div class="field"><span>분류 <b>*</b></span><div class="chip-wrap">' + ['기록', '공지'].map(function (k, i) {
          return '<label class="chip-check"><input type="radio" name="kind" value="' + esc(k) + '"' + (i === 0 ? ' checked' : '') + '><span>' + esc(k) + '</span></label>';
        }).join('') + '</div></div>' +
        '<label class="field"><span>제목 <b>*</b></span><input name="title" maxlength="80" placeholder="제목" required></label>' +
        '<label class="field"><span>내용 <b>*</b></span><textarea name="body" maxlength="1200" rows="5" placeholder="' + esc(cfg.notePlaceholder) + '" required></textarea></label>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">올리기</button></div>' +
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
   14-c. 임원진 전용 콘솔 (#admin)
============================================================ */

const ADMIN_SEGS = [
  { key: 'overview', label: '요약' },
  { key: 'members', label: '회원·코드' },
  { key: 'inquiries', label: '문의함' },
  { key: 'events', label: '공지·행사' },
  { key: 'stamps', label: '스탬프' },
  { key: 'posts', label: '글 관리' },
];

function viewAdmin() {
  const head = '' +
    '<header class="page-head">' +
      '<div><p class="eyebrow">EXECUTIVE CONSOLE</p><h1>임원진 콘솔</h1></div>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-action="close-subview">← 돌아가기</button>' +
    '</header>';

  if (!isExecutive()) return head + adminLockHtml();

  const seg = state.admin.seg || 'overview';
  const segs = '<div class="admin-segs" role="tablist" aria-label="임원진 콘솔 메뉴">' +
    ADMIN_SEGS.map(function (s) {
      const on = seg === s.key;
      return '<button class="admin-seg' + (on ? ' active' : '') + '" type="button" role="tab" aria-selected="' + on + '" data-action="admin-seg" data-seg="' + s.key + '">' + esc(s.label) + '</button>';
    }).join('') + '</div>';

  const hero = '<section class="admin-hero">' +
    '<span class="admin-hero-ic">' + ICON.shield + '</span>' +
    '<div class="admin-hero-body">' +
      '<p class="admin-hero-kicker">EXECUTIVE · ' + esc((state.memberObj && state.memberObj.name) || '임원진') + '</p>' +
      '<h2>임원진 전용 콘솔</h2>' +
      '<p>회원·문의·공지·행사·스탬프·글을 관리해요. 익명 글·댓글은 작성자 정보 없이 <b>삭제만</b> 할 수 있어요.</p>' +
    '</div>' +
    '<span class="admin-hero-badge">EXEC</span>' +
  '</section>';

  let body = '';
  if (state.admin.loading && state.admin.loadedSeg !== seg) {
    body = '<div class="adm-loading">불러오는 중…</div>';
  } else if (seg === 'members') body = adminMembersHtml();
  else if (seg === 'inquiries') body = adminInquiriesHtml();
  else if (seg === 'events') body = adminEventsHtml();
  else if (seg === 'stamps') body = adminStampsHtml();
  else if (seg === 'posts') body = adminPostsHtml();
  else body = adminOverviewHtml();

  return head + segs + hero + body;
}

function adminLockHtml() {
  if (!state.member) {
    return '<div class="locked-panel admin-lock">' +
      '<div class="locked-icon">' + ICON.shield + '</div>' +
      '<strong>임원진 전용 콘솔이에요</strong>' +
      '<p>이 화면은 <b>role = executive</b> 임원진 계정으로 로그인했을 때만 열려요. 회원 관리·문의 답변·공지/행사·스탬프·글 관리는 모두 서버에서 임원진 권한을 확인해요.</p>' +
      '<button class="btn btn-primary" type="button" data-action="open-auth">임원진 계정으로 로그인</button>' +
    '</div>';
  }
  const demo = state.store && state.store.mode === 'demo';
  return '<div class="locked-panel admin-lock">' +
    '<div class="locked-icon">' + ICON.lock + '</div>' +
    '<strong>임원진 전용 콘솔이에요</strong>' +
    '<p>지금 로그인한 계정(<b>' + esc((state.memberObj && state.memberObj.name) || '회원') + '</b>)은 일반 회원 권한이에요. 임원진이 공유한 <b>임원진 승격 코드</b>가 있으면 아래에서 한 번만 입력하면 돼요.</p>' +
    '<details class="admin-promote">' +
      '<summary>임원진 코드로 승격</summary>' +
      '<form data-form="exec-promote">' +
        '<label class="field"><span>임원진 승격 코드 <b>*</b></span><input name="code" type="password" maxlength="64" placeholder="임원진에게 받은 코드" autocomplete="off" required></label>' +
        (demo
          ? '<p class="form-hint">데모 체험용 임원진 코드: <b>' + esc(CONFIG.DEMO_EXEC_CODE) + '</b> (데모 전용 · 실제 배포에서는 사용되지 않아요)</p>'
          : '<p class="form-hint">코드를 입력하면 이 계정이 임원진(executive)으로 승격돼요.</p>') +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-dark btn-block" type="submit">임원진으로 승격하기</button></div>' +
      '</form>' +
    '</details>' +
  '</div>';
}

function adminOverviewHtml() {
  const o = state.admin.overview || {};
  const n = function (k) { return Number(o[k]) || 0; };
  const kpis = [
    { label: '전체 학회원', value: n('total_members'), sub: '임원진 ' + n('executive_count') + '명', go: 'members' },
    { label: '임원진', value: n('executive_count'), sub: 'role = executive', go: 'members' },
    { label: '모집 중 팀', value: n('open_posts'), sub: '조원 찾기', go: 'posts' },
    { label: '미답변 문의', value: n('pending_inquiries'), sub: '임원진 연락', go: 'inquiries', hot: n('pending_inquiries') > 0 },
    { label: '스탬프 확인 대기', value: n('pending_stamp_requests'), sub: '사진 인증', go: 'stamps', hot: n('pending_stamp_requests') > 0 },
    { label: '익명 게시글', value: n('anon_post_count'), sub: '작성자 정보 없음', go: 'posts' },
  ];
  const kpiHtml = '<section class="adm-kpi-grid">' + kpis.map(function (k) {
    return '<button class="adm-kpi' + (k.hot ? ' hot' : '') + '" type="button" data-action="admin-seg" data-seg="' + k.go + '">' +
      '<span>' + esc(k.label) + '</span><b>' + k.value + '</b><small>' + esc(k.sub) + '</small></button>';
  }).join('') + '</section>';

  const sampleTotal = n('sample_posts') + n('sample_notices') + n('sample_anon_posts') + n('sample_anon_comments') + n('sample_sport_meetups') + n('sample_sport_notes');
  const sampleRows = [
    ['조원 찾기 글', n('sample_posts')],
    ['공지', n('sample_notices')],
    ['익명 글', n('sample_anon_posts')],
    ['익명 댓글', n('sample_anon_comments')],
    ['모임·번개', n('sample_sport_meetups')],
    ['모임 기록·공지', n('sample_sport_notes')],
  ];
  const sampleCard = '<section class="section">' +
    '<div class="section-head"><h2>[예시] 데이터 정리</h2><span class="section-meta">총 ' + sampleTotal + '건</span></div>' +
    '<div class="adm-card">' +
      '<p class="adm-note">' + ICON.info + '<span><b>is_sample = true</b> 인 예시 글만 골라 지워요. 실제 27-1 <b>행사 일정</b>과 <b>준비 체크리스트</b>, 스터디는 지우지 않아요.</span></p>' +
      '<div class="adm-sample-grid">' + sampleRows.map(function (r) {
        return '<div class="adm-sample-row"><span>' + esc(r[0]) + '</span><b>' + r[1] + '건</b></div>';
      }).join('') + '</div>' +
      '<button class="btn btn-danger-ghost btn-block" type="button" data-action="purge-samples"' + (sampleTotal ? '' : ' disabled') + '>' + (sampleTotal ? '[예시] 데이터 ' + sampleTotal + '건 한 번에 정리' : '정리할 [예시] 데이터가 없어요') + '</button>' +
    '</div></section>';

  const codeCard = '<section class="section">' +
    '<div class="section-head"><h2>코드 설정 상태</h2></div>' +
    '<div class="adm-card">' +
      '<div class="adm-code-status"><span>학회원 가입 코드</span><b class="adm-pill ' + (o.has_member_code ? 'done' : 'open') + '">' + (o.has_member_code ? '설정됨' : '미설정') + '</b></div>' +
      '<div class="adm-code-status"><span>임원진 승격 코드</span><b class="adm-pill ' + (o.has_exec_code ? 'done' : 'open') + '">' + (o.has_exec_code ? '설정됨' : '미설정') + '</b></div>' +
      '<button class="btn btn-soft btn-block" type="button" data-action="admin-seg" data-seg="members">회원 · 코드 관리로 이동</button>' +
    '</div></section>';

  return kpiHtml + sampleCard + codeCard;
}

function adminMembersHtml() {
  const o = state.admin.overview || {};
  const demo = state.store && state.store.mode === 'demo';
  const members = state.admin.members || [];
  const execCount = members.filter(function (m) { return m.role === 'executive'; }).length;

  const codePanel = '<section class="section">' +
    '<div class="section-head"><h2>가입 · 승격 코드</h2><span class="section-meta">bcrypt 해시로만 저장</span></div>' +
    '<div class="adm-card">' +
      '<form data-form="admin-member-code">' +
        '<label class="field" style="margin-top:0"><span>새 학회원 가입 코드 <b>*</b> (4자 이상)</span><input name="code" maxlength="64" placeholder="새 가입 코드" autocomplete="off" autocapitalize="characters" required></label>' +
        '<p class="form-hint">현재 상태: <b>' + (o.has_member_code ? '설정됨' : '미설정') + '</b> · 바꾸면 다음 가입부터 새 코드가 적용돼요.</p>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">학회원 가입 코드 변경</button></div>' +
      '</form>' +
      '<form data-form="admin-exec-code" style="margin-top:16px;padding-top:14px;border-top:1px dashed var(--line)">' +
        '<label class="field" style="margin-top:0"><span>새 임원진 승격 코드 <b>*</b> (6자 이상)</span><input name="code" maxlength="64" placeholder="새 임원진 승격 코드" autocomplete="off" required></label>' +
        '<p class="form-hint">현재 상태: <b>' + (o.has_exec_code ? '설정됨' : '미설정') + '</b> · 이 코드를 아는 로그인 회원은 프로필 → 임원진 인증에서 <b>본인 계정을 승격</b>할 수 있어요. 신중하게 공유하세요.</p>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-dark btn-block" type="submit">임원진 승격 코드 변경</button></div>' +
      '</form>' +
      (demo ? '<p class="form-hint">데모 모드 — 기본 학회원 코드 <b>' + esc(CONFIG.DEMO_CODE) + '</b> · 기본 임원진 코드 <b>' + esc(CONFIG.DEMO_EXEC_CODE) + '</b> (둘 다 데모 전용)</p>' : '') +
    '</div></section>';

  const rowHtml = function (m) {
    const isExec = m.role === 'executive';
    const nextRole = isExec ? 'member' : 'executive';
    return '<article class="adm-row">' +
      '<div class="adm-row-main">' +
        '<div class="adm-row-title"><strong>' + esc(m.name || '(이름 없음)') + '</strong>' +
          '<span class="adm-pill ' + (isExec ? 'exec' : 'member') + '">' + (isExec ? '임원진' : '회원') + '</span></div>' +
        '<p class="adm-row-sub">' + esc(m.student_id || '학번 미입력') + (m.dept ? ' · ' + esc(m.dept) : '') + ' · ' + esc(m.phone_masked || '') + '</p>' +
        '<p class="adm-row-sub">가입 ' + esc(fmtShortDate(m.created_at)) + (m.show_phone ? ' · 전화번호 공개 허용' : '') + '</p>' +
      '</div>' +
      '<div class="adm-row-actions">' +
        '<button class="btn ' + (isExec ? 'btn-ghost' : 'btn-soft') + ' btn-sm" type="button" data-action="admin-role-open" data-id="' + esc(m.id) + '" data-role="' + nextRole + '" data-name="' + esc(m.name || '') + '">' + (isExec ? '회원으로' : '임원진로') + '</button>' +
      '</div>' +
    '</article>';
  };

  const listPanel = '<section class="section">' +
    '<div class="section-head"><h2>회원 목록</h2><span class="section-meta">' + members.length + '명 · 임원진 ' + execCount + '명</span></div>' +
    (members.length
      ? '<div class="stack">' + members.map(rowHtml).join('') + '</div>'
      : '<div class="adm-empty">아직 가입한 회원이 없어요.</div>') +
    '<p class="hint">전화번호는 <b>010-****-1234</b> 형태로 마스킹돼서만 보여요. 마지막 남은 임원진은 회원으로 내릴 수 없어요.</p>' +
  '</section>';

  return codePanel + listPanel;
}

function adminInquiriesHtml() {
  const all = state.admin.inquiries || [];
  const filter = state.admin.inqFilter || 'all';
  const isDone = function (i) { return !!(i.replied_at || i.reply) || i.status === '답변완료' || i.status === 'done'; };
  const pending = all.filter(function (i) { return !isDone(i); });
  const doneList = all.filter(isDone);
  const list = filter === 'pending' ? pending : (filter === 'done' ? doneList : all);

  const chips = '<div class="chip-scroll">' +
    [['all', '전체', all.length], ['pending', '대기', pending.length], ['done', '완료', doneList.length]].map(function (c) {
      return '<button class="chip' + (filter === c[0] ? ' active' : '') + '" type="button" data-action="admin-inq-filter" data-filter="' + c[0] + '">' + c[1] + ' ' + c[2] + '</button>';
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
        '<button class="btn ' + (done ? 'btn-ghost' : 'btn-primary') + ' btn-sm" type="button" data-action="admin-reply-open" data-id="' + esc(i.id) + '">' + (done ? '답변 수정' : '답변 작성') + '</button>' +
      '</div>' +
    '</article>';
  };

  return chips +
    (list.length
      ? '<div class="stack">' + list.map(cardHtml).join('') + '</div>'
      : '<div class="adm-empty">' + (filter === 'pending' ? '답변 대기 중인 문의가 없어요.' : '문의가 없어요.') + '</div>') +
    '<p class="hint">답변을 등록하면 학회원의 <b>보낸 문의 내역</b>에 임원진 답변과 상태가 함께 표시돼요.</p>';
}

function adminEventsHtml() {
  const notices = sortedNotices();
  const events = (state.data.events || []).slice().sort(function (a, b) {
    return (a.sort_order || 0) - (b.sort_order || 0) || String(a.starts_on || '').localeCompare(String(b.starts_on || ''));
  });

  const noticeCard = '<section class="section">' +
    '<div class="section-head"><h2>공지 관리</h2><span class="section-meta">' + notices.length + '개</span></div>' +
    '<button class="btn btn-primary btn-block" type="button" data-action="admin-notice-form">+ 공지 작성</button>' +
    '<div class="stack" style="margin-top:10px">' +
      (notices.length ? notices.map(function (n) {
        return '<article class="adm-row">' +
          '<div class="adm-row-main">' +
            '<div class="adm-row-title">' + noticeCatChip(n.category) + sampleTag(n.is_sample) + (n.pinned ? '<span class="pin">고정</span>' : '') + '</div>' +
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
  '</section>';

  const eventCards = events.map(function (ev) {
    const tasks = tasksForEvent(ev.id);
    const doneCnt = tasks.filter(function (t) { return !!t.done; }).length;
    const dateTxt = ev.date_precision === 'month' ? (ev.date_label || (ev.starts_on ? fmtShortDate(ev.starts_on).slice(0, 7) : '월 예정')) : fmtShortDate(ev.starts_on);
    return '<article class="adm-event">' +
      '<div class="adm-event-top">' +
        '<div class="adm-row-main">' +
          '<div class="adm-row-title">' + evStatusBadge(ev.status) + eventCatChip(ev.category) + (ev.status_note ? '<span class="status-note">' + esc(ev.status_note) + '</span>' : '') + '</div>' +
          '<h3 class="adm-row-h">' + esc(ev.title) + '</h3>' +
          '<p class="adm-row-sub">' + esc(dateTxt) + (ev.date_label ? ' · ' + esc(ev.date_label) : '') + ' · 체크리스트 ' + doneCnt + '/' + tasks.length + '</p>' +
          (ev.description ? '<p class="adm-row-body">' + esc(ev.description) + '</p>' : '') +
        '</div>' +
        '<div class="adm-row-actions">' +
          '<button class="btn btn-soft btn-sm" type="button" data-action="admin-event-edit" data-id="' + esc(ev.id) + '">수정</button>' +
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

  const eventCard = '<section class="section">' +
    '<div class="section-head"><h2>행사 관리</h2><span class="section-meta">' + events.length + '개 · 27-1 일정</span></div>' +
    '<div class="stack">' + (eventCards || '<div class="adm-empty">등록된 행사가 없어요.</div>') + '</div>' +
    '<p class="hint">상태·상태 메모·날짜·날짜 라벨·설명을 수정하고, 준비 체크리스트를 추가·토글·삭제할 수 있어요.</p>' +
  '</section>';

  return noticeCard + eventCard;
}

function adminStampsHtml() {
  const codes = state.admin.stampCodes || [];
  const reqs = state.admin.stampRequests || [];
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

function adminPostsHtml() {
  const tab = state.admin.postTab || 'recruit';
  const tabs = '<div class="seg seg-3" role="tablist" aria-label="글 관리 분류">' +
    [['recruit', '조원 찾기'], ['anon', '익명 게시판'], ['sport', '모임·번개']].map(function (t) {
      const on = tab === t[0];
      return '<button class="seg-btn' + (on ? ' active' : '') + '" type="button" role="tab" aria-selected="' + on + '" data-action="admin-post-tab" data-tab="' + t[0] + '">' + t[1] + '</button>';
    }).join('') + '</div>';

  let body = '';
  if (tab === 'anon') {
    const posts = (state.data.anonPosts || []).slice().sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
    body = '<p class="adm-note">' + ICON.mask + '<span><b>익명 유지:</b> 익명 글·댓글에는 작성자(회원 id·이름·학번) 컬럼이 애초에 없어요. 임원진도 작성자를 볼 수 없고, <b>삭제만</b> 할 수 있어요.</span></p>' +
      '<div class="stack" style="margin-top:10px">' + (posts.length ? posts.map(function (p) {
        const open = state.admin.openAnon === p.id;
        const cs = (state.admin.anonComments && state.admin.anonComments[p.id]) || null;
        let commentsHtml = '';
        if (open) {
          if (!cs) commentsHtml = '<div class="adm-comment-empty">댓글을 불러오는 중…</div>';
          else if (!cs.length) commentsHtml = '<div class="adm-comment-empty">등록된 댓글이 없어요.</div>';
          else commentsHtml = cs.map(function (c) {
            return '<div class="adm-comment">' +
              '<div class="adm-comment-head"><span class="anon-tag"><span class="avatar">?</span>' + esc(anonName(c)) + '</span>' + sampleTag(c.is_sample) +
                '<time>' + esc(fmtShortDate(c.created_at)) + '</time>' +
                '<button class="btn btn-danger-ghost btn-sm" type="button" data-action="admin-delete-anon-comment" data-id="' + esc(c.id) + '">삭제</button></div>' +
              '<p>' + esc(c.body) + '</p>' +
            '</div>';
          }).join('');
        }
        return '<article class="adm-row adm-col">' +
          '<div class="adm-row-main">' +
            '<div class="adm-row-title">' + anonCatChip(p.category) + sampleTag(p.is_sample) + '<span class="chip-ghost">' + esc(anonName(p)) + '</span></div>' +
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
    body = '<div class="stack">' + (list.length ? list.map(function (m) {
      return '<article class="adm-row">' +
        '<div class="adm-row-main">' +
          '<div class="adm-row-title"><span class="chip-ghost">' + esc(m.club || '스꺼러') + '</span><span class="chip-ghost">' + esc(m.sport || '') + '</span>' + sampleTag(m.is_sample) + '</div>' +
          '<h3 class="adm-row-h">' + esc(m.title) + '</h3>' +
          '<p class="adm-row-sub">' + esc(m.meet_date || '') + ' ' + esc(m.meet_time || '') + ' · ' + esc(m.place || '') + (m.creator_name ? ' · 연 ' + esc(m.creator_name) : '') + '</p>' +
        '</div>' +
        '<div class="adm-row-actions">' +
          '<button class="btn btn-danger-ghost btn-sm" type="button" data-action="admin-delete-meetup" data-id="' + esc(m.id) + '" data-title="' + esc(m.title) + '">삭제</button>' +
        '</div>' +
      '</article>';
    }).join('') : '<div class="adm-empty">모임·번개 글이 없어요.</div>') + '</div>';
  } else {
    const posts = (state.data.posts || []).slice().sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
    body = '<div class="stack">' + (posts.length ? posts.map(function (p) {
      return '<article class="adm-row">' +
        '<div class="adm-row-main">' +
          '<div class="adm-row-title">' + categoryChip(p.category) + sampleTag(p.is_sample) + '<span class="chip-ghost">' + esc(p.status === 'closed' ? '모집마감' : '모집중') + '</span></div>' +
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

function openAdminReplySheet(inqId) {
  const item = (state.admin.inquiries || []).filter(function (i) { return i.id === inqId; })[0];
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
        '<div class="field"><span>분류 <b>*</b></span><div class="chip-wrap">' + ['행사', '학술', '모집'].map(function (c, i) {
          return '<label class="chip-check"><input type="radio" name="category" value="' + esc(c) + '"' + (i === 0 ? ' checked' : '') + '><span>' + esc(c) + '</span></label>';
        }).join('') + '</div></div>' +
        '<label class="field"><span>제목 <b>*</b></span><input name="title" maxlength="80" placeholder="공지 제목" required></label>' +
        '<label class="field"><span>내용 <b>*</b></span><textarea name="body" maxlength="1500" rows="6" placeholder="공지 내용을 적어 주세요." required></textarea></label>' +
        '<label class="field"><span>관련 행사 (선택)</span><select name="event_id">' + evOptions + '</select></label>' +
        '<label class="field"><span>작성자</span><input name="author" maxlength="20" value="' + esc((state.memberObj && state.memberObj.name) || '운영진') + '" placeholder="운영진"></label>' +
        '<label class="switch-row"><input type="checkbox" name="pinned"><span class="switch-ui" aria-hidden="true"></span><span>상단 고정<small>공지 목록 맨 위에 고정돼요.</small></span></label>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">공지 올리기</button></div>' +
      '</form>',
  });
}

function openAdminEventSheet(eventId) {
  const ev = (state.data.events || []).filter(function (e) { return e.id === eventId; })[0];
  if (!ev) { toast('행사를 찾을 수 없어요.'); return; }
  openSheet({
    eyebrow: 'ADMIN · EVENT',
    title: '행사 수정',
    bodyHtml: '' +
      '<p class="form-hint" style="margin-top:4px"><b>' + esc(ev.title) + '</b></p>' +
      '<form data-form="admin-event" data-id="' + esc(ev.id) + '">' +
        '<label class="field"><span>상태 <b>*</b></span><select name="status">' + EVENT_STATUSES.map(function (s) {
          return '<option value="' + esc(s) + '"' + (ev.status === s ? ' selected' : '') + '>' + esc(s) + '</option>';
        }).join('') + '</select></label>' +
        '<label class="field"><span>상태 메모</span><input name="status_note" maxlength="80" placeholder="예: 장소 미정" value="' + esc(ev.status_note || '') + '"></label>' +
        '<div class="field-row">' +
          '<label class="field"><span>날짜</span><input name="starts_on" type="date" value="' + esc(ev.starts_on ? String(ev.starts_on).slice(0, 10) : '') + '"></label>' +
          '<label class="field"><span>날짜 라벨</span><input name="date_label" maxlength="40" placeholder="예: 4월 예정" value="' + esc(ev.date_label || '') + '"></label>' +
        '</div>' +
        '<label class="field"><span>설명</span><textarea name="description" maxlength="600" rows="4">' + esc(ev.description || '') + '</textarea></label>' +
        '<p class="form-hint">날짜를 비우면 기존 날짜가 유지돼요. 상태 메모·날짜 라벨·설명을 비우면 지워져요.</p>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">행사 정보 저장</button></div>' +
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
  const r = (state.admin.stampRequests || []).filter(function (x) { return x.id === reqId; })[0];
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

/* ---------- 콘솔 진입 · 데이터 로드 ---------- */

function resetAdminState() {
  state.admin.overview = null;
  state.admin.members = [];
  state.admin.inquiries = [];
  state.admin.stampCodes = [];
  state.admin.stampRequests = [];
  state.admin.anonComments = {};
  state.admin.openAnon = '';
  state.admin.loadedSeg = '';
  state.admin.loading = false;
  state.admin.seg = 'overview';
  state.admin.inqFilter = 'all';
  state.admin.postTab = 'recruit';
}

async function openAdmin() {
  state.subview = 'admin';
  closeSheet();
  try { history.replaceState(null, '', '#admin'); } catch (e) { /* ignore */ }
  if (isExecutive()) state.admin.loading = true;
  render();
  window.scrollTo(0, 0);
  if (isExecutive()) await setAdminSeg(state.admin.seg || 'overview');
}

async function setAdminSeg(seg) {
  state.admin.seg = seg || 'overview';
  state.admin.loading = true;
  render();
  await loadAdminSegment(state.admin.seg);
  render();
}

async function loadAdminSegment(seg) {
  if (!isExecutive()) return;
  const key = seg || state.admin.seg || 'overview';
  state.admin.loading = true;
  try {
    state.admin.overview = await state.store.adminOverview();
    if (key === 'members') {
      state.admin.members = (await state.store.listMembersAdmin()) || [];
    } else if (key === 'inquiries') {
      state.admin.inquiries = (await state.store.listAllInquiries()) || [];
    } else if (key === 'events') {
      await loadAll();
    } else if (key === 'stamps') {
      const res = await Promise.all([state.store.listStampCodes(), state.store.listAllStampRequests()]);
      state.admin.stampCodes = res[0] || [];
      state.admin.stampRequests = res[1] || [];
    } else if (key === 'posts') {
      await loadAll();
    }
  } catch (err) {
    toast('콘솔 데이터를 불러오지 못했어요: ' + friendlyError(err), 'error');
  }
  state.admin.loading = false;
  state.admin.loadedSeg = key;
}

async function refreshAdmin() {
  if (!isExecutive()) { render(); return; }
  await loadAdminSegment(state.admin.seg);
  render();
}

/* ---------- 콘솔 폼 제출 ---------- */

async function handleExecPromote(form) {
  const code = str(new FormData(form).get('code'));
  if (code.length < 1) { showFormError(form, '임원진 승격 코드를 입력해 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '확인 중…');
  try {
    const m = await state.store.promoteWithExecCode(code);
    if (m && m.id) {
      state.memberObj = m;
      state.member = true;
    }
    toast('임원진으로 승격됐어요. 콘솔을 엽니다.', 'success');
    await setAdminSeg('overview');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

async function handleAdminMemberCode(form) {
  const code = str(new FormData(form).get('code'));
  if (code.length < 4) { showFormError(form, '학회원 가입 코드는 4자 이상으로 정해 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '저장 중…');
  try {
    await state.store.setMemberCode(code);
    await refreshAdmin();
    toast('학회원 가입 코드를 변경했어요.', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

async function handleAdminExecCode(form) {
  const code = str(new FormData(form).get('code'));
  if (code.length < 6) { showFormError(form, '임원진 승격 코드는 6자 이상으로 정해 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '저장 중…');
  try {
    await state.store.setExecCode(code);
    await refreshAdmin();
    toast('임원진 승격 코드를 변경했어요.', 'success');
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
    await loadAll();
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
    author: str(fd.get('author')) || '운영진',
    pinned: !!fd.get('pinned'),
    event_id: str(fd.get('event_id')) || null,
  };
  if (['행사', '학술', '모집'].indexOf(data.category) < 0) { showFormError(form, '분류를 선택해 주세요.'); return; }
  if (data.title.length < 2) { showFormError(form, '제목을 2자 이상 적어 주세요.'); return; }
  if (data.body.length < 5) { showFormError(form, '내용을 5자 이상 적어 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '올리는 중…');
  try {
    await state.store.createNoticeAdmin(data);
    closeSheet();
    await loadAll();
    await refreshAdmin();
    toast('공지를 올렸어요.', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

async function handleAdminEventSubmit(form) {
  const id = form.dataset.id || '';
  const fd = new FormData(form);
  const data = {
    status: str(fd.get('status')),
    status_note: str(fd.get('status_note')),
    starts_on: str(fd.get('starts_on')) || null,
    date_label: str(fd.get('date_label')),
    description: str(fd.get('description')),
  };
  if (EVENT_STATUSES.indexOf(data.status) < 0) { showFormError(form, '상태를 선택해 주세요.'); return; }
  if (data.starts_on && !/^\d{4}-\d{2}-\d{2}$/.test(data.starts_on)) { showFormError(form, '날짜를 올바르게 선택해 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '저장 중…');
  try {
    await state.store.updateEvent(id, data);
    closeSheet();
    await loadAll();
    await refreshAdmin();
    toast('행사 정보를 저장했어요.', 'success');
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
    await loadTasks();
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

/* ============================================================
   15. 렌더링 · 탭
============================================================ */

function render() {
  const view = document.getElementById('view');
  if (!view) return;
  let html = '';
  if (state.subview === 'intro') {
    html = viewIntro();
  } else if (state.subview === 'sport') {
    html = viewSport();
  } else if (state.subview === 'admin') {
    html = viewAdmin();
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
  } else {
    html = viewHome();
  }
  view.innerHTML = html;
  updateTabbar();
  const cta = document.getElementById('install-cta');
  if (cta) cta.hidden = !deferredInstall;
}

function updateTabbar() {
  const btns = document.querySelectorAll('#tabbar .tab-btn');
  for (let i = 0; i < btns.length; i++) {
    const b = btns[i];
    const on = !state.subview && b.dataset.tab === state.tab;
    b.classList.toggle('active', on);
    if (on) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
}

function switchTab(tab, opts) {
  if (['home', 'recruit', 'anon', 'events', 'comm', 'profile'].indexOf(tab) < 0) return;
  state.subview = null;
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
  render();
  window.scrollTo(0, 0);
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
  state.subview = 'sport';
  state.club.seg = CLUBS[clubKey] ? clubKey : '스꺼러';
  state.sport.sport = '전체';
  closeSheet();
  render();
  window.scrollTo(0, 0);
}

function scrollToId(id) {
  const el = document.getElementById(id);
  if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ============================================================
   16. 시트 (바텀시트)
============================================================ */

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
  if (low.indexOf('invalid_member_code') >= 0) return '학회원 코드가 올바르지 않아요.';
  if (low.indexOf('already_applied') >= 0) return '이미 지원한 모집글이에요.';
  if (low.indexOf('post_closed') >= 0) return '모집이 마감된 글이에요.';
  if (low.indexOf('not_found') >= 0) return '대상을 찾을 수 없어요. 이미 삭제됐을 수 있어요.';
  if (low.indexOf('invalid_credentials') >= 0) return '전화번호 또는 비밀번호가 올바르지 않아요.';
  if (low.indexOf('invalid_session') >= 0) return '로그인이 만료됐어요. 다시 로그인해 주세요.';
  if (low.indexOf('invalid_phone') >= 0) return '전화번호를 010-0000-0000 형식으로 입력해 주세요.';
  if (low.indexOf('phone_taken') >= 0) return '이미 가입된 전화번호예요.';
  if (low.indexOf('weak_password') >= 0) return '비밀번호는 8자 이상으로 정해 주세요.';
  if (low.indexOf('rate_limited') >= 0) return '잠시 후 다시 시도해 주세요.';
  if (low.indexOf('forbidden') >= 0) return '임원진만 사용할 수 있어요.';
  if (low.indexOf('last_executive') >= 0) return '마지막 남은 임원진은 회원으로 변경할 수 없어요.';
  if (low.indexOf('invalid_exec_code') >= 0) return '임원진 승격 코드가 올바르지 않아요.';
  if (low.indexOf('invalid_code') >= 0) return '4자리 숫자 스탬프 코드를 입력해 주세요.';
  if (low.indexOf('weak_code') >= 0) return '코드가 너무 짧아요. (학회원 4자 이상 · 임원진 6자 이상)';
  if (low.indexOf('code_too_long') >= 0) return '코드가 너무 길어요. (64자 이하)';
  if (low.indexOf('invalid_reply') >= 0) return '답변 내용을 적어 주세요.';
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

/* ---------- 로그인 · 학회원 가입 ---------- */

function openAuthSheet(opts) {
  const o = opts || {};
  if (o.mode) state.authMode = o.mode;
  if (o.reason != null) state.authReason = o.reason;
  renderAuthSheet();
}

function renderAuthSheet() {
  const mode = state.authMode === 'signup' ? 'signup' : 'login';
  const demo = state.store && state.store.mode === 'demo';
  const reason = state.authReason || '';
  let body = '';
  if (reason) body += '<p class="sample-note" style="margin-top:0">' + esc(reason) + '</p>';
  body += '<div class="seg seg-2" style="margin-top:10px">' +
    '<button class="seg-btn' + (mode === 'login' ? ' active' : '') + '" type="button" data-action="auth-tab" data-mode="login">로그인</button>' +
    '<button class="seg-btn' + (mode === 'signup' ? ' active' : '') + '" type="button" data-action="auth-tab" data-mode="signup">학회원 가입</button>' +
  '</div>';

  if (mode === 'login') {
    body += '' +
      '<form data-form="login" autocomplete="off">' +
        '<label class="field"><span>전화번호 <b>*</b></span>' +
          '<input id="auth-phone" name="phone" type="tel" inputmode="numeric" maxlength="13" placeholder="010-0000-0000" autocomplete="tel" required></label>' +
        '<label class="field"><span>비밀번호 <b>*</b></span>' +
          '<input name="password" type="password" maxlength="72" placeholder="비밀번호" autocomplete="current-password" required></label>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">로그인</button></div>' +
      '</form>' +
      (demo
        ? '<p class="hint hint-code" style="margin-top:12px">데모 안내: 가입 탭에서 직접 가입하거나 가입 코드 <b>' + esc(CONFIG.DEMO_CODE) + '</b> 로 가입하세요. 비밀번호는 SHA-256으로 해시해 이 기기에만 저장돼요. <span>실제 배포 시에는 Supabase 로그인으로 자동 전환됩니다.</span></p>' +
          '<button class="btn btn-soft btn-block" type="button" data-action="demo-quick-login" style="margin-top:8px">데모 체험 계정으로 바로 시작</button>'
        : '<p class="hint">학회원 가입 시 등록한 전화번호와 비밀번호로 로그인해 주세요.</p>');
  } else {
    body += '' +
      '<form data-form="signup" autocomplete="off">' +
        '<label class="field"><span>이름 <b>*</b></span><input name="name" maxlength="20" placeholder="이름" autocomplete="name" required></label>' +
        '<div class="field-row">' +
          '<label class="field"><span>학번</span><input name="student_id" maxlength="10" inputmode="numeric" placeholder="2025XXXXXX"></label>' +
          '<label class="field"><span>전화번호 <b>*</b></span><input id="signup-phone" name="phone" type="tel" inputmode="numeric" maxlength="13" placeholder="010-0000-0000" required></label>' +
        '</div>' +
        '<label class="field"><span>비밀번호 <b>*</b> (8자 이상)</span><input name="password" type="password" minlength="8" maxlength="72" placeholder="8자 이상" autocomplete="new-password" required></label>' +
        '<label class="field"><span>학회원 가입 코드 <b>*</b></span><input name="club_code" maxlength="40" placeholder="운영진이 공유한 가입 코드" autocapitalize="characters" autocomplete="off" required></label>' +
        (demo
          ? '<p class="form-hint">데모 가입 코드: <b>' + esc(CONFIG.DEMO_CODE) + '</b> (데모 전용 · 실제 배포 시 Supabase에서 변경)</p>'
          : '<p class="form-hint">가입 코드는 운영진이 공유해요. 한 번만 입력하면 다음부터는 전화번호·비밀번호로 로그인해요.</p>') +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">가입하고 시작하기</button></div>' +
      '</form>';
  }

  openSheet({ eyebrow: 'HIDRA ACCOUNT', title: mode === 'login' ? '로그인' : '학회원 가입', bodyHtml: body });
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
    '<div class="form-actions">' +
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
  resetAdminState();
  try { localStorage.setItem(LS.session, result.token); } catch (e) { /* ignore */ }
  const p = state.profile;
  if (!p.name && result.member.name) p.name = result.member.name;
  if (!p.student_id && result.member.student_id) p.student_id = result.member.student_id;
  if (!p.dept && result.member.dept) p.dept = result.member.dept;
  p.show_phone = !!result.member.show_phone;
  saveProfile();
  await loadMyStuff();
  const pending = state.pending;
  state.pending = null;
  state.authReason = '';
  if (state.subview === 'admin' && isExecutive()) state.admin.loading = true;
  closeSheet();
  render();
  runPending(pending);
  if (state.subview === 'admin' && isExecutive()) {
    loadAdminSegment(state.admin.seg || 'overview').then(function () {
      if (state.subview === 'admin') render();
    });
  }
}

async function handleLogin(form) {
  const fd = new FormData(form);
  const phone = normalizePhone(fd.get('phone'));
  const password = String(fd.get('password') || '');
  if (!isValidPhone(phone)) { showFormError(form, '전화번호를 010-0000-0000 형식으로 입력해 주세요.'); return; }
  if (password.length < 1) { showFormError(form, '비밀번호를 입력해 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '로그인 중…');
  try {
    const res = await state.store.login(phone, password);
    await applySession(res);
    toast('로그인됐어요. 환영합니다!', 'success');
  } catch (err) {
    setBusy(btn, false);
    const low = String(err && err.message ? err.message : '').toLowerCase();
    if (low.indexOf('invalid_credentials') >= 0) showFormError(form, '전화번호 또는 비밀번호가 올바르지 않아요.');
    else showFormError(form, friendlyError(err));
  }
}

async function handleSignup(form) {
  const fd = new FormData(form);
  const name = str(fd.get('name'));
  const studentId = normalizePhone(fd.get('student_id'));
  const phone = normalizePhone(fd.get('phone'));
  const password = String(fd.get('password') || '');
  const clubCode = str(fd.get('club_code'));
  if (name.length < 1) { showFormError(form, '이름을 입력해 주세요.'); return; }
  if (studentId && !/^\d{8,10}$/.test(studentId)) { showFormError(form, '학번은 숫자 8~10자리로 입력해 주세요. (예: 2025XXXXXX)'); return; }
  if (!isValidPhone(phone)) { showFormError(form, '전화번호를 010-0000-0000 형식으로 입력해 주세요.'); return; }
  if (password.length < 8) { showFormError(form, '비밀번호는 8자 이상으로 정해 주세요.'); return; }
  if (clubCode.length < 3) { showFormError(form, '학회원 가입 코드를 입력해 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '가입 중…');
  try {
    const res = await state.store.register({ name: name, student_id: studentId, phone: phone, password: password, club_code: clubCode });
    await applySession(res);
    toast('환영해요! 학회원 가입이 완료됐어요.', 'success');
  } catch (err) {
    setBusy(btn, false);
    const low = String(err && err.message ? err.message : '').toLowerCase();
    if (low.indexOf('invalid_member_code') >= 0) showFormError(form, '학회원 가입 코드가 올바르지 않아요.');
    else if (low.indexOf('phone_taken') >= 0) showFormError(form, '이미 가입된 전화번호예요. 로그인 탭에서 로그인해 주세요.');
    else if (low.indexOf('weak_password') >= 0) showFormError(form, '비밀번호는 8자 이상으로 정해 주세요.');
    else if (low.indexOf('invalid_phone') >= 0) showFormError(form, '전화번호를 010-0000-0000 형식으로 입력해 주세요.');
    else if (low.indexOf('invalid_name') >= 0) showFormError(form, '이름을 입력해 주세요.');
    else showFormError(form, friendlyError(err));
  }
}

async function demoQuickLogin() {
  if (!state.store || state.store.mode !== 'demo') return;
  try {
    const members = state.store.read(LS.members, []);
    let phone = '';
    for (let i = 0; i < 30; i++) {
      const cand = '0100000' + String(1000 + Math.floor(Math.random() * 9000));
      if (!members.some(function (m) { return m.phone === cand; })) { phone = cand; break; }
    }
    if (!phone) phone = '0100000' + String(1000 + Math.floor(Math.random() * 9000));
    const res = await state.store.register({
      name: '체험 회원', student_id: '', phone: phone,
      password: 'demo-' + randomHex(8), club_code: CONFIG.DEMO_CODE,
    });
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
  resetAdminState();
  state.myPosts = [];
  state.myApplications = [];
  state.myInquiries = [];
  state.myRsvps = [];
  state.myAnonLikes = [];
  state.mySportRsvps = [];
  state.stampRequests = [];
  state.zoomMine = false;
  try { localStorage.removeItem(LS.session); } catch (e) { /* ignore */ }
  closeSheet();
  toast('로그아웃했어요.');
  render();
}

function requireMember(reason, pending) {
  if (state.member) { runPending(pending); return; }
  state.pending = pending || null;
  openAuthSheet({ reason: reason || '' });
}

function runPending(pending) {
  if (!pending) return;
  if (pending.type === 'apply') openApplySheet(pending.postId);
  else if (pending.type === 'post-form') openPostFormSheet();
  else if (pending.type === 'notice-form') openNoticeFormSheet();
  else if (pending.type === 'manage') openManageSheet(pending.postId);
  else if (pending.type === 'rsvp') toggleRsvp(pending.eventId);
  else if (pending.type === 'task-toggle') toggleTask(pending.taskId);
  else if (pending.type === 'task-form') openTaskFormSheet(pending.eventId);
  else if (pending.type === 'anon-form') openAnonFormSheet();
  else if (pending.type === 'anon') openAnonSheet(pending.postId);
  else if (pending.type === 'detail') openDetailSheet(pending.postId);
  else if (pending.type === 'inquiry') scrollToId('inquiry-section');
  else if (pending.type === 'meetup-join') joinMeetupFlow(pending.meetupId);
  else if (pending.type === 'meetup-form') openMeetupFormSheet();
  else if (pending.type === 'sport-note-form') openSportNoteFormSheet();
  else if (pending.type === 'zoom-checkin') handleZoomCheckin();
}

/* ---------- 알림 시트 ---------- */

function openNotifsSheet() {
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
  openSheet({
    eyebrow: 'NOTIFICATIONS',
    title: '알림',
    bodyHtml: '' +
      '<div class="section-head" style="margin-top:4px"><h2>다가오는 일정</h2><span class="section-meta">' + up.length + '개</span></div>' +
      '<div class="notif-list">' + upHtml + '</div>' +
      '<div class="section-head" style="margin-top:16px"><h2>최신 공지</h2><span class="section-meta">' + ns.length + '개</span></div>' +
      '<div class="notif-list">' + nHtml + '</div>',
  });
}

function openMemberMenuSheet() {
  let body = '';
  if (state.member) {
    body = '<p class="form-hint" style="margin-top:4px">로그인되어 있어요. 조원 모집글 작성·지원·문의·익명 게시판 글쓰기·댓글이 가능합니다.</p>' +
      '<div class="form-actions">' +
        '<button class="btn btn-ghost btn-block" type="button" data-action="go-tab" data-tab="profile">프로필로 이동</button>' +
        '<button class="btn btn-danger-ghost btn-block" type="button" data-action="logout">로그아웃</button>' +
      '</div>';
  } else {
    body = '<p class="form-hint" style="margin-top:4px">구경은 누구나! 글쓰기·지원·문의·익명 게시판 글쓰기는 로그인하면 열려요.</p>' +
      '<div class="form-actions"><button class="btn btn-primary btn-block" type="button" data-action="open-auth">로그인 · 회원 가입</button></div>' +
      (state.store && state.store.mode === 'demo' ? '<p class="hint hint-code">데모 체험 코드: <b>' + esc(CONFIG.DEMO_CODE) + '</b> (데모 전용)</p>' : '');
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
        '<div><strong>학회원 코드가 필요해요</strong><p>학회원 코드를 입력하면 오픈채팅·연락처가 보여요.</p></div>' +
        '<button class="btn btn-soft btn-sm" type="button" data-action="open-auth" data-pending="detail" data-post="' + esc(post.id) + '">코드 입력</button></div>';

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
        '<div class="meta-cell"><span>모집자</span><strong>' + esc(post.leader_name) + (post.leader_year ? ' · ' + esc(post.leader_year) : '') + '</strong></div>' +
        '<div class="meta-cell"><span>난이도</span><strong>' + esc(post.level) + '</strong></div>' +
      '</div>' +
      '<div class="detail-block"><h4>모집 역할</h4><div class="role-row" style="margin-top:0">' + rolesHtml + '</div></div>' +
      '<div class="detail-block"><h4>상세 설명</h4><p class="detail-desc">' + esc(post.description) + '</p></div>' +
      '<div class="detail-block"><h4>연락처 · 오픈채팅</h4>' + contactHtml + '</div>' +
      (post.is_sample ? '<p class="sample-note">예시 게시글입니다. 실제 모집 공고나 마감일이 아니에요. 학회원 코드로 실제 모집글을 올려 보세요.</p>' : '') +
      '<div class="detail-actions">' + actionBtn +
        '<button class="btn btn-ghost" type="button" data-action="close-sheet">닫기</button></div>' +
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
      '<p class="form-hint" style="margin-top:6px"><b>' + esc(post.title) + '</b> 팀에 지원합니다. 연락처는 회원 모드에서만 모집자에게 보여요.</p>' +
      '<form data-form="apply" data-post-id="' + esc(post.id) + '">' +
        '<label class="field"><span>지원 분야 <b>*</b></span><select name="role">' + roleOptions + '</select></label>' +
        '<div class="field-row">' +
          '<label class="field"><span>이름 <b>*</b></span><input name="name" maxlength="20" placeholder="이름" value="' + esc(state.profile.name || '') + '" required></label>' +
          '<label class="field"><span>학번</span><input name="student_id" maxlength="16" inputmode="numeric" placeholder="2027xxxx" value="' + esc(state.profile.student_id || '') + '"></label>' +
        '</div>' +
        '<label class="field"><span>한 줄 소개 <b>*</b></span><textarea name="intro" maxlength="300" rows="3" placeholder="관심 분야, 할 수 있는 것, 함께 하고 싶은 이야기를 적어 주세요." required></textarea></label>' +
        '<label class="field"><span>연락처 (오픈채팅·연락처) <b>*</b></span><input name="contact" maxlength="120" placeholder="카카오톡 오픈채팅 링크 또는 연락처" required></label>' +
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

function openPostFormSheet() {
  openSheet({
    eyebrow: 'NEW RECRUITMENT',
    title: '조원 모집 글쓰기',
    bodyHtml: '' +
      '<form data-form="post">' +
        '<div class="field"><span>카테고리 <b>*</b></span>' +
          '<div class="chip-wrap">' + CATEGORIES.map(function (c, i) {
            return '<label class="chip-check"><input type="radio" name="category" value="' + esc(c) + '"' + (i === 0 ? ' checked' : '') + '><span>' + esc(c) + '</span></label>';
          }).join('') + '</div>' +
        '</div>' +
        '<label class="field"><span>제목 <b>*</b></span><input name="title" maxlength="60" placeholder="예: 2027 반도체 경진대회 — 회로 설계 1명 구해요" required></label>' +
        '<label class="field"><span>주최 · 대회명 <b>*</b></span><input name="host" maxlength="60" placeholder="예: 대한전자공학회 학생 경진대회" required></label>' +
        '<div class="field-row">' +
          '<label class="field"><span>마감일 <b>*</b></span><input name="deadline" type="date" min="' + todayStr() + '" required></label>' +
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
        '<div class="field-row">' +
          '<label class="field"><span>모집자 이름 <b>*</b></span><input name="leader_name" maxlength="20" placeholder="이름" value="' + esc(state.profile.name || '') + '" required></label>' +
          '<label class="field"><span>학년 · 소속</span><input name="leader_year" maxlength="20" placeholder="예: 3학년"></label>' +
        '</div>' +
        '<label class="field"><span>상세 설명 <b>*</b></span><textarea name="description" maxlength="1200" rows="5" placeholder="주제, 준비물, 회의 일정, 원하는 팀원을 자유롭게 적어 주세요." required></textarea></label>' +
        '<label class="field"><span>오픈채팅 · 연락처 <b>*</b></span><input name="contact_info" maxlength="120" placeholder="카카오톡 오픈채팅 링크 또는 연락처" required></label>' +
        '<label class="switch-row"><input type="checkbox" name="show_phone"' + (state.profile.show_phone ? ' checked' : '') + '><span class="switch-ui" aria-hidden="true"></span>' +
          '<span>전화번호 공개 허용<small>끄면 오픈채팅·연락처만 보여요. 켜면 로그인한 학회원에게 내 전화번호가 보여요. (기본 OFF)</small></span></label>' +
        '<p class="form-hint">연락처는 로그인한 학회원에게만 보이고, 게시판에는 노출되지 않아요.</p>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">모집글 올리기</button></div>' +
      '</form>',
  });
}

/* ---------- 공지 작성 시트 ---------- */

function openNoticeFormSheet() {
  const events = sortedEvents();
  const evOptions = '<option value="">관련 행사 없음 (선택)</option>' + events.map(function (e) {
    return '<option value="' + esc(e.id) + '">' + esc(fmtShortDate(e.starts_on) + ' · ' + e.title) + '</option>';
  }).join('');
  openSheet({
    eyebrow: 'NEW NOTICE',
    title: '공지 작성',
    bodyHtml: '' +
      '<form data-form="notice">' +
        '<div class="field"><span>분류 <b>*</b></span>' +
          '<div class="chip-wrap">' + ['행사', '학술', '모집'].map(function (c, i) {
            return '<label class="chip-check"><input type="radio" name="category" value="' + esc(c) + '"' + (i === 0 ? ' checked' : '') + '><span>' + esc(c) + '</span></label>';
          }).join('') + '</div>' +
        '</div>' +
        '<label class="field"><span>제목 <b>*</b></span><input name="title" maxlength="80" placeholder="공지 제목" required></label>' +
        '<label class="field"><span>내용 <b>*</b></span><textarea name="body" maxlength="1500" rows="6" placeholder="공지 내용을 적어 주세요." required></textarea></label>' +
        '<label class="field"><span>관련 행사 (선택)</span><select name="event_id">' + evOptions + '</select></label>' +
        '<label class="field"><span>작성자</span><input name="author" maxlength="20" value="' + esc(state.profile.name || '운영진') + '" placeholder="운영진"></label>' +
        '<label class="switch-row"><input type="checkbox" name="pinned"><span class="switch-ui" aria-hidden="true"></span>' +
          '<span>상단 고정<small>공지 목록 맨 위에 고정돼요.</small></span></label>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">공지 올리기</button></div>' +
      '</form>',
  });
}

/* ---------- 할 일 추가 시트 ---------- */

function openTaskFormSheet(eventId) {
  const ev = (state.data.events || []).filter(function (e) { return e.id === eventId; })[0];
  openSheet({
    eyebrow: 'CHECKLIST',
    title: '할 일 추가',
    bodyHtml: '' +
      (ev ? '<p class="form-hint" style="margin-top:4px"><b>' + esc(ev.title) + '</b> 준비 체크리스트에 추가합니다.</p>' : '') +
      '<form data-form="task" data-event-id="' + esc(eventId) + '">' +
        '<label class="field"><span>할 일 <b>*</b></span><input name="title" maxlength="80" placeholder="예: 장소 예약 확인" required></label>' +
        '<p class="form-error" data-error></p>' +
        '<div class="form-actions"><button class="btn btn-primary btn-block" type="submit">추가하기</button></div>' +
      '</form>',
  });
}

/* ---------- 프로필 · 학회원증 정보 시트 ---------- */

function openProfileSheet() {
  const p = state.profile;
  openSheet({
    eyebrow: 'PROFILE',
    title: '프로필 · 학회원증 정보',
    bodyHtml: '' +
      '<p class="form-hint" style="margin-top:6px">입력한 정보는 이 기기에만 저장돼요. (익명 게시판에는 저장되지 않아요)</p>' +
      (state.member && state.memberObj ? '<div class="panel" style="box-shadow:none;border-color:var(--line);padding:2px 12px;margin-top:10px"><div class="info-row"><span class="info-k">로그인 전화번호</span><span class="info-v">' + esc(formatPhone(state.memberObj.phone || '')) + '</span></div></div>' : '') +
      '<form data-form="profile">' +
        '<label class="field"><span>이름</span><input name="name" maxlength="12" placeholder="예: 최정윤" value="' + esc(p.name) + '"></label>' +
        '<div class="field-row">' +
          '<label class="field"><span>학번</span><input name="student_id" maxlength="16" inputmode="numeric" placeholder="예: 202712345" value="' + esc(p.student_id) + '"></label>' +
          '<label class="field"><span>기수</span><input name="cohort" maxlength="16" placeholder="예: 30기 · 27학번" value="' + esc(p.cohort) + '"></label>' +
        '</div>' +
        '<label class="field"><span>전공</span><input name="major" maxlength="24" placeholder="예: 전자공학부" value="' + esc(p.major) + '"></label>' +
        '<div class="field"><span>부서 (학회원증 표시)</span><div class="chip-wrap">' +
          '<label class="chip-check"><input type="radio" name="dept" value=""' + (!p.dept ? ' checked' : '') + '><span>선택 안 함</span></label>' +
          CARD_DEPTS.map(function (d) {
            return '<label class="chip-check"><input type="radio" name="dept" value="' + esc(d) + '"' + (p.dept === d ? ' checked' : '') + '><span>' + esc(d) + '</span></label>';
          }).join('') +
        '</div></div>' +
        '<div class="field"><span>관심분야</span><div class="chip-wrap">' + ROLES.map(function (r) {
          return '<label class="chip-check"><input type="checkbox" name="interests" value="' + esc(r) + '"' + (p.interests.indexOf(r) >= 0 ? ' checked' : '') + '><span>' + esc(r) + '</span></label>';
        }).join('') + '</div></div>' +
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
      '<div class="applicant-contact"><span>연락처</span><b>' + linkify(a.contact_info || '') + '</b></div>' +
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
      (notice.is_sample ? '<p class="sample-note">예시 공지입니다. 학회원 코드로 실제 공지를 작성해 보세요.</p>' : '') +
      '<div class="detail-actions">' +
        '<button class="btn btn-ghost" type="button" data-action="close-sheet">닫기</button>' +
        (state.member ? '<button class="btn btn-danger-ghost" type="button" data-action="delete-notice" data-id="' + esc(notice.id) + '">삭제</button>' : '') +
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
      '<p class="anon-rule" style="margin-top:4px">' + ICON.mask + '<span>이름·학번은 저장되지 않아요. 작성자 태그는 글마다 자동으로 붙어요.</span></p>' +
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

function toggleStamp(n) {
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
    leader_name: str(fd.get('leader_name')),
    leader_year: str(fd.get('leader_year')),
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
  if (d.leader_name.length < 1) return '모집자 이름을 적어 주세요.';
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
  if (data.contact_info.length < 2) { showFormError(form, '연락처를 적어 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '보내는 중…');
  try {
    await state.store.applyToPost(data);
    applyShowPhone(data.show_phone);
    closeSheet();
    await loadAll();
    render();
    toast('지원서를 보냈어요!', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

async function handleNoticeSubmit(form) {
  const fd = new FormData(form);
  const data = {
    category: str(fd.get('category')),
    title: str(fd.get('title')),
    body: str(fd.get('body')),
    author: str(fd.get('author')) || '운영진',
    pinned: !!fd.get('pinned'),
    event_id: str(fd.get('event_id')) || null,
  };
  if (['행사', '학술', '모집'].indexOf(data.category) < 0) { showFormError(form, '분류를 선택해 주세요.'); return; }
  if (data.title.length < 2) { showFormError(form, '제목을 2자 이상 적어 주세요.'); return; }
  if (data.body.length < 5) { showFormError(form, '내용을 5자 이상 적어 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '올리는 중…');
  try {
    await state.store.createNotice(data);
    closeSheet();
    await loadAll();
    state.events.seg = 'notices';
    state.subview = null;
    state.tab = 'events';
    render();
    toast('공지를 올렸어요.', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

async function handleTaskSubmit(form) {
  const eventId = form.dataset.eventId || '';
  const fd = new FormData(form);
  const title = str(fd.get('title'));
  if (title.length < 1) { showFormError(form, '할 일 내용을 적어 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '추가 중…');
  try {
    await state.store.createEventTask(eventId, title.slice(0, 80));
    closeSheet();
    await loadTasks();
    render();
    toast('할 일을 추가했어요.', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

async function handleProfileSubmit(form) {
  const fd = new FormData(form);
  const p = state.profile;
  p.name = str(fd.get('name')).slice(0, 12);
  p.student_id = str(fd.get('student_id')).slice(0, 16);
  p.cohort = str(fd.get('cohort')).slice(0, 16);
  p.major = str(fd.get('major')).slice(0, 24);
  const dept = str(fd.get('dept'));
  p.dept = CARD_DEPTS.indexOf(dept) >= 0 ? dept : '';
  p.interests = fd.getAll('interests').map(String).filter(function (x) { return ROLES.indexOf(x) >= 0; });
  p.show_phone = !!fd.get('show_phone');
  saveProfile();
  if (state.member && state.memberObj) {
    try {
      const m = await state.store.updateMemberProfile({ name: p.name, student_id: p.student_id, dept: p.dept, show_phone: p.show_phone });
      if (m && m.id) {
        state.memberObj = m;
        p.show_phone = !!m.show_phone;
        saveProfile();
      }
    } catch (e) {
      toast('계정 정보를 저장하지 못했어요: ' + friendlyError(e), 'error');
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

  if (action === 'close-sheet') { closeSheet(); return; }

  /* 탭 이동 */
  if (action === 'go-tab') {
    switchTab(el.dataset.tab, { seg: el.dataset.seg || '', sub: el.dataset.sub || '' });
    return;
  }
  if (action === 'tab') { switchTab(el.dataset.tab); return; }

  /* 서브뷰 — 히드라 소개 */
  if (action === 'open-intro') { openIntro(el.dataset.target || ''); return; }
  if (action === 'open-sport') { openSport('스꺼러'); return; }
  if (action === 'open-club') { openSport(el.dataset.club || '스꺼러'); return; }
  if (action === 'club-seg') {
    const k = CLUBS[el.dataset.seg] ? el.dataset.seg : '스꺼러';
    state.club.seg = k;
    state.sport.sport = '전체';
    render();
    return;
  }
  if (action === 'sport-filter') { state.sport.sport = el.dataset.sport || '전체'; render(); return; }
  if (action === 'zoom-checkin') { requireMember('줌공 참여 표시는 로그인 후 가능해요.', { type: 'zoom-checkin' }); return; }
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
  if (action === 'open-sport-note-form') { requireMember('기록·공지 작성은 로그인 후 가능해요.', { type: 'sport-note-form' }); return; }
  if (action === 'open-stamp-add') { openStampSheet(); return; }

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
  if (action === 'auth-tab') { state.authMode = el.dataset.mode === 'signup' ? 'signup' : 'login'; renderAuthSheet(); return; }
  if (action === 'demo-quick-login') { await demoQuickLogin(); return; }
  if (action === 'logout') { await logoutMember(); return; }
  if (action === 'open-notifs') { openNotifsSheet(); return; }

  /* 홈 — 학회원증 / 캘린더 */
  if (action === 'go-card') {
    switchTab('profile');
    setTimeout(function () { scrollToId('member-card-section'); }, 90);
    return;
  }
  if (action === 'go-stamp') {
    if (!state.profile.flipped) state.profile.flipped = true;
    switchTab('profile');
    setTimeout(function () { scrollToId('member-card-section'); }, 90);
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
  if (action === 'open-post-form') { requireMember('모집글을 쓰려면 학회원 코드가 필요해요.', { type: 'post-form' }); return; }
  if (action === 'open-detail') { openDetailSheet(id); return; }
  if (action === 'apply-post') { requireMember('지원하려면 학회원 코드가 필요해요.', { type: 'apply', postId: id }); return; }
  if (action === 'recruit-sub') { state.recruit.sub = el.dataset.sub; render(); return; }
  if (action === 'chip-cat') { state.recruit.category = el.dataset.cat; render(); return; }
  if (action === 'open-manage') { requireMember('지원자 관리는 학회원 코드가 필요해요.', { type: 'manage', postId: id }); return; }
  if (action === 'app-status') { await setAppStatus(id, el.dataset.status); return; }
  if (action === 'toggle-post-closed') { await togglePostClosed(id); return; }
  if (action === 'delete-post') { await deletePostFlow(id); return; }
  if (action === 'cancel-application') { await cancelApplicationFlow(id); return; }

  /* 행사판 */
  if (action === 'ev-seg') { state.events.seg = el.dataset.seg; render(); return; }
  if (action === 'open-task-form') { requireMember('할 일 추가는 회원 모드에서 가능해요.', { type: 'task-form', eventId: id }); return; }
  if (action === 'toggle-task') { requireMember('체크리스트는 회원 모드에서 체크할 수 있어요.', { type: 'task-toggle', taskId: id }); return; }
  if (action === 'delete-task') { await deleteTaskFlow(id); return; }
  if (action === 'toggle-rsvp') { requireMember('참여 관심 표시는 회원 모드에서 가능해요.', { type: 'rsvp', eventId: id }); return; }
  if (action === 'notice-cat') { state.events.noticeCat = el.dataset.cat; render(); return; }
  if (action === 'open-notice') { openNoticeSheet(id); return; }
  if (action === 'open-notice-form') { requireMember('공지를 쓰려면 학회원 코드가 필요해요.', { type: 'notice-form' }); return; }
  if (action === 'delete-notice') { await deleteNoticeFlow(id); return; }

  /* 소통 — 임원진 연락 */
  if (action === 'comm-seg') { state.comm.seg = el.dataset.seg; render(); return; }
  if (action === 'pick-dept') { pickDept(el.dataset.dept || ''); return; }

  /* 소통 — 익명 게시판 */
  if (action === 'anon-cat') { state.comm.anonCat = el.dataset.cat; render(); return; }
  if (action === 'open-anon') { openAnonSheet(id); return; }
  if (action === 'open-anon-form') { requireMember('익명 글쓰기는 회원 모드에서 가능해요.', { type: 'anon-form' }); return; }
  if (action === 'toggle-anon-like') { await toggleAnonLike(id); return; }
  if (action === 'hide-anon') { hideAnon(id); return; }

  /* 프로필 */
  if (action === 'flip-card') { toggleFlip(); return; }
  if (action === 'toggle-stamp') { toggleStamp(Number(el.dataset.n)); return; }
  if (action === 'edit-profile') { openProfileSheet(); return; }

  /* 임원진 전용 콘솔 (#admin) */
  if (action === 'open-admin') { await openAdmin(); return; }
  if (action === 'admin-seg') { await setAdminSeg(el.dataset.seg || 'overview'); return; }
  if (action === 'purge-samples') {
    const o = state.admin.overview || {};
    const total = (Number(o.sample_posts) || 0) + (Number(o.sample_notices) || 0) + (Number(o.sample_anon_posts) || 0) + (Number(o.sample_anon_comments) || 0) + (Number(o.sample_sport_meetups) || 0) + (Number(o.sample_sport_notes) || 0);
    openConfirmSheet({
      eyebrow: 'PURGE SAMPLES',
      title: '[예시] 데이터 정리',
      message: '<b>[예시] 데이터 ' + total + '건</b>을 지워요.<br>조원 찾기 글 · 공지 · 익명 글/댓글 · 모임·번개 · 모임 기록 중 <b>is_sample = true</b> 인 것만 삭제하고, <b>행사 일정·준비 체크리스트·스터디는 그대로</b> 둬요. 되돌릴 수 없어요.',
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
      await loadAll();
      await refreshAdmin();
      const total = (res && Number(res.total)) || 0;
      toast('[예시] 데이터 ' + total + '건을 정리했어요.', 'success');
    } catch (err) {
      closeSheet();
      toast('정리하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }
  if (action === 'admin-role-open') {
    const role = el.dataset.role || 'member';
    const nm = el.dataset.name || '회원';
    openConfirmSheet({
      eyebrow: 'MEMBER ROLE',
      title: role === 'executive' ? '임원진으로 변경' : '회원으로 변경',
      message: role === 'executive'
        ? '<b>' + esc(nm) + '</b> 님을 <b>임원진(executive)</b>으로 변경해요. 이 계정은 임원진 콘솔의 모든 기능을 쓰게 돼요.'
        : '<b>' + esc(nm) + '</b> 님을 <b>일반 회원(member)</b>으로 변경해요. 단, 마지막 남은 임원진은 내릴 수 없어요.',
      confirmLabel: role === 'executive' ? '임원진으로 변경' : '회원으로 변경',
      danger: role !== 'executive',
      action: 'confirm-role',
      attrs: { id: id, role: role },
    });
    return;
  }
  if (action === 'confirm-role') {
    const role = el.dataset.role || 'member';
    try {
      const updated = await state.store.setMemberRole(id, role);
      if (updated && state.memberObj && updated.id === state.memberObj.id) {
        state.memberObj = Object.assign({}, state.memberObj, { role: updated.role || role });
      }
      closeSheet();
      await refreshAdmin();
      toast(role === 'executive' ? '임원진으로 변경했어요.' : '회원으로 변경했어요.', 'success');
    } catch (err) {
      closeSheet();
      toast('변경하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }
  if (action === 'admin-reply-open') { openAdminReplySheet(id); return; }
  if (action === 'admin-inq-filter') { state.admin.inqFilter = el.dataset.filter || 'all'; render(); return; }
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
  if (action === 'admin-event-edit') { openAdminEventSheet(id); return; }
  if (action === 'admin-task-add') { openAdminTaskSheet(id, el.dataset.title || ''); return; }
  if (action === 'admin-task-toggle') {
    const nextDone = el.dataset.done !== 'true';
    try {
      await state.store.setAdminEventTaskDone(id, nextDone);
      await loadTasks();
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
      await loadTasks();
      await refreshAdmin();
      toast('할 일을 삭제했어요.');
    } catch (err) {
      closeSheet();
      toast('삭제하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }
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
  if (action === 'admin-post-tab') { state.admin.postTab = el.dataset.tab || 'recruit'; state.admin.openAnon = ''; render(); return; }
  if (action === 'admin-anon-comments') {
    if (state.admin.openAnon === id) { state.admin.openAnon = ''; render(); return; }
    state.admin.openAnon = id;
    state.admin.anonComments = state.admin.anonComments || {};
    state.admin.anonComments[id] = null;
    render();
    try {
      const list = await state.store.listAnonCommentsAdmin(id);
      state.admin.anonComments[id] = list || [];
    } catch (err) {
      state.admin.anonComments[id] = [];
      toast('댓글을 불러오지 못했어요: ' + friendlyError(err), 'error');
    }
    if (state.admin.openAnon === id) render();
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
      if (state.admin.openAnon === id) state.admin.openAnon = '';
      closeSheet();
      await loadAnon();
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
      const openId = state.admin.openAnon;
      if (openId && state.admin.anonComments && state.admin.anonComments[openId]) {
        state.admin.anonComments[openId] = state.admin.anonComments[openId].filter(function (c) { return c.id !== id; });
      }
      closeSheet();
      await loadAnon();
      await refreshAdmin();
      toast('익명 댓글을 삭제했어요.');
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
      await loadSport();
      await refreshAdmin();
      toast('모임·번개를 삭제했어요.');
    } catch (err) {
      closeSheet();
      toast('삭제하지 못했어요: ' + friendlyError(err), 'error');
    }
    return;
  }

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

async function toggleTask(taskId) {
  const t = (state.data.tasks || []).filter(function (x) { return x.id === taskId; })[0];
  if (!t) return;
  const nextDone = !t.done;
  try {
    await state.store.setEventTaskDone(taskId, nextDone);
    await loadTasks();
    render();
  } catch (err) {
    toast('체크하지 못했어요: ' + friendlyError(err), 'error');
  }
}

async function deleteTaskFlow(taskId) {
  if (!window.confirm('이 할 일을 삭제할까요?')) return;
  try {
    await state.store.deleteEventTask(taskId);
    await loadTasks();
    render();
    toast('할 일을 삭제했어요.');
  } catch (err) {
    toast('삭제하지 못했어요: ' + friendlyError(err), 'error');
  }
}

async function setEventStatus(eventId, status) {
  if (EVENT_STATUSES.indexOf(status) < 0) return;
  try {
    await state.store.setEventStatus(eventId, status);
    await loadAll();
    render();
    toast('행사 상태를 "' + status + '"(으)로 바꿨어요.', 'success');
  } catch (err) {
    toast('상태를 바꾸지 못했어요: ' + friendlyError(err), 'error');
    render();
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

async function deleteNoticeFlow(noticeId) {
  if (!window.confirm('이 공지를 삭제할까요?')) return;
  try {
    await state.store.deleteNotice(noticeId);
    closeSheet();
    await loadAll();
    render();
    toast('공지를 삭제했어요.');
  } catch (err) {
    toast('삭제하지 못했어요: ' + friendlyError(err), 'error');
  }
}

async function resetDemoFlow() {
  if (!window.confirm('데모 데이터를 처음 상태로 되돌릴까요? 내가 쓴 모집글·지원서·익명 글도 지워져요.')) return;
  try { await state.store.reset(); } catch (e) { /* ignore */ }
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
        name: state.profile.name, student_id: state.profile.student_id,
        dept: state.profile.dept, show_phone: show,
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

async function handleSportNoteSubmit(form) {
  const fd = new FormData(form);
  const club = CLUBS[form.dataset.club] ? form.dataset.club : '스꺼러';
  const data = { club: club, kind: str(fd.get('kind')), title: str(fd.get('title')), body: str(fd.get('body')) };
  if (['기록', '공지'].indexOf(data.kind) < 0) { showFormError(form, '분류를 선택해 주세요.'); return; }
  if (data.title.length < 2) { showFormError(form, '제목을 2자 이상 적어 주세요.'); return; }
  if (data.body.length < 5) { showFormError(form, '내용을 5자 이상 적어 주세요.'); return; }
  const btn = form.querySelector('button[type="submit"]');
  setBusy(btn, true, '올리는 중…');
  try {
    await state.store.createSportNote(data);
    closeSheet();
    await loadSport();
    render();
    toast('올렸어요.', 'success');
  } catch (e) {
    setBusy(btn, false);
    showFormError(form, friendlyError(e));
  }
}

async function handleStampCodeSubmit(form) {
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
    toast(on ? '지금 줌공 참여중으로 표시했어요!' : '참여 표시를 해제했어요.');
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
      cohort: state.profile.cohort,
      dept: state.profile.dept,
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
    ]);
    state.myPosts = results[0] || [];
    state.myApplications = results[1] || [];
    state.myInquiries = results[2] || [];
    state.myRsvps = results[3] || [];
    state.myAnonLikes = results[4] || [];
    state.mySportRsvps = results[5] || [];
    state.stampRequests = results[6] || [];
  } catch (err) {
    state.myPosts = [];
    state.myApplications = [];
    state.myInquiries = [];
    state.myRsvps = [];
    state.myAnonLikes = [];
    state.mySportRsvps = [];
    state.stampRequests = [];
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
  ]);
  state.data.posts = results[0] || [];
  state.data.notices = results[1] || [];
  state.data.events = results[2] || [];
  state.data.studies = results[3] || [];
  state.data.tasks = results[4] || [];
  state.data.anonPosts = results[6] || [];
  state.data.sportMeetups = results[7] || [];
  state.data.sportNotes = results[8] || [];
  const map = {};
  (results[5] || []).forEach(function (r) { map[r.event_id] = Number(r.cnt) || 0; });
  state.rsvpCounts = map;
  const smap = {};
  (results[9] || []).forEach(function (r) { smap[r.meetup_id] = Number(r.cnt) || 0; });
  state.sportRsvpCounts = smap;
  state.zoomCount = Number(results[10]) || 0;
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
      if (!state.profile.name && m.name) state.profile.name = m.name;
      if (!state.profile.student_id && m.student_id) state.profile.student_id = m.student_id;
      if (!state.profile.dept && m.dept) state.profile.dept = m.dept;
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
    if (kind === 'login') handleLogin(form);
    else if (kind === 'signup') handleSignup(form);
    else if (kind === 'post') handlePostSubmit(form);
    else if (kind === 'apply') handleApplySubmit(form);
    else if (kind === 'notice') handleNoticeSubmit(form);
    else if (kind === 'task') handleTaskSubmit(form);
    else if (kind === 'profile') handleProfileSubmit(form);
    else if (kind === 'inquiry') handleInquirySubmit(form);
    else if (kind === 'anon') handleAnonSubmit(form);
    else if (kind === 'anon-comment') handleAnonCommentSubmit(form);
    else if (kind === 'meetup') handleMeetupSubmit(form);
    else if (kind === 'meetup-join') handleMeetupJoinSubmit(form);
    else if (kind === 'sport-note') handleSportNoteSubmit(form);
    else if (kind === 'stamp-code') handleStampCodeSubmit(form);
    else if (kind === 'stamp-photo') handleStampPhotoSubmit(form);
    else if (kind === 'exec-promote') handleExecPromote(form);
    else if (kind === 'admin-member-code') handleAdminMemberCode(form);
    else if (kind === 'admin-exec-code') handleAdminExecCode(form);
    else if (kind === 'admin-reply') handleAdminReplySubmit(form);
    else if (kind === 'admin-notice') handleAdminNoticeSubmit(form);
    else if (kind === 'admin-event') handleAdminEventSubmit(form);
    else if (kind === 'admin-task') handleAdminTaskSubmit(form);
    else if (kind === 'admin-stamp-code') handleAdminStampCodeSubmit(form);
    else if (kind === 'admin-stamp-review') handleAdminStampReviewSubmit(form);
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
    }
  });

  document.addEventListener('change', function (e) {
    const t = e.target;
    if (!t) return;
    if (t.id === 'recruit-sort') {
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
    } else if (t.id === 'auth-phone' || t.id === 'signup-phone') {
      const formatted = formatPhone(t.value);
      if (t.value !== formatted) t.value = formatted;
    } else if (t.id === 'inquiry-anon') {
      const field = document.getElementById('inquiry-contact-field');
      if (field) field.style.display = t.checked ? 'none' : '';
      const inp = field ? field.querySelector('input') : null;
      if (inp) inp.disabled = !!t.checked;
    } else if (t.dataset && t.dataset.statusSelect) {
      setEventStatus(t.dataset.statusSelect, t.value);
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      const root = document.getElementById('sheet-root');
      if (root && root.classList.contains('open')) closeSheet();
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

  window.addEventListener('appinstalled', function () {
    deferredInstall = null;
    toast('HIDRA Hub 가 홈 화면에 추가됐어요!', 'success');
  });

  /* #admin 같은 해시 직접 입력·뒤로가기 대응 */
  window.addEventListener('hashchange', function () {
    const h = String(location.hash || '').replace('#', '');
    if (h === 'admin') {
      if (state.subview !== 'admin') openAdmin();
    } else if (['home', 'recruit', 'anon', 'events', 'comm', 'profile'].indexOf(h) >= 0) {
      if (state.subview || state.tab !== h) switchTab(h);
    }
  });
}

/* ============================================================
   21. 부트
============================================================ */

async function boot() {
  loadProfile();
  loadHiddenAnon();
  state.deviceKey = getDeviceKey();
  try { state.notifSeen = localStorage.getItem(LS.notifSeen) || ''; } catch (e) { /* ignore */ }

  const hashTab = String(location.hash || '').replace('#', '');
  if (hashTab === 'admin') {
    state.subview = 'admin';
  } else if (['home', 'recruit', 'anon', 'events', 'comm', 'profile'].indexOf(hashTab) >= 0) {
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
  if (state.subview === 'admin' && isExecutive()) state.admin.loading = true;
  render();
  if (state.subview === 'admin' && isExecutive()) {
    loadAdminSegment(state.admin.seg || 'overview').then(function () {
      if (state.subview === 'admin') render();
    });
  }
  registerServiceWorker();
}

boot();
