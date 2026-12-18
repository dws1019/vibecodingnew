"""마켓컬리 후기 감성 분석기 (PyQt6 + Pandas + Matplotlib)

실행:  python app.py
"""

from __future__ import annotations

import os
import sys
from datetime import datetime

import matplotlib

matplotlib.use("QtAgg")
import matplotlib.pyplot as plt  # noqa: E402
import pandas as pd  # noqa: E402
from matplotlib import font_manager  # noqa: E402
from matplotlib.backends.backend_qtagg import FigureCanvasQTAgg  # noqa: E402
from matplotlib.figure import Figure  # noqa: E402
from PyQt6.QtCore import (  # noqa: E402
    QAbstractTableModel,
    QModelIndex,
    Qt,
    QThread,
    QTimer,
    pyqtSignal,
)
from PyQt6.QtGui import QBrush, QColor, QFont, QIcon, QPainter  # noqa: E402
from PyQt6.QtWidgets import (  # noqa: E402
    QApplication,
    QCheckBox,
    QComboBox,
    QFileDialog,
    QFrame,
    QGraphicsDropShadowEffect,
    QGridLayout,
    QHBoxLayout,
    QHeaderView,
    QLabel,
    QLineEdit,
    QMainWindow,
    QMessageBox,
    QProgressBar,
    QPushButton,
    QSpinBox,
    QSplitter,
    QTableView,
    QTabWidget,
    QVBoxLayout,
    QWidget,
)

import exporter  # noqa: E402
import scraper  # noqa: E402
import sentiment  # noqa: E402

# ---------------------------------------------------------------- 테마
BG = "#0F1226"
PANEL = "#181C3A"
PANEL_2 = "#20254A"
BORDER = "#2C3266"
TEXT = "#E8EAF6"
MUTED = "#8E95C9"
ACCENT = "#A35BFF"  # 보라
ACCENT_2 = "#FF5BB0"  # 핑크
COLORS = {"긍정": "#3DA5FF", "부정": "#FF5470", "중립": "#7A82B3"}

_installed = {f.name for f in font_manager.fontManager.ttflist}
for _font in ("Malgun Gothic", "AppleGothic", "NanumGothic", "Noto Sans CJK KR"):
    if _font in _installed:
        plt.rcParams["font.family"] = _font
        break
plt.rcParams["axes.unicode_minus"] = False

DEFAULT_URL = "https://www.kurly.com/goods/5048681?collectionCode=26holiday-823"
TABLE_COLUMNS = ["작성일", "감성", "감성점수", "내용", "긍정표현", "부정표현"]

