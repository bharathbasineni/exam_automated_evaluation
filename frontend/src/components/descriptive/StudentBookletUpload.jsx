import React, { useState, useRef, useEffect } from 'react';
import { submissionService } from '../../services/submissionService';
import { evaluationService } from '../../services/evaluationService';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Eye,
  RefreshCw,
  Trash2,
  Send,
  Loader2,
  FileCheck
} from 'lucide-react';

export const StudentBookletUpload = ({
  examId,
  studentId,
  submissionId = null,
  handleBookletUpload,
  onUpload,
  onSubmissionComplete,
  disabled = false
}) => {
  const [file, setFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [documentInfo, setDocumentInfo] = useState(null);
  const [selectedPageIndex, setSelectedPageIndex] = useState(0);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [isTriggeringEval, setIsTriggeringEval] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const fileInputRef = useRef(null);

  // Load existing uploaded document if available
  useEffect(() => {
    let isMounted = true;
    const checkExistingDoc = async () => {
      try {
        if (!examId || !studentId) return;
        const existing = await submissionService.getAnswerSheetDocument(examId, studentId);
        if (isMounted && existing && existing.id) {
          setDocumentInfo(existing);
        }
      } catch (err) {
        // If not uploaded yet, 404 is normal
      }
    };
    checkExistingDoc();
    return () => { isMounted = false; };
  }, [examId, studentId]);

  const handleFileSelect = (selectedFile) => {
    setUploadError('');
    if (!selectedFile) return;

    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    const isAllowedExt = /\.(pdf|jpg|jpeg|png|webp)$/i.test(selectedFile.name);

    if (!allowed.includes(selectedFile.type) && !isAllowedExt) {
      setUploadError('Invalid file format. Please upload a PDF booklet or images (JPG, PNG, WEBP).');
      return;
    }

    if (selectedFile.size > 50 * 1024 * 1024) {
      setUploadError('File exceeds 50MB size limit. Please compress or optimize the file.');
      return;
    }

    setFile(selectedFile);
  };

  const handleUpload = async () => {
    if (!file || isUploading || disabled) return;
    setIsUploading(true);
    setUploadError('');

    try {
      const uploadHandler = handleBookletUpload || onUpload;
      const doc = uploadHandler
        ? await uploadHandler(file)
        : await submissionService.uploadAnswerSheet(examId, studentId, file, submissionId);

      if (!doc || !doc.id) {
        throw new Error('Upload was not confirmed by the server.');
      }
      setDocumentInfo(doc);
      setFile(null);
      setSelectedPageIndex(0);
    } catch (err) {
      console.error('Answer sheet upload failed', err);
      const msg = err.response?.data?.message || err.serverMessage || err.message || 'Failed to upload answer booklet.';
      setUploadError(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmitAndEvaluate = async () => {
    if (!documentInfo || isTriggeringEval || disabled) return;
    setIsTriggeringEval(true);
    setUploadError('');

    try {
      // Trigger AI evaluation in evaluation service
      await evaluationService.triggerDescriptiveEvaluation(examId, studentId);
      setIsSubmitted(true);
      if (onSubmissionComplete) {
        onSubmissionComplete(documentInfo);
      }
    } catch (err) {
      console.error('AI evaluation trigger failed', err);
      const msg = err.response?.data?.message || err.message || 'AI evaluation initialization failed. Please retry submission.';
      setUploadError(msg);
    } finally {
      setIsTriggeringEval(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Upload Box */}
      {!documentInfo && (
        <Card
          style={{
            border: '2px dashed var(--border-color, #cbd5e1)',
            borderRadius: '12px',
            padding: '2.5rem',
            textAlign: 'center',
            backgroundColor: 'var(--bg-card, #ffffff)',
            cursor: disabled ? 'not-allowed' : 'pointer'
          }}
          onClick={() => !disabled && fileInputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!disabled && e.dataTransfer.files?.[0]) {
              handleFileSelect(e.dataTransfer.files[0]);
            }
          }}
        >
          <input
            type="file"
            ref={fileInputRef}
            style={{ display: 'none' }}
            accept=".pdf,.png,.jpg,.jpeg,.webp"
            disabled={disabled}
            onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
          />
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--primary, #2563eb)'
              }}
            >
              <UploadCloud size={32} />
            </div>
            <div>
              <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '1.125rem', fontWeight: 600 }}>
                Upload Handwritten Answer Booklet
              </h4>
              <p style={{ margin: 0, color: 'var(--text-muted, #64748b)', fontSize: '0.875rem' }}>
                Drag and drop your multi-page PDF booklet or solution image here, or browse files.
              </p>
              <p style={{ margin: '0.5rem 0 0 0', color: 'var(--text-muted, #94a3b8)', fontSize: '0.75rem' }}>
                Supported formats: PDF, JPEG, PNG, WEBP (Max 50MB)
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Selected File ready to upload */}
      {file && !documentInfo && (
        <Card style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <FileText size={28} style={{ color: 'var(--primary, #2563eb)' }} />
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.925rem' }}>{file.name}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted, #64748b)' }}>
                {formatFileSize(file.size)} &bull; Ready to process
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => { e.stopPropagation(); setFile(null); }}
              disabled={isUploading}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={(e) => { e.stopPropagation(); handleUpload(); }}
              disabled={isUploading}
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              {isUploading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Rasterizing Pages...
                </>
              ) : (
                'Upload & Rasterize'
              )}
            </Button>
          </div>
        </Card>
      )}

      {/* Upload Error Banner */}
      {uploadError && (
        <div
          style={{
            padding: '1rem',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid #ef4444',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            color: '#b91c1c',
            fontSize: '0.875rem'
          }}
        >
          <AlertCircle size={20} />
          <span>{uploadError}</span>
        </div>
      )}

      {/* Processed Document View */}
      {documentInfo && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <Card style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <CheckCircle2 size={32} style={{ color: '#16a34a' }} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {documentInfo.originalFilename}
                    <Badge variant="success">Booklet Ingested</Badge>
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted, #64748b)', marginTop: '0.25rem' }}>
                    {documentInfo.pageCount} Pages Processed &bull; {formatFileSize(documentInfo.fileSizeBytes)} &bull; SHA-256 Verified
                  </div>
                </div>
              </div>
              {!disabled && !isSubmitted && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setDocumentInfo(null);
                    setFile(null);
                  }}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                >
                  <RefreshCw size={14} />
                  Replace Booklet
                </Button>
              )}
            </div>

            {/* Rasterized Page Thumbnails Strip */}
            {documentInfo.pages && documentInfo.pages.length > 0 && (
              <div style={{ marginTop: '1.5rem' }}>
                <div style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.75rem', color: 'var(--text-main, #1e293b)' }}>
                  Rasterized Answer Booklet Pages ({documentInfo.pages.length}):
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
                    gap: '1rem'
                  }}
                >
                  {documentInfo.pages.map((p, idx) => (
                    <div
                      key={p.pageNumber || idx}
                      onClick={() => {
                        setSelectedPageIndex(idx);
                        setPreviewModalOpen(true);
                      }}
                      style={{
                        cursor: 'pointer',
                        border: selectedPageIndex === idx ? '2px solid var(--primary, #2563eb)' : '1px solid var(--border-color, #e2e8f0)',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        backgroundColor: '#f8fafc',
                        transition: 'all 0.2s ease',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                      }}
                    >
                      <div style={{ height: '160px', overflow: 'hidden', position: 'relative' }}>
                        <img
                          src={submissionService.getPageImageUrl(documentInfo.id, p.pageNumber)}
                          alt={`Page ${p.pageNumber}`}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          loading="lazy"
                        />
                        <div
                          style={{
                            position: 'absolute',
                            top: '6px',
                            left: '6px',
                            backgroundColor: 'rgba(0,0,0,0.6)',
                            color: '#fff',
                            fontSize: '0.6875rem',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            fontWeight: 600
                          }}
                        >
                          Page {p.pageNumber}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Submission Action Bar */}
            {!disabled && !isSubmitted && (
              <div
                style={{
                  marginTop: '1.5rem',
                  paddingTop: '1.25rem',
                  borderTop: '1px solid var(--border-color, #e2e8f0)',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  gap: '1rem'
                }}
              >
                <Button
                  variant="primary"
                  onClick={handleSubmitAndEvaluate}
                  disabled={isTriggeringEval}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.75rem 1.75rem',
                    fontWeight: 600
                  }}
                >
                  {isTriggeringEval ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Analyzing with AI Engine...
                    </>
                  ) : (
                    <>
                      <Send size={18} />
                      Submit Booklet for AI Evaluation
                    </>
                  )}
                </Button>
              </div>
            )}

            {isSubmitted && (
              <div
                style={{
                  marginTop: '1.5rem',
                  padding: '1.25rem',
                  backgroundColor: 'rgba(34, 197, 94, 0.08)',
                  borderRadius: '8px',
                  border: '1px solid rgba(34, 197, 94, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem'
                }}
              >
                <FileCheck size={24} style={{ color: '#16a34a' }} />
                <div>
                  <div style={{ fontWeight: 600, color: '#15803d' }}>
                    Answer Booklet Successfully Submitted!
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: '#166534', marginTop: '0.25rem' }}>
                    Your solution has been indexed and analyzed by the multimodal AI evaluation engine.
                    Official results will be published following faculty review and approval.
                  </div>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Full Page Zoom Modal */}
      {previewModalOpen && documentInfo && documentInfo.pages?.[selectedPageIndex] && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.85)',
            zIndex: 1000,
            display: 'flex',
            flexDirection: 'column',
            padding: '1.5rem'
          }}
          onClick={() => setPreviewModalOpen(false)}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              color: '#fff',
              marginBottom: '1rem'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ fontWeight: 600, fontSize: '1.125rem' }}>
              Page {documentInfo.pages[selectedPageIndex].pageNumber} of {documentInfo.pageCount}
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedPageIndex(Math.max(0, selectedPageIndex - 1))}
                disabled={selectedPageIndex === 0}
                style={{ color: '#fff', borderColor: '#475569' }}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedPageIndex(Math.min(documentInfo.pages.length - 1, selectedPageIndex + 1))}
                disabled={selectedPageIndex === documentInfo.pages.length - 1}
                style={{ color: '#fff', borderColor: '#475569' }}
              >
                Next
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPreviewModalOpen(false)}
              >
                Close
              </Button>
            </div>
          </div>
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'auto'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={submissionService.getPageImageUrl(
                documentInfo.id,
                documentInfo.pages[selectedPageIndex].pageNumber
              )}
              alt={`Page ${documentInfo.pages[selectedPageIndex].pageNumber}`}
              style={{
                maxWidth: '90%',
                maxHeight: '85vh',
                objectFit: 'contain',
                borderRadius: '8px',
                boxShadow: '0 20px 25px -5px rgba(0,0,0,0.5)'
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
