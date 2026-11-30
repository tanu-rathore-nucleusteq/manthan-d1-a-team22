"""Builds the mock return label: the return code as a QR code (SVG) and the warehouse address."""

import io

import segno


def qr_svg(return_code: str) -> str:
    """A standalone SVG document. It declares the SVG namespace, which browsers need to draw
    it as an image (the web app shows it through a data: URL), and it still works inline.
    """
    buffer = io.BytesIO()
    segno.make(return_code, error="m", micro=False).save(
        buffer, kind="svg", scale=4, border=2, xmldecl=False, nl=False
    )
    return buffer.getvalue().decode()
