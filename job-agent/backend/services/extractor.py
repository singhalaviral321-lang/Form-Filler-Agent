from pypdf import PdfReader
import io
from docx import Document
from typing import Optional

class Extractor:
    @staticmethod
    def extract_text(file_content: bytes, filename: str) -> str:
        if filename.endswith(".pdf"):
            reader = PdfReader(io.BytesIO(file_content))
            return "\n".join([page.extract_text() for page in reader.pages if page.extract_text()])
        elif filename.endswith(".docx"):
            doc = Document(io.BytesIO(file_content))
            return "\n".join([para.text for para in doc.paragraphs])
        else:
            return file_content.decode("utf-8")

extractor = Extractor()
