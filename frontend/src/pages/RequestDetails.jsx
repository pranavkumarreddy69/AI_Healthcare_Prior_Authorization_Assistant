import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { requestService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  ArrowLeft, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  FileText, 
  Download, 
  BrainCircuit, 
  ShieldAlert, 
  Loader2, 
  Calendar, 
  Activity, 
  Check, 
  X,
  Sparkles
} from 'lucide-react';

export default function RequestDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isReviewer, user } = useAuth();

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Reviewer Decision form states
  const [decision, setDecision] = useState('');
  const [comments, setComments] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');

  const fetchRequestDetail = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await requestService.getById(id);
      setRequest(data);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Failed to load claim details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequestDetail();
  }, [id]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setReviewError('');
    setReviewSuccess('');
    
    if (!decision) {
      return setReviewError('Please select a decision (Approve or Reject).');
    }

    setSubmittingReview(true);
    try {
      const data = await requestService.submitReview(id, decision, comments);
      setReviewSuccess(data.message);
      
      // Reload details to update status badges & timeline logs
      setTimeout(() => {
        fetchRequestDetail();
      }, 1000);
    } catch (err) {
      console.error(err);
      setReviewError(err.response?.data?.error || 'Failed to submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200">
            <Clock className="h-3.5 w-3.5" /> Pending Review
          </span>
        );
      case 'UNDER_REVIEW':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Under AI Evaluation
          </span>
        );
      case 'APPROVED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200">
            <CheckCircle2 className="h-3.5 w-3.5" /> Approved
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
            <AlertCircle className="h-3.5 w-3.5" /> Rejected
          </span>
        );
      default:
        return status;
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-40 gap-3">
        <Loader2 className="h-10 w-10 text-blue-600 animate-spin" />
        <span className="text-sm text-slate-500">Loading claim dossier...</span>
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="space-y-6">
        <button 
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-700 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </button>
        <div className="p-6 bg-red-50 border border-red-200 text-red-700 rounded-xl">
          <h3 className="font-bold">Error Loading Claim</h3>
          <p className="text-sm mt-1">{error || 'Request dossier not found.'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(isReviewer ? '/reviewer/dashboard' : '/provider/dashboard')}
            className="inline-flex items-center justify-center h-10 w-10 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-slate-800 hover:bg-slate-50 cursor-pointer transition-all"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Claim #{request.id}</h1>
              {getStatusBadge(request.status)}
            </div>
            <p className="text-sm text-slate-500 mt-1">Submitted by {request.provider_name} ({request.provider_organization})</p>
          </div>
        </div>
      </div>

      {/* Main Grid: Left Side Patient Info, Right Side AI & Review */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* Left Side: Clinical Details & Timeline */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Patient Details & Clinical Code Card */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50">
              <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Patient & Procedure Dossier</h2>
            </div>
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-y-6 gap-x-8">
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase">Patient Name</span>
                <p className="font-semibold text-slate-800 text-base mt-0.5">{request.patient_name}</p>
              </div>

              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase">Policy Number</span>
                <p className="font-mono text-sm font-semibold text-slate-800 mt-0.5">{request.patient_policy_number}</p>
              </div>

              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" /> Date of Birth
                </span>
                <p className="text-slate-800 mt-0.5 font-medium">
                  {new Date(request.patient_dob).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </p>
              </div>

              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase">Submission Date</span>
                <p className="text-slate-800 mt-0.5 font-medium">
                  {new Date(request.created_at).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </p>
              </div>

              <div className="sm:col-span-2 grid grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                <div className="bg-slate-50/50 p-3 rounded-lg border border-slate-100">
                  <span className="text-xs font-semibold text-slate-400 uppercase">ICD-10 Diagnosis</span>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-100 rounded text-xs font-bold font-mono">
                      {request.diagnosis_code}
                    </span>
                  </div>
                </div>

                <div className="bg-slate-50/50 p-3 rounded-lg border border-slate-100">
                  <span className="text-xs font-semibold text-slate-400 uppercase">CPT Treatment Code</span>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-100 rounded text-xs font-bold font-mono">
                      {request.treatment_code}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Clinical notes card */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50">
              <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Clinical Submission Notes</h2>
            </div>
            <div className="p-6">
              {request.clinical_notes ? (
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{request.clinical_notes}</p>
              ) : (
                <p className="text-sm text-slate-400 italic">No notes were typed by the provider at submission.</p>
              )}
            </div>
          </div>

          {/* Attachments Card */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50">
              <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Medical Documentation</h2>
            </div>
            <div className="p-6 flex items-center justify-between bg-slate-50/20">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-red-50 text-red-600 rounded-lg">
                  <FileText className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-800 truncate max-w-md">clinical_records.pdf</h4>
                  <p className="text-xs text-slate-400">PDF Document uploaded to secure storage</p>
                </div>
              </div>
              <a
                href={request.supabase_file_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 transition-colors shadow-xs"
              >
                <Download className="h-4 w-4" /> Download PDF
              </a>
            </div>
          </div>

          {/* Timeline History */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50">
              <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Claim Timeline & Audit Log</h2>
            </div>
            <div className="p-6">
              <ol className="relative border-l border-slate-200 space-y-6 ml-3">
                {request.timeline?.map((log, index) => (
                  <li key={index} className="mb-2 ml-6">
                    <span className="absolute -left-3 flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 border border-slate-300">
                      <Activity className="h-3 w-3 text-slate-500" />
                    </span>
                    <div className="bg-slate-50/50 p-3 rounded-lg border border-slate-100">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-1">
                        <span className="text-xs font-bold text-slate-700 tracking-tight">
                          Status Changed to {log.status}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(log.changed_at).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-normal">{log.comments || 'No log details.'}</p>
                      <div className="mt-2 text-[10px] text-slate-400 flex items-center gap-1">
                        <span>Actor: {log.updated_by_name} ({log.updated_by_role?.toLowerCase()})</span>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>

        {/* Right Side: AI summary & Decision form */}
        <div className="space-y-6">
          
          {/* AI Clinical Summary Card */}
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-xl text-white shadow-md overflow-hidden relative border-0">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <BrainCircuit className="h-24 w-24" />
            </div>
            
            <div className="p-6 border-b border-white/10 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-amber-300" />
              <h2 className="text-sm font-bold uppercase tracking-wider">Gemini Clinical Summary</h2>
            </div>

            <div className="p-6 space-y-5">
              {request.status === 'PENDING' ? (
                <div className="flex flex-col items-center justify-center py-10 gap-3 text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-white/50" />
                  <p className="text-sm text-white/80">Pending claim submission. AI evaluation will begin shortly.</p>
                </div>
              ) : !request.ai_summary ? (
                <div className="py-6 text-center">
                  <ShieldAlert className="mx-auto h-8 w-8 text-amber-300 mb-2" />
                  <p className="text-sm text-white/80">No AI clinical summary is available for this claim.</p>
                </div>
              ) : (
                <>
                  {/* Score & recommendation */}
                  <div className="grid grid-cols-2 gap-4 pb-4 border-b border-white/10">
                    <div>
                      <span className="text-[10px] font-semibold text-white/60 uppercase">Recommended Decision</span>
                      <p className="font-bold text-base text-amber-300 mt-0.5">
                        {request.ai_summary.recommended_decision}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold text-white/60 uppercase">Confidence Score</span>
                      <p className="font-bold text-base text-teal-300 mt-0.5">
                        {(request.ai_summary.confidence_score * 100).toFixed(0)}%
                      </p>
                    </div>
                  </div>

                  {/* Clinical Justification */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-semibold text-white/60 uppercase">Clinical Justification</span>
                    <p className="text-xs leading-relaxed text-white/90">
                      {request.ai_summary.clinical_justification}
                    </p>
                  </div>

                  {/* Medical Necessity */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-semibold text-white/60 uppercase">Medical Necessity Rationale</span>
                    <p className="text-xs leading-relaxed text-white/90">
                      {request.ai_summary.medical_necessity}
                    </p>
                  </div>

                  {/* Contraindications */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-semibold text-white/60 uppercase">Contraindications</span>
                    {request.ai_summary.contraindications?.length > 0 ? (
                      <ul className="list-disc pl-4 text-xs text-white/90 space-y-1">
                        {request.ai_summary.contraindications.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-teal-200">No contraindications detected</p>
                    )}
                  </div>

                  {/* Missing Info */}
                  {request.ai_summary.missing_information?.length > 0 && (
                    <div className="space-y-1 p-3 bg-white/10 rounded-lg border border-white/10">
                      <span className="text-[10px] font-semibold text-red-200 uppercase flex items-center gap-1">
                        <ShieldAlert className="h-3.5 w-3.5" /> Missing Documentation
                      </span>
                      <ul className="list-disc pl-4 text-xs text-red-100 space-y-0.5 mt-1">
                        {request.ai_summary.missing_information.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Reviewer Action Card (Only visible to Reviewers on reviewable requests) */}
          {isReviewer && (request.status === 'PENDING' || request.status === 'UNDER_REVIEW') && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50">
                <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Submit Review Decision</h2>
              </div>
              <form className="p-6 space-y-4" onSubmit={handleReviewSubmit}>
                {reviewError && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
                    {reviewError}
                  </div>
                )}
                {reviewSuccess && (
                  <div className="p-3 bg-teal-50 border border-teal-200 text-teal-700 text-xs rounded-lg">
                    {reviewSuccess}
                  </div>
                )}

                {/* Option Picker */}
                <div>
                  <span className="block text-xs font-semibold text-slate-400 uppercase mb-2">Claim Outcome</span>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setDecision('APPROVED')}
                      className={`flex items-center justify-center gap-2 py-3 rounded-lg border text-sm font-bold transition-all cursor-pointer ${
                        decision === 'APPROVED'
                          ? 'border-teal-600 bg-teal-50 text-teal-700'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                      }`}
                    >
                      <Check className="h-4 w-4" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => setDecision('REJECTED')}
                      className={`flex items-center justify-center gap-2 py-3 rounded-lg border text-sm font-bold transition-all cursor-pointer ${
                        decision === 'REJECTED'
                          ? 'border-red-600 bg-red-50 text-red-700'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                      }`}
                    >
                      <X className="h-4 w-4" /> Reject
                    </button>
                  </div>
                </div>

                {/* Comments text */}
                <div>
                  <label htmlFor="comments" className="block text-xs font-semibold text-slate-400 uppercase mb-2">
                    Reviewer Justification Comments
                  </label>
                  <textarea
                    id="comments"
                    rows="4"
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    placeholder="Provide detailed comments explaining the clinical necessity review..."
                    className="w-full p-3 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full flex items-center justify-center py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-bold rounded-lg cursor-pointer transition-colors shadow-xs"
                >
                  {submittingReview ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" /> Submitting Outcome...
                    </>
                  ) : (
                    'Submit Authorization Decision'
                  )}
                </button>
              </form>
            </div>
          )}

          {/* Locked review details (if request is already approved/rejected) */}
          {(request.status === 'APPROVED' || request.status === 'REJECTED') && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50">
                <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Final Authorization Decision</h2>
              </div>
              <div className="p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-full ${request.status === 'APPROVED' ? 'bg-teal-50 text-teal-700' : 'bg-red-50 text-red-700'}`}>
                    {request.status === 'APPROVED' ? <CheckCircle2 className="h-6 w-6" /> : <AlertCircle className="h-6 w-6" />}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">Claim {request.status}</h4>
                    <p className="text-xs text-slate-400">Locked and audited prior authorization decision</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
