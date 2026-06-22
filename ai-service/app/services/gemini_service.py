import json
import google.generativeai as genai
from app.config import settings
from app.schemas import AISummary

# Configure Gemini API
genai.configure(api_key=settings.GEMINI_API_KEY)

async def summarize_medical_document(raw_text: str) -> AISummary:
    """
    Prompts the Gemini API to analyze the extracted clinical text and generate 
    a structured prior authorization summary matching the AISummary schema.
    """
    model = genai.GenerativeModel("gemini-2.5-flash")
    
    prompt = f"""
    You are an expert AI clinical reviewer specializing in prior authorization requests.
    Analyze the following extracted medical records and extract information to help an insurance reviewer determine whether to approve or reject the request.
    
    Please evaluate:
    1. Clinical Justification: Crucial patient history, symptoms, diagnostic findings (imaging, labs), and failed conservative treatments.
    2. Medical Necessity: Clinical rationale explaining why this treatment/procedure is necessary and conforms to clinical criteria.
    3. Contraindications: Any clinical issues, allergies, or safety conflicts documented in the record.
    4. Recommended Decision: Decide whether the request is highly likely to be APPROVED, REJECTED, or if it requires human investigation (UNDER_REVIEW).
    5. Confidence Score: A decimal score between 0.0 and 1.0 representing your recommendation's confidence.
    6. Missing Information: Highlight any standard prior authorization documentation requirements that are missing from the provided text.
    
    Clinical Document Text:
    ---
    {raw_text}
    ---
    
    You must output a single JSON object that strictly adheres to the requested schema.
    """
    
    try:
        # Generate structured content using Gemini's response schema feature
        response = model.generate_content(
            prompt,
            generation_config=genai.types.GenerationConfig(
                response_mime_type="application/json",
                response_schema=AISummary
            )
        )
        
        # Parse result text
        result_json = json.loads(response.text)
        return AISummary(**result_json)
    except Exception as e:
        print(f"Error calling Gemini API: {str(e)}")
        # Fallback to standard prompt and manual parsing if schema injection fails
        try:
            fallback_prompt = prompt + "\nProvide the response strictly in JSON format matching the following keys: clinical_justification, medical_necessity, contraindications (list), recommended_decision (APPROVED/REJECTED/UNDER_REVIEW), confidence_score (float), missing_information (list)."
            response = model.generate_content(fallback_prompt)
            # Find JSON boundaries
            text = response.text.strip()
            if "```json" in text:
                text = text.split("```json")[1].split("```")[0].strip()
            elif "```" in text:
                text = text.split("```")[1].split("```")[0].strip()
            
            result_json = json.loads(text)
            
            # Map standard casing if keys mismatch
            mapped = {
                "clinical_justification": result_json.get("clinical_justification", ""),
                "medical_necessity": result_json.get("medical_necessity", ""),
                "contraindications": result_json.get("contraindications", []),
                "recommended_decision": result_json.get("recommended_decision", "UNDER_REVIEW"),
                "confidence_score": float(result_json.get("confidence_score", 0.5)),
                "missing_information": result_json.get("missing_information", [])
            }
            return AISummary(**mapped)
        except Exception as fallback_err:
            print(f"Fallback generation failed: {str(fallback_err)}")
            raise Exception(f"AI Summarization failed: {str(e)} -> Fallback error: {str(fallback_err)}")
