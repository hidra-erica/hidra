# HIDRA Hub v2.0.0 배포 가이드 (두 개의 PWA · 학번 명부 · 임원진 어플)

> **저장소**: https://github.com/hidra-erica/hidra
> **GitHub Pages 주소(예정)**: `https://hidra-erica.github.io/hidra/`
> **비용**: GitHub Pages 무료 · Supabase 무료 플랜 · 도메인 필요 없음 (총 0원)

이 폴더(`hidra-hub/`)는 빌드 도구 없이 그대로 올리면 동작하는 정적 PWA **두 개**예요.

| 앱 | 주소 | 파일 | 홈 화면 이름 |
|---|---|---|---|
| 일반 어플 | `…/index.html` | `index.html · app.js · manifest.json` | **HIDRA** |
| 임원진 어플 | `…/admin.html` | `admin.html · admin.js · admin-manifest.json` | **HIDRA 임원진** |

두 앱은 `styles.css · config.js · sw.js · assets/` 를 함께 써요. `index.html#admin` 으로 들어오면 `admin.html` 로 자동 이동합니다.

---

## 0. 모드 2가지

| 모드 | 언제? | 저장 위치 | 로그인 |
|---|---|---|---|
| **데모 모드** | `config.js` 의 `SUPABASE_URL` · `SUPABASE_ANON_KEY` 가 **비어 있을 때** | 이 브라우저(localStorage · 두 앱이 **같은 키** 공유) | 데모 전용 계정 · 코드 (아래 6번) |
| **Supabase 실시간 모드** | 두 값을 채웠을 때 | Supabase 클라우드 DB (모두 같은 게시판·명부) | **학번 + 비밀번호** (bcrypt · 365일 슬라이딩 세션) |

- `config.js` 는 **비밀 키가 아니라** 공개 anon key 만 들어가요. (anon/authenticated 는 RLS 로 막혀 있고 모든 쓰기는 `SECURITY DEFINER` RPC 로만 동작)
- **구경은 공개**: 조원 찾기 · 행사판 · 공지 · 스터디 · 소모임 · 이벤트 게시판 글은 읽기 공개(이벤트 게시판 **연락처는 로그인 후에만**). 글쓰기 · 지원 · 문의 · 익명 게시판 · 연락하기는 로그인 필요.
- **공식 콘텐츠(공지 · 행사 일정/상태/체크리스트 · 독서클럽 모임과 공지 · 모임 공지/기록)는 임원진만 작성** — 일반 어플은 읽기 전용이고 SQL 에서도 `require_executive` 로 막혀 있어요.

---

## 1. Supabase 준비 (무료)

1. https://supabase.com → **Start your project** → GitHub 로그인 → **New project**
   - Name `hidra-hub` · Database Password 길게 (메모) · Region **Northeast Asia (Seoul)** · Plan **Free**
2. 왼쪽 **SQL Editor** → **New query**

### 1-A. 새 프로젝트라면 (DB 가 비어 있음)
- `hidra-hub/supabase-schema.sql` **전체**를 붙여넣고 **Run**.
- v2.0 스키마 하나로 명부·임원진 코드·이벤트 게시판·알림·HOUSE·스탬프·익명 게시판이 모두 만들어져요. (예시 데이터 포함)

