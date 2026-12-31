#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
HIDRA Hub · scripts/update_campus_feed.py  (v2.3.3)
====================================================
HIDRA Hub 「대회·대외활동 자동 피드」(data/opportunities.json) 와
「오늘의 에리카 학식」(data/cafeteria.json) 을 매일 아침 만들어 주는 수집 스크립트.

원칙
----
1) 저작권 — 원문 본문은 절대 저장하지 않는다.
   오직 제목 · 마감일/D-day · 상태 · 분야 태그 · 출처명 · 원문 URL 메타데이터만 저장!
2) 부하 — 모든 요청은 순차 실행 + 호스트당 1초 이상 간격 + 응답 25MB 캡.
   요청 전 robots.txt 를 확인해 허용된 경로만 수집한다. (우회 없음 · TLS 검증 항상)
3) 정직 — 가짜/추측 공고·메뉴 금지. 마감된 공고는 저장하지 않는다(deadline < 오늘 제외).
   일부 출처가 실패해도 나머지로 계속 진행하고, 전부 실패하면 기존 JSON 을 덮어쓰지 않는다.
4) 의존성 — 파이썬 표준 라이브러리만 사용한다. (외부 패키지 0개)

사용법
------
    python3 scripts/update_campus_feed.py --out-dir data
    python3 scripts/update_campus_feed.py --only wevity,thinkcontest
    python3 scripts/update_campus_feed.py --skip-cafeteria
    python3 scripts/update_campus_feed.py --cafeteria-only     # 주간 학식(오늘~+6일)만 갱신
    python3 scripts/update_campus_feed.py --max-pages 2      # 디버그용
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta, timezone
from email.utils import parsedate_to_datetime

KST = timezone(timedelta(hours=9))
FEED_VERSION = 1
APP_TAG = "hidra-hub-v2.3.3"

# robots.txt 규칙에 쓰는 토큰은 없고(우리는 User-agent: * 규칙을 따른다),
# HTTP 요청은 표준 브라우저 클라이언트 헤더로 보낸다. (일부 사이트 WAF가 비브라우저 UA를 403 처리)
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")

MAX_BYTES = 25 * 1024 * 1024      # 25MB 캡
REQ_TIMEOUT = 25
HOST_DELAY_SEC = 1.0              # 호스트당 최소 간격 (초)

# 수집 상한 (매일 아침 10~15분 안에 끝나도록)
MAX_DAYS_AHEAD = 150              # 마감이 이보다 먼 공고는 버림 (약 5개월)
MAX_PAGES_WEVITY = 10             # 15건/페이지 (공모전/대외활동 각각)
MAX_PAGES_CONTESTKOREA = 22       # 12건/페이지 (마감일 오름차순 → 진행중 공고만)
MAX_PAGES_THINKCONTEST = 26       # 10건/페이지 (사이트별 상한: 아래 THINK_PAGE_CAP)
THINK_PAGE_CAP = {"contest": 16, "outside": 9, "educate": 6}
MAX_PAGES_LINKAREER = 8           # 20건/페이지
MAX_PAGES_ALLCON = 10             # 10건/페이지
MAX_PAGES_IDEC = 2
MAX_PAGES_SEMI = 1
MAX_DETAIL_IDEC = 12              # 상세 페이지(마감일 추출) 최대 개수
MAX_DETAIL_SEMI = 6

# 분류 라벨
CAT_LABEL = {
    "contest": "대회·공모전",
    "activity": "대외활동",
    "academic": "학술·CDC",
    "recruit": "인턴·채용",
    "education": "교육·부트캠프",
    "scholarship": "장학·지원",
}

# ------------------------------------------------------------
# v2.3.5 — 전자·반도체 추천 정밀 키워드 (오탐 제거)
#   1) 반도체·전자 HW 핵심 키워드(EE_HARD)가 제목·분야에 있으면 추천.
#   2) "AI" 단독 매칭 금지 — AI반도체·NPU·Physical AI·온디바이스 AI·Edge AI·임베디드 AI·
#      AI 칩·AI 가속기 같은 HW/반도체 조합(EE_AI_HW)만.
#   3) "IC"·"EE"·"IP"·"RF" 같은 짧은 영문 약어는 단어 경계 + 문맥(조합) 필수.
#   4) 넓은 공학 맥락 키워드(EE_CTX)와 AI HW 조합은 무역·관광·컨벤션·마케팅·뷰티·웹툰·패션·
#      요리·식음료·부동산·보험 등 비전공 주제(EE_NEG_TOPIC)가 핵심이면 제외.
# ------------------------------------------------------------
EE_HARD_KO = [
    "반도체", "시스템반도체", "비메모리", "파운드리", "팹리스", "웨이퍼", "노광", "식각", "증착",
    "포토레지스트", "클린룸", "패키징", "전자공학", "전기전자", "전자과", "회로", "소자",
    "전력전자", "임베디드", "펌웨어", "신호처리", "계측", "아날로그", "디지털 회로", "디지털회로",
    "아두이노", "라즈베리파이", "라즈베리", "매트랩", "아이디크", "설계경진", "반도체설계",
    "집적회로", "전자회로", "회로설계", "마이크로컨트롤러", "마이크로프로세서",
]
EE_HARD_EN = [
    "FPGA", "ASIC", "SoC", "RFIC", "MMIC", "PMIC", "Verilog", "VHDL", "PCB", "MCU", "DSP",
    "HBM", "EUV", "SEMICON", "IEEE", "IDEC", "ISOCC", "CDC", "MPW", "VLSI", "EDA", "SPICE",
    "STM32", "MATLAB", "Arduino", "Raspberry", "TinyML", "Firmware", "Embedded",
    "Semiconductor", "Electronics", "Circuit", "NPU", "GPU", "CPU",
]
EE_AI_HW_KO = [
    "AI반도체", "AI 반도체", "AI칩", "AI 칩", "AI가속기", "AI 가속기", "AI 하드웨어",
    "온디바이스 AI", "온디바이스AI", "피지컬 AI", "피지컬AI", "임베디드 AI",
]
EE_CTX_KO = [
    "제어", "로봇", "센서", "통신", "안테나", "레이더", "광학", "레이저", "디스플레이",
    "배터리", "2차전지", "전기차", "드론", "양자", "스마트팩토리", "전자기",
]
EE_CTX_EN = ["Antenna", "Sensor", "Robotics", "Robot", "Drone", "Quantum", "Display", "Battery"]
# 짧은 영문 약어(IC·EE·IP·RF)와 AI HW 조합은 단어 경계 + 문맥 필수 (단독 매칭 금지)
EE_ABBR_RX = [
    re.compile(r"(?<![A-Za-z0-9])IC\s*(?:설계|design|반도체|회로|칩|공정|공학|엔지니어|학회|대회|경진|워크샵|세미나)", re.I),
    re.compile(r"(?<![A-Za-z0-9])EE\s*(?:과|전공|학과|설계|회로|반도체|엔지니어)", re.I),
    re.compile(r"(?:전기|전자|전기전자|반도체)\s*[\(（]?\s*EE\s*[\)）]?", re.I),
    re.compile(r"(?<![A-Za-z0-9])IP\s*(?:설계|코어|반도체|블록|개발|HW|하드웨어)|반도체\s*IP", re.I),
    re.compile(r"(?<![A-Za-z0-9])RF\s*(?:설계|회로|모듈|반도체|칩|필터|증폭기|공학)", re.I),
    re.compile(r"(?<![A-Za-z0-9])Physical\s*AI(?![A-Za-z0-9])", re.I),
    re.compile(r"(?<![A-Za-z0-9])Edge\s*AI(?![A-Za-z0-9])", re.I),
    re.compile(r"(?<![A-Za-z0-9])AI\s*(?:chip|accelerator|hardware|semiconductor)", re.I),
]
# 비전공 주제 — EE_HARD 키워드가 없으면 추천하지 않는다
EE_NEG_TOPIC = [
    "무역", "관광", "컨벤션", "마케팅", "뷰티", "웹툰", "패션", "요리", "식음료", "부동산",
    "보험", "화장품", "음악", "영상", "광고", "숏폼", "체험단", "서포터즈", "기자단", "봉사",
    "앰버서더", "홍보단", "복지", "금융", "핀테크", "트레이딩", "주식", "부동산",
]


def _ee_build_rx(terms, *, ko_guard=None):
    terms = sorted(set(terms), key=len, reverse=True)
    parts = []
    for t in terms:
        if ko_guard and t in ko_guard:
            parts.append(ko_guard[t])
        else:
            parts.append(re.escape(t))
    return re.compile("|".join(parts))


