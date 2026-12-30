# HIDRA Hub 배포 가이드 (초보자용 · 0원)

> **저장소**: https://github.com/hidra-erica/hidra
> **GitHub Pages 주소(예정)**: https://hidra-erica.github.io/hidra/
> **비용**: GitHub Pages 무료 · Supabase 무료 플랜 · 도메인 필요 없음 (총 0원)

이 폴더(`hidra-hub/`)는 빌드 도구 없이 그대로 올리면 동작하는 정적 PWA예요.
`index.html · styles.css · app.js · config.js · manifest.json · sw.js · assets/ · supabase-schema.sql` 만 있으면 됩니다.

---

## 0. 먼저 이해할 것 (모드 2가지)

| 모드 | 언제? | 저장 위치 | 로그인 |
|---|---|---|---|
| **데모 모드** | `config.js` 의 Supabase 키가 비어 있을 때 | 이 브라우저/기기(localStorage) | 가입 코드 `HIDRA27` (데모 전용) · 비밀번호는 SHA-256 해시로만 저장 |
| **Supabase 실시간 모드** | `SUPABASE_URL` + `SUPABASE_ANON_KEY` 를 채웠을 때 | Supabase 클라우드 DB (모두가 같은 게시판) | 전화번호 + 비밀번호 (bcrypt 해시 · 세션 토큰 30일) |

- **구경은 공개**: 조원 찾기 게시판·행사판·달력·공지·익명 게시판 읽기는 로그인 없이 누구나 가능해요.
- **글쓰기·지원·문의·익명 글/댓글·연락처 확인만 로그인 필요** (전화번호 + 비밀번호).
- 학회원 가입 시에만 **학회원 가입 코드**를 한 번 입력해요. 가입 후에는 세션 토큰으로 로그인 상태가 유지돼 다시 코드를 묻지 않아요.
- **개인정보 기본값**: 전화번호 공개 OFF · 익명 게시판은 기본이 익명(이름 저장 안 함). 필요할 때만 직접 '이름 공개' / '전화번호 공개 허용'을 켜요.

---

## 1. Supabase 프로젝트 만들기 (무료)

1. https://supabase.com → **Start your project** → GitHub 계정으로 로그인
2. **New project**
   - Name: `hidra-hub`
   - Database Password: 아무거나 길게 (메모해 두세요)
   - Region: **Northeast Asia (Seoul)**
   - Plan: **Free**
3. 프로젝트가 열리면 왼쪽 메뉴 **SQL Editor** → **New query**
4. `hidra-hub/supabase-schema.sql` 파일 전체를 복사해 붙여넣기
5. 파일 안의 **11번 섹션(학회원 가입 코드)** 을 찾아 주석 `--` 을 지우고 `CHANGE-ME-TO-A-STRONG-CODE` 를 **우리 학회만 아는 코드**로 바꿈
   ```sql
   insert into public.app_settings(key, value)
   values ('member_code_hash', crypt('여기에-새-가입코드', gen_salt('bf', 10)))
   on conflict (key) do update set value = excluded.value, updated_at = now();
   ```
6. **Run** 실행 → "Success" 확인
   - 이미 실행한 뒤 코드를 바꾸고 싶으면 맨 아래 `update public.app_settings ...` 문장만 실행하면 돼요.

> ⚠️ 코드를 설정하지 않으면 아무도 가입할 수 없어요(안전한 기본값).

---

## 2. API 키 복사 → `config.js` 에 넣기

1. Supabase 왼쪽 아래 **Project Settings (⚙)** → **API**
2. 두 값을 복사:
   - **Project URL** → `https://xxxx.supabase.co`
   - **anon / public** 키 (long JWT) → `eyJ...`
3. `hidra-hub/config.js` 를 열어 채우기:
   ```js
   export const CONFIG = {
     MODE: 'auto',
     SUPABASE_URL: 'https://xxxx.supabase.co',
     SUPABASE_ANON_KEY: 'eyJ...',
     ...
   };
   ```
4. 저장 → 이제 앱은 자동으로 **Supabase 실시간 모드** 로 동작해요.

> ⚠️ `service_role` 키(비밀 키)는 **절대** 넣지 마세요. anon 키만 넣습니다.
> anon 키는 원래 공개용이고, 실제 권한 보호는 `supabase-schema.sql` 의 RLS + SECURITY DEFINER RPC(로그인 세션 검증)가 담당해요.

