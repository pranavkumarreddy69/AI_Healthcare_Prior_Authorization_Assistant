import { supabase } from '../config/supabaseClient';

/**
 * Uploads a clinical PDF document to the 'medical-documents' Supabase Storage bucket.
 * Encapsulates unique name generation, upload tracking, and public URL retrieval.
 * 
 * @param {File} file - The file object selected by the user (must be a PDF)
 * @param {function} onProgress - Callback function triggered on upload state changes (value between 0 and 100)
 * @returns {Promise<string>} Public URL of the uploaded document
 */
export async function uploadClinicalDocument(file, onProgress = () => {}) {
  if (!file) {
    throw new Error('No file provided for upload.');
  }

  if (file.type !== 'application/pdf') {
    throw new Error('Unsupported file type. Only PDF documents are allowed.');
  }

  // Ensure progress starts
  onProgress(10);

  try {
    // 1. Generate a secure, unique filename to prevent overwrites
    const fileExt = file.name.split('.').pop();
    const cleanName = file.name.replace(/[^\w.-]/g, '_').toLowerCase();
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}_${cleanName}`;
    const filePath = `records/${fileName}`;

    onProgress(30);

    // 2. Upload file to the 'medical-documents' bucket
    const { data, error: uploadError } = await supabase.storage
      .from('medical-documents')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (uploadError) {
      throw new Error(`Supabase Storage upload error: ${uploadError.message}`);
    }

    onProgress(70);

    // 3. Resolve the public URL for the uploaded clinical file
    const { data: { publicUrl } } = supabase.storage
      .from('medical-documents')
      .getPublicUrl(filePath);

    if (!publicUrl) {
      throw new Error('Could not resolve the public URL of the uploaded asset.');
    }

    onProgress(100);
    return publicUrl;
  } catch (error) {
    console.error('File upload utility failure:', error.message);
    throw error;
  }
}