# '소자' 는 '중소자영업' 같은 단어 안에서 걸리지 않게 앞 글자가 '중'이면 제외
_EE_HARD_KO_RX = _ee_build_rx(EE_HARD_KO, ko_guard={"소자": r"(?<!중)소자"})
_EE_AI_HW_KO_RX = _ee_build_rx(EE_AI_HW_KO)
_EE_CTX_KO_RX = _ee_build_rx(EE_CTX_KO)
_EE_HARD_EN_RX = re.compile(
    r"(?<![A-Za-z0-9])(" + "|".join(re.escape(t) for t in sorted(set(EE_HARD_EN), key=len, reverse=True)) + r")(?![A-Za-z0-9])",
    re.IGNORECASE,
)
_EE_CTX_EN_RX = re.compile(
    r"(?<![A-Za-z0-9])(" + "|".join(re.escape(t) for t in sorted(set(EE_CTX_EN), key=len, reverse=True)) + r")(?![A-Za-z0-9])",
    re.IGNORECASE,
)
_EE_NEG_RX = _ee_build_rx(EE_NEG_TOPIC)

# IDEC 공지에서 '기회'가 아닌 안내성 글은 거른다
IDEC_SKIP_WORDS = ["정전", "무단결석", "기부금", "서버 접속", "제출방법", "VOD", "YouTube",
                   "유튜브", "수수료", "약관", "뉴스레터", "간담회 개최 안내"]
IDEC_KEEP_WORDS = ["모집", "대회", "공모", "채용", "구인", "교육생", "캠프", "장학", "신청",
                   "강좌", "세미나", "특강", "아카데미", "경진", "CDC", "MPW", "인턴", "창업",
                   "학술대회", "컨소시엄", "설계"]
SEMI_KEEP_WORDS = ["모집", "장학", "대회", "공모", "특강", "세미나", "인턴", "채용",
                   "경진", "학술대회", "캠프", "설명회", "교육생", "참여자", "신청 안내", "신청안내"]
SEMI_SKIP_WORDS = ["강의평가", "기말", "중간고사", "중간", "시험", "계절학기", "학점포기",
                   "수강신청", "수강면제", "현황조사", "실태조사", "만족도", "등록금", "휴학",
                   "복학", "졸업", "강의실", "부정행위", "성적표", "세칙", "교과목", "사회봉사",
                   "재수강", "강의", "학사일정"]


# ============================================================
# 0. 유틸
# ============================================================

def now_kst() -> datetime:
    return datetime.now(KST)


def today_kst():
    return now_kst().date()


def iso_now() -> str:
    return now_kst().replace(microsecond=0).isoformat()


def clean_text(s) -> str:
    if s is None:
        return ""
    s = re.sub(r"<[^>]+>", " ", str(s))
    try:
        import html as _html
        s = _html.unescape(s)
    except Exception:
        pass
    s = s.replace("\ufeff", "").replace("\u200b", "")
    s = s.replace("\xa0", " ")
    return re.sub(r"\s+", " ", s).strip()


def parse_date_ymd(y, m, d):
    try:
        return datetime(int(y), int(m), int(d)).date()
    except Exception:
        return None


def date_from_iso(s):
    """'2026-12-31 00:00:00.0' / '2026-12-31T06:00:00.000Z' → date (KST 기준)"""
    if not s:
        return None
    s = str(s).strip()
    m = re.match(r"^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?(Z|[+-]\d{2}:?\d{2})?$", s)
    if m:
        y, mo, d, hh, mm, ss = m.group(1), m.group(2), m.group(3), m.group(4), m.group(5), m.group(6) or "0"
        tz = m.group(7)
        try:
            if tz:
                if tz == "Z":
                    tzinfo = timezone.utc
                else:
                    sign = 1 if tz[0] == "+" else -1
                    tz = tz[1:].replace(":", "")
                    tzinfo = timezone(sign * timedelta(hours=int(tz[:2]), minutes=int(tz[2:4] or 0)))
                dt = datetime(int(y), int(mo), int(d), int(hh), int(mm), int(ss), tzinfo=tzinfo).astimezone(KST)
                return dt.date()
            return datetime(int(y), int(mo), int(d)).date()
        except Exception:
            return None
    m = re.match(r"^(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})", s)
    if m:
        return parse_date_ymd(m.group(1), m.group(2), m.group(3))
    return None


def infer_md(mm, dd, ref):
    """월.일만 있는 문자열 → ref(오늘) 기준 가장 가까운 미래/현재 연도로 보정."""
    try:
        mm, dd = int(mm), int(dd)
        if not (1 <= mm <= 12 and 1 <= dd <= 31):
            return None
        cand = datetime(ref.year, mm, dd).date()
        if (ref - cand).days > 45:
            cand = datetime(ref.year + 1, mm, dd).date()
        return cand
    except Exception:
        return None


def dday_date(text, ref):
    """'D-12' / 'D-0' / 'D-day' → date"""
    if not text:
        return None
    m = re.search(r"D\s*-\s*(\d+)", str(text))
    if not m:
        return None
    try:
        return ref + timedelta(days=int(m.group(1)))
    except Exception:
        return None


def status_for(deadline, start=None, always=False, ref=None):
    """open | soon | upcoming | always | closed"""
    ref = ref or today_kst()
    if always and not deadline:
        return "always"
    if deadline is None:
        return "always" if always else "open"
    if deadline < ref:
        return "closed"
    if start and start > ref:
        return "upcoming"
    if (deadline - ref).days <= 7:
        return "soon"
    return "open"


def _ee_collect(rx, text, hits, upper_short=False):
    for m in rx.finditer(text):
        raw = m.group(0)
        t = (raw.upper() if len(raw) <= 4 else raw) if upper_short else raw
        if t not in hits:
            hits.append(t)


def ee_match(title, extra=""):
    """전자·반도체 추천 키워드 매칭 (v2.3.5 정밀화).
    - EE_HARD(반도체·회로·임베디드·FPGA·IDEC …) 있으면 바로 추천.
    - AI HW 조합(피지컬 AI·온디바이스 AI …)과 맥락 키워드(로봇·센서·통신 …)는
      비전공 주제(EE_NEG_TOPIC)가 없을 때만 추천.
    - "AI" 단독·"IC"/"EE"/"IP"/"RF" 단독은 매칭하지 않는다.
    """
    text = (str(title or "") + " " + str(extra or ""))
    hard = []
    _ee_collect(_EE_HARD_KO_RX, text, hard)
    _ee_collect(_EE_HARD_EN_RX, text, hard, upper_short=True)
    for rx in EE_ABBR_RX:
        m = rx.search(text)
        if m:
            t = m.group(0).strip()
            if t not in hard:
                hard.append(t)
    if hard:
        return hard[:6]
    soft = []
    _ee_collect(_EE_AI_HW_KO_RX, text, soft)
    _ee_collect(_EE_CTX_KO_RX, text, soft)
    _ee_collect(_EE_CTX_EN_RX, text, soft)
    if not soft:
        return []
    if _EE_NEG_RX.search(text):
        return []
    return soft[:6]


def make_item(*, sid, title, url, source_name, source_id, category, deadline=None,
              start=None, always=False, host="", fields=None, posted=None,
              status_override=None):
    title = clean_text(title)
    if not title:
        return None
    deadline_s = deadline.isoformat() if deadline else None
    start_s = start.isoformat() if start else None
    st = status_override or status_for(deadline, start, always)
    fields = [clean_text(f) for f in (fields or []) if clean_text(f)][:5]
    # v2.3.5 — 주최(host) 기관명 매칭은 오탐 원인(과학기술정보통신부·중소자영업총연합회 등)이라 제외
    hits = ee_match(title, " ".join(fields))
    return {
        "id": sid,
        "title": title[:140],
        "url": url,
        "source": source_id,
        "source_name": source_name,
        "category": category,
        "category_label": CAT_LABEL.get(category, category),
        "deadline": deadline_s,
        "start": start_s,
        "status": st,
        "host": clean_text(host)[:80],
        "fields": fields,
        "tags": hits[:6],
        "ee_tags": hits[:6],
        "is_ee_semi": bool(hits),
        "posted": posted,
    }


# ============================================================
# 1. 네트워크 + robots.txt
# ============================================================

class RobotsRule:
    def __init__(self):
        self.rules = []          # [(kind, pattern)]  kind: allow|disallow
        self.crawl_delay = 0.0
        self.status = "none"     # none | loaded | http-404 | http-error