### 1-B. 이미 v1.7.x 를 운영 중이라면 (기존 데이터 보존)
- `hidra-hub/supabase-roster-exec-migration.sql` **전체**를 붙여넣고 **Run**.
- **멱등(idempotent)** — 여러 번 실행해도 안전해요. `begin; … commit;` 로 감싸져 있고, 기존 행을 지우거나 덮어쓰지 않아요.
- 이 마이그레이션이 하는 일:
  - `members` 에 `password_reset_required`, `is_owner`, `house` 컬럼 + `student_id` 유니크 인덱스 추가
  - 새 테이블: `member_roster`(학회원 명부) · `exec_invite_codes`(1회용 임원진 코드) · `event_board_posts` / `event_board_contacts`(이벤트 게시판 · 연락처 비공개) · `notifications`(인앱 알림) — 모두 RLS ON + anon/authenticated 직접 접근 전면 차단
  - 새/변경 RPC: `claim_roster_member` · `login_member_by_student_id` · `request_password_reset` · `register_exec_with_code` · `admin_*`(명부·코드·공지·행사·모임 공지·스탬프·글 관리·알림) · `list_event_board_posts` · `create_event_board_post` · `get_event_board_contact` · `update_event_board_post_status` · `delete_event_board_post` · `get_my_notifications` · `mark_notifications_read`
  - **공식 콘텐츠 잠금**: `create_notice` · `delete_notice` · `create_event_task` · `set_event_task_done` · `delete_event_task` · `set_event_status` · `create_sport_note` 는 `require_executive` 로 교체, `create_sport_meetup` 은 `club = '독서클럽'` 일 때만 임원진
  - **카테고리 개편 데이터 이관**: 스꺼러 `배드민턴/풋살/농구 → 스포츠` · 번개 `영화 → 노래방` · 조원 찾기 `IC·반도체/FPGA·MCU/AI·SW → 대회`, `창업·아이디어 → 교외`, `학술제·교내 → 교내` + CHECK 제약 교체
  - **회원 프로필 잠금**: `update_member_profile(p_token, p_dept, p_house, p_show_phone)` — 회원은 이름·학번·전화번호를 바꿀 수 없어요. (임원진 명부에서만 변경 · `admin_upsert_roster` 가 `members` 행에 자동 동기화)
  - 구 가입 코드 RPC(`register_member` · `check_member_code` · `promote_with_exec_code` 등) 삭제. `login_member(전화번호, 비밀번호)` 는 호환용으로 유지.

3. `config.js` 에 **Project URL** 과 **anon public key** 를 넣어요.
   ```js
   SUPABASE_URL: 'https://xxxx.supabase.co',
   SUPABASE_ANON_KEY: 'eyJhbGciOi...',
   ```
   → `app.js` · `admin.js` 둘 다 같은 `config.js` 를 읽으니 한 번만 고치면 돼요.

### 1-C. (필수 · 1회) 첫 **대표(오너)** 임원진 지정
가입 코드가 없어졌기 때문에, 첫 임원진 한 명은 SQL 로 직접 지정해요. 본인 학번으로 바꿔서 한 번 실행하세요.

```sql
-- 1) 먼저 admin.html 의 [임원진 코드로 가입] 으로 대표 계정을 만들거나,
--    (권장) 아래처럼 기존 회원/명부 기준으로 계정을 만든 뒤 오너로 지정해요.
update public.members
   set role = 'executive', is_owner = true, updated_at = now()
 where student_id = '2025000000';   -- ← 대표(오너) 학번으로 바꾸세요
```
- 계정이 아직 없다면: `members` 에 직접 넣기보다는, ① `admin.html → 임원진 코드로 가입` 에서 **SQL 로 미리 코드 한 줄을 넣거나** ② 먼저 `member_roster` 에 대표 학번을 넣고 일반 어플에서 `첫 로그인 · 비밀번호 설정` 으로 계정을 만든 뒤 위 `update` 문을 실행하는 게 가장 쉬워요.
- `is_owner = true` 인 계정은 `회원으로 내리기` · 명부 삭제가 막혀 있어요. (마지막 임원진 보호도 있어요)

---

## 2. GitHub Pages 에 올리기

1. GitHub `hidra-erica/hidra` 저장소 → **Add file → Upload files** 로 `hidra-hub/` **안의 모든 파일**을 올려요. (`assets/` 폴더 포함 · `work/` 의 다른 파일은 올리지 않아요)
2. **Settings → Pages** → Build and deployment: **Deploy from a branch** → Branch `main` / `/ (root)` → Save
3. 1~2분 뒤 확인:
   - 일반 어플 `https://hidra-erica.github.io/hidra/index.html`
   - 임원진 어플 `https://hidra-erica.github.io/hidra/admin.html`
4. **캐시 주의**: v2.0.0 은 모든 링크에 `?v=200` 이 붙어 있고 `sw.js` 캐시 이름도 `hidra-hub-v2.0.0` 이에요. 폰에서 예전 화면이 보이면 앱을 완전히 껐다 켜거나 (iOS: 홈 화면 아이콘 길게 눌러 삭제 후 재설치 · Safari 새로고침) 하면 돼요. **다음에 파일을 고칠 때는 `?v=200` → `?v=201` 처럼 숫자를 올려 주세요.**

---

## 3. iPhone 홈 화면에 두 앱 따로 설치하기 (Safari)