STYLE = f"""
* {{ font-family: 'Malgun Gothic'; color: {TEXT}; }}
QMainWindow, #root {{ background: {BG}; }}
#hero {{
    border-radius: 18px;
    background: qlineargradient(x1:0, y1:0, x2:1, y2:1,
        stop:0 #6A2CFF, stop:0.55 #A35BFF, stop:1 #FF5BB0);
}}
#heroTitle {{ font-size: 24px; font-weight: 800; color: white; background: transparent; }}
#heroSub {{ font-size: 12px; color: rgba(255,255,255,0.85); background: transparent; }}
#card {{ background: {PANEL}; border: 1px solid {BORDER}; border-radius: 16px; }}
#cardTitle {{ color: {MUTED}; font-size: 12px; font-weight: 600; background: transparent; }}
#cardValue {{ font-size: 28px; font-weight: 800; background: transparent; }}
#cardSub {{ color: {MUTED}; font-size: 11px; background: transparent; }}
#sectionTitle {{ font-size: 14px; font-weight: 700; background: transparent; }}
#status {{ color: {MUTED}; font-size: 12px; }}
QLabel {{ background: transparent; }}
QLineEdit, QSpinBox, QComboBox {{
    background: {PANEL_2}; border: 1px solid {BORDER}; border-radius: 10px;
    padding: 8px 10px; font-size: 13px; selection-background-color: {ACCENT};
}}
QLineEdit:focus, QSpinBox:focus, QComboBox:focus {{ border: 1px solid {ACCENT}; }}
QComboBox::drop-down {{ border: none; width: 22px; }}
QComboBox QAbstractItemView {{
    background: {PANEL_2}; border: 1px solid {BORDER}; selection-background-color: {ACCENT};
}}
QSpinBox::up-button, QSpinBox::down-button {{ width: 18px; border: none; }}
QPushButton {{
    border: none; border-radius: 10px; padding: 10px 18px;
    font-size: 13px; font-weight: 700; color: white;
}}
#primary {{
    background: qlineargradient(x1:0, y1:0, x2:1, y2:0, stop:0 {ACCENT}, stop:1 {ACCENT_2});
}}
#primary:hover {{
    background: qlineargradient(x1:0, y1:0, x2:1, y2:0, stop:0 #B57BFF, stop:1 #FF7CC2);
}}
#primary:disabled {{ background: #4A4F7A; color: #9AA0C8; }}
#ghost {{ background: {PANEL_2}; border: 1px solid {BORDER}; }}
#ghost:hover {{ border: 1px solid {ACCENT}; background: #2A2F5C; }}
#ghost:disabled {{ color: #5D6390; border: 1px solid #262A52; }}
QProgressBar {{
    background: {PANEL_2}; border: none; border-radius: 4px; height: 8px;
    max-height: 8px; text-align: center; font-size: 1px; color: transparent;
}}
QProgressBar::chunk {{
    border-radius: 4px;
    background: qlineargradient(x1:0, y1:0, x2:1, y2:0, stop:0 #3DA5FF, stop:0.5 {ACCENT}, stop:1 {ACCENT_2});
}}
QTabWidget::pane {{ border: none; background: transparent; }}
QTabBar::tab {{
    background: transparent; color: {MUTED}; padding: 8px 16px; margin-right: 4px;
    border-radius: 8px; font-weight: 700;
}}
QTabBar::tab:selected {{ background: {PANEL_2}; color: white; }}
QTableView {{
    background: {PANEL}; alternate-background-color: #1C2045; border: none;
    gridline-color: {BORDER}; selection-background-color: #3B2F7A; font-size: 12px;
}}
QHeaderView::section {{
    background: {PANEL_2}; color: {MUTED}; border: none; border-bottom: 1px solid {BORDER};
    padding: 8px 6px; font-weight: 700;
}}
QTableCornerButton::section {{ background: {PANEL_2}; border: none; }}
QScrollBar:vertical {{ background: transparent; width: 10px; margin: 2px; }}
QScrollBar::handle:vertical {{ background: #3A4080; border-radius: 4px; min-height: 30px; }}
QScrollBar::handle:vertical:hover {{ background: {ACCENT}; }}
QScrollBar::add-line, QScrollBar::sub-line {{ height: 0; }}
QScrollBar:horizontal {{ height: 0; }}
QCheckBox {{ color: {MUTED}; font-size: 12px; spacing: 8px; }}
QCheckBox::indicator {{ width: 16px; height: 16px; border-radius: 4px; border: 1px solid {BORDER}; background: {PANEL_2}; }}
QCheckBox::indicator:checked {{ background: {ACCENT}; border: 1px solid {ACCENT}; }}
QSplitter::handle {{ background: transparent; width: 12px; }}
QToolTip {{ background: {PANEL_2}; color: {TEXT}; border: 1px solid {ACCENT}; padding: 6px; }}
QMessageBox {{ background: {PANEL}; }}
"""


def resource_path(name: str) -> str:
    """PyInstaller로 묶였을 때도 리소스 파일을 찾는다."""
    base = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(base, name)


def shadow(widget: QWidget, color: str = "#000000", blur: int = 30, alpha: int = 110):
    eff = QGraphicsDropShadowEffect(widget)
    c = QColor(color)
    c.setAlpha(alpha)
    eff.setColor(c)
    eff.setBlurRadius(blur)
    eff.setOffset(0, 6)
    widget.setGraphicsEffect(eff)


