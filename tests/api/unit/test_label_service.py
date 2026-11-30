"""The return label's QR code must be an SVG a browser can draw as an image."""

from returnright.services.label_service import qr_svg


def test_qr_svg_declares_the_svg_namespace_so_browsers_can_draw_it():
    svg = qr_svg("RR-5SUBF3PA")

    assert svg.startswith('<svg xmlns="http://www.w3.org/2000/svg"')


def test_qr_svg_has_no_xml_declaration_or_trailing_newline():
    svg = qr_svg("RR-5SUBF3PA")

    assert not svg.startswith("<?xml")
    assert svg.endswith("</svg>")
