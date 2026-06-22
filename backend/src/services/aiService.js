require('dotenv').config();

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

/**
 * Trigger the FastAPI AI Service to process a clinical document.
 * Downloads the PDF, extracts text, and generates a structured summary.
 * 
 * @param {number} requestId - PostgreSQL request ID
 * @param {string} supabaseFileUrl - PDF public URL
 * @returns {Promise<{rawText: string, aiSummary: object}>}
 */
async function processClinicalDocument(requestId, supabaseFileUrl) {
  const url = `${AI_SERVICE_URL}/api/ai/process-document`;
  
  console.log(`Forwarding document processing to AI Service at: ${url}`);
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        requestId,
        supabaseFileUrl
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || data.message || `AI Service returned status code ${response.status}`);
    }

    return {
      rawText: data.rawText,
      aiSummary: data.aiSummary
    };
  } catch (error) {
    console.error(`Error communicating with FastAPI AI service:`, error.message);
    throw error;
  }
}

module.exports = {
  processClinicalDocument
};
