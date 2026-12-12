import {
  AlertCircle,
  ExternalLink,
  GitCommitHorizontal,
  Loader2,
  Share2,
} from 'lucide-react';
import { useState } from 'react';
import {
  createSharedBrief,
  DEFAULT_INDUSTRY,
  REVIEW_STATUS_TONES,
  saveBriefRevision,
} from '../../services/briefApi';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { CopyButton } from '../ui/CopyButton';

export function ShareBriefPanel({
  analysisResult,
  originalRequest,
  editedBrief,
  deliverables,
  sharedSession,
  onBriefShared,
  onRevisionSaved,
  onOpenSharedView,
}) {
  const [ownerName, setOwnerName] = useState('Project Lead');
  const [initialStatus, setInitialStatus] = useState('In Review');
  const [changeSummary, setChangeSummary] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [revisionNotice, setRevisionNotice] = useState(null);

  const handleCreateShareLink = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    setRevisionNotice(null);

    try {
      const response = await createSharedBrief({
        title: editedBrief?.title?.trim() || 'Project Brief',
        summary: editedBrief?.summary || '',
        confirmedText: editedBrief?.confirmedText || '',
        unclearText: editedBrief?.unclearText || '',
        missingText: editedBrief?.missingText || '',
        originalRequest: originalRequest || analysisResult?.originalRequest || '',
        industry: analysisResult?.industry || DEFAULT_INDUSTRY,
        ownerName: ownerName.trim() || 'Project Lead',
        reviewStatus: initialStatus,
        deliverables: Array.isArray(deliverables) ? deliverables : [],
        clientQuestions: Array.isArray(analysisResult?.clientQuestions)
          ? analysisResult.clientQuestions
          : [],
        conflicts: Array.isArray(analysisResult?.conflicts)
          ? analysisResult.conflicts
          : [],
      });
      onBriefShared?.(response);
    } catch (error) {
      setErrorMessage(
        error?.message || 'Unable to create a shareable review link right now.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveRevision = async () => {
    if (!sharedSession?.brief?.id || !sharedSession?.shareToken || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setRevisionNotice(null);

    try {
      const updated = await saveBriefRevision(
        sharedSession.brief.id,
        sharedSession.shareToken,
        {
          authorName: ownerName.trim() || sharedSession.brief.ownerName || 'Project Lead',
          changeSummary:
            changeSummary.trim() || 'Updated project brief from editor',
          title: editedBrief?.title?.trim() || 'Project Brief',
          summary: editedBrief?.summary || '',
          confirmedText: editedBrief?.confirmedText || '',
          unclearText: editedBrief?.unclearText || '',
          missingText: editedBrief?.missingText || '',
          deliverables: Array.isArray(deliverables) ? deliverables : [],
        },
      );
      setChangeSummary('');
      setRevisionNotice(`Saved Revision #${updated.currentRevisionNumber}`);
      onRevisionSaved?.(updated);
    } catch (error) {
      setErrorMessage(
        error?.message || 'Unable to save a new revision of this brief.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentBrief = sharedSession?.brief;
  const statusTone = currentBrief
    ? REVIEW_STATUS_TONES[currentBrief.reviewStatus] || 'neutral'
    : 'neutral';

  return (
    <Card className="space-y-4 border-brand-100 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-600">
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            Collaborative Brief Review
          </div>
          <h2 className="text-base font-semibold text-slate-900 sm:text-lg">
            {currentBrief
              ? 'Share Link & Revision Sync'
              : 'Share Brief for Team & Client Review'}
          </h2>
          <p className="text-xs leading-relaxed text-slate-600">
            {currentBrief
              ? 'Share this unique link so stakeholders can inspect the brief, leave comments, request changes, or approve.'
              : 'Save this brief to create a persistent share link for comments, change requests, approval, and revision tracking.'}
          </p>
        </div>

        {currentBrief && (
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={statusTone}>{currentBrief.reviewStatus}</Badge>
            <Badge tone="neutral">
              Revision #{currentBrief.currentRevisionNumber}
            </Badge>
          </div>
        )}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-missing-200 bg-missing-50/70 px-3.5 py-2.5 text-xs text-slate-800"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-missing-700"
            aria-hidden="true"
          />
          <span>{errorMessage}</span>
        </div>
      )}

      {revisionNotice && (
        <div
          role="status"
          className="rounded-xl border border-confirmed-200 bg-confirmed-50/70 px-3.5 py-2 text-xs font-medium text-confirmed-700"
        >
          {revisionNotice}
        </div>
      )}

      {!currentBrief ? (
        <div className="grid gap-3 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-5">
            <label
              htmlFor="share-owner-name"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Brief Owner / Author
            </label>
            <input
              id="share-owner-name"
              type="text"
              value={ownerName}
              onChange={(event) => setOwnerName(event.target.value)}
              disabled={isSubmitting}
              placeholder="e.g., Priya Sharma"
              className="w-full rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="share-initial-status"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Initial Status
            </label>
            <select
              id="share-initial-status"
              value={initialStatus}
              onChange={(event) => setInitialStatus(event.target.value)}
              disabled={isSubmitting}
              className="w-full rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
            >
              <option value="In Review">In Review</option>
              <option value="Draft">Draft</option>
            </select>
          </div>

          <div className="sm:col-span-4">
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={handleCreateShareLink}
              disabled={isSubmitting}
              className="w-full"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Creating Link...
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  Create Shareable Review Link
                </>
              )}
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <label htmlFor="shared-brief-url" className="sr-only">
              Shareable Brief Review Link
            </label>
            <input
              id="shared-brief-url"
              type="text"
              readOnly
              value={sharedSession.shareUrl}
              className="w-full flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700 focus:border-brand-600 focus:outline-none"
            />
            <div className="flex flex-wrap items-center gap-2">
              <CopyButton
                text={sharedSession.shareUrl}
                label="Copy Share Link"
                copiedLabel="Share Link Copied"
                variant="secondary"
                size="md"
              />
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={() =>
                  onOpenSharedView?.(currentBrief.id, sharedSession.shareToken)
                }
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                Open Review View
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 border-t border-slate-100 pt-3 sm:flex-row sm:items-center">
            <input
              type="text"
              value={changeSummary}
              onChange={(event) => setChangeSummary(event.target.value)}
              disabled={isSubmitting}
              aria-label="Revision summary note"
              placeholder="Optional note for this revision (e.g., Updated scope after call)..."
              className="w-full flex-1 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100 sm:text-sm"
            />
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={handleSaveRevision}
              disabled={isSubmitting}
              className="shrink-0"
            >
              <GitCommitHorizontal className="h-4 w-4" aria-hidden="true" />
              {isSubmitting ? 'Saving Revision...' : 'Save New Revision'}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