class Canvas(FigureCanvasQTAgg):
    """matplotlib 캔버스.

    위젯 폭이 figure 픽셀 폭보다 1px 넓어지는 경우(인치 단위 반올림) 남는 가장자리에
    버퍼 밖 메모리가 그려져 줄무늬가 생기므로, 그 부분을 배경색으로 덮는다.
    """

    def __init__(self, fig: Figure):
        super().__init__(fig)
        self.setAttribute(Qt.WidgetAttribute.WA_OpaquePaintEvent, False)

    def paintEvent(self, event):
        super().paintEvent(event)
        w, h = self.get_width_height()
        if self.width() > w or self.height() > h:
            p = QPainter(self)
            p.fillRect(w, 0, self.width() - w, self.height(), QColor(PANEL))
            p.fillRect(0, h, self.width(), self.height() - h, QColor(PANEL))
            p.end()


# ---------------------------------------------------------------- 백그라운드 수집
class FetchWorker(QThread):
    progress = pyqtSignal(int, int)
    finished_ok = pyqtSignal(object)
    failed = pyqtSignal(str)

    def __init__(self, product_no: str, limit: int, sort_type: str):
        super().__init__()
        self.product_no, self.limit, self.sort_type = product_no, limit, sort_type

    def run(self):
        try:
            df = scraper.fetch_reviews(
                self.product_no, self.limit, self.sort_type, progress=self.progress.emit
            )
            if df.empty:
                raise RuntimeError("수집된 후기가 없습니다.")
            self.finished_ok.emit(sentiment.analyze(df))
        except Exception as e:  # noqa: BLE001 - 사용자에게 그대로 보여준다
            self.failed.emit(str(e))


# ---------------------------------------------------------------- 표 모델
class DataFrameModel(QAbstractTableModel):
    def __init__(self):
        super().__init__()
        self._df = pd.DataFrame(columns=TABLE_COLUMNS)

    def set_frame(self, df: pd.DataFrame):
        self.beginResetModel()
        self._df = df.reset_index(drop=True)
        self.endResetModel()

    def rowCount(self, parent=QModelIndex()):
        return len(self._df)

    def columnCount(self, parent=QModelIndex()):
        return len(self._df.columns)

    def data(self, index, role=Qt.ItemDataRole.DisplayRole):
        if not index.isValid():
            return None
        value = self._df.iat[index.row(), index.column()]
        col = self._df.columns[index.column()]
        if role in (Qt.ItemDataRole.DisplayRole, Qt.ItemDataRole.ToolTipRole):
            if isinstance(value, pd.Timestamp):
                return value.strftime("%Y-%m-%d %H:%M")
            if col == "감성점수":
                return f"{value:+g}" if value else "0"
            if col == "감성":
                return {"긍정": "● 긍정", "부정": "● 부정", "중립": "● 중립"}[value]
            text = str(value)
            return text if role == Qt.ItemDataRole.ToolTipRole else text.replace("\n", " ")
        if role == Qt.ItemDataRole.ForegroundRole:
            if col == "감성":
                return QBrush(QColor(COLORS[value]))
            if col == "긍정표현":
                return QBrush(QColor("#8CC8FF"))
            if col == "부정표현":
                return QBrush(QColor("#FF95A8"))
            if col == "감성점수":
                return QBrush(QColor(COLORS["긍정" if value > 0 else "부정" if value < 0 else "중립"]))
        if role == Qt.ItemDataRole.FontRole and col in ("감성", "감성점수"):
            f = QFont()
            f.setBold(True)
            return f
        if role == Qt.ItemDataRole.TextAlignmentRole and col in ("감성", "감성점수"):
            return Qt.AlignmentFlag.AlignCenter
        return None

    def headerData(self, section, orientation, role=Qt.ItemDataRole.DisplayRole):
        if role != Qt.ItemDataRole.DisplayRole:
            return None
        if orientation == Qt.Orientation.Horizontal:
            return str(self._df.columns[section])
        return str(section + 1)


