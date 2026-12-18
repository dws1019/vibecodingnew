"""한국어 후기 감성(긍정/부정) 분류 모듈.

외부 모델 없이 동작하도록 식품 후기에 맞춘 감성 사전 + 간단한 부정어 처리 규칙을 쓴다.
점수 = 긍정 표현 수 - 부정 표현 수 (역접 '근데/하지만/지만' 뒤 문장은 가중치 1.5)
  점수 > 0 → 긍정, 점수 < 0 → 부정, 0 → 중립
"""

from __future__ import annotations

import re
from collections import Counter

import pandas as pd

# 먼저 찾아서 지우는 '구' 표현 (단어 단위 사전보다 우선)
PHRASES_POS = [
    "나쁘지 않", "나쁘지않", "괜찮", "아쉬운 점 없", "아쉬운점없", "흠잡을 데 없",
    "실패 없", "실패없", "후회 없", "후회없", "또 살", "또 구매", "또 주문",
    "다시 구매", "다시 주문", "재주문", "재구매 의사", "잘 먹", "잘먹",
    "딱 좋", "딱좋", "딱이", "딱!", "안 짜", "안짜", "느끼하지 않", "느끼하지않",
    "부담 없", "부담없", "별로 안 짜", "질리지 않", "질리지않",
]
PHRASES_NEG = [
    "재구매 안", "재구매는 안", "재구매 의사 없", "재구매의사없", "다시는", "안 살",
    "안살", "안 사", "다신 안", "그저 그", "그냥 그", "그닥", "그다지", "별로",
    "맛있지 않", "맛있지않", "맛있진 않", "좋지 않", "좋지않", "좋진 않", "안 좋",
    "안좋", "못 먹", "못먹", "기대 이하", "기대이하", "돈 아깝", "돈아깝",
]

WORDS_POS = [
    "맛있", "맛나", "맛집", "존맛", "꿀맛", "JMT", "최고", "최애", "좋아", "좋네",
    "좋고", "좋습", "좋은", "좋았", "추천", "강추", "만족", "재구매",
    "짱", "굿", "good", "훌륭", "바삭", "쫄깃", "고소", "달콤", "달달", "풍미",
    "넉넉", "든든", "대박", "감사", "간편", "편하", "편리", "신선", "가성비",
    "저렴", "착한 가격", "사랑", "행복", "애정", "엄지", "인생",
    "맛도 좋", "푸짐", "촉촉", "부드럽", "만점", "기대 이상", "기대이상",
    "쟁여", "쟁이", "단골", "인기", "😋", "👍", "❤", "♡", "♥",
]
WORDS_NEG = [
    "실망", "아쉽", "아쉬", "맛없", "맛이 없", "비싸", "비쌈", "짜요", "짜고",
    "짜서", "짰", "짭니다", "느끼", "질기", "질겨", "딱딱", "눅눅",
    "퍽퍽", "싱겁", "싱거", "텁텁", "비린", "냄새", "탔", "타서", "부족", "적어",
    "적네", "작아", "작네", "평범", "쏘쏘", "soso", "비추", "최악", "불만",
    "별루", "글쎄", "후회", "애매", "파손", "깨져", "늦게", "곰팡", "꼬랑내", "너무 달", "덜 달", "불친절",
    "환불", "교환", "이상해", "이상한", "질려", "물려", "😢", "😭", "👎",
]

CONTRAST = re.compile(r"(근데|그런데|하지만|그러나|지만|는데도|긴 한데|긴한데|다만)")


# 구 표현은 긴 것부터 지워야 '별로 안 짜'(긍정)가 '별로'(부정)로 잘못 잡히지 않는다
_PHRASES = sorted(
    [(p, 1) for p in PHRASES_POS] + [(p, -1) for p in PHRASES_NEG],
    key=lambda x: -len(x[0]),
)


def _match(text: str) -> tuple[list[str], list[str]]:
    """구 → 단어 순으로 긍정/부정 표현을 찾는다(찾은 구는 지워서 중복 집계 방지)."""
    pos: list[str] = []
    neg: list[str] = []
    for p, sign in _PHRASES:
        n = text.count(p)
        if n:
            (pos if sign > 0 else neg).extend([p] * n)
            text = text.replace(p, " ")
    low = text.lower()
    for w in WORDS_POS:
        pos += [w] * low.count(w.lower())
    for w in WORDS_NEG:
        neg += [w] * low.count(w.lower())
    return pos, neg


def score_text(text: str) -> tuple[float, list[str], list[str]]:
    """한 후기의 (점수, 긍정 표현 목록, 부정 표현 목록)."""
    text = re.sub(r"\s+", " ", text or "")
    score = 0.0
    pos_all: list[str] = []
    neg_all: list[str] = []
    weight = 1.0
    # 역접 표현 뒤 문장은 글쓴이의 결론일 가능성이 높아 가중치 1.5를 준다
    for part in CONTRAST.split(text):
        if CONTRAST.fullmatch(part):
            weight = 1.5
            continue
        pos, neg = _match(part)
        score += weight * (len(pos) - len(neg))
        pos_all += pos
        neg_all += neg
    return score, pos_all, neg_all


def label(score: float) -> str:
    if score > 0:
        return "긍정"
    if score < 0:
        return "부정"
    return "중립"


def analyze(df: pd.DataFrame) -> pd.DataFrame:
    """'내용' 열을 분석해 감성점수·감성·긍정표현·부정표현 열을 붙인다."""
    out = df.copy()
    results = out["내용"].fillna("").map(score_text)
    out["감성점수"] = results.map(lambda r: r[0])
    out["감성"] = out["감성점수"].map(label)
    out["긍정표현"] = results.map(lambda r: ", ".join(dict.fromkeys(r[1])))
    out["부정표현"] = results.map(lambda r: ", ".join(dict.fromkeys(r[2])))
    return out


def top_keywords(df: pd.DataFrame, column: str, n: int = 10) -> pd.Series:
    """긍정표현/부정표현 열에서 많이 나온 표현 상위 n개."""
    counter: Counter[str] = Counter()
    for cell in df[column].dropna():
        counter.update(k for k in cell.split(", ") if k)
    return pd.Series(dict(counter.most_common(n)), dtype="int64")
