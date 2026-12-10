import os
import pymupdf

out_dir = os.path.join("frontend", "public", "sample-templates")
os.makedirs(out_dir, exist_ok=True)

pdf_path = os.path.join(out_dir, "sample_exam.pdf")
pdf_doc = pymupdf.open()
page = pdf_doc.new_page(width=595, height=842) # A4 size

rect = pymupdf.Rect(50, 50, 545, 792)

text = """Computer Science & General Science MCQ Exam

1. What is the primary memory component directly accessible by the CPU?
A) Hard Disk Drive
B) Random Access Memory (RAM)
C) Solid State Drive
D) Optical Disc
Answer: B

2. What is the chemical formula for water?
A) CO2
B) NaCl
C) H2O
D) CH4
Answer: C

3. Which layer of the OSI model is responsible for end-to-end packet routing?
A) Data Link Layer
B) Network Layer
C) Transport Layer
D) Session Layer
Answer: B

4. In Python, which keyword is used to define an asynchronous coroutine function?
A) def
B) coroutine
C) async def
D) yield
Answer: C

5. What does SQL stand for in database management?
A) Structured Query Language
B) Simple Question Lexicon
C) System Quality Logic
D) Standard Quick Listing
Answer: A
"""

page.insert_textbox(rect, text, fontsize=12, fontname="helv")
pdf_doc.save(pdf_path)
pdf_doc.close()
print(f"Created PDF successfully: {pdf_path}")