# ---------------------------------------------------------------- 위젯 조각
class StatCard(QFrame):
    """큰 숫자가 카운트업 애니메이션으로 올라가는 지표 카드."""

    def __init__(self, title: str, accent: str, suffix: str = ""):
        super().__init__()
        self.setObjectName("card")
        self.suffix = suffix
        self.accent = accent
        lay = QVBoxLayout(self)
        lay.setContentsMargins(18, 14, 18, 14)
        lay.setSpacing(2)
        bar = QFrame()
        bar.setFixedSize(34, 4)
        bar.setStyleSheet(f"background:{accent}; border-radius:2px;")
        self.title = QLabel(title)
        self.title.setObjectName("cardTitle")
        self.value = QLabel("–")
        self.value.setObjectName("cardValue")
        self.value.setStyleSheet(f"color:{accent};")
        self.sub = QLabel(" ")
        self.sub.setObjectName("cardSub")
        lay.addWidget(bar)
        lay.addSpacing(6)
        lay.addWidget(self.title)
        lay.addWidget(self.value)
        lay.addWidget(self.sub)
        shadow(self)
        self._timer = QTimer(self)
        self._timer.timeout.connect(self._tick)

    def animate_to(self, target: float, sub: str = "", decimals: int = 0):
        self._target, self._dec, self._step = target, decimals, 0
        self.sub.setText(sub or " ")
        self._timer.start(16)

    def _tick(self):
        self._step += 1
        t = min(self._step / 45, 1.0)
        eased = 1 - (1 - t) ** 3  # ease-out
        v = self._target * eased
        self.value.setText(f"{v:,.{self._dec}f}{self.suffix}")
        if t >= 1:
            self._timer.stop()


def card(widget_layout) -> QFrame:
    f = QFrame()
    f.setObjectName("card")
    f.setLayout(widget_layout)
    shadow(f)
    return f