1. **일반 어플**: Safari 에서 `…/index.html` 열기 → 공유 버튼 → **홈 화면에 추가** → 이름 `HIDRA` → 추가
2. **임원진 어플**: Safari 에서 `…/admin.html` 열기 → 공유 버튼 → **홈 화면에 추가** → 이름 `HIDRA 임원진` → 추가
3. 홈 화면에 **HIDRA** 와 **HIDRA 임원진** 두 아이콘이 따로 생겨요. (각각 독립 PWA · `admin-manifest.json` 의 `start_url: ./admin.html`)
4. iOS 는 Safari 에서 먼저 로그인해야 쿠키/저장소가 홈 화면 앱과 이어져요. (로그인 후 홈 화면 앱을 열면 로그인이 유지돼요)

---

## 4. 첫 세팅 체크리스트 (임원진 어플)

1. `admin.html` → **`임원진 로그인`** (학번 + 비밀번호)
2. **`임원진 코드`** 탭 → 받는 사람 메모(예: `이건희 기획부장`) · 유효기간(1일/7일/30일/무기한) → **`HDEX 임원진 코드 발급`** → 화면에 **딱 한 번** 뜨는 코드를 `코드 복사` 해서 전달
   - 새 임원진은 `admin.html` → **`임원진 코드로 가입`** 에서 코드·이름·학번·전화번호·새 비밀번호를 입력 → 가입 완료
   - 목록에는 힌트(`HDEX-····XXXX`)만 보이고, 미사용 코드는 **폐기**할 수 있어요. 사용·만료·폐기된 코드는 다시 쓸 수 없어요.
3. **`학회원 명부`** 탭 →
   - **개별 등록**: 이름 · 학번(8~10자리 숫자) · 전화번호 · HOUSE(VOLT/FLUX/GATE) · 메모
   - **일괄 등록 (엑셀 · 카톡 붙여넣기)**: 한 줄에 한 명씩
     ```
     이름, 학번, 전화번호[, HOUSE]
     김히드라, 2025000010, 010-0000-0010, VOLT
     2025000011, 이하나, 010-0000-0011
     ```
     쉼표(,) · 탭 · 공백 구분, `이름, 학번, 전화번호` / `학번, 이름, 전화번호` 순서는 **숫자 패턴으로 자동 판별**, 4번째 칸에 `VOLT`/`FLUX`/`GATE` 가 있으면 HOUSE 로 들어가요. 붙여넣으면 **인식 인원 · 형식 오류 줄 · 중복 학번**을 미리 보여 줘요. 새 학번은 추가, 미가입 학번은 정보 갱신, 이미 가입완료·초기화 대기 학번은 건너뛰어요.
4. **학회원에게 안내**: 일반 어플 → `로그인 · 첫 비밀번호 설정` → **`첫 로그인 · 비밀번호 설정`** 탭 → 학번·이름·전화번호 확인 → 비밀번호 설정 → 바로 로그인 + 명부에 **`가입완료`** 배지가 떠요.
5. **비밀번호 분실 처리**: 학회원이 로그인 화면의 **`비밀번호를 잊으셨나요? 분실 요청`** 을 누르면 → `요약` 탭 맨 위 **빨간 알림 배너**(누르면 `비번 분실 요청` 필터로 바로 이동) + `학회원 명부` 카드의 **`비번 분실 요청`** 배지(시각 · 메모) → 임원진이 **`비밀번호 초기화`** → 기존 비밀번호·모든 세션 폐기 + `초기화됨 · 재등록 대기` → 학회원이 다시 `첫 로그인 · 비밀번호 설정` 에서 새 비밀번호 등록.
6. 임원진이 명부에서 **이름 · 학번 · 전화번호 · HOUSE** 를 수정하면 연결된 회원 계정에도 자동 반영돼요. 회원은 프로필에서 이름·학번·전화번호를 바꿀 수 없어요(읽기 전용 · 기수는 `30기` 고정).

---

## 5. (선택) Discord 공부방 라이브 연동
- `work/hidra-discord-bot/supabase-discord-migration.sql` 을 SQL Editor 에서 실행하고 봇을 띄우면, 일반 어플 **디스코드 공부방** 탭에 `지금 공부 중 N명` · `Discord 입장` 카드가 실시간으로 나와요.
- 아직 실행하지 않아도 앱은 정상 동작해요. (`get_discord_study_live` 호출을 조용히 try/catch → [예시] 카드 표시)

---

## 6. 데모 모드 체험 (config.js 비어 있을 때 · 전부 가상의 예시)

