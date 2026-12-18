"""분석 결과를 서식이 적용된 엑셀(.xlsx) 파일로 저장한다.

시트 구성
  1. 요약      : 핵심 지표 + 엑셀 기본 파이차트(엑셀에서 바로 편집 가능)
  2. 후기목록  : 전체 후기 (감성별 색상, 자동 필터, 틀 고정)
  3. 주요표현  : 긍정/부정 표현 빈도 TOP 20 + 막대차트
"""

from __future__ import annotations

from datetime import datetime

import pandas as pd
from openpyxl import Workbook
from openpyxl.chart import BarChart, PieChart, Reference
from openpyxl.chart.label import DataLabelList
from openpyxl.chart.series import DataPoint
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

import sentiment

FONT = "맑은 고딕"
COLOR = {"긍정": "2E86DE", "부정": "E74C3C", "중립": "95A5A6"}
LIGHT = {"긍정": "DCEBFB", "부정": "FBE1DE", "중립": "EEF0F2"}
HEADER_FILL = PatternFill("solid", fgColor="5B2C83")  # 컬리 보라
TITLE_FILL = PatternFill("solid", fgColor="F3ECF9")
THIN = Side(style="thin", color="D5D8DC")
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)


def _header(ws, row: int, values: list[str], col: int = 1):
    for i, v in enumerate(values):
        c = ws.cell(row=row, column=col + i, value=v)
        c.font = Font(name=FONT, bold=True, color="FFFFFF")
        c.fill = HEADER_FILL
        c.alignment = Alignment(horizontal="center", vertical="center")
        c.border = BORDER


def _summary_sheet(wb: Workbook, df: pd.DataFrame, product: str):
    ws = wb.active
    ws.title = "요약"
    ws.sheet_view.showGridLines = False
    ws.column_dimensions["A"].width = 2
    ws.column_dimensions["B"].width = 22
    ws.column_dimensions["C"].width = 16
    ws.column_dimensions["D"].width = 12

    ws.merge_cells("B2:J2")
    t = ws["B2"]
    t.value = "마켓컬리 후기 감성 분석 리포트"
    t.font = Font(name=FONT, size=18, bold=True, color="5B2C83")
    ws.row_dimensions[2].height = 32
    ws.merge_cells("B3:J3")
    ws["B3"].value = f"{product}  ·  생성 {datetime.now():%Y-%m-%d %H:%M}"
    ws["B3"].font = Font(name=FONT, size=10, color="7F8C8D")

    counts = df["감성"].value_counts()
    pos, neg, neu = (int(counts.get(k, 0)) for k in ("긍정", "부정", "중립"))
    judged = pos + neg
    info = [
        ("수집 후기 수", len(df), "0"),
        ("작성 기간", f"{df['작성일'].min():%Y-%m-%d} ~ {df['작성일'].max():%Y-%m-%d}", "@"),
        ("긍정 비율 (긍정/부정 중)", pos / judged if judged else 0, "0.0%"),
        ("평균 감성점수", round(float(df["감성점수"].mean()), 2), "0.00"),
        ("평균 후기 길이(자)", round(float(df["내용"].str.len().mean()), 1), "0.0"),
        ("사진 후기 수", int((df["사진수"] > 0).sum()), "0"),
    ]
    _header(ws, 5, ["지표", "값"], col=2)
    for i, (k, v, fmt) in enumerate(info, start=6):
        a, b = ws.cell(row=i, column=2, value=k), ws.cell(row=i, column=3, value=v)
        a.font = Font(name=FONT, bold=True)
        a.fill = TITLE_FILL
        b.font = Font(name=FONT)
        b.number_format = fmt
        b.alignment = Alignment(horizontal="right")
        a.border = b.border = BORDER

    # 감성 분포 표 (파이차트 데이터)
    _header(ws, 13, ["감성", "후기 수", "비율"], col=2)
    rows = [("긍정", pos), ("부정", neg), ("중립", neu)]
    for i, (k, v) in enumerate(rows, start=14):
        ws.cell(row=i, column=2, value=k)
        ws.cell(row=i, column=3, value=v)
        ws.cell(row=i, column=4, value=f"=C{i}/SUM($C$14:$C$16)").number_format = "0.0%"
        for c in range(2, 5):
            cell = ws.cell(row=i, column=c)
            cell.font = Font(name=FONT, bold=(c == 2), color=COLOR[k] if c == 2 else "000000")
            cell.fill = PatternFill("solid", fgColor=LIGHT[k])
            cell.border = BORDER
            cell.alignment = Alignment(horizontal="center")

    # 엑셀 기본 파이차트: 긍정·부정 (요청 기준) — 중립은 표에만
    pie = PieChart()
    pie.title = "긍정 · 부정 비율"
    pie.add_data(Reference(ws, min_col=3, min_row=14, max_row=15), titles_from_data=False)
    pie.set_categories(Reference(ws, min_col=2, min_row=14, max_row=15))
    s = pie.series[0]
    for idx, key in enumerate(("긍정", "부정")):
        pt = DataPoint(idx=idx)
        pt.graphicalProperties.solidFill = COLOR[key]
        pt.graphicalProperties.line.solidFill = "FFFFFF"
        s.dPt.append(pt)
    s.dLbls = DataLabelList()
    s.dLbls.showPercent = True
    s.dLbls.showCatName = True
    s.dLbls.showVal = False
    pie.height, pie.width = 9, 11
    ws.add_chart(pie, "F5")


