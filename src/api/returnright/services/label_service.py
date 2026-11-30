"""Builds the mock return label: the return code as a QR code (SVG for the web page, PDF to
print) and the warehouse address.
"""

import io
from collections.abc import Sequence

import segno
from fpdf import FPDF
from fpdf.enums import XPos, YPos

PAGE_SIZE_MM = (105, 148)  # A6 portrait
MARGIN_MM = 8
QR_MODULE_MM = 1.6
QR_BORDER_MODULES = 2


def _qr(return_code: str) -> segno.QRCode:
    return segno.make(return_code, error="m", micro=False)


def qr_svg(return_code: str) -> str:
    """A standalone SVG document. It declares the SVG namespace, which browsers need to draw
    it as an image (the web app shows it through a data: URL), and it still works inline.
    """
    buffer = io.BytesIO()
    _qr(return_code).save(buffer, kind="svg", scale=4, border=2, xmldecl=False, nl=False)
    return buffer.getvalue().decode()


def label_pdf(return_code: str, ship_to: str, items: Sequence[str]) -> bytes:
    """An A6 label with the same QR code as the web page, the return code, the warehouse
    address and the items. The QR code is drawn as squares, so no image files are needed.
    """
    pdf = FPDF(format=PAGE_SIZE_MM)
    pdf.set_margins(MARGIN_MM, MARGIN_MM, MARGIN_MM)
    pdf.set_auto_page_break(auto=True, margin=MARGIN_MM)
    pdf.set_title(f"Return label {return_code}")
    pdf.add_page()

    _draw_qr(pdf, return_code)
    _section(pdf, "RETURN CODE")
    pdf.set_font("Helvetica", style="B", size=18)
    pdf.cell(0, 9, _printable(return_code), align="C", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    _section(pdf, "SHIP TO")
    pdf.set_font("Helvetica", size=10)
    pdf.multi_cell(0, 5, _printable(ship_to), align="C", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    _section(pdf, "ITEMS")
    pdf.set_font("Helvetica", size=10)
    for item in items:
        pdf.multi_cell(0, 5, _printable(item), align="C", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.ln(4)
    pdf.set_font("Helvetica", style="I", size=8)
    pdf.set_text_color(110)
    pdf.multi_cell(
        0,
        4,
        "Attach this label to the parcel and keep the QR code flat and easy to scan.",
        align="C",
    )
    return bytes(pdf.output())


def _draw_qr(pdf: FPDF, return_code: str) -> None:
    rows = list(_qr(return_code).matrix_iter(border=QR_BORDER_MODULES))
    size = len(rows) * QR_MODULE_MM
    left = (PAGE_SIZE_MM[0] - size) / 2
    top = pdf.get_y()
    pdf.set_fill_color(0)
    for row_index, row in enumerate(rows):
        for column_index, dark in enumerate(row):
            if dark:
                pdf.rect(
                    left + column_index * QR_MODULE_MM,
                    top + row_index * QR_MODULE_MM,
                    QR_MODULE_MM,
                    QR_MODULE_MM,
                    style="F",
                )
    pdf.set_y(top + size + 2)


def _section(pdf: FPDF, caption: str) -> None:
    pdf.ln(2)
    pdf.set_font("Helvetica", style="B", size=7)
    pdf.set_text_color(110)
    pdf.cell(0, 4, caption, align="C", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_text_color(0)


def _printable(text: str) -> str:
    """The built-in PDF fonts cover Latin-1 only; anything else prints as a question mark."""
    return text.encode("latin-1", "replace").decode("latin-1")