---

## 3. GitHub에 올리고 GitHub Pages 켜기

저장소는 이미 만들어져 있어요: **https://github.com/hidra-erica/hidra**

### 방법 A — 웹 업로드 (제일 쉬움, 3분)
1. https://github.com/hidra-erica/hidra 접속 → **Add file → Upload files**
2. `hidra-hub` 폴더 **안의 파일들**(`index.html`, `styles.css`, `app.js`, `config.js`, `manifest.json`, `sw.js`, `assets/ 폴더`, `supabase-schema.sql`, `DEPLOY.md`)을 드래그해 업로드
   - `assets` 폴더를 만들고 그 안에 PNG 8개를 넣어주세요.
3. **Commit changes**
4. **Settings → Pages**
   - Source: **Deploy from a branch**
   - Branch: **main** / folder: **/(root)** → **Save**
5. 1~2분 뒤 **https://hidra-erica.github.io/hidra/** 접속!

### 방법 B — git CLI
```bash
git clone https://github.com/hidra-erica/hidra.git
cp -r hidra-hub/* hidra/
cd hidra && git add . && git commit -m "HIDRA Hub v1.2" && git push
```
그 다음 위 4번(사이트 Settings → Pages) 설정.

### 방법 C — Vercel / Netlify (대안)
- **Vercel**: vercel.com → Add New → Project → GitHub 저장소 `hidra-erica/hidra` 선택 → Framework: **Other** → Deploy
- **Netlify Drop**: app.netlify.com/drop 에 `hidra-hub` 폴더를 통째로 드래그

> 모든 경로가 상대 경로(`./assets/...`)라 하위 경로(`/hidra/`)에서도 그대로 동작해요.

---

## 4. 배포 후 확인 체크리스트

- [ ] https://hidra-erica.github.io/hidra/ 열림 · 하단 탭 **홈 / 조원 찾기 / 행사판 / 소통 / 프로필**
- [ ] 홈: 히어로 · 공지사항 카드 · 모집 중인 대회·공모전 · 다가오는 27-1 일정 · 익명 게시판 최신
- [ ] 행사판 → **달력**: 2월~7월 빠른 이동 pill, 달력 칸 안 일정 칩, 날짜 탭 시 상세 카드
- [ ] 소통 → **임원진 연락** / **익명 게시판** 전환
- [ ] 프로필 로그인 아이콘 → **학회원 가입** (이름 · 학번 · 전화번호 · 비밀번호 8자 이상 · 가입 코드)
- [ ] 가입 후 새로고침해도 로그인 유지 (세션 토큰)
- [ ] 로그인 상태에서 조원 모집글 작성 → 목록에 보임 / 지원서→ 지원자 관리
- [ ] 익명 게시판 글쓰기: 기본 **익명**(이름 저장 안 함) / 끄면 `이름 · 25학번` 표시
- [ ] 홈 → **스꺼러 · 독서클럽 · 줌공 · 번개** 소모임 허브: 세그먼트 전환 · 참가 신청 · `+ 모임 열기` · 줌공 `지금 참여중` 체크인
- [ ] 프로필 → **스탬프 적립**: 행사 코드(4자리) 또는 스티커 사진 인증
- [ ] **홈 화면에 추가** (아래 5번)

---

## 5. 아이폰 / 안드로이드 "홈 화면에 추가" (PWA 설치)

**iPhone · Safari**
1. Safari로 https://hidra-erica.github.io/hidra/ 열기
2. 하단 **공유** 버튼(□↑)
3. **홈 화면에 추가** → **추가**

**Android · Chrome**
1. Chrome으로 열기
2. 오른쪽 위 **⋮**
3. **앱 설치** 또는 **홈 화면에 추가**

---

## 6. 운영진용 치트시트

### v1.7.0 임원진 콘솔 업데이트 (이미 운영 중인 DB)
1. Supabase SQL Editor 에서 **`hidra-hub/supabase-admin-migration.sql`** 전체를 붙여넣고 **Run** (멱등 — 여러 번 실행해도 안전, 기존 데이터 보존)
2. `config.js` 에 `SUPABASE_URL` · `SUPABASE_ANON_KEY` 를 채워 재배포 (`sw.js` 캐시는 `hidra-hub-v1.7.0`)
3. 첫 임원진 계정: SQL Editor 에서 아래를 한 번 실행하거나, 앱의 `#admin` 잠금 화면에서 임원진 승격 코드로 본인 계정을 승격
   ```sql
   update public.members set role = 'executive', updated_at = now() where phone = '01000000000';
   ```