def _reviews_sheet(wb: Workbook, df: pd.DataFrame):
    ws = wb.create_sheet("후기목록")
    cols = ["작성일", "감성", "감성점수", "내용", "긍정표현", "부정표현", "좋아요", "사진수", "멤버십", "상품명"]
    widths = [17, 7, 9, 70, 24, 24, 7, 7, 8, 34]
    _header(ws, 1, cols)
    for r, row in enumerate(df[cols].itertuples(index=False), start=2):
        tone = row[1]
        for c, v in enumerate(row, start=1):
            if isinstance(v, pd.Timestamp):
                v = v.to_pydatetime()
            cell = ws.cell(row=r, column=c, value=v)
            cell.font = Font(name=FONT, size=10)
            cell.border = BORDER
            cell.alignment = Alignment(vertical="top", wrap_text=(c == 4))
        ws.cell(row=r, column=1).number_format = "yyyy-mm-dd hh:mm"
        tcell = ws.cell(row=r, column=2)
        tcell.font = Font(name=FONT, size=10, bold=True, color="FFFFFF")
        tcell.fill = PatternFill("solid", fgColor=COLOR[tone])
        tcell.alignment = Alignment(horizontal="center", vertical="top")
    for i, w in enumerate(widths, start=1):
        ws.column_dimensions[get_column_letter(i)].width = w
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = f"A1:{get_column_letter(len(cols))}{len(df) + 1}"


def _keywords_sheet(wb: Workbook, df: pd.DataFrame):
    ws = wb.create_sheet("주요표현")
    ws.sheet_view.showGridLines = False
    for start_col, (column, key) in zip((1, 4), (("긍정표현", "긍정"), ("부정표현", "부정"))):
        top = sentiment.top_keywords(df, column, 20)
        _header(ws, 1, [f"{key} 표현", "횟수"], col=start_col)
        ws.cell(row=1, column=start_col).fill = PatternFill("solid", fgColor=COLOR[key])
        ws.cell(row=1, column=start_col + 1).fill = PatternFill("solid", fgColor=COLOR[key])
        for i, (word, n) in enumerate(top.items(), start=2):
            for c, v in ((start_col, word), (start_col + 1, int(n))):
                cell = ws.cell(row=i, column=c, value=v)
                cell.font = Font(name=FONT)
                cell.border = BORDER
        ws.column_dimensions[get_column_letter(start_col)].width = 16
        ws.column_dimensions[get_column_letter(start_col + 1)].width = 8
        if len(top):
            bar = BarChart()
            bar.type = "bar"
            bar.title = f"{key} 표현 TOP {min(10, len(top))}"
            bar.legend = None
            n = min(10, len(top))
            bar.add_data(Reference(ws, min_col=start_col + 1, min_row=2, max_row=1 + n))
            bar.set_categories(Reference(ws, min_col=start_col, min_row=2, max_row=1 + n))
            bar.series[0].graphicalProperties.solidFill = COLOR[key]
            bar.x_axis.scaling.orientation = "maxMin"  # 1위가 위로
            bar.height, bar.width = 8, 12
            ws.add_chart(bar, "H2" if key == "긍정" else "H19")


def save_excel(df: pd.DataFrame, path: str) -> None:
    product = df["상품명"].mode().iat[0] if not df.empty else ""
    wb = Workbook()
    _summary_sheet(wb, df, product)
    _reviews_sheet(wb, df)
    _keywords_sheet(wb, df)
    wb.save(path)
