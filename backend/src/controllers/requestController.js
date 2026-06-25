const requestModel = require('../models/requestModel');
const aiService = require('../services/aiService');
const { USER_ROLES, REQUEST_STATUS } = require('../config/constants');
const auditService = require('../services/auditService');

/**
 * Submit a prior authorization request
 */
async function createRequest(req, res) {
  const { 
    patientName, 
    patientDob, 
    patientPolicyNumber, 
    diagnosisCode, 
    treatmentCode, 
    clinicalNotes, 
    supabaseFileUrl 
  } = req.body;

  // Simple payload assertions
  if (!patientName || !patientDob || !patientPolicyNumber || !diagnosisCode || !treatmentCode || !supabaseFileUrl) {
    return res.status(400).json({ error: 'Missing required prior authorization details.' });
  }

  try {
    // 1. Save prior auth request in DB (PENDING)
    const request = await requestModel.create({
      providerId: req.user.id,
      patientName,
      patientDob,
      patientPolicyNumber,
      diagnosisCode,
      treatmentCode,
      clinicalNotes,
      supabaseFileUrl
    });

    // 2. Log PENDING status log
    await requestModel.logStatusChange(request.id, 'PENDING', req.user.id, 'Initial request submission.');

    // Audit log the attached PDF file upload
    await auditService.logEvent({
      actorId: req.user.id,
      action: 'PDF_UPLOAD',
      targetType: 'prior_auth_requests',
      targetId: request.id,
      details: { supabaseFileUrl }
    });

    // 3. Trigger FastAPI AI document parsing & summarization
    try {
      const aiResult = await aiService.processClinicalDocument(request.id, supabaseFileUrl);
      
      // Parse recommended decision from Gemini response
      const recommendedDecision = aiResult.aiSummary?.recommended_decision;
      let targetStatus = REQUEST_STATUS.UNDER_REVIEW;
      
      if (recommendedDecision) {
        const normalized = recommendedDecision.trim().toUpperCase().replace(/[\s_-]+/g, '');
        if (normalized === 'APPROVED') {
          targetStatus = REQUEST_STATUS.APPROVED;
        } else if (normalized === 'DENIED' || normalized === 'REJECTED') {
          targetStatus = REQUEST_STATUS.REJECTED;
        } else if (normalized === 'UNDERREVIEW') {
          targetStatus = REQUEST_STATUS.UNDER_REVIEW;
        }
      }
      
      // 4. Save raw text, summary JSONB, and set status based on AI recommendation
      const updatedRequest = await requestModel.saveAIResult(request.id, aiResult.rawText, aiResult.aiSummary, targetStatus);
      
      // 5. Log status transition with AI decision (set actor to null for AI System)
      await requestModel.logStatusChange(
        request.id,
        targetStatus,
        null,
        `AI medical document analysis completed. Gemini decision: ${recommendedDecision || 'UNDER_REVIEW'} (Confidence: ${((aiResult.aiSummary?.confidence_score || 0.0) * 100).toFixed(0)}%)`
      );

      // Audit log the AI summary generation event
      await auditService.logEvent({
        actorId: null, // System event
        action: 'AI_SUMMARY_GENERATION',
        targetType: 'prior_auth_requests',
        targetId: request.id,
        details: { recommendedDecision, confidenceScore: aiResult.aiSummary?.confidence_score }
      });

      return res.status(201).json({
        message: 'Prior authorization request submitted and analyzed successfully.',
        request: updatedRequest
      });
    } catch (aiError) {
      console.error(`AI Analysis failed for request ID ${request.id}, keeping in PENDING:`, aiError.message);
      
      return res.status(201).json({
        message: 'Prior authorization request submitted successfully. AI summarization is processing.',
        request
      });
    }
  } catch (error) {
    console.error('Create request error:', error);
    res.status(500).json({ error: 'Internal server error during request submission.' });
  }
}

/**
 * Fetch all prior authorization requests
 */
async function getAllRequests(req, res) {
  const { status, search } = req.query;
  
  try {
    const requests = await requestModel.findAll({
      userId: req.user.id,
      role: req.user.role,
      status,
      search
    });

    res.status(200).json(requests);
  } catch (error) {
    console.error('Fetch requests error:', error);
    res.status(500).json({ error: 'Internal server error fetching requests.' });
  }
}

/**
 * Fetch request by ID (with timeline history logs)
 */
async function getRequestById(req, res) {
  const { id } = req.params;

  try {
    const request = await requestModel.findById(id);
    
    if (!request) {
      return res.status(404).json({ error: 'Prior authorization request not found.' });
    }

    // Role-based boundary check: Providers can only access their own requests
    if (req.user.role === USER_ROLES.PROVIDER && request.provider_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied. You do not own this request.' });
    }

    // Fetch status history timeline logs
    const timeline = await requestModel.getStatusTimeline(id);

    res.status(200).json({
      ...request,
      timeline
    });
  } catch (error) {
    console.error('Fetch request detail error:', error);
    res.status(500).json({ error: 'Internal server error fetching request details.' });
  }
}

/**
 * Handle reviewer decision (Approve/Reject request)
 */
async function submitReview(req, res) {
  const { id } = req.params;
  const { decision, comments } = req.body;

  // Assert role is reviewer
  if (req.user.role !== USER_ROLES.REVIEWER) {
    return res.status(403).json({ error: 'Access denied. Only reviewers can submit decisions.' });
  }

  // Validate decision is either APPROVED or REJECTED
  if (!decision || (decision !== REQUEST_STATUS.APPROVED && decision !== REQUEST_STATUS.REJECTED)) {
    return res.status(400).json({ error: 'Invalid decision. Must be either APPROVED or REJECTED.' });
  }

  try {
    const updatedRequest = await requestModel.submitReview(
      parseInt(id, 10),
      req.user.id,
      decision,
      comments ? comments.trim() : null
    );

    res.status(200).json({
      message: `Prior authorization request has been ${decision.toLowerCase()} successfully.`,
      status: updatedRequest.status
    });
  } catch (error) {
    console.error('Submit review error:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error submitting request decision.' });
  }
}

module.exports = {
  createRequest,
  getAllRequests,
  getRequestById,
  submitReview
};