4. 임원진 콘솔 → **회원·코드** 에서 `학회원 가입 코드` 와 `임원진 승격 코드` 를 새로 설정 (bcrypt 해시로만 저장)
5. 임원진 콘솔 → **요약** 의 `[예시] 데이터 정리` 로 `is_sample = true` 예시 글·공지·익명 글/댓글·모임을 한 번에 정리 (27-1 행사·체크리스트·스터디는 유지)

### 학회원 가입 코드 바꾸기 (Supabase SQL Editor)
```sql
update public.app_settings
set value = crypt('새로운-가입코드', gen_salt('bf', 10)), updated_at = now()
where key = 'member_code_hash';
```

### 행사 스탬프 코드 발급 (QR·행사 코드 적립)
```sql
insert into public.stamp_codes(code, event_label, expires_at)
values ('2701', '3/9 개강총회', now() + interval '7 days')
on conflict (code) do update set event_label = excluded.event_label, expires_at = excluded.expires_at, is_active = true;
```
- 코드는 4자리 숫자를 추천(행사장 게시물 QR에 같은 코드를 넣어도 OK).
- 만료되면 자동으로 적립 불가.

### 예시([예시]) 데이터 지우기 (실제 공개 전)
```sql
delete from public.posts where is_sample = true;
delete from public.notices where is_sample = true;
delete from public.anon_posts where is_sample = true;      -- 댓글은 cascade
delete from public.sport_meetups where is_sample = true;
delete from public.sport_notes where is_sample = true;
-- 소모임 예시: 스꺼러·독서클럽·줌공·번개 (위 두 줄로 함께 지워집니다)
```
(일정·체크리스트·스터디는 실제 27-1 정보라 지우지 않아도 됩니다.)

### 앱 업데이트 배포 후
- `sw.js` 의 `const CACHE = 'hidra-hub-v1.2.0'` 버전 숫자를 올려 주세요.
- 사용자는 앱을 두 번 열면 새 버전을 받아요.

---

## 7. 개인정보 · 안전 설계 요약

- **비밀번호 평문 저장 없음**: 데모 = SHA-256(소금+비밀번호), Supabase = pgcrypto `crypt(..., gen_salt('bf', 10))`.
- **members · sessions · applications · inquiries · stamp_* 테이블**은 anon 키로 직접 SELECT 불가 (RLS + revoke). 모든 접근은 SECURITY DEFINER RPC 로만.
- **연락처**(모집글 오픈채팅/메모, 지원서 연락처)는 로그인 세션을 확인하는 RPC 로만 반환.
- **전화번호**는 본인·임원진이 '전화번호 공개 허용'을 켠 경우에만 다른 로그인 회원에게 표시 (기본 OFF).
- **익명 게시판**(`anon_posts`, `anon_comments`)에는 이름·학번·전화번호·회원 id 컬럼이 없어요. '이름 공개'를 켠 경우에만 표시용 `display_name`(예: `홍길동 · 25학번`)이 저장돼요.
- 앱 코드에는 개인 전화번호·개인 메일·계좌·성적 등이 들어가지 않아요. 공식 연락처는 `@hidra.__.official` 과 `hy.hidra98@gmail.com`, 과방 `제3공학관 B107` 뿐.

---

## 8. 문제 해결

| 증상 | 확인 |
|---|---|
| "키 없음 · 데모 모드" 로 뜸 | `config.js` 의 `SUPABASE_URL`/`SUPABASE_ANON_KEY` 오타, 또는 `MODE: 'demo'` 인지 확인 |
| 가입이 "코드가 올바르지 않아요" | Supabase SQL Editor 에서 11번 섹션(가입 코드 해시)을 실행했는지 확인 |
| RPC 오류 `invalid_session` | 로그아웃 후 다시 로그인 (세션 30일 만료) |
| 예전 화면이 계속 보임 | `sw.js` CACHE 버전 올려 재배포 or 브라우저 새로고침 2회 |
| 업로드 후 404 | `assets/` 폴더 안에 PNG 들이 있는지, 파일명 소문자 일치 확인 |
| 로그인 풀림 | 브라우저 시크릿 모드/저장공간 삭제 시 세션 토큰이 지워짐 → 다시 로그인 |
