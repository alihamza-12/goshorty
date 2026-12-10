"""Regenerate the tracker PDF from Markdown. Requires reportlab and DejaVu Sans.

Run: python docs/generate_tracker.py
The status counts are derived from the Markdown checklist; no timestamps or
completion statuses are changed automatically.
"""
from collections import Counter
from html import escape
from pathlib import Path
import re

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer

root = Path(__file__).resolve().parent
md = root / 'PROJECT_IMPLEMENTATION_TRACKER.md'
pdf = root / 'PROJECT_IMPLEMENTATION_TRACKER.pdf'
text = md.read_text(encoding='utf-8').split('\n## Calculated checklist progress\n')[0].rstrip() + '\n'
items = re.findall(r'^- ([☐◐☑⚠]) ([A-TV]\d{2})\b', text, flags=re.M)
ids = [ident for _, ident in items]
if len(ids) != len(set(ids)):
    raise ValueError('Duplicate checklist item ID')


def stat(sections):
    subset = [status for status, ident in items if ident[0] in sections]
    counts = Counter(subset)
    count = len(subset)
    percentage = 100 * counts['☑'] / count if count else 0
    return (f"{counts['☑']}/{count} completed ({percentage:.1f}%); "
            f"{counts['◐']} in progress; {counts['☐']} pending; {counts['⚠']} blocked")

summary = '\n## Calculated checklist progress\n\n'
summary += '- Overall: ' + stat('ABCDEFGHIJKLMNOPQRSTV') + '\n'
summary += '- Initial analysis (section A): ' + stat('A') + '\n'
summary += '- GoShorty work (sections B–L and current increment V): ' + stat('BCDEFGHIJKLV') + '\n'
summary += '- Cuvva compatibility and administration (sections O–R): ' + stat('OPQR') + '\n'
summary += '- Shared integration, security and final deployment (sections M, N, S, T): ' + stat('MNST') + '\n'
summary += '\nPercentages count equally weighted checklist tasks, not project effort; completed source analysis and baseline checks must not be interpreted as implemented features.\n'
text += summary
md.write_text(text, encoding='utf-8')

fontdir = Path('/usr/share/fonts/truetype/dejavu')
pdfmetrics.registerFont(TTFont('DejaVu', str(fontdir / 'DejaVuSans.ttf')))
pdfmetrics.registerFont(TTFont('DejaVuBold', str(fontdir / 'DejaVuSans-Bold.ttf')))
pdfmetrics.registerFontFamily('DejaVu', normal='DejaVu', bold='DejaVuBold')
styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name='DocTitleCustom', fontName='DejaVuBold', fontSize=20, leading=25, textColor=colors.HexColor('#17324e'), spaceAfter=12))
styles.add(ParagraphStyle(name='HeadingCustom', fontName='DejaVuBold', fontSize=13, leading=17, textColor=colors.HexColor('#17324e'), spaceBefore=12, spaceAfter=6, keepWithNext=True))
styles.add(ParagraphStyle(name='Heading2Custom', fontName='DejaVuBold', fontSize=10.8, leading=14, textColor=colors.HexColor('#155c66'), spaceBefore=10, spaceAfter=5, keepWithNext=True))
styles.add(ParagraphStyle(name='BodyCustom', fontName='DejaVu', fontSize=8.7, leading=12.8, spaceAfter=5, textColor=colors.HexColor('#1d2938'), wordWrap='CJK'))
styles.add(ParagraphStyle(name='TaskCustom', parent=styles['BodyCustom'], leftIndent=15, firstLineIndent=-12, spaceAfter=3.5))
styles.add(ParagraphStyle(name='BulletCustom', parent=styles['BodyCustom'], leftIndent=13, firstLineIndent=-10, spaceAfter=4))


def fmt(value):
    value = escape(value)
    value = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', value)
    return re.sub(r'`([^`]+)`', r'<font color="#1b6271">\1</font>', value)


story = []
for raw in text.splitlines():
    line = raw.strip()
    if not line:
        story.append(Spacer(1, 2))
    elif line.startswith('# '):
        story.append(Paragraph(fmt(line[2:]), styles['DocTitleCustom']))
    elif line.startswith('## '):
        story.append(Paragraph(fmt(line[3:]), styles['HeadingCustom']))
    elif line.startswith('### '):
        story.append(Paragraph(fmt(line[4:]), styles['Heading2Custom']))
    elif line.startswith('- '):
        body = line[2:]
        if body and body[0] in '☐◐☑⚠':
            symbol = body[0]
            color = {'☐': '#596676', '◐': '#12677a', '☑': '#178059', '⚠': '#a45d00'}[symbol]
            story.append(Paragraph(f'<font color="{color}">{symbol}</font> ' + fmt(body[1:].strip()), styles['TaskCustom']))
        else:
            story.append(Paragraph('• ' + fmt(body), styles['BulletCustom']))
    else:
        story.append(Paragraph(fmt(line), styles['BodyCustom']))


def footer(canvas, doc):
    canvas.saveState()
    width, _ = A4
    canvas.setStrokeColor(colors.HexColor('#c8d4df'))
    canvas.line(18 * mm, 17 * mm, width - 18 * mm, 17 * mm)
    canvas.setFont('DejaVu', 7)
    canvas.setFillColor(colors.HexColor('#647485'))
    canvas.drawString(18 * mm, 12 * mm, 'Cuvva & GoShorty | Implementation tracker')
    canvas.drawRightString(width - 18 * mm, 12 * mm, f'Page {doc.page}')
    canvas.restoreState()


doc = SimpleDocTemplate(str(pdf), pagesize=A4, leftMargin=18*mm, rightMargin=18*mm,
                        topMargin=18*mm, bottomMargin=22*mm,
                        title='Cuvva and GoShorty Project Implementation Tracker', author='Project documentation')
doc.build(story, onFirstPage=footer, onLaterPages=footer)
print(f'Updated {md.name} and {pdf.name}; {len(items)} tracked tasks.')