| 무엇 | 입력값 |
|---|---|
| 일반 학회원 로그인 | `2025000001` / `123456` |
| 첫 로그인 · 비밀번호 설정 | `2025000002` / 이서연(예시) / `010-0000-0002` |
| 비밀번호 분실 요청 | `2025000003` / 박지훈(예시) / `010-0000-0003` |
| 초기화 후 재등록 대기 | `2025000004` / 최수아(예시) / `010-0000-0004` |
| 임원진(대표 오너) 로그인 | `2025000000` / `exec1234` |
| 데모 임원진 초대 코드 | `EXEC-DEMO-1` |
| 데모 스탬프 코드 | `2701` |

데모 모드에서는 `admin.html` 과 `index.html` 이 **같은 localStorage 키(`hidra_hub_v1`)** 를 공유해요 — `admin.html` 에서 학회원을 등록하면 같은 브라우저의 `index.html` 에서 바로 그 학번으로 첫 로그인을 해 볼 수 있어요.

---

## 7. 보안 메모 (v2.0)

- `member_roster` · `exec_invite_codes` · `event_board_contacts` · `notifications` — **RLS ON + anon/authenticated 직접 SELECT/쓰기 권한 0** (`revoke all … from public, anon, authenticated`). RPC(`SECURITY DEFINER`)로만 접근해요.
- `event_board_posts` — 공개 SELECT 만 (연락처 컬럼 없음). 쓰기는 `create_event_board_post` / `update_event_board_post_status` / `delete_event_board_post` (작성자 또는 임원진) 로만.
- 임원진 초대 코드는 **SHA-256 해시 + 힌트(`HDEX-····XXXX`)** 만 저장 (`admin_list_exec_codes` 는 `code_hash` 를 절대 반환하지 않음).
- 익명 게시판(`anon_posts`, `anon_comments`)에는 작성자 컬럼이 **아예 없어요**. 임원진도 작성자를 볼 수 없고 삭제만 가능.
- 회원 프로필에서 **이름 · 학번 · 전화번호는 수정 불가** (`update_member_profile` 시그니처 자체에 `p_name`/`p_student_id` 없음). `member_public_json` 은 `password_hash` 를 절대 포함하지 않아요.
- 알림(`notifications`)은 본인 계정 것만 조회·읽음 처리 (`member_from_token` → `recipient_member_id = v_m.id`).

---

## 8. 문제 해결

| 증상 | 해결 |
|---|---|
| 임원진 어플에 `임원진 권한이 없는 계정이에요` | 그 계정은 일반 회원이에요. 대표(오너)에게 임원진 코드를 받아 `임원진 코드로 가입` 으로 새로 만들거나, SQL 로 `role = 'executive'` 지정 |
| 학회원이 `명부 정보와 일치하는 학회원을 찾지 못했어요` | 명부의 이름 · 학번(숫자만) · 전화번호(숫자만)가 입력값과 **완전히 같은지** 확인. 학번 8~10자리 · 전화번호 010-0000-0000 형식 |
| `임원진이 비밀번호를 초기화했어요!` 안내가 떠요 | 명부 상태가 `초기화됨 · 재등록 대기`예요 → `첫 로그인 · 비밀번호 설정` 탭에서 새 비밀번호를 설정하세요 |
| `이미 가입 완료된 학번이에요` | `로그인` 탭으로 들어가거나 `비밀번호 분실 요청` 을 이용하세요 |
| 코드가 `HDEX-XXXX-XXXX` 로 안 보이게 | 코드는 발급 직후 **한 번만** 표시돼요. 다시 필요하면 새 코드를 발급 → 이전 코드는 폐기 |
| 예전 화면이 그대로 | `?v=200` 캐시 문제 → 서비스워커 갱신 필요. 앱 삭제 후 재설치 또는 버전 숫자를 올려 재배포 |

---

## 9. 파일 목록

```
hidra-hub/
├─ index.html / app.js / manifest.json          ← 일반 어플 PWA
├─ admin.html / admin.js / admin-manifest.json  ← 임원진 어플 PWA
├─ styles.css  config.js  sw.js                 ← 공용
├─ assets/                                      ← 아이콘 · 엠블럼 · 로고
├─ supabase-schema.sql                          ← 새 프로젝트용 전체 스키마 (v2.0)
├─ supabase-roster-exec-migration.sql           ← 기존 DB용 멱등 마이그레이션 (v2.0)
├─ supabase-admin-migration.sql                 ← (구) v1.7.0 임원진 콘솔 마이그레이션
├─ README.md  DEPLOY.md
```