class Fetcher:
    def __init__(self, delay=HOST_DELAY_SEC, cap=MAX_BYTES, timeout=REQ_TIMEOUT):
        self.delay = delay
        self.cap = cap
        self.timeout = timeout
        self._last = {}
        self._robots = {}
        self.count = 0

    # --- 저수준 GET/POST ---
    def _throttle(self, host):
        if self.delay <= 0:
            return
        last = self._last.get(host)
        if last is not None:
            gap = self.delay - (time.monotonic() - last)
            if gap > 0:
                time.sleep(gap)
        self._last[host] = time.monotonic()

    def _raw(self, url, data=None, headers=None, method=None):
        host = urllib.parse.urlsplit(url).netloc
        self._throttle(host)
        h = {
            "User-Agent": UA,
            "Accept": "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
            "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.6",
        }
        if headers:
            h.update(headers)
        req = urllib.request.Request(url, data=data, headers=h, method=method)
        self.count += 1
        with urllib.request.urlopen(req, timeout=self.timeout) as res:
            raw = res.read(self.cap + 1)
            if len(raw) > self.cap:
                raise ValueError("response exceeds cap (%d bytes)" % self.cap)
            code = getattr(res, "status", 200) or 200
            ctype = res.headers.get("Content-Type", "") if res.headers else ""
            return code, ctype, raw

    # --- robots.txt ---
    def robots(self, url) -> RobotsRule:
        parts = urllib.parse.urlsplit(url)
        origin = parts.scheme + "://" + parts.netloc
        if origin in self._robots:
            return self._robots[origin]
        rule = RobotsRule()
        try:
            code, ctype, raw = self._raw(origin + "/robots.txt")
            text = raw.decode("utf-8", "ignore")
            self._parse_robots(text, rule)
            rule.status = "loaded"
        except urllib.error.HTTPError as e:
            rule.status = "http-%d" % e.code       # 403/404 → 규칙 없음으로 간주(사이트가 robots를 공개하지 않음)
        except Exception as e:
            rule.status = "error:%s" % type(e).__name__
        self._robots[origin] = rule
        return rule

    @staticmethod
    def _parse_robots(text, rule):
        cur_agents, cur_rules, seen_rule = [], [], False
        groups = []
        for raw in text.splitlines():
            line = raw.split("#", 1)[0].strip()
            if not line or ":" not in line:
                continue
            k, v = line.split(":", 1)
            k, v = k.strip().lower(), v.strip()
            if k == "user-agent":
                if seen_rule and cur_rules:
                    groups.append((cur_agents, cur_rules))
                    cur_agents, cur_rules, seen_rule = [], [], False
                cur_agents.append(v.lower())
            elif k in ("allow", "disallow"):
                cur_rules.append((k, v))
                seen_rule = True
            elif k == "crawl-delay":
                try:
                    if cur_agents and "*" in cur_agents:
                        rule.crawl_delay = max(rule.crawl_delay, float(v))
                except Exception:
                    pass
        if cur_agents:
            groups.append((cur_agents, cur_rules))
        for agents, rules in groups:
            if "*" in agents:
                rule.rules.extend(rules)

    @staticmethod
    def _allowed(rule: RobotsRule, path: str) -> bool:
        best_len, best_kind = -1, "allow"
        for kind, pat in rule.rules:
            if not pat:
                continue
            rx = re.escape(pat).replace(r"\*", ".*")
            if rx.endswith(r"\$"):
                rx = rx[:-2] + "$"
            if re.match("^" + rx, path):
                if len(pat) > best_len or (len(pat) == best_len and kind == "allow"):
                    best_len, best_kind = len(pat), kind
        return best_kind != "disallow"

    def allowed(self, url) -> bool:
        rule = self.robots(url)
        if rule.status != "loaded":
            return True
        parts = urllib.parse.urlsplit(url)
        path = parts.path or "/"
        if parts.query:
            path += "?" + parts.query
        return self._allowed(rule, path)

    # --- 공개 API ---
    def get_text(self, url, check_robots=True, headers=None):
        if check_robots and not self.allowed(url):
            raise PermissionError("robots.txt disallows: " + url)
        code, ctype, raw = self._raw(url, headers=headers)
        enc = "utf-8"
        m = re.search(r"charset=([\w\-]+)", ctype or "", re.I)
        if m:
            enc = m.group(1)
        return raw.decode(enc, "ignore")

    def post_json(self, url, payload, check_robots=True):
        if check_robots and not self.allowed(url):
            raise PermissionError("robots.txt disallows: " + url)
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        headers = {
            "Content-Type": "application/json; charset=UTF-8",
            "Accept": "application/json, text/plain, */*",
            "X-Requested-With": "XMLHttpRequest",
            "Referer": urllib.parse.urlunsplit(urllib.parse.urlsplit(url)._replace(path=urllib.parse.urlsplit(url).path.rsplit("/", 2)[0] + "/", query="")),
            "Origin": "https://" + urllib.parse.urlsplit(url).netloc,
        }
        code, ctype, raw = self._raw(url, data=data, headers=headers, method="POST")
        return json.loads(raw.decode("utf-8", "ignore"))


# ============================================================
# 2. 출처별 수집기
# ============================================================

def item_priority(it):
    """중복 제거 시 같은 공고를 여러 출처가 올렸을 때 어느 것을 남길지"""
    order = {"idec": 0, "semi": 1, "thinkcontest": 2, "wevity": 3, "contestkorea": 4,
             "linkareer": 5, "allcon": 6, "aifactory": 7, "dacon": 8}
    return (order.get(it.get("source"), 50), 0 if it.get("deadline") else 1)


# ---------- 2.1 위비티 (wevity.com) ----------
def collect_wevity(f: Fetcher, limit_pages=None):
    src_id, src_name = "wevity", "위비티"
    items = []
    pages = limit_pages or MAX_PAGES_WEVITY
    ref = today_kst()
    notes = []

    def parse_list(html, kind):
        out = []
        if kind == "contest":
            # 전체 공모전 리스트: <div class="tit"><a href="..">제목 <span class='stat'>SPECIAL</span></a> ... <div class="read">
            rx = re.compile(r'<div class="tit">\s*<a href="([^"]+)"[^>]*>(.*?)</a>(.*?)<div class="read">', re.S)
            for m in rx.finditer(html):
                href = m.group(1).replace("&amp;", "&")
                raw_title = re.sub(r"<span\s+class=['\"]stat[^>]*>.*?</span>", " ", m.group(2), flags=re.S | re.I)
                title = clean_text(raw_title)
                rest = m.group(3)
                sub = re.search(r'<div class="sub-tit">(.*?)</div>', rest, re.S)
                organ = re.search(r'<div class="organ">(.*?)</div>', rest, re.S)
                day = re.search(r'<div class="day">(.*?)</div>', rest, re.S)
                day_txt = clean_text(day.group(1)) if day else ""
                sub_txt = clean_text(sub.group(1)) if sub else ""
                sub_txt = re.sub(r"^분야\s*:\s*", "", sub_txt)
                fields = [x.strip() for x in sub_txt.split(",") if x.strip()]
                ix = re.search(r"ix=(\d+)", href)
                if not ix:
                    continue
                url = "https://www.wevity.com/?c=find&s=1&gub=1&gbn=view&ix=" + ix.group(1)
                d = dday_date(day_txt, ref)
                it = make_item(sid="wevity:" + ix.group(1), title=title, url=url,
                               source_id=src_id, source_name=src_name, category="contest",
                               deadline=d, host=clean_text(organ.group(1)) if organ else "",
                               fields=fields, posted=None)
                if it:
                    out.append(it)
        else:
            m = re.search(r'<ul class="ext-list">(.*?)</ul>', html, re.S)
            seg = m.group(1) if m else ""
            chunks = re.split(r"<li[^>]*>", seg)[1:]
            for ch in chunks:
                a = re.search(r'<a href="([^"]+)"[^>]*>\s*<img[^>]*alt="([^"]*)"', ch, re.S)
                tit = re.search(r'<div class="hide-tit">\s*<a href="([^"]+)"[^>]*>(.*?)</a>', ch, re.S)
                if not tit:
                    continue
                href = tit.group(1).replace("&amp;", "&")
                title = clean_text(tit.group(2)) or (clean_text(a.group(2)) if a else "")
                dd = re.search(r'<div class="hide-dday">(.*?)</div>', ch, re.S)
                cat = re.search(r'<div class="hide-cat">(.*?)</div>', ch, re.S)
                ix = re.search(r"ix=(\d+)", href)
                if not ix:
                    continue
                url = "https://www.wevity.com/?c=active&s=1&gub=1&gbn=view&ix=" + ix.group(1)
                fields = [x.strip() for x in (clean_text(cat.group(1)).split(",") if cat else []) if x.strip()]
                d = dday_date(clean_text(dd.group(1)) if dd else "", ref)
                out.append(make_item(sid="wevity:" + ix.group(1), title=title, url=url,
                                     source_id=src_id, source_name=src_name, category="activity",
                                     deadline=d, host="", fields=fields))
        return [x for x in out if x]

    for kind in ("contest", "activity"):
        if kind == "contest":
            base = "https://www.wevity.com/?c=find&s=1&gub=1&gbn=list&mode=ing&gp={}"
        else:
            base = "https://www.wevity.com/?c=active&s=1&gub=1&cidx=&gbn=list&mode=ing&gp={}"
        empty_streak = 0
        for p in range(1, pages + 1):
            url = base.format(p)
            try:
                html = f.get_text(url)
            except Exception as e:
                notes.append("%s p%d 요청 실패: %s" % (kind, p, e))
                empty_streak += 1
                if empty_streak >= 2:
                    break
                continue
            got = parse_list(html, kind)
            if not got:
                empty_streak += 1
                if empty_streak >= 1 and p > 1:
                    break
                if p == 1:
                    notes.append("%s p1 파싱 0건 (구조 변경 가능)" % kind)
                    break
                continue
            empty_streak = 0
            items.extend([x for x in got if x["status"] != "closed"])
    return items, {"id": src_id, "name": src_name, "note": "; ".join(notes[:4])}


