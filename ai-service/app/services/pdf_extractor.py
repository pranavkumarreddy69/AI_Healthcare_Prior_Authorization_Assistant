import io
import httpx
import pdfplumber
from app.config import settings

async def download_and_extract_pdf(file_url: str) -> str:
    """
    Downloads a PDF document from Supabase storage and extracts its text contents using pdfplumber.
    """
    headers = {
        "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}"
    }
    
    # Download file contents
    async with httpx.AsyncClient(timeout=30.0) as client:
        # Try fetching with auth headers
        response = await client.get(file_url, headers=headers)
        if response.status_code != 200:
            # Fallback to public access if auth fails or is not required
            response = await client.get(file_url)
            if response.status_code != 200:
                raise Exception(f"Failed to download PDF from storage. Status code: {response.status_code}")
                
    pdf_bytes = response.content
    extracted_text = []
    
    # Extract text using pdfplumber
    with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
        for i, page in enumerate(pdf.pages):
            page_text = page.extract_text()
            if page_text:
                extracted_text.append(f"--- PAGE {i + 1} ---")
                extracted_text.append(page_text)
                
    if not extracted_text:
        raise Exception("No text content could be extracted from the PDF. The file may be empty or contain only scanned images.")
        
    return "\n".join(extracted_text)
