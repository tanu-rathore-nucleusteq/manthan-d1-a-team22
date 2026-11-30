"""The return label: its QR code must be an SVG a browser can draw as an image, and the PDF must
be a one-page document a customer can print.
"""

from returnright.services.label_service import label_pdf, qr_svg


def test_qr_svg_declares_the_svg_namespace_so_browsers_can_draw_it():
    svg = qr_svg("RR-5SUBF3PA")

    assert svg.startswith('<svg xmlns="http://www.w3.org/2000/svg"')


def test_qr_svg_has_no_xml_declaration_or_trailing_newline():
    svg = qr_svg("RR-5SUBF3PA")

    assert not svg.startswith("<?xml")
    assert svg.endswith("</svg>")


def test_label_pdf_is_a_one_page_pdf_document():
    pdf = label_pdf("RR-5SUBF3PA", "ReturnRight warehouse, Pithampur", ["Rain jacket x 1"])

    assert pdf.startswith(b"%PDF-")
    assert pdf.rstrip().endswith(b"%%EOF")
    assert b"/Count 1" in pdf


def test_label_pdf_prints_names_outside_latin_1_instead_of_failing():
    pdf = label_pdf("RR-5SUBF3PA", "Warehouse", ["Kurta कुर्ता x 1"])

    assert pdf.startswith(b"%PDF-")