# ---------- 2.2 콘테스트코리아 (contestkorea.com) ----------
def collect_contestkorea(f: Fetcher, limit_pages=None):
    src_id, src_name = "contestkorea", "콘테스트코리아"
    items = []
    pages = limit_pages or MAX_PAGES_CONTESTKOREA
    ref = today_kst()
    notes = []
    for gbn in (1, 2):
        stop = False
        for p in range(1, pages + 1):
            if stop:
                break
            url = ("https://www.contestkorea.com/sub/list.php?displayrow=12&int_gbn=%d"
                   "&Txt_sGn=1&Txt_key=all&Txt_sortkey=a.str_aedate&Txt_sortword=asc&page=%d" % (gbn, p))
            try:
                html = f.get_text(url)
            except Exception as e:
                notes.append("gbn%d p%d 실패: %s" % (gbn, p, e))
                break
            chunks = re.split(r'(?=<div class="title">)', html)
            day_list = []
            for ch in chunks[1:]:
                ch = ch[:ch.find('<div class="title">', 10) if ch.find('<div class="title">', 10) > 0 else len(ch)]
                a = re.search(r'<div class="title">\s*<a href="(view\.php\?[^"]+)"[^>]*>(.*?)</a>', ch, re.S)
                if not a:
                    continue
                href, inner = a.group(1).replace("&amp;", "&"), a.group(2)
                cat_m = re.search(r'<span class="category">(.*?)</span>', inner, re.S)
                txt_m = re.search(r'<span class="txt">(.*?)</span>', inner, re.S)
                if not txt_m:
                    continue
                title = clean_text(txt_m.group(1))
                category_label = clean_text(cat_m.group(1)) if cat_m else ""
                cond_m = re.search(r'<span class="condition"[^>]*>(.*?)</span>', ch, re.S)
                cond = clean_text(cond_m.group(1)) if cond_m else ""
                day_m = re.search(r'<div class="d-day[^"]*">\s*<span class="day"[^>]*>(D-\d+)</span>', ch, re.S)
                if not day_m:
                    continue
                dd = day_m.group(1)
                host_m = re.search(r'<li class="icon_1"><strong>주최</strong>\s*\.?\s*(.*?)</li>', ch, re.S)
                host = clean_text(host_m.group(1)) if host_m else ""
                num = re.search(r"str_no=(\d+)", href)
                if not num:
                    continue
                d = dday_date(dd, ref)
                if d is None:
                    continue
                day_list.append((d - ref).days)
                if d < ref and cond not in ("접수중", "마감임박"):
                    continue
                if d < ref:
                    continue
                if cond in ("마감",) or (d - ref).days > MAX_DAYS_AHEAD:
                    continue
                if gbn == 1:
                    cat = "contest"
                else:
                    if any(k in category_label for k in ("인턴", "취업", "채용")):
                        cat = "recruit"
                    elif "봉사" in category_label:
                        cat = "activity"
                    else:
                        cat = "activity"
                posted = None
                sn = num.group(1)
                if re.match(r"^20\d{6}", sn):
                    try:
                        posted = datetime(int(sn[0:4]), int(sn[4:6]), int(sn[6:8])).date().isoformat()
                    except Exception:
                        posted = None
                it = make_item(sid="contestkorea:" + sn, title=title,
                               url="https://www.contestkorea.com/sub/" + href,
                               source_id=src_id, source_name=src_name, category=cat,
                               deadline=d, host=host, posted=posted,
                               fields=[category_label.replace("•", "·")] if category_label else [])
                if it:
                    items.append(it)
            if not day_list:
                break
            if min(day_list) > MAX_DAYS_AHEAD and p >= 2:
                break
    return items, {"id": src_id, "name": src_name, "note": "; ".join(notes[:4])}


