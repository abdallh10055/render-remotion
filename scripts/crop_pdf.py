"""
Helper script to crop individual question PNGs from the Ministry PDF
(`Programming-ArtificialIntelligence-Ar-EB-Assessments-1.pdf`) using PyMuPDF (fitz).

Usage:
    pip install pymupdf
    python scripts/crop_pdf.py \
        --pdf public/assets/aistudio/Programming-ArtificialIntelligence-Ar-EB-Assessments-1_16fba293.pdf \
        --out public/questions
"""

import argparse
from pathlib import Path
import fitz  # PyMuPDF

# Coordinates calibrated at 200 DPI (page size ~1575x2206 px).
# Scaled automatically by (dpi / 200.0) if you choose a different DPI.
X_LEFT_200 = 125
X_RIGHT_200 = 1465

# (output_filename, 1_based_page, y_top_200, y_bottom_200)
QUESTION_CROPS = [
    # Period 1 - Performance Tasks (Page 1)
    ("q01.png", 1, 790, 920),
    ("q02.png", 1, 955, 1085),
    ("q03.png", 1, 1180, 1530),
    ("q04.png", 1, 1572, 1815),

    # Period 1 - Homework (Page 2)
    ("q05.png", 2, 428, 498),
    ("q06.png", 2, 535, 655),
    ("q07.png", 2, 756, 1000),
    ("q08.png", 2, 1034, 1385),

    # Period 2 - Performance Tasks (Pages 2-3)
    ("q09.png", 2, 1705, 1825),
    ("q10.png", 2, 1872, 1995),
    ("q11.png", 3, 206, 495),
    ("q12.png", 3, 536, 872),

    # Period 2 - Homework (Page 3)
    ("q13.png", 3, 1036, 1160),
    ("q14.png", 3, 1200, 1330),
    ("q15.png", 3, 1425, 1665),
    ("q16.png", 3, 1700, 1945),

    # Weekly Assessments - Model A (Pages 4-5)
    ("q17.png", 4, 482, 608),
    ("q18.png", 4, 648, 722),
    ("q19.png", 4, 760, 880),
    ("q20.png", 4, 928, 1052),
    ("q21.png", 4, 1146, 1332),
    ("q22.png", 4, 1370, 1552),
    ("q23.png", 4, 1588, 1778),
    ("q24.png", 5, 206, 495),

    # Weekly Assessments - Model B (Pages 5-6)
    ("q25.png", 5, 665, 788),
    ("q26.png", 5, 832, 955),
    ("q27.png", 5, 1000, 1122),
    ("q28.png", 5, 1166, 1290),
    ("q29.png", 5, 1388, 1568),
    ("q30.png", 5, 1610, 1848),
    ("q31.png", 5, 1888, 2052),
    ("q32.png", 6, 206, 385),

    # Weekly Assessments - Model C (Pages 6-7)
    ("q33.png", 6, 618, 742),
    ("q34.png", 6, 786, 912),
    ("q35.png", 6, 952, 1076),
    ("q36.png", 6, 1120, 1244),
    ("q37.png", 6, 1342, 1520),
    ("q38.png", 6, 1562, 1742),
    ("q39.png", 6, 1786, 2018),
    ("q40.png", 7, 206, 442),
]


def crop_questions(pdf_path: Path, out_dir: Path, dpi: int = 200) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    doc = fitz.open(pdf_path)

    # PyMuPDF default PDF coordinate space is 72 points per inch
    pts_per_px_200 = 72.0 / 200.0
    zoom = dpi / 72.0
    matrix = fitz.Matrix(zoom, zoom)

    for filename, page_num, y1_px, y2_px in QUESTION_CROPS:
        page = doc[page_num - 1]
        clip_rect = fitz.Rect(
            X_LEFT_200 * pts_per_px_200,
            y1_px * pts_per_px_200,
            X_RIGHT_200 * pts_per_px_200,
            y2_px * pts_per_px_200,
        )
        pix = page.get_pixmap(matrix=matrix, clip=clip_rect, alpha=False)
        out_file = out_dir / filename
        pix.save(str(out_file))
        print(f"Saved {out_file} ({pix.width}x{pix.height})")

    print(f"\nDone! Extracted {len(QUESTION_CROPS)} authentic question PNGs into {out_dir}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Crop Ministry PDF questions into PNGs.")
    parser.add_argument(
        "--pdf",
        type=Path,
        default=Path("public/assets/aistudio/Programming-ArtificialIntelligence-Ar-EB-Assessments-1_16fba293.pdf"),
        help="Path to the original Ministry PDF file.",
    )
    parser.add_argument(
        "--out",
        type=Path,
        default=Path("public/questions"),
        help="Output directory for cropped question PNGs.",
    )
    parser.add_argument("--dpi", type=int, default=200, help="Render DPI (default: 200).")
    args = parser.parse_args()
    crop_questions(args.pdf, args.out, args.dpi)
