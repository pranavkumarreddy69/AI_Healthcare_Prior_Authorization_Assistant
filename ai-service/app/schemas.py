from pydantic import BaseModel, Field
from typing import List

class AISummary(BaseModel):
    clinical_justification: str = Field(..., description="Key findings supporting request")
    medical_necessity: str = Field(..., description="Medical necessity score/rationale")
    contraindications: List[str] = Field(default_factory=list, description="Listed allergies, risks, or conflicts")
    recommended_decision: str = Field(..., description="AI suggested decision: APPROVED, REJECTED, or UNDER_REVIEW")
    confidence_score: float = Field(..., description="Confidence rating between 0.0 and 1.0")
    missing_information: List[str] = Field(default_factory=list, description="Highlighted elements missing from medical docs")

class ProcessDocumentRequest(BaseModel):
    requestId: int = Field(..., description="The PostgreSQL request ID")
    supabaseFileUrl: str = Field(..., description="The direct URL of the PDF document in Supabase Storage")

class ProcessDocumentResponse(BaseModel):
    rawText: str = Field(..., description="The raw extracted clinical text from the PDF")
    aiSummary: AISummary = Field(..., description="The structured Gemini-generated clinical summary")

class HealthResponse(BaseModel):
    status: str
    gemini_api: str
    timestamp: str
