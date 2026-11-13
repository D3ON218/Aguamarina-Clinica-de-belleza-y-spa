"""
Genera docs/MANUAL-DESARROLLADOR.pdf a partir del Markdown.
Requiere:  python3 -m venv .venv && .venv/bin/pip install markdown weasyprint
Uso:       .venv/bin/python scripts/manual-pdf.py
"""
import pathlib
import markdown
from weasyprint import HTML

raiz = pathlib.Path(__file__).resolve().parent.parent
md = (raiz / "docs" / "MANUAL-DESARROLLADOR.md").read_text(encoding="utf-8")
cuerpo = markdown.markdown(md, extensions=["tables", "fenced_code", "toc", "sane_lists"])

css = """
@page { size: A4; margin: 20mm 16mm 20mm 16mm;
  @bottom-center { content: "Agua Marina Spa Web · Manual del desarrollador · " counter(page) " / " counter(pages); font: 8pt sans-serif; color: #888; } }
body { font: 10pt/1.5 "DejaVu Sans", sans-serif; color: #1c1a20; }
h1 { font: 700 24pt Georgia, serif; color: #0f3b45; border-bottom: 3px solid #d9638f; padding-bottom: 6pt; margin-top: 0; }
h2 { font: 700 16pt Georgia, serif; color: #0f3b45; margin-top: 22pt; break-after: avoid; border-bottom: 1px solid #cfe3e8; padding-bottom: 3pt; }
h3 { font: 700 12pt Georgia, serif; color: #6b21a8; margin-top: 14pt; break-after: avoid; }
code { font: 8.5pt "DejaVu Sans Mono", monospace; background: #f1eef5; padding: 1pt 3pt; border-radius: 3pt; }
pre { background: #f6f4f8; border: 1px solid #e2dfe6; border-radius: 5pt; padding: 7pt; white-space: pre-wrap; word-break: break-word; break-inside: avoid; }
pre code { background: none; padding: 0; }
table { border-collapse: collapse; width: 100%; margin: 8pt 0; font-size: 8.5pt; }
th { background: #e7f4f7; text-align: left; }
th, td { border: 1px solid #d5d2da; padding: 4pt 6pt; vertical-align: top; }
tr { break-inside: avoid; }
blockquote { border-left: 3px solid #d9638f; margin: 8pt 0; padding: 2pt 10pt; color: #555; background: #fbf6f8; }
hr { border: 0; border-top: 1px solid #ddd; margin: 14pt 0; }
a { color: #1c8a8f; text-decoration: none; }
"""
salida = raiz / "docs" / "MANUAL-DESARROLLADOR.pdf"
HTML(string=f"<html><head><meta charset='utf-8'><style>{css}</style></head><body>{cuerpo}</body></html>").write_pdf(salida)
print("PDF generado:", salida)
