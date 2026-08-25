import React, { useState } from 'react';
import {
  FileText,
  Upload,
  CheckCircle2,
  AlertCircle,
  Eye,
  RefreshCw,
  X,
  FileCheck,
  Clock
} from 'lucide-react';
import { DocumentEntity, DocumentStatus } from '../../types.js';

interface DocumentUploaderProps {
  documents: DocumentEntity[];
  onUpload: (doc: {
    document_type: string;
    document_label: string;
    file_url: string;
    file_name?: string;
    file_size?: number;
    file_type?: string;
  }) => Promise<void>;
  readOnly?: boolean;
}

export const DocumentUploader: React.FC<DocumentUploaderProps> = ({
  documents,
  onUpload,
  readOnly = false,
}) => {
  const [uploadingType, setUploadingType] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<DocumentEntity | null>(null);
  const [dragOverType, setDragOverType] = useState<string | null>(null);

  const handleFile = async (documentType: string, documentLabel: string, file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      alert('File size exceeds 5MB limit. Please upload a compressed version.');
      return;
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowedTypes.includes(file.type) && !file.name.endsWith('.pdf')) {
      alert('Invalid file format. Please upload JPG, PNG, WEBP, or PDF.');
      return;
    }

    try {
      setUploadingType(documentType);
      const reader = new FileReader();
      reader.onload = async (e) => {
        const file_url = e.target?.result as string;
        await onUpload({
          document_type: documentType,
          document_label: documentLabel,
          file_url,
          file_name: file.name,
          file_size: file.size,
          file_type: file.type,
        });
        setUploadingType(null);
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error('Upload failed:', error);
      alert('Upload failed. Please try again.');
      setUploadingType(null);
    }
  };

  const getStatusBadge = (status: DocumentStatus) => {
    switch (status) {
      case 'verified':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            VERIFIED
          </span>
        );
      case 'uploaded':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
            <CheckCircle2 className="w-3 h-3 text-blue-600" />
            UPLOADED
          </span>
        );
      case 'reupload_required':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <AlertCircle className="w-3 h-3 text-amber-600" />
            RE-UPLOAD REQ.
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
            <AlertCircle className="w-3 h-3 text-rose-600" />
            REJECTED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
            <Clock className="w-3 h-3 text-slate-400" />
            PENDING
          </span>
        );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            Mandatory Onboarding Documents ({documents.filter((d) => d.status === 'uploaded' || d.status === 'verified').length}/{documents.length})
          </h4>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Supported formats: JPG, PNG, PDF (Max size 5MB per document)
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {documents.map((doc) => {
          const isUploaded = doc.status === 'uploaded' || doc.status === 'verified';
          const isCurrentUploading = uploadingType === doc.document_type;
          const isDragging = dragOverType === doc.document_type;

          return (
            <div
              key={doc.document_type}
              onDragOver={(e) => {
                e.preventDefault();
                if (!readOnly) setDragOverType(doc.document_type);
              }}
              onDragLeave={() => setDragOverType(null)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverType(null);
                if (readOnly) return;
                const file = e.dataTransfer.files?.[0];
                if (file) handleFile(doc.document_type, doc.document_label, file);
              }}
              className={`p-3.5 rounded-lg border transition-all ${
                isDragging
                  ? 'border-blue-500 bg-blue-50/50 scale-[1.01]'
                  : isUploaded
                  ? 'border-slate-200 bg-white hover:border-slate-300 shadow-2xs'
                  : 'border-dashed border-slate-300 bg-slate-50/80 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <div
                    className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 ${
                      isUploaded ? 'bg-blue-50 text-blue-700' : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-900 leading-tight">
                      {doc.document_label}
                    </h5>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {doc.file_name ? doc.file_name : 'Document not yet attached'}
                    </p>
                  </div>
                </div>

                <div className="shrink-0">{getStatusBadge(doc.status)}</div>
              </div>

              {/* Action Area */}
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                {isUploaded && doc.file_url ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(doc)}
                      className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded border border-slate-200 flex items-center gap-1.5 transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-500" />
                      <span>Preview</span>
                    </button>

                    {!readOnly && (
                      <label className="px-2.5 py-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer flex items-center gap-1">
                        <span>Re-upload</span>
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleFile(doc.document_type, doc.document_label, f);
                          }}
                          className="hidden"
                          disabled={isCurrentUploading}
                        />
                      </label>
                    )}
                  </div>
                ) : (
                  <div>
                    {!readOnly && (
                      <label
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white rounded-md cursor-pointer transition-colors shadow-xs ${
                          isCurrentUploading ? 'bg-blue-400 cursor-wait' : 'bg-blue-600 hover:bg-blue-500'
                        }`}
                      >
                        {isCurrentUploading ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Uploading...</span>
                          </>
                        ) : (
                          <>
                            <Upload className="w-3.5 h-3.5" />
                            <span>Upload File</span>
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleFile(doc.document_type, doc.document_label, f);
                          }}
                          className="hidden"
                          disabled={isCurrentUploading}
                        />
                      </label>
                    )}
                  </div>
                )}

                {doc.uploaded_date && (
                  <span className="text-[10px] text-slate-400 font-mono">
                    {new Date(doc.uploaded_date).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Preview Lightbox Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-blue-600" />
                <h3 className="text-xs font-bold text-slate-900">{previewDoc.document_label}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-md transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 flex-1 overflow-auto flex items-center justify-center bg-slate-100 min-h-[300px]">
              {previewDoc.file_url.startsWith('data:application/pdf') ? (
                <div className="text-center p-8 bg-white rounded-lg border border-slate-200 shadow-xs max-w-sm">
                  <FileText className="w-12 h-12 text-rose-600 mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-800">{previewDoc.file_name || 'PDF Document'}</p>
                  <p className="text-[11px] text-slate-500 mt-1">PDF File is stored and verified.</p>
                  <a
                    href={previewDoc.file_url}
                    download={previewDoc.file_name || 'document.pdf'}
                    className="mt-3 inline-block px-3 py-1.5 bg-blue-600 text-white rounded text-xs font-semibold hover:bg-blue-500"
                  >
                    Download PDF
                  </a>
                </div>
              ) : (
                <img
                  src={previewDoc.file_url}
                  alt={previewDoc.document_label}
                  className="max-w-full max-h-[70vh] object-contain rounded border border-slate-200 shadow-xs bg-white"
                />
              )}
            </div>

            <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
              <span>Status: <strong>{previewDoc.status.toUpperCase()}</strong></span>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded text-xs font-semibold"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
