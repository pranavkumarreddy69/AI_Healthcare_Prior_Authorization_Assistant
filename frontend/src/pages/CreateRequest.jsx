import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { uploadClinicalDocument } from '../utils/supabaseStorage';
import { requestService } from '../services/api';
import { 
  User, 
  FileText, 
  UploadCloud, 
  ArrowRight, 
  ArrowLeft, 
  CheckCircle, 
  Loader2, 
  AlertCircle,
  FileUp,
  Activity
} from 'lucide-react';

export default function CreateRequest() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState('');
  const [error, setError] = useState('');

  // Form states
  const [patientName, setPatientName] = useState('');
  const [patientDob, setPatientDob] = useState('');
  const [patientPolicyNumber, setPatientPolicyNumber] = useState('');
  const [diagnosisCode, setDiagnosisCode] = useState('');
  const [treatmentCode, setTreatmentCode] = useState('');
  const [clinicalNotes, setClinicalNotes] = useState('');
  
  // File states
  const [file, setFile] = useState(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadedUrl, setUploadedUrl] = useState('');
  const [fileProgress, setFileProgress] = useState(0);

  const handleFileChange = async (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setError('');
    setUploadingFile(true);
    setFileProgress(10);

    try {
      const publicUrl = await uploadClinicalDocument(selectedFile, (progress) => {
        setFileProgress(progress);
      });
      setUploadedUrl(publicUrl);
    } catch (err) {
      console.error(err);
      setError(err.message || 'File upload failed. Please try again.');
      setFile(null);
    } finally {
      setUploadingFile(false);
    }
  };

  const handleNextStep = () => {
    setError('');
    
    if (step === 1) {
      if (!patientName || !patientDob || !patientPolicyNumber) {
        return setError('Please fill in all patient details before proceeding.');
      }
    }
    
    if (step === 2) {
      if (!diagnosisCode || !treatmentCode) {
        return setError('Please enter both diagnosis and CPT treatment codes.');
      }
    }

    setStep(step + 1);
  };

  const handlePrevStep = () => {
    setError('');
    setStep(step - 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!uploadedUrl) {
      return setError('Please upload clinical medical documentation before submitting.');
    }

    setLoading(true);
    setLoadingStatus('Submitting claim data to PostgreSQL...');

    try {
      setLoadingStatus('Initializing AI Clinical Evaluation Summaries...');
      const response = await requestService.create({
        patientName,
        patientDob,
        patientPolicyNumber,
        diagnosisCode,
        treatmentCode,
        clinicalNotes,
        supabaseFileUrl: uploadedUrl
      });

      setLoadingStatus('Claim processed successfully! Redirecting...');
      
      // Navigate to detailed claims view page
      setTimeout(() => {
        navigate(`/requests/${response.request.id}`);
      }, 1500);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Failed to submit authorization claim. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-fade-in pb-12">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">New Prior Authorization Claim</h1>
        <p className="text-slate-500 mt-1">Submit patient history logs and clinical documentation for review.</p>
      </div>

      {/* Steps indicator bar */}
      <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-3">
          <div className={`h-8 w-8 rounded-full flex items-center justify-center font-bold text-sm ${step >= 1 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
            1
          </div>
          <span className={`text-xs sm:text-sm font-semibold ${step === 1 ? 'text-blue-600 font-bold' : 'text-slate-500'}`}>Patient Info</span>
        </div>
        <div className="flex-1 h-px bg-slate-200 mx-4"></div>
        <div className="flex items-center gap-3">
          <div className={`h-8 w-8 rounded-full flex items-center justify-center font-bold text-sm ${step >= 2 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
            2
          </div>
          <span className={`text-xs sm:text-sm font-semibold ${step === 2 ? 'text-blue-600 font-bold' : 'text-slate-500'}`}>Claim Codes & Notes</span>
        </div>
        <div className="flex-1 h-px bg-slate-200 mx-4"></div>
        <div className="flex items-center gap-3">
          <div className={`h-8 w-8 rounded-full flex items-center justify-center font-bold text-sm ${step >= 3 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
            3
          </div>
          <span className={`text-xs sm:text-sm font-semibold ${step === 3 ? 'text-blue-600 font-bold' : 'text-slate-500'}`}>Upload records</span>
        </div>
      </div>

      {/* Main Form container */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-8">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm flex items-start gap-2.5">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: PATIENT DATA */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="flex items-center gap-2 pb-4 border-b border-slate-100 mb-2">
                <User className="h-5 w-5 text-blue-600" />
                <h3 className="text-base font-bold text-slate-800">Patient Identity Details</h3>
              </div>

              <div className="space-y-4">
                <div>
                  <label htmlFor="patientName" className="block text-sm font-medium text-slate-700 mb-1">
                    Patient Full Name
                  </label>
                  <input
                    id="patientName"
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    className="block w-full p-3 border border-slate-300 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:border-blue-600 sm:text-sm"
                    placeholder="Jane Doe"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="patientDob" className="block text-sm font-medium text-slate-700 mb-1">
                      Date of Birth
                    </label>
                    <input
                      id="patientDob"
                      type="date"
                      required
                      value={patientDob}
                      onChange={(e) => setPatientDob(e.target.value)}
                      className="block w-full p-3 border border-slate-300 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:border-blue-600 sm:text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="patientPolicyNumber" className="block text-sm font-medium text-slate-700 mb-1">
                      Patient Policy/Insurance Number
                    </label>
                    <input
                      id="patientPolicyNumber"
                      type="text"
                      required
                      value={patientPolicyNumber}
                      onChange={(e) => setPatientPolicyNumber(e.target.value)}
                      className="block w-full p-3 border border-slate-300 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:border-blue-600 sm:text-sm"
                      placeholder="POL-99283-A"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: ICD/CPT CODES & NOTES */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="flex items-center gap-2 pb-4 border-b border-slate-100 mb-2">
                <FileText className="h-5 w-5 text-blue-600" />
                <h3 className="text-base font-bold text-slate-800">Procedure Codes & Clinical Notes</h3>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="diagnosisCode" className="block text-sm font-medium text-slate-700 mb-1">
                      Diagnosis Code (ICD-10)
                    </label>
                    <input
                      id="diagnosisCode"
                      type="text"
                      required
                      value={diagnosisCode}
                      onChange={(e) => setDiagnosisCode(e.target.value)}
                      className="block w-full p-3 border border-slate-300 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:border-blue-600 sm:text-sm font-mono"
                      placeholder="M17.11 (e.g. Osteoarthritis)"
                    />
                  </div>

                  <div>
                    <label htmlFor="treatmentCode" className="block text-sm font-medium text-slate-700 mb-1">
                      Treatment/Procedure Code (CPT)
                    </label>
                    <input
                      id="treatmentCode"
                      type="text"
                      required
                      value={treatmentCode}
                      onChange={(e) => setTreatmentCode(e.target.value)}
                      className="block w-full p-3 border border-slate-300 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:border-blue-600 sm:text-sm font-mono"
                      placeholder="27447 (e.g. Total Knee Arthroplasty)"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="clinicalNotes" className="block text-sm font-medium text-slate-700 mb-1">
                    Clinical Notes (Optional)
                  </label>
                  <textarea
                    id="clinicalNotes"
                    rows="6"
                    value={clinicalNotes}
                    onChange={(e) => setClinicalNotes(e.target.value)}
                    placeholder="Enter diagnostic details, failure of prior treatments, or patient clinical history..."
                    className="block w-full p-3 border border-slate-300 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:border-blue-600 sm:text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: DOCUMENT UPLOAD */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="flex items-center gap-2 pb-4 border-b border-slate-100 mb-2">
                <UploadCloud className="h-5 w-5 text-blue-600" />
                <h3 className="text-base font-bold text-slate-800">Attach Clinical Records</h3>
              </div>

              {/* Upload drag-n-drop box */}
              <div className="space-y-4">
                <div className="flex justify-center items-center px-6 pt-10 pb-10 border-2 border-slate-300 border-dashed rounded-xl bg-slate-50/50 hover:bg-slate-50 transition-colors">
                  <div className="space-y-2 text-center">
                    <FileUp className="mx-auto h-12 w-12 text-slate-400" />
                    <div className="flex text-sm text-slate-600 justify-center">
                      <label 
                        htmlFor="file-upload" 
                        className="relative cursor-pointer bg-transparent rounded-md font-bold text-blue-600 hover:text-blue-500 focus-within:outline-hidden focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-600"
                      >
                        <span>Upload a PDF file</span>
                        <input 
                          id="file-upload" 
                          name="file-upload" 
                          type="file" 
                          accept="application/pdf"
                          className="sr-only" 
                          onChange={handleFileChange}
                          disabled={uploadingFile}
                        />
                      </label>
                    </div>
                    <p className="text-xs text-slate-400">Clinical records, doctor reports, labs (PDF only)</p>
                  </div>
                </div>

                {/* Upload progress & file details */}
                {file && (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between">
                    <div className="min-w-0 flex-1 pr-4">
                      <p className="text-sm font-semibold text-slate-800 truncate">{file.name}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                      
                      {/* Progress bar */}
                      <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2 overflow-hidden">
                        <div 
                          className="bg-blue-600 h-full transition-all duration-300"
                          style={{ width: `${fileProgress}%` }}
                        />
                      </div>
                    </div>

                    <div className="shrink-0">
                      {fileProgress === 100 ? (
                        <CheckCircle className="h-6 w-6 text-teal-600" />
                      ) : (
                        <Loader2 className="h-6 w-6 text-blue-600 animate-spin" />
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Form controls bar */}
        <div className="px-8 py-4 bg-slate-50 border-t border-slate-200 flex justify-between">
          {step > 1 ? (
            <button
              type="button"
              onClick={handlePrevStep}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 border border-slate-300 rounded-lg text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 transition-colors shadow-xs cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNextStep}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              Next <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={loading || uploadingFile}
              className="inline-flex items-center justify-center gap-1.5 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-bold rounded-lg shadow-xs transition-all cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Processing...
                </>
              ) : (
                'Submit Claim Dossier'
              )}
            </button>
          )}
        </div>
      </div>

      {/* Submission Loading Overlay Modal */}
      {loading && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50">
          <div className="bg-white p-8 rounded-xl shadow-lg max-w-sm w-full text-center border border-slate-200 space-y-6">
            <div className="inline-flex items-center justify-center p-4 rounded-full bg-blue-50 text-blue-600">
              <Loader2 className="h-10 w-10 animate-spin" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">Evaluating clinical files</h3>
              <p className="text-xs text-slate-400 mt-1">This takes roughly 10 seconds. Please do not close this window.</p>
            </div>
            
            {/* Status updates log */}
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 text-left">
              <div className="flex items-center gap-2 text-xs text-slate-600 font-semibold">
                <Activity className="h-3.5 w-3.5 text-blue-600 animate-pulse" />
                <span>{loadingStatus}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
