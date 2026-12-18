"""마켓컬리 상품 후기 수집 모듈.

컬리 상품 페이지가 내부적으로 호출하는 공개 후기 API(v4)를 사용한다.
- 한 번에 최대 50개까지 받을 수 있고, 응답의 nextCursor.after 값으로 다음 페이지를 요청한다.
"""

from __future__ import annotations

import re
import time
from typing import Callable

import pandas as pd
import requests

API_URL = "https://api.kurly.com/product-review/v4/contents-products/{no}/reviews"
PAGE_SIZE = 50  # API 허용 최대값
HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/131.0 Safari/537.36"
    ),
    "Referer": "https://www.kurly.com/",
    "Accept": "application/json",
}

SORT_TYPES = {"최신순": "RECENTLY", "추천순": "RECOMMEND"}


def extract_product_no(url_or_no: str) -> str:
    """'https://www.kurly.com/goods/5048681?...' 또는 '5048681' 에서 상품번호를 꺼낸다."""
    text = url_or_no.strip()
    m = re.search(r"/goods/(\d+)", text)
    if m:
        return m.group(1)
    if text.isdigit():
        return text
    raise ValueError("컬리 상품 주소(…/goods/숫자) 또는 상품번호를 입력하세요.")


def fetch_reviews(
    product_no: str,
    limit: int = 300,
    sort_type: str = "RECENTLY",
    progress: Callable[[int, int], None] | None = None,
    delay: float = 0.3,
) -> pd.DataFrame:
    """후기를 limit개까지 수집해 DataFrame으로 돌려준다.

    작성자 이름 등 개인 식별 정보는 저장하지 않는다.
    """
    rows: list[dict] = []
    after: str | None = None
    session = requests.Session()
    session.headers.update(HEADERS)

    while len(rows) < limit:
        params = {
            "sortType": sort_type,
            "size": min(PAGE_SIZE, limit - len(rows)),
            "onlyImage": "false",
        }
        if after:
            params["after"] = after

        resp = session.get(API_URL.format(no=product_no), params=params, timeout=15)
        resp.raise_for_status()
        body = resp.json()
        if not body.get("success") or body.get("data") is None:
            raise RuntimeError(f"후기 API 오류: {body.get('message')}")

        reviews = body["data"].get("reviews") or []
        for r in reviews:
            rows.append(
                {
                    "후기번호": r.get("no"),
                    "작성일": r.get("registeredAt"),
                    "상품명": r.get("dealProductName") or r.get("contentsProductName"),
                    "내용": (r.get("contents") or "").strip(),
                    "좋아요": r.get("likeCount", 0),
                    "사진수": len(r.get("images") or []),
                    "멤버십": bool(r.get("isMembership")),
                }
            )
        if progress:
            progress(min(len(rows), limit), limit)

        after = (body["data"].get("nextCursor") or {}).get("after")
        if not reviews or not after:
            break  # 더 이상 후기가 없음
        time.sleep(delay)  # 서버에 부담을 주지 않도록 잠깐 쉬기

    df = pd.DataFrame(rows[:limit])
    if not df.empty:
        df["작성일"] = pd.to_datetime(df["작성일"], errors="coerce")
        df = df.drop_duplicates("후기번호").reset_index(drop=True)
    return df


if __name__ == "__main__":
    data = fetch_reviews("5048681", limit=60, progress=lambda a, b: print(f"{a}/{b}"))
    print(data.head())
