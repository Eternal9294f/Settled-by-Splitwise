import json
import docx
from docx.shared import Pt, RGBColor, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

doc = docx.Document()

# Clean Google-Doc-style margins
for sec in doc.sections:
    sec.top_margin = Inches(0.8)
    sec.bottom_margin = Inches(0.8)
    sec.left_margin = Inches(0.85)
    sec.right_margin = Inches(0.85)

# Set default font to Arial
style = doc.styles["Normal"]
style.font.name = "Arial"
style.font.size = Pt(10.5)
style.font.color.rgb = RGBColor(0x1F, 0x29, 0x37)
style.paragraph_format.line_spacing = 1.2
style.paragraph_format.space_after = Pt(6)

def set_cell_bg(cell, hex_color):
    shading = OxmlElement("w:shd")
    shading.set(qn("w:fill"), hex_color)
    cell._tc.get_or_add_tcPr().append(shading)

def set_cell_padding(cell, top=100, bottom=100, left=140, right=140):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement("w:tcMar")
    for m, val in [("top", top), ("bottom", bottom), ("left", left), ("right", right)]:
        node = OxmlElement(f"w:{m}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        tcMar.append(node)
    tcPr.append(tcMar)

def style_table_borders(table):
    tblPr = table._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for b in ["top", "left", "bottom", "right", "insideH", "insideV"]:
        edge = OxmlElement(f"w:{b}")
        edge.set(qn("w:val"), "single")
        edge.set(qn("w:sz"), "4")
        edge.set(qn("w:space"), "0")
        edge.set(qn("w:color"), "E5E7EB")
        borders.append(edge)
    tblPr.append(borders)
    for row in table.rows:
        for cell in row.cells:
            set_cell_padding(cell)

def add_centered(text, size=12, bold=False, color=(0x11, 0x18, 0x27)):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(4)
    run = p.add_run(text)
    run.font.name = "Arial"
    run.font.size = Pt(size)
    run.bold = bold
    run.font.color.rgb = RGBColor(*color)
    return p

def add_heading_red(text):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(14)
    p.paragraph_format.space_after = Pt(6)
    run = p.add_run(text)
    run.font.name = "Arial"
    run.font.size = Pt(13)
    run.bold = True
    run.font.color.rgb = RGBColor(0xDC, 0x26, 0x26)
    return p

# Title Block
add_centered("AI EVIDENCE LOG", size=18, bold=True)
add_centered("SETTLED BY SPLITWISE", size=13, bold=True, color=(0xDC, 0x26, 0x26))
add_centered("How I filtered 2,500 reviews and checked 20 by hand", size=11, bold=False)
add_centered(
    "Sources, exclusion rules, golden set agreement, and three places where the LLM got it wrong.",
    size=10,
    bold=False,
    color=(0x6B, 0x72, 0x80),
)

# Section 1
add_heading_red("1. Sources and volume")
doc.add_paragraph(
    "Most 1-star app store reviews are about paywalls or generic bugs, and most 5-star reviews just say \"Good app.\" "
    "To find why shared expenses stay open past 7 days, I filtered 2,500 Google Play Store (India) reviews down to 1,083 high-signal items and cross-checked them against primary survey data."
)

t1 = doc.add_table(rows=1, cols=3)
t1.style = "Table Grid"
hdr1 = ["Stage", "Volume", "What happened?"]
for i, h in enumerate(hdr1):
    cell = t1.rows[0].cells[i]
    set_cell_bg(cell, "F3F4F6")
    p = cell.paragraphs[0]
    r = p.add_run(h)
    r.bold = True
    r.font.size = Pt(9.5)

rows1 = [
    ("1. Raw public reviews pulled", "2,500", "Pulled from Google Play Store (com.Splitwise.SplitwiseMobile, India, English)."),
    ("2. Short & noise reviews stripped", "-1,417", "Removed reviews under 8 words or generic praise/ads complaints without group-settlement context."),
    ("3. High-signal corpus saved", "1,083", "Saved the 1,083 high-signal reviews in high_signal_corpus.json."),
    ("4. Primary survey cross-check", "Bias check", "Cross-checked public complaint themes against survey data (86% settle via direct UPI outside the app)."),
]
for stage, vol, desc in rows1:
    row = t1.add_row().cells
    row[0].text = stage
    row[1].text = vol
    row[2].text = desc

# Section 2
add_heading_red("2. The 20 item hand labeled Golden Set")
doc.add_paragraph(
    "I read each of the 20 items and picked 1 of 4 opportunity labels before running the prompted LLM classifier: "
    "math_verification_friction, off_app_settlement_gap, paywall_or_app_ux, or positive_or_other."
)

golden_items = [
    ("1", "play_5170b1be", "Google Play Store", "paywall_or_app_ux", "paywall_or_app_ux", "Yes"),
    ("2", "play_acbf9a11", "Google Play Store", "positive_or_other", "positive_or_other", "Yes"),
    ("3", "play_5ed9c8ba", "Google Play Store", "math_verification_friction", "off_app_settlement_gap", "No"),
    ("4", "play_9360a4d1", "Google Play Store", "paywall_or_app_ux", "paywall_or_app_ux", "Yes"),
    ("5", "play_1f89836c", "Google Play Store", "math_verification_friction", "math_verification_friction", "Yes"),
    ("6", "play_f4762e1f", "Google Play Store", "positive_or_other", "positive_or_other", "Yes"),
    ("7", "play_04b7340f", "Google Play Store", "positive_or_other", "positive_or_other", "Yes"),
    ("8", "play_c3689285", "Google Play Store", "paywall_or_app_ux", "paywall_or_app_ux", "Yes"),
    ("9", "play_de483332", "Google Play Store", "math_verification_friction", "math_verification_friction", "Yes"),
    ("10", "play_cfd81dbf", "Google Play Store", "paywall_or_app_ux", "paywall_or_app_ux", "Yes"),
    ("11", "play_9614a333", "Google Play Store", "off_app_settlement_gap", "positive_or_other", "No"),
    ("12", "play_13fd819b", "Google Play Store", "math_verification_friction", "math_verification_friction", "Yes"),
    ("13", "play_bf711398", "Google Play Store", "math_verification_friction", "paywall_or_app_ux", "No"),
    ("14", "play_d4e580ce", "Google Play Store", "paywall_or_app_ux", "paywall_or_app_ux", "Yes"),
    ("15", "play_86452fa6", "Google Play Store", "paywall_or_app_ux", "paywall_or_app_ux", "Yes"),
    ("16", "survey_resp_laoy4Bp", "Primary Survey", "math_verification_friction", "math_verification_friction", "Yes"),
    ("17", "survey_resp_RWX4dZj", "Primary Survey", "math_verification_friction", "math_verification_friction", "Yes"),
    ("18", "survey_resp_bZBk9p7", "Primary Survey", "off_app_settlement_gap", "off_app_settlement_gap", "Yes"),
    ("19", "survey_resp_o9rOZ75", "Primary Survey", "math_verification_friction", "math_verification_friction", "Yes"),
    ("20", "survey_resp_aObv9k9", "Primary Survey", "math_verification_friction", "math_verification_friction", "Yes"),
]

t2 = doc.add_table(rows=1, cols=6)
t2.style = "Table Grid"
hdr2 = ["No.", "Item ID", "Source", "Human label", "Engine prediction", "Match"]
for i, h in enumerate(hdr2):
    cell = t2.rows[0].cells[i]
    set_cell_bg(cell, "F3F4F6")
    r = cell.paragraphs[0].add_run(h)
    r.bold = True
    r.font.size = Pt(9)

for no, item_id, src, hum, ai, match in golden_items:
    row = t2.add_row().cells
    row[0].text = no
    row[1].text = item_id
    row[2].text = src
    row[3].text = hum
    row[4].text = ai
    p = row[5].paragraphs[0]
    r = p.add_run(match)
    r.bold = True
    r.font.color.rgb = RGBColor(0x05, 0x96, 0x69) if match == "Yes" else RGBColor(0xDC, 0x26, 0x26)

# Section 3
add_heading_red("3. Agreement and scope caveat")
t3 = doc.add_table(rows=1, cols=3)
t3.style = "Table Grid"
for i, h in enumerate(["Metric", "Score", "Notes"]):
    cell = t3.rows[0].cells[i]
    set_cell_bg(cell, "F3F4F6")
    r = cell.paragraphs[0].add_run(h)
    r.bold = True

r3 = t3.add_row().cells
r3[0].text = "Exact 4-class agreement"
r3[1].text = "17 / 20 (85%)"
r3[2].text = "Prompted LLM (llama-3.3-70b-versatile / gemini-2.5-flash) vs human ground truth."

doc.add_paragraph(
    "Scope caveat: Public Play Store reviews over-represent vocal 1-star complaints, while expenses that settle quietly via UPI leave no public trace. "
    "We corrected for this by cross-referencing public themes with primary survey data."
)

# Section 4
add_heading_red("4. Three classifier mistakes I caught and fixed")
mistakes = [
    ("1. play_5ed9c8ba: Couples combined balance labeled as payment-rail gap.",
     "The LLM labeled this as off_app_settlement_gap because the user mentioned 'one bank transfer.' "
     "I corrected it to math_verification_friction because the user explicitly wrote 'we have to manually calculate the combined balance of both partners.'"),
    ("2. play_bf711398: Missing group member balance labeled as UI bug.",
     "The LLM labeled this as paywall_or_app_ux because the user mentioned 'new update.' "
     "I corrected it to math_verification_friction because showing only 1 of 3 members' balances destroys trust in the numbers and stalls settlement."),
    ("3. play_9614a333: Off-record travel group sharing labeled as generic praise.",
     "The LLM labeled this 5-star review as positive_or_other. "
     "I corrected it to off_app_settlement_gap because the reviewer explicitly highlighted 'travel groups, that has many people sharing their money off the record.'"),
]
for title, body in mistakes:
    p = doc.add_paragraph()
    r = p.add_run(title)
    r.bold = True
    doc.add_paragraph(body)

for tbl in [t1, t2, t3]:
    style_table_borders(tbl)

OUT = "D:/z Milestone Project/Settled by Splitwise/03_ai_evidence_log/AI_Evidence_Log_Settled_By_Splitwise.docx"
doc.save(OUT)
print("Saved:", OUT)