# ---------- 2.3 씽굿 (thinkcontest.com) ----------
def collect_thinkcontest(f: Fetcher, limit_pages=None):
    src_id, src_name = "thinkcontest", "씽굿"
    items = []
    pages = limit_pages or MAX_PAGES_THINKCONTEST
    ref = today_kst()
    notes = []
    sites = [("contest", "contest"), ("outside", "activity"), ("educate", "education")]
    for site, cat in sites:
        api = "https://www.thinkcontest.com/thinkgood/user/%s/subList.do" % site
        site_cap = min(pages, THINK_PAGE_CAP.get(site, pages))
        page = 1
        total_pages = 1
        while page <= min(site_cap, total_pages):
            payload = {
                "recordsPerPage": 10, "currentPageNo": page,
                "contest_field": "", "host_organ": "", "enter_qualified": "",
                "award_size": "", "searchStatus": "Y", "sidx": "", "sord": "",
                "searchProcess": "ING",
            }
            try:
                res = f.post_json(api, payload)
            except Exception as e:
                notes.append("%s p%d 실패: %s" % (site, page, e))
                break
            if str(res.get("status")) != "1" or not res.get("listJsonData"):
                if page == 1:
                    notes.append("%s 1페이지 응답 없음 (%s)" % (site, str(res.get("msg"))[:40]))
                break
            total = int(res.get("totalcnt") or 0)
            total_pages = max(1, (total + 9) // 10)
            for x in res["listJsonData"]:
                title = clean_text(x.get("text") or x.get("program_nm") or "")
                cid = x.get("contest_pk") or x.get("id")
                if not title or not cid:
                    continue
                end_dt = date_from_iso(x.get("finish_dt")) or date_from_iso(x.get("receive_period", "").split("~")[-1].strip())
                start_dt = date_from_iso(x.get("accept_dt"))
                d = end_dt or dday_date(x.get("dday"), ref)
                if d is None:
                    continue
                if d < ref:
                    continue
                proc = str(x.get("process") or "")
                if proc == "END":
                    continue
                st_override = "upcoming" if proc == "YET" else None
                it = make_item(sid="thinkcontest:" + str(cid), title=title,
                               url="https://www.thinkcontest.com/thinkgood/user/%s/view.do?contest_pk=%s" % (site, cid),
                               source_id=src_id, source_name=src_name, category=cat,
                               deadline=d, start=start_dt,
                               host=clean_text(x.get("host_company") or x.get("comapny_nm") or ""),
                               fields=[clean_text(x.get("contest_field_nm") or "")],
                               posted=(date_from_iso(x.get("putup_sdt")).isoformat() if date_from_iso(x.get("putup_sdt")) else None),
                               status_override=st_override)
                if it:
                    items.append(it)
            page += 1
    return items, {"id": src_id, "name": src_name, "note": "; ".join(notes[:4])}


# ---------- 2.4 링커리어 (linkareer.com) ----------
def collect_linkareer(f: Fetcher, limit_pages=None):
    src_id, src_name = "linkareer", "링커리어"
    items = []
    pages = limit_pages or MAX_PAGES_LINKAREER
    ref = today_kst()
    notes = []
    now_ms = time.time() * 1000
    for kind, cat in (("contest", "contest"), ("activity", "activity")):
        for p in range(1, pages + 1):
            url = "https://linkareer.com/list/%s?page=%d" % (kind, p)
            try:
                html = f.get_text(url)
            except Exception as e:
                notes.append("%s p%d 실패: %s" % (kind, p, e))
                break
            m = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', html, re.S)
            if not m:
                notes.append("%s p%d __NEXT_DATA__ 없음" % (kind, p))
                break
            try:
                data = json.loads(m.group(1))
                apollo = data["props"]["pageProps"]["__APOLLO_STATE__"]
            except Exception as e:
                notes.append("%s p%d 파싱 오류: %s" % (kind, p, type(e).__name__))
                break
            acts = [v for v in apollo.values() if isinstance(v, dict) and v.get("__typename") == "Activity"]
            if not acts:
                break
            open_count = 0
            for a in acts:
                close_ms = a.get("recruitCloseAt")
                aid = a.get("id")
                title = clean_text(a.get("title") or "")
                if not title or not aid:
                    continue
                d = None
                if isinstance(close_ms, (int, float)) and close_ms > 0:
                    if close_ms < now_ms:
                        continue
                    d = datetime.fromtimestamp(close_ms / 1000, tz=KST).date()
                if d is None:
                    continue
                if d < ref:
                    continue
                open_count += 1
                it = make_item(sid="linkareer:" + str(aid), title=title,
                               url="https://linkareer.com/activity/%s" % aid,
                               source_id=src_id, source_name=src_name, category=cat,
                               deadline=d, host=clean_text(a.get("organizationName") or ""))
                if it:
                    items.append(it)
            if open_count == 0:
                break
    return items, {"id": src_id, "name": src_name, "note": "; ".join(notes[:4])}


# ---------- 2.5 올콘 (all-con.co.kr) ----------
def collect_allcon(f: Fetcher, limit_pages=None):
    src_id, src_name = "allcon", "올콘"
    items = []
    pages = limit_pages or MAX_PAGES_ALLCON
    ref = today_kst()
    notes = []
    api = ("https://www.all-con.co.kr/page/ajax.contest_list.php?"
           "page={}&sortname=cl_end_date&sortorder=asc")
    headers = {"X-Requested-With": "XMLHttpRequest",
               "Referer": "https://www.all-con.co.kr/list/contest/1"}
    total_pages = 1
    for p in range(1, pages + 1):
        if p > total_pages:
            break
        try:
            txt = f.get_text(api.format(p), headers=headers)
            data = json.loads(txt)
        except Exception as e:
            notes.append("p%d 실패: %s" % (p, e))
            break
        rows = data.get("rows") or []
        try:
            total_pages = int(data.get("totalPage") or 1)
        except Exception:
            total_pages = 1
        if not rows:
            break
        for r in rows:
            title = clean_text(r.get("cl_title"))
            title = re.sub(r"\s*(?:N\s*)?새글\s*$", "", title).strip()
            if not title:
                continue
            srl = str(r.get("cl_srl") or "")
            status_txt = clean_text(r.get("cl_status"))
            dd = dday_date(status_txt, ref)
            if dd is None:
                # cl_date '26.12.07~27.01.18'
                dt = re.search(r"[~–-]\s*(\d{2})[.](\d{2})[.](\d{2})", clean_text(r.get("cl_date")))
                if dt:
                    dd = parse_date_ymd("20" + dt.group(1), dt.group(2), dt.group(3))
            if dd is None or dd < ref:
                continue
            if (dd - ref).days > MAX_DAYS_AHEAD:
                continue
            cate = clean_text(r.get("cl_cate"))
            typ = clean_text(r.get("cl_type_str"))
            if typ == "대외활동" or "대외활동" in typ:
                cat = "recruit" if any(k in cate for k in ("인턴", "취업", "채용")) else "activity"
            else:
                cat = "contest"
            url = "https://www.all-con.co.kr/view/contest/" + srl
            tgt = {"제한없음", "일반인", "대학생", "대학원생", "초등학생", "중학생", "고등학생", "주부 및 유아", "주부 및 영유아", "기타"}
            flds = [x.strip() for x in cate.split(",") if x.strip() and x.strip() not in tgt]
            it = make_item(sid="allcon:" + srl, title=title, url=url,
                           source_id=src_id, source_name=src_name, category=cat,
                           deadline=dd, host=clean_text(r.get("cl_host") or ""),
                           fields=flds[:3])
            if it:
                items.append(it)
    return items, {"id": src_id, "name": src_name, "note": "; ".join(notes[:4])}


# ---------- 2.6 IDEC (idec.or.kr) ----------
def _extract_deadline_from_text(text, ref):
    """본문에서 '모집 마감/신청기간/접수기간 ... ~ 2027.01.15' 같은 마지막 날짜를 찾는다."""
    t = clean_text(text)
    keys = ["모집 마감", "모집마감", "신청 마감", "신청마감", "접수 마감", "접수마감",
            "마감일", "신청기한", "신청 기한", "신청기간", "신청 기간", "접수기간", "접수 기간",
            "제출기간", "제출 기간", "제출기한", "제출 기한", "모집기간", "모집 기간",
            "공모기간", "공모 기간", "지원기간", "지원 기간"]
    date_rx = re.compile(r"(20\d{2})\s*[.\-/]\s*(\d{1,2})\s*[.\-/]\s*(\d{1,2})")
    for k in keys:
        for m in re.finditer(re.escape(k), t):
            seg = t[m.end(): m.end() + 120]
            # 구간 범위가 '~' 로 이어지면 마지막 날짜가 마감일
            end_lim = re.search(r"(\n|※|▶|●|참여|문의|기타)", seg)
            seg = seg[: end_lim.start()] if end_lim else seg
            ds = date_rx.findall(seg)
            if ds:
                y, mo, d = ds[-1]
                dt = parse_date_ymd(y, mo, d)
                if dt:
                    return dt
            # '~01.15(금)' 처럼 월.일만
            md = re.findall(r"[~∼]\s*(\d{1,2})\s*[.\-/]\s*(\d{1,2})", seg)
            if md:
                dt = infer_md(md[-1][0], md[-1][1], ref)
                if dt:
                    return dt
    return None


def _title_deadline(text, ref):
    """제목 안의 날짜 범위/마감일 추출: '2026.11.24 ~ 2027.01.31' / '~11.06'"""
    t = clean_text(text)
    rng = re.search(r"(20\d{2})[.\-/](\d{1,2})[.\-/](\d{1,2})\s*[~–-]\s*(20\d{2})?[.\-/]?(\d{1,2})[.\-/](\d{1,2})", t)
    if rng:
        y = rng.group(4) or rng.group(1)
        return parse_date_ymd(y, rng.group(5), rng.group(6))
    rng2 = re.search(r"(\d{2})[./](\d{2})\s*[~–-]\s*(\d{2})[./](\d{2})", t)
    if rng2:
        return infer_md(rng2.group(3), rng2.group(4), ref)
    single = re.search(r"(?:~|마감|기한)\s*:?\s*(?:(20\d{2})[.\-/])?(\d{1,2})[.\-/](\d{1,2})", t)
    if single:
        if single.group(1):
            return parse_date_ymd(single.group(1), single.group(2), single.group(3))
        return infer_md(single.group(2), single.group(3), ref)
    full = re.search(r"(20\d{2})[.\-/](\d{1,2})[.\-/](\d{1,2})", t)
    if full:
        return parse_date_ymd(full.group(1), full.group(2), full.group(3))
    return None


def _idec_category(title):
    if any(k in title for k in ("CDC", "학술대회", "논문", "학회")):
        return "academic"
    if any(k in title for k in ("교육", "교육생", "강좌", "아카데미", "세미나", "특강", "부트캠프", "실무인력")):
        return "education"
    if any(k in title for k in ("채용", "구인", "모집 공고", "사원")):
        return "recruit"
    if "장학" in title:
        return "scholarship"
    return "activity"


def collect_idec(f: Fetcher, limit_pages=None):
    src_id, src_name = "idec", "IDEC 반도체설계교육센터"
    items = []
    pages = limit_pages or MAX_PAGES_IDEC
    ref = today_kst()
    notes = []
    # --- 공지사항 ---
    for p in range(1, pages + 1):
        url = "https://idec.or.kr/boards/notice/list/?page=%d" % p
        try:
            html = f.get_text(url)
        except Exception as e:
            notes.append("notice p%d 실패: %s" % (p, e))
            break
        rows = re.findall(
            r'<td class="left[^"]*">\s*<a href="(/boards/notice/view/\?page=\d+&no=(\d+))">(.*?)</a>\s*</td>\s*<td>(.*?)</td>\s*<td>([\d.]+)</td>',
            html, re.S)
        if not rows:
            break
        detail_done = 0
        for href, no, raw_title, author, ymd in rows:
            title = clean_text(raw_title)
            if not title:
                continue
            if any(w in title for w in IDEC_SKIP_WORDS):
                continue
            if not any(w in title for w in IDEC_KEEP_WORDS):
                continue
            posted = None
            m = re.match(r"^(\d{2})\.(\d{2})\.(\d{2})$", ymd or "")
            if m:
                posted = parse_date_ymd("20" + m.group(1), m.group(2), m.group(3))
                if posted:
                    posted = posted.isoformat()
            always = ("상시" in title)
            d = _title_deadline(title, ref)
            body_text = ""
            if d is None and not always and detail_done < MAX_DETAIL_IDEC:
                detail_done += 1
                try:
                    dh = f.get_text("https://idec.or.kr" + href.replace("&amp;", "&"))
                    body_text = clean_text(dh)
                    # 본문 앞부분(제목 뒤 ~ 4000자)에서만 마감일을 찾는다
                    d = _extract_deadline_from_text(body_text[:6000], ref)
                    if d is None and "상시" in body_text[:2000]:
                        always = True
                except Exception as e:
                    notes.append("view %s 실패: %s" % (no, e))
            if d is None and not always:
                continue
            if d is not None and d < ref:
                continue
            if d is not None and (d - ref).days > MAX_DAYS_AHEAD:
                continue
            it = make_item(sid="idec:notice:" + no, title=title,
                           url="https://idec.or.kr/boards/notice/view/?page=1&no=" + no,
                           source_id=src_id, source_name=src_name, category=_idec_category(title),
                           deadline=d, always=always, posted=posted)
            if it:
                items.append(it)
        break  # 공지는 1페이지 최신글만으로 충분
    # --- CDC ---
    try:
        html = f.get_text("https://idec.or.kr/mpw/cdc/apply/list/?page=1")
        blocks = re.split(r'<table class="tbl2', html)[1:]
        for b in blocks:
            t_m = re.search(r"onclick=\"location\.href='(/mpw/cdc/apply/view/\?page=\d+&no=(\d+))';\">(.*?)</span>", b, re.S)
            if not t_m:
                continue
            href, no, raw_title = t_m.group(1), t_m.group(2), t_m.group(3)
            title = clean_text(raw_title)
            per = re.search(r"제출기간</th>\s*<td[^>]*>(.*?)</td>", b, re.S)
            period = clean_text(per.group(1)) if per else ""
            dates = re.findall(r"(20\d{2})-(\d{2})-(\d{2})", period)
            if not dates:
                continue
            start = parse_date_ymd(*dates[0])
            end = parse_date_ymd(*dates[-1])
            if end is None:
                continue
            note_txt = clean_text(re.sub(r"<[^>]+>", " ", b))
            always = False
            if end < ref:
                continue
            it = make_item(sid="idec:cdc:" + no, title="[CDC] " + title,
                           url="https://idec.or.kr" + href, source_id=src_id, source_name=src_name,
                           category="academic", deadline=end, start=start,
                           fields=["CDC", "한국반도체학술대회"] if "한국반도체학술대회" in title else ["CDC"])
            if it:
                items.append(it)
    except Exception as e:
        notes.append("cdc 실패: %s" % e)
    return items, {"id": src_id, "name": src_name, "note": "; ".join(notes[:4])}


# ---------- 2.7 한양대 반도체공학과 (semi.hanyang.ac.kr) ----------
def _semi_category(title):
    if "장학" in title:
        return "scholarship"
    if any(k in title for k in ("대회", "공모", "경진")):
        return "contest"
    if any(k in title for k in ("특강", "세미나", "강좌", "교육", "설명회", "캠프")):
        return "education"
    if any(k in title for k in ("인턴", "채용", "구인")):
        return "recruit"
    return "activity"


def collect_semi(f: Fetcher, limit_pages=None):
    src_id, src_name = "semi", "한양대 반도체공학과"
    items = []
    pages = limit_pages or MAX_PAGES_SEMI
    ref = today_kst()
    notes = []
    for p in range(1, pages + 1):
        url = "https://semi.hanyang.ac.kr/community/notice.php?code=notice&page=%d" % p
        try:
            html = f.get_text(url)
        except Exception as e:
            notes.append("notice p%d 실패: %s" % (p, e))
            break
        rows = re.findall(
            r"<a href='/community/notice\.php\?ptype=view&idx=(\d+)&page=\d+&code=notice'>(.*?)</a>",
            html, re.S)
        if not rows:
            break
        seen = set()
        detail_done = 0
        for idx, raw_title in rows:
            if idx in seen:
                continue
            seen.add(idx)
            title = clean_text(raw_title)
            if not title:
                continue
            if any(w in title for w in SEMI_SKIP_WORDS):
                continue
            if not any(w in title for w in SEMI_KEEP_WORDS):
                continue
            always = "상시" in title
            d = _title_deadline(title, ref)
            if d is None and not always and detail_done < MAX_DETAIL_SEMI:
                detail_done += 1
                try:
                    dh = f.get_text("https://semi.hanyang.ac.kr/community/notice.php?ptype=view&idx=%s&page=1&code=notice" % idx)
                    body = clean_text(dh)
                    d = _extract_deadline_from_text(body[:6000], ref)
                    if d is None and "상시" in body[:2000]:
                        always = True
                except Exception as e:
                    notes.append("view %s 실패: %s" % (idx, e))
            if d is None and not always:
                continue
            if d is not None and d < ref:
                continue
            if d is not None and (d - ref).days > MAX_DAYS_AHEAD:
                continue
            it = make_item(sid="semi:" + idx, title=title,
                           url="https://semi.hanyang.ac.kr/community/notice.php?ptype=view&idx=%s&page=1&code=notice" % idx,
                           source_id=src_id, source_name=src_name, category=_semi_category(title),
                           deadline=d, always=always)
            if it:
                items.append(it)
    return items, {"id": src_id, "name": src_name, "note": "; ".join(notes[:4])}


# ---------- 2.8 DACON (dacon.io) ----------
def collect_dacon(f: Fetcher, limit_pages=None):
    src_id, src_name = "dacon", "DACON"
    items = []
    ref = today_kst()
    notes = []
    try:
        html = f.get_text("https://dacon.io/competitions")
    except Exception as e:
        return [], {"id": src_id, "name": src_name, "note": "요청 실패: %s" % e, "status": "error"}
    blocks = re.split(r'(?=<div class="comp"[^>]*>)', html)
    seen = set()
    for b in blocks[1:]:
        m = re.search(r'<a href="(/competitions?/[^"]+)"', b)
        name_m = re.search(r'<p class="name[^"]*"[^>]*>(.*?)</p>', b, re.S)
        dday_m = re.search(r'<div class="dday"[^>]*>(.*?)</div>', b, re.S)
        if not (m and name_m):
            continue
        href = m.group(1)
        if href in seen:
            continue
        seen.add(href)
        title = clean_text(name_m.group(1))
        dd_txt = clean_text(dday_m.group(1)) if dday_m else ""
        d = dday_date(dd_txt, ref)
        if d is None or d < ref:
            continue  # 마감/연습 대회는 제외
        cid = re.search(r"/(\d+)", href)
        kw = re.search(r'<p class="info2[^"]*"[^>]*>(.*?)</p>', b, re.S)
        fields = [x.strip() for x in (clean_text(kw.group(1)) if kw else "").split("|") if x.strip()]
        it = make_item(sid="dacon:" + (cid.group(1) if cid else href), title=title,
                       url="https://dacon.io" + href, source_id=src_id, source_name=src_name,
                       category="contest", deadline=d, host="DACON", fields=fields)
        if it:
            items.append(it)
    if not items:
        notes.append("진행 중(접수중) 대회 없음 — 마감/연습 대회만 표시됨")
    return items, {"id": src_id, "name": src_name, "note": "; ".join(notes[:4])}


# ---------- 2.9 AI Factory (aifactory.space) ----------
def collect_aifactory(f: Fetcher, limit_pages=None):
    src_id, src_name = "aifactory", "AI Factory"
    items = []
    ref = today_kst()
    notes = []
    try:
        html = f.get_text("https://aifactory.space/ko/competition")
    except Exception as e:
        return [], {"id": src_id, "name": src_name, "note": "요청 실패: %s" % e, "status": "error"}
    chunks = re.findall(r'self\.__next_f\.push\(\[1,"(.*?)"\]\)', html, re.S)
    text = ""
    for ch in chunks:
        try:
            text += json.loads('"' + ch + '"')
        except Exception:
            text += ch.replace('\\"', '"').replace("\\n", "\n")
    # 한 번 더 이스케이프된 경우를 정리
    if '\\"' in text:
        text = text.replace('\\"', '"')
    seen = set()
    for m in re.finditer(r'\{[^{}]*"endDate"[^{}]*\}', text):
        raw = m.group(0)
        try:
            obj = json.loads(raw)
        except Exception:
            continue
        cid = str(obj.get("id") or "")
        title = clean_text(obj.get("name") or "")
        if not cid or not title or cid in seen:
            continue
        seen.add(cid)
        pl = obj.get("participationDeadline") or obj.get("endDate")
        start = date_from_iso(obj.get("participationStartDate") or obj.get("startDate"))
        d = date_from_iso(pl) or date_from_iso(obj.get("endDate"))
        if d is None or d < ref:
            continue
        if (d - ref).days > MAX_DAYS_AHEAD:
            continue
        it = make_item(sid="aifactory:" + cid, title=title,
                       url="https://aifactory.space/ko/competitions/" + cid,
                       source_id=src_id, source_name=src_name, category="contest",
                       deadline=d, start=start, host="인공지능팩토리")
        if it:
            items.append(it)
    if not items:
        notes.append("진행 중 대회 없음 또는 데이터 구조 변경")
    return items, {"id": src_id, "name": src_name, "note": "; ".join(notes[:4])}


# ============================================================
# 3. 오늘의 에리카 학식 (HYUabot 공개 GraphQL)
# ============================================================

HYUABOT_URL = "https://backend.hyuabot.app/graphql"
CAFETERIA_QUERY = (
    "query CafeteriaPageQuery($date: Date!, $campusID: Int!) { "
    "cafeteria(input: { date: $date, campus: $campusID }) { "
    "seq name campus runningTime { breakfast lunch dinner } "
    "menus { type food price imageUrl } } }"
)
HYUABOT_CAMPUS_ERICA = 2


# v2.3.12 — 오늘 ~ 오늘+6일 (총 7일) 미리 보기용 주간 학식
CAFETERIA_WEEK_DAYS = 7
CAFETERIA_CALL_GAP_SEC = 1.0     # HYUabot GraphQL 호출 사이 최소 간격 (초)
CAFETERIA_FALLBACK_LINKS = [
    {"label": "하냥냥 오늘 학식 보기", "url": "https://www.hanyang.life/"},
    {"label": "한양대 공식 식단표", "url": "https://www.hanyang.ac.kr/re1"},
]


def _cafeteria_rows(f: Fetcher, date_str):
    """HYUabot 공개 GraphQL — 지정 날짜의 에리카 식당·메뉴 원본 행. 실패하면 예외."""
    payload = {"query": CAFETERIA_QUERY,
               "variables": {"date": date_str, "campusID": HYUABOT_CAMPUS_ERICA},
               "operationName": "CafeteriaPageQuery"}
    data = f.post_json(HYUABOT_URL, payload, check_robots=False)
    if not isinstance(data, dict) or data.get("errors"):
        raise ValueError("graphql errors: %s" % str(data.get("errors"))[:200])
    rows = (data.get("data") or {}).get("cafeteria")
    if not isinstance(rows, list):
        raise ValueError("unexpected response shape")
    return rows


def collect_cafeteria_day(f: Fetcher, date_str):
    """하루치 에리카 학식 — 가짜·추측 메뉴 없이 HYUabot 응답 그대로. 0메뉴면 menus=[] · available=false."""
    rows = _cafeteria_rows(f, date_str)
    restaurants = []
    for r in rows:
        rt = r.get("runningTime") or {}
        menus = []
        for m in (r.get("menus") or []):
            food = clean_text(m.get("food") or "")
            if not food:
                continue
            menus.append({
                "type": clean_text(m.get("type") or ""),
                "food": food[:400],
                "price": clean_text(m.get("price") or ""),
            })
        restaurants.append({
            "seq": r.get("seq"),
            "name": clean_text(r.get("name") or ""),
            "running_time": {
                "breakfast": rt.get("breakfast"),
                "lunch": rt.get("lunch"),
                "dinner": rt.get("dinner"),
            },
            "menus": menus[:20],
        })
    restaurants = [r for r in restaurants if r["name"]]
    menu_count = sum(len(r["menus"]) for r in restaurants)
    return {
        "date": date_str,
        "available": menu_count > 0,
        "restaurants": restaurants,
    }


def collect_cafeteria_week(f: Fetcher, start_date):
    """오늘 ~ 오늘+6일 총 7일치를 순차 호출(호출 사이 1초 이상 대기)로 모은다.
    한 날짜가 실패해도 나머지로 계속하되, 7일 모두 실패하면 예외를 던져 기존 파일을 지킨다."""
    days = []
    failed = 0
    last_call = None
    for i in range(CAFETERIA_WEEK_DAYS):
        d = (start_date + timedelta(days=i)).isoformat()
        if last_call is not None:
            gap = CAFETERIA_CALL_GAP_SEC - (time.monotonic() - last_call)
            if gap > 0:
                time.sleep(gap)
        try:
            day = collect_cafeteria_day(f, d)
        except Exception as e:  # 날짜 하나 실패는 그 날짜만 오류로 정직하게 표시
            failed += 1
            day = {"date": d, "available": False, "restaurants": [],
                   "error": "%s: %s" % (type(e).__name__, str(e)[:120])}
        finally:
            last_call = time.monotonic()
        days.append(day)
    if failed >= CAFETERIA_WEEK_DAYS:
        raise RuntimeError("cafeteria week: all %d days failed" % CAFETERIA_WEEK_DAYS)
    return days


def build_cafeteria_payload(days, today_str):
    """최상위 필드(available · date · campus · fetched_at · source · source_url · fallback_links · restaurants)는
    오늘 날짜 기준으로 기존과 100% 같은 모양 유지 + days 배열(7일치) 추가."""
    first = None
    for d in days:
        if d.get("date") == today_str:
            first = d
            break
    if first is None:
        first = days[0] if days else {"date": today_str, "available": False, "restaurants": []}
    return {
        "available": bool(first.get("available")),
        "date": first.get("date") or today_str,
        "campus": "ERICA",
        "fetched_at": iso_now(),
        "source": "HYUabot 공개 데이터",
        "source_url": "https://www.hyuabot.app/",
        "fallback_links": CAFETERIA_FALLBACK_LINKS,
        "restaurants": first.get("restaurants") or [],
        "week_start": days[0]["date"] if days else today_str,
        "week_end": days[-1]["date"] if days else today_str,
        "days_count": len(days),
        "days": days,
    }


def collect_cafeteria(f: Fetcher, date_str):
    """(호환용) 오늘 하루치 + 7일치 주간 데이터."""
    start = date.fromisoformat(date_str)
    return build_cafeteria_payload(collect_cafeteria_week(f, start), date_str)


# ============================================================
# 4. 병합 · 중복 제거 · 저장
# ============================================================

def normalize_title(t):
    t = clean_text(t).lower()
    t = re.sub(r"\([^)]*\)|〈[^〉]*〉", " ", t)   # 괄호( ) 설명은 제거, [ ] 는 유지
    t = re.sub(r"[^0-9a-z가-힣]", "", t)
    return t


def strip_lead_bracket(t):
    """'[모집] 제목' 처럼 앞에 붙은 대괄호 머리말을 뗀 제목"""
    s = clean_text(t)
    prev = None
    while prev != s:
        prev = s
        s = re.sub(r"^\s*(?:\[[^\]]{1,24}\]|【[^】]{1,24}】|<[^>]{1,24}>)\s*", "", s)
    return s


GENERIC_LEAD_TAGS = {
    "모집", "공고", "홍보", "안내", "재공고", "공지", "추천", "무료", "대외활동", "공모전",
    "대회", "행사", "이벤트", "인기", "마감임박", "신규", "새글", "참가자 모집", "참가자모집",
    "지원", "모집/무료", "모집·홍보", "공모", "모집중", "접수중", "긴급", "수정", "정정",
    "필독", "중요", "공모 안내", "참가 모집",
}


def lead_bracket(t):
    s = clean_text(t)
    m = re.match(r"^\s*(?:\[([^\]]{1,24})\]|【([^】]{1,24})】|<([^>]{1,24})>)", s)
    if not m:
        return ""
    return (m.group(1) or m.group(2) or m.group(3) or "").strip()


def lead_bracket_ok(a, b):
    """앞 대괄호가 서로 다른 기관명이면 다른 공고로 본다. (같거나, 한쪽이 없거나, '모집' 같은 머리말이면 허용)"""
    la, lb = lead_bracket(a), lead_bracket(b)
    if not la or not lb:
        return True
    if la.lower() == lb.lower():
        return True
    return (la in GENERIC_LEAD_TAGS) and (lb in GENERIC_LEAD_TAGS)


def common_prefix_len(a, b):
    n = min(len(a), len(b))
    i = 0
    while i < n and a[i] == b[i]:
        i += 1
    return i


def same_posting(it, cand):
    if not lead_bracket_ok(it["title"], cand["title"]):
        return False
    nk = normalize_title(it["title"])
    ck = normalize_title(cand["title"])
    sk = normalize_title(strip_lead_bracket(it["title"]))
    csk = normalize_title(strip_lead_bracket(cand["title"]))
    if not nk or not ck:
        return False
    if nk == ck:
        return True
    if min(len(nk), len(ck)) >= 10 and (nk in ck or ck in nk):
        return True
    if sk and csk and sk == csk:
        return True
    if min(len(sk), len(csk)) >= 10 and (sk in csk or csk in sk):
        return True
    cp = common_prefix_len(nk, ck)
    if cp >= 16 and cp >= 0.80 * min(len(nk), len(ck)):
        return True
    return False


def dedupe(items):
    # 1) 같은 출처 id 로 중복 → 1개
    by_id = {}
    for it in items:
        by_id.setdefault(it["id"], it)
    uniq = list(by_id.values())

    # 2) 제목이 정확히 같은 공고(출처끼리 마감일이 다르게 적힌 경우 포함) → 하나로
    #    마감일은 더 이른 쪽을 쓴다(사용자가 마감을 놓치지 않도록 보수적으로).
    uniq.sort(key=item_priority)
    groups, order = {}, []
    for it in uniq:
        key = normalize_title(it["title"]) or ("id:" + it["id"])
        if key not in groups:
            groups[key] = it
            order.append(key)
        else:
            cur = groups[key]
            if it.get("deadline") and cur.get("deadline") and it["deadline"] < cur["deadline"]:
                groups[key] = it
    uniq = [groups[k] for k in order]

    # 3) 다른 출처가 비슷한 제목으로 올린 같은 공고 → 마감일 ±2일 이내 + 제목 유사(포함관계/앞 80% 일치)
    uniq.sort(key=item_priority)
    kept = []
    buckets = {}
    none_bucket = []
    for it in uniq:
        pool = []
        dl = it.get("deadline")
        if dl:
            try:
                dd = datetime.fromisoformat(dl).date()
                for k in (-2, -1, 0, 1, 2):
                    pool.extend(buckets.get((dd + timedelta(days=k)).isoformat(), []))
            except Exception:
                pool = none_bucket
        else:
            pool = none_bucket
        dup = False
        for cand in pool:
            if same_posting(it, cand):
                dup = True
                break
        if dup:
            continue
        kept.append(it)
        if dl:
            buckets.setdefault(dl, []).append(it)
        else:
            none_bucket.append(it)
    return kept, len(by_id.values()) - len(kept)


def sort_key(it):
    dl = it.get("deadline") or "9999-12-31"
    st = it.get("status")
    rank = {"soon": 0, "open": 1, "upcoming": 2, "always": 3}.get(st, 4)
    return (0 if st in ("soon", "open") else 1, dl, it.get("title", ""))


def build_feed(all_items, source_reports, started_at, date_str):
    items, dup_removed = dedupe(all_items)
    items.sort(key=sort_key)
    by_cat = {}
    by_source = {}
    ee = 0
    for it in items:
        by_cat[it["category"]] = by_cat.get(it["category"], 0) + 1
        by_source[it["source"]] = by_source.get(it["source"], 0) + 1
        if it.get("is_ee_semi"):
            ee += 1
    return {
        "version": FEED_VERSION,
        "app": APP_TAG,
        "generated_at": iso_now(),
        "generated_date": date_str,
        "total": len(items),
        "ee_count": ee,
        "counts": {"by_category": by_cat, "by_source": by_source, "duplicates_removed": dup_removed},
        "sources": source_reports,
        "items": items,
    }


def atomic_write_json(path, obj):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as fp:
        json.dump(obj, fp, ensure_ascii=False, separators=(",", ":"))
    os.replace(tmp, path)


def main(argv=None):
    ap = argparse.ArgumentParser(description="HIDRA Hub campus feed updater (v2.3.3)")
    ap.add_argument("--out-dir", default="data", help="출력 폴더 (기본: data)")
    ap.add_argument("--cafeteria-file", default="cafeteria.json")
    ap.add_argument("--only", default="", help="쉼표로 특정 출처만 실행 (예: wevity,thinkcontest)")
    ap.add_argument("--max-pages", type=int, default=0, help="디버그용 페이지 상한")
    ap.add_argument("--skip-cafeteria", action="store_true")
    ap.add_argument("--cafeteria-only", action="store_true", help="학식(주간 7일치)만 갱신하고 대회·대외활동 수집은 건너뜁니다")
    ap.add_argument("--delay", type=float, default=HOST_DELAY_SEC)
    args = ap.parse_args(argv)

    started = time.monotonic()
    date_str = today_kst().isoformat()
    out_dir = args.out_dir
    opp_path = os.path.join(out_dir, "opportunities.json")
    caf_path = os.path.join(out_dir, args.cafeteria_file)

    f = Fetcher(delay=args.delay)

    # v2.3.12 — 학식만 갱신 (대회·대외활동 피드는 그대로)
    if args.cafeteria_only:
        ok = _try_cafeteria(f, caf_path, date_str)
        print("완료: 주간 학식만 갱신 · %.1fs" % (time.monotonic() - started), flush=True)
        return 0 if ok else 1
    only = set(x.strip() for x in args.only.split(",") if x.strip())
    limit = args.max_pages if args.max_pages > 0 else None

    collectors = [
        ("idec", collect_idec),
        ("semi", collect_semi),
        ("thinkcontest", collect_thinkcontest),
        ("wevity", collect_wevity),
        ("contestkorea", collect_contestkorea),
        ("linkareer", collect_linkareer),
        ("allcon", collect_allcon),
        ("aifactory", collect_aifactory),
        ("dacon", collect_dacon),
    ]

    all_items = []
    reports = []
    ok_sources = 0
    for sid, fn in collectors:
        if only and sid not in only:
            continue
        t0 = time.monotonic()
        try:
            items, rep = fn(f, limit)
        except Exception as e:  # 출처 하나가 죽어도 전체는 계속
            items, rep = [], {"id": sid, "name": sid, "note": "예외: %s %s" % (type(e).__name__, str(e)[:120])}
            rep["status"] = "error"
        n = len(items)
        if rep.get("status") != "error":
            rep["status"] = "ok" if n > 0 else "skipped"
        rep["count"] = n
        rep["elapsed_sec"] = round(time.monotonic() - t0, 1)
        reports.append(rep)
        all_items.extend(items)
        if n > 0:
            ok_sources += 1
        print("[%s] %s → %d건 (%s) %s" % ("OK " if n > 0 else "-- ", rep.get("name", sid), n,
                                          rep.get("status"), rep.get("note", "")), flush=True)

    # --- 기존 파일 읽기 (전부 실패 시 덮어쓰지 않기 위함) ---
    prev_total = 0
    if os.path.exists(opp_path):
        try:
            with open(opp_path, "r", encoding="utf-8") as fp:
                prev_total = int(json.load(fp).get("total") or 0)
        except Exception:
            prev_total = 0

    feed = build_feed(all_items, reports, started, date_str)
    if feed["total"] == 0:
        print("\n[경고] 수집된 공고가 0건입니다. 기존 %s 를 덮어쓰지 않습니다. (기존 %d건)" % (opp_path, prev_total), file=sys.stderr)
        # 학식은 별개로 시도
        if not args.skip_cafeteria:
            _try_cafeteria(f, caf_path, date_str)
        return 2

    atomic_write_json(opp_path, feed)
    print("\n저장: %s — 총 %d건 (전자·반도체 추천 %d건 · 중복 정리 %d건 · 출처 %d개 성공 · %.1fs)" % (
        opp_path, feed["total"], feed["ee_count"], feed["counts"]["duplicates_removed"],
        ok_sources, time.monotonic() - started), flush=True)

    if not args.skip_cafeteria:
        _try_cafeteria(f, caf_path, date_str)

    print("완료: 총 %.1fs · 요청 %d회" % (time.monotonic() - started, f.count), flush=True)
    return 0


def _try_cafeteria(f, caf_path, date_str):
    """v2.3.12 — 오늘 ~ +6일 주간 학식을 모아 cafeteria.json 저장. 성공 시 True."""
    prev = None
    if os.path.exists(caf_path):
        try:
            with open(caf_path, "r", encoding="utf-8") as fp:
                prev = json.load(fp)
        except Exception:
            prev = None
    try:
        start = date.fromisoformat(date_str)
        days = collect_cafeteria_week(f, start)
        caf = build_cafeteria_payload(days, date_str)
        atomic_write_json(caf_path, caf)
        with_menus = sum(1 for d in days if d.get("available"))
        total_menus = sum(len(r.get("menus") or []) for d in days for r in (d.get("restaurants") or []))
        print("[OK ] 주간 에리카 학식 (%s ~ %s · %d일) → 메뉴 있는 날 %d일 · 전체 메뉴 %d개" % (
            days[0]["date"], days[-1]["date"], len(days), with_menus, total_menus), flush=True)
        for d in days:
            n_menu = sum(len(r.get("menus") or []) for r in (d.get("restaurants") or []))
            n_rest = sum(1 for r in (d.get("restaurants") or []) if (r.get("menus") or []))
            print("     · %s — 메뉴 %d개 · 식당 %d곳%s" % (
                d["date"], n_menu, n_rest, (" [오류: %s]" % d["error"]) if d.get("error") else ("" if n_menu else " [0메뉴/미등록]")), flush=True)
        return True
    except Exception as e:
        # 실패 시: 기존 파일이 다른 날짜 데이터라면 그대로 두고, 없을 때만 'unavailable' 기록
        if prev is None:
            atomic_write_json(caf_path, {
                "available": False, "date": date_str, "campus": "ERICA", "fetched_at": iso_now(),
                "source": "HYUabot 공개 데이터", "source_url": "https://www.hyuabot.app/",
                "error": "%s: %s" % (type(e).__name__, str(e)[:200]),
                "fallback_links": CAFETERIA_FALLBACK_LINKS,
                "restaurants": [],
                "days": [],
            })
        print("[-- ] 주간 에리카 학식 실패 → %s (기존 파일 유지=%s)" % (e, prev is not None), flush=True)
        return False


if __name__ == "__main__":
    sys.exit(main())