# ---------------------------------------------------------------- 메인 창
class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Kurly Review Insight · 마켓컬리 후기 감성 분석기")
        icon = resource_path("app.ico")
        if os.path.exists(icon):
            self.setWindowIcon(QIcon(icon))
        self.resize(1360, 900)
        self.setMinimumSize(1100, 760)
        self.df: pd.DataFrame | None = None
        self.worker: FetchWorker | None = None

        root_w = QWidget()
        root_w.setObjectName("root")
        root = QVBoxLayout(root_w)
        root.setContentsMargins(22, 20, 22, 18)
        root.setSpacing(14)
        self.setCentralWidget(root_w)

        # --- 헤더 배너 + 입력
        hero = QFrame()
        hero.setObjectName("hero")
        shadow(hero, ACCENT, 40, 120)
        hv = QVBoxLayout(hero)
        hv.setContentsMargins(26, 18, 26, 18)
        hv.setSpacing(12)
        t = QLabel("✦  Kurly Review Insight")
        t.setObjectName("heroTitle")
        s = QLabel("마켓컬리 상품 후기를 수집해 Pandas로 분석하고 긍정 · 부정 비율을 한눈에 보여줍니다")
        s.setObjectName("heroSub")
        hv.addWidget(t)
        hv.addWidget(s)

        self.url_edit = QLineEdit(DEFAULT_URL)
        self.url_edit.setPlaceholderText("https://www.kurly.com/goods/상품번호")
        self.count_spin = QSpinBox()
        self.count_spin.setRange(10, 2000)
        self.count_spin.setSingleStep(50)
        self.count_spin.setValue(300)
        self.count_spin.setSuffix(" 개")
        self.count_spin.setFixedWidth(110)
        self.sort_combo = QComboBox()
        self.sort_combo.addItems(scraper.SORT_TYPES.keys())
        self.sort_combo.setFixedWidth(100)
        self.run_btn = QPushButton("🚀  수집 · 분석")
        self.run_btn.setObjectName("primary")
        self.run_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.xlsx_btn = QPushButton("📊  엑셀 저장")
        self.csv_btn = QPushButton("📄  CSV")
        for b in (self.xlsx_btn, self.csv_btn):
            b.setObjectName("ghost")
            b.setEnabled(False)
            b.setCursor(Qt.CursorShape.PointingHandCursor)

        inputs = QHBoxLayout()
        inputs.setSpacing(8)
        inputs.addWidget(self.url_edit, 1)
        inputs.addWidget(self.count_spin)
        inputs.addWidget(self.sort_combo)
        inputs.addWidget(self.run_btn)
        inputs.addWidget(self.xlsx_btn)
        inputs.addWidget(self.csv_btn)
        # 배너 위 입력창은 반투명 흰 배경으로
        hero.setStyleSheet(
            "QLineEdit, QSpinBox, QComboBox { background: rgba(15,18,38,0.55);"
            " border: 1px solid rgba(255,255,255,0.35); }"
            "#ghost { background: rgba(15,18,38,0.45); border: 1px solid rgba(255,255,255,0.35); }"
            "#primary { background: white; color: #6A2CFF; }"
            "#primary:hover { background: #F4ECFF; }"
            "#primary:disabled { background: rgba(255,255,255,0.4); color: #6A2CFF; }"
        )
        hv.addLayout(inputs)
        root.addWidget(hero)

        self.progress = QProgressBar()
        self.progress.setValue(0)
        self.status_lbl = QLabel("상품 주소를 확인하고 [수집 · 분석]을 누르세요.")
        self.status_lbl.setObjectName("status")
        root.addWidget(self.progress)
        root.addWidget(self.status_lbl)

        # --- 지표 카드
        self.card_total = StatCard("수집한 후기", "#C9A7FF", " 개")
        self.card_pos = StatCard("긍정 후기", COLORS["긍정"], " 개")
        self.card_neg = StatCard("부정 후기", COLORS["부정"], " 개")
        self.card_neu = StatCard("중립 후기", "#A9B0DE", " 개")
        self.card_rate = StatCard("긍정 비율", "#4BE3AC", " %")
        cards = QHBoxLayout()
        cards.setSpacing(12)
        for c in (self.card_total, self.card_pos, self.card_neg, self.card_neu, self.card_rate):
            cards.addWidget(c)
        root.addLayout(cards)

        # --- 차트 카드
        self.pie_fig = Figure(figsize=(5, 5), facecolor=PANEL)
        self.pie_canvas = Canvas(self.pie_fig)
        self.neutral_chk = QCheckBox("중립 후기도 차트에 포함")
        pie_box = QWidget()
        pv = QVBoxLayout(pie_box)
        pv.setContentsMargins(0, 0, 0, 0)
        pv.addWidget(self.pie_canvas, 1)
        pv.addWidget(self.neutral_chk)

        self.kw_fig = Figure(figsize=(5, 5), facecolor=PANEL)
        self.kw_canvas = Canvas(self.kw_fig)

        self.chart_tabs = QTabWidget()
        self.chart_tabs.addTab(pie_box, "🍩  긍정 · 부정 비율")
        self.chart_tabs.addTab(self.kw_canvas, "🔑  자주 나온 표현")
        lv = QVBoxLayout()
        lv.setContentsMargins(14, 12, 14, 12)
        lv.addWidget(self.chart_tabs)
        left = card(lv)

        # --- 표 카드
        self.filter_combo = QComboBox()
        self.filter_combo.addItems(["전체", "긍정", "부정", "중립"])
        self.filter_combo.setFixedWidth(100)
        self.search_edit = QLineEdit()
        self.search_edit.setPlaceholderText("🔍  후기 내용 검색")
        self.search_edit.setFixedWidth(200)
        self.model = DataFrameModel()
        self.table = QTableView()
        self.table.setModel(self.model)
        self.table.setAlternatingRowColors(True)
        self.table.setShowGrid(False)
        self.table.setWordWrap(False)
        self.table.verticalHeader().setDefaultSectionSize(30)
        self.table.verticalHeader().setVisible(False)
        self.table.setSelectionBehavior(QTableView.SelectionBehavior.SelectRows)
        self.table_title = QLabel("💬  후기 목록")
        self.table_title.setObjectName("sectionTitle")

        fl = QHBoxLayout()
        fl.addWidget(self.table_title)
        fl.addStretch(1)
        fl.addWidget(self.search_edit)
        fl.addWidget(self.filter_combo)
        rv = QVBoxLayout()
        rv.setContentsMargins(16, 14, 16, 14)
        rv.addLayout(fl)
        rv.addWidget(self.table, 1)
        right = card(rv)

        splitter = QSplitter()
        splitter.addWidget(left)
        splitter.addWidget(right)
        splitter.setSizes([520, 800])
        root.addWidget(splitter, 1)

        # --- 시그널
        self.run_btn.clicked.connect(self.start_fetch)
        self.url_edit.returnPressed.connect(self.start_fetch)
        self.xlsx_btn.clicked.connect(self.save_excel)
        self.csv_btn.clicked.connect(self.save_csv)
        self.filter_combo.currentTextChanged.connect(self.refresh_table)
        self.search_edit.textChanged.connect(self.refresh_table)
        self.neutral_chk.toggled.connect(self.draw_pie)

        self.draw_empty()

    # ------------------------------------------------------------ 동작
    def start_fetch(self):
        if self.worker and self.worker.isRunning():
            return
        try:
            product_no = scraper.extract_product_no(self.url_edit.text())
        except ValueError as e:
            QMessageBox.warning(self, "주소 확인", str(e))
            return
        limit = self.count_spin.value()
        self.progress.setRange(0, limit)
        self.progress.setValue(0)
        self.run_btn.setEnabled(False)
        self.run_btn.setText("⏳  수집 중…")
        self.xlsx_btn.setEnabled(False)
        self.csv_btn.setEnabled(False)
        self.status_lbl.setText(f"상품 {product_no} 후기를 수집하고 있어요…")

        sort_type = scraper.SORT_TYPES[self.sort_combo.currentText()]
        self.worker = FetchWorker(product_no, limit, sort_type)
        self.worker.progress.connect(self.on_progress)
        self.worker.finished_ok.connect(self.on_done)
        self.worker.failed.connect(self.on_failed)
        self.worker.start()

    def on_progress(self, cur: int, total: int):
        self.progress.setValue(cur)
        self.status_lbl.setText(f"후기 수집 중…  {cur} / {total}")

    def _reset_run_btn(self):
        self.run_btn.setEnabled(True)
        self.run_btn.setText("🚀  수집 · 분석")

    def on_failed(self, msg: str):
        self._reset_run_btn()
        self.status_lbl.setText("⚠  수집에 실패했습니다.")
        QMessageBox.critical(self, "수집 실패", msg)

    def on_done(self, df: pd.DataFrame):
        self.df = df
        self._reset_run_btn()
        self.xlsx_btn.setEnabled(True)
        self.csv_btn.setEnabled(True)
        self.progress.setValue(self.progress.maximum())
        name = df["상품명"].mode().iat[0]
        period = f"{df['작성일'].min():%Y-%m-%d} ~ {df['작성일'].max():%Y-%m-%d}"
        self.status_lbl.setText(f"✅  {name}  ·  후기 {len(df)}개 분석 완료  ·  작성기간 {period}")
        self.update_cards()
        self.draw_pie()
        self.draw_keywords()
        self.refresh_table()

    def _ask_path(self, title: str, ext: str, filt: str) -> str:
        default = f"kurly_reviews_{datetime.now():%Y%m%d_%H%M}.{ext}"
        path, _ = QFileDialog.getSaveFileName(self, title, default, filt)
        return path

    def save_excel(self):
        if self.df is None:
            return
        path = self._ask_path("엑셀 저장", "xlsx", "Excel 통합 문서 (*.xlsx)")
        if not path:
            return
        try:
            exporter.save_excel(self.df, path)
        except PermissionError:
            QMessageBox.warning(self, "저장 실패", "파일이 엑셀에서 열려 있으면 닫고 다시 시도하세요.")
            return
        self.status_lbl.setText(f"📊  엑셀 저장 완료: {path}")
        if QMessageBox.question(self, "저장 완료", "엑셀 파일을 지금 열어볼까요?") == QMessageBox.StandardButton.Yes:
            os.startfile(path)  # noqa: S606 - 사용자가 저장한 파일 열기

    def save_csv(self):
        if self.df is None:
            return
        path = self._ask_path("CSV 저장", "csv", "CSV (*.csv)")
        if path:
            self.df.to_csv(path, index=False, encoding="utf-8-sig")  # 엑셀에서 한글 깨짐 방지
            self.status_lbl.setText(f"📄  CSV 저장 완료: {path}")

    # ------------------------------------------------------------ 표시
    def update_cards(self):
        counts = self.df["감성"].value_counts()
        pos, neg, neu = (int(counts.get(k, 0)) for k in ("긍정", "부정", "중립"))
        total = len(self.df)
        rate = pos / (pos + neg) * 100 if pos + neg else 0
        self.card_total.animate_to(total, f"평균 {self.df['내용'].str.len().mean():.0f}자 · 사진 {(self.df['사진수'] > 0).sum()}개")
        self.card_pos.animate_to(pos, f"전체의 {pos / total:.1%}")
        self.card_neg.animate_to(neg, f"전체의 {neg / total:.1%}")
        self.card_neu.animate_to(neu, f"전체의 {neu / total:.1%}")
        self.card_rate.animate_to(rate, f"평균 감성점수 {self.df['감성점수'].mean():+.2f}", decimals=1)

    def refresh_table(self):
        if self.df is None:
            return
        view = self.df
        f = self.filter_combo.currentText()
        if f != "전체":
            view = view[view["감성"] == f]
        q = self.search_edit.text().strip()
        if q:
            view = view[view["내용"].str.contains(q, case=False, regex=False)]
        self.model.set_frame(view[TABLE_COLUMNS])
        self.table_title.setText(f"💬  후기 목록  <span style='color:{MUTED}; font-weight:400'>({len(view)}개)</span>")
        h = self.table.horizontalHeader()
        for i, col in enumerate(TABLE_COLUMNS):
            if col == "내용":
                h.setSectionResizeMode(i, QHeaderView.ResizeMode.Stretch)
            elif col in ("긍정표현", "부정표현"):
                h.setSectionResizeMode(i, QHeaderView.ResizeMode.Interactive)
                self.table.setColumnWidth(i, 120)
            else:
                h.setSectionResizeMode(i, QHeaderView.ResizeMode.ResizeToContents)

    def draw_empty(self):
        for fig, canvas in ((self.pie_fig, self.pie_canvas), (self.kw_fig, self.kw_canvas)):
            fig.clear()
            ax = fig.add_subplot()
            ax.set_facecolor(PANEL)
            ax.text(0.5, 0.55, "📈", ha="center", va="center", fontsize=40, color=MUTED, family="Segoe UI Emoji")
            ax.text(0.5, 0.38, "분석 결과가 여기에 표시됩니다", ha="center", va="center", color=MUTED, fontsize=12)
            ax.axis("off")
            canvas.draw()

    def draw_pie(self):
        if self.df is None:
            return
        labels = ["긍정", "부정"] + (["중립"] if self.neutral_chk.isChecked() else [])
        counts = self.df["감성"].value_counts().reindex(labels, fill_value=0)
        counts = counts[counts > 0]

        self.pie_fig.clear()
        ax = self.pie_fig.add_subplot()
        ax.set_facecolor(PANEL)
        if counts.empty:
            ax.text(0.5, 0.5, "긍정/부정으로 분류된 후기가 없습니다", ha="center", va="center", color=MUTED)
            ax.axis("off")
            self.pie_canvas.draw()
            return

        total = counts.sum()
        colors = [COLORS[k] for k in counts.index]
        # 은은한 바깥 링(글로우) + 도넛
        ax.pie([1], radius=1.08, colors=[PANEL_2], wedgeprops={"width": 0.06, "edgecolor": PANEL})
        wedges, _ = ax.pie(
            counts.values,
            radius=1.0,
            colors=colors,
            startangle=90,
            counterclock=False,
            explode=[0.04 if k != "긍정" else 0 for k in counts.index],
            wedgeprops={"width": 0.36, "edgecolor": PANEL, "linewidth": 3},
        )
        # 조각 바깥에 라벨
        import numpy as np

        for w, (k, v) in zip(wedges, counts.items()):
            ang = np.deg2rad((w.theta2 + w.theta1) / 2)
            x, y = np.cos(ang), np.sin(ang)
            ax.annotate(
                f"{k}  {v / total:.1%}\n{v}개",
                xy=(0.84 * x, 0.84 * y),
                xytext=(1.32 * x, 1.25 * y),
                ha="center", va="center", fontsize=11, fontweight="bold", color=COLORS[k],
                arrowprops={"arrowstyle": "-", "color": COLORS[k], "lw": 1.2},
            )
        pos = int(counts.get("긍정", 0))
        judged = pos + int(counts.get("부정", 0))
        rate = pos / judged * 100 if judged else 0
        ax.text(0, 0.1, f"{rate:.1f}%", ha="center", va="center", fontsize=28, fontweight="bold", color="white")
        ax.text(0, -0.17, "긍정 비율", ha="center", va="center", fontsize=11, color=MUTED)
        ax.set_title(f"후기 감성 비율  ·  n = {total}", fontsize=13, fontweight="bold", color=TEXT, pad=18)
        ax.set_xlim(-1.7, 1.7)
        ax.set_ylim(-1.55, 1.55)
        ax.set_aspect("equal")
        ax.axis("off")
        self.pie_fig.subplots_adjust(left=0, right=1, top=0.9, bottom=0.02)
        self.pie_canvas.draw()

    def draw_keywords(self):
        pos = sentiment.top_keywords(self.df, "긍정표현", 8)
        neg = sentiment.top_keywords(self.df, "부정표현", 8)
        self.kw_fig.clear()
        for i, (series, title, key) in enumerate(
            ((pos, "긍정 표현 TOP 8", "긍정"), (neg, "부정 표현 TOP 8", "부정"))
        ):
            ax = self.kw_fig.add_subplot(2, 1, i + 1)
            ax.set_facecolor(PANEL)
            if series.empty:
                ax.text(0.5, 0.5, "해당 표현 없음", ha="center", va="center", color=MUTED)
                ax.axis("off")
            else:
                s = series[::-1]
                base = matplotlib.colors.to_rgb(COLORS[key])
                n = len(s)
                cols = [(*base, 0.35 + 0.65 * (j + 1) / n) for j in range(n)]  # 순위가 높을수록 진하게
                ax.barh(s.index, s.values, color=cols, height=0.62)
                for y, v in enumerate(s.values):
                    ax.text(v, y, f"  {v}", va="center", fontsize=9, color=TEXT, fontweight="bold")
                ax.set_xlim(0, s.max() * 1.18)
                ax.tick_params(colors=MUTED, labelsize=10, length=0)
                ax.xaxis.set_visible(False)
                for sp in ax.spines.values():
                    sp.set_visible(False)
            ax.set_title(title, fontsize=12, fontweight="bold", loc="left", color=COLORS[key])
        self.kw_fig.tight_layout(h_pad=2.2)
        self.kw_canvas.draw()


def main():
    if sys.platform == "win32":  # 작업표시줄 아이콘을 python 대신 앱 아이콘으로
        import ctypes

        ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID("kurly.review.insight")
    app = QApplication(sys.argv)
    app.setStyle("Fusion")
    app.setStyleSheet(STYLE)
    win = MainWindow()
    win.show()
    sys.exit(app.exec())


if __name__ == "__main__":
    main()
