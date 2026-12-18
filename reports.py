from io import BytesIO
from pathlib import Path
from xml.sax.saxutils import escape
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, LongTable, TableStyle
from reportlab.lib.colors import HexColor

pdfmetrics.registerFont(TTFont('DejaVu',str(Path(__file__).with_name('DejaVuSans.ttf'))))

def report(rows):
    buf = BytesIO()
    doc = SimpleDocTemplate(buf,pagesize=A4,leftMargin=38,rightMargin=38,topMargin=44,bottomMargin=50,title='Rupee | Expense report')
    def label(value,size=10):
        return Paragraph(escape(value),ParagraphStyle('body',fontName='DejaVu',fontSize=size,leading=size*1.4,textColor=HexColor('#143f36')))
    def money(n):
        return f'₹{n//100:,}.{n%100:02}'
    data=[['Date','Expense','Category','Amount']]
    for r in rows:
        data.append([r['day'] or 'Undated',label(r['name']),label(r['category']),money(r['paise'])])
    table=LongTable(data,colWidths=[84,174,121,126],repeatRows=1)
    table.setStyle(TableStyle([
        ('FONTNAME',(0,0),(-1,-1),'DejaVu'),('FONTSIZE',(0,0),(-1,-1),10),
        ('ROWBACKGROUNDS',(0,1),(-1,-1),[HexColor('#edf5ef'),HexColor('#ffffff')]),
        ('BACKGROUND',(0,0),(-1,0),HexColor('#135b49')),('TEXTCOLOR',(0,0),(-1,0),HexColor('#ffffff')),
        ('ALIGN',(-1,0),(-1,-1),'RIGHT'),('VALIGN',(0,0),(-1,-1),'MIDDLE'),
        ('TOPPADDING',(0,0),(-1,-1),8),('BOTTOMPADDING',(0,0),(-1,-1),8)]))
    def footer(canvas,doc):
        canvas.setFont('DejaVu',9)
        canvas.drawRightString(548,26,f'Rupee   /   {doc.page}')
    plural = '' if len(rows)==1 else 's'
    total=money(sum(r['paise'] for r in rows))
    doc.build([label('RUPEE   /   EXPENSE REPORT'),Spacer(1,9),label(f'{total}   ·   {len(rows)} transaction{plural}',20),Spacer(1,20),table],onFirstPage=footer,onLaterPages=footer)
    return buf.getvalue()
