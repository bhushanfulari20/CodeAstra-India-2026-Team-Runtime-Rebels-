import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileText,
  History,
  Loader2,
  MessageSquare,
  MessageSquareMore,
  Quote,
  RefreshCw,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  addBriefComment,
  approveSharedBrief,
  buildShareUrl,
  getIndustryOption,
  getSharedBrief,
  requestBriefChanges,
  REVIEW_STATUS_TONES,
} from '../../services/briefApi';
import { groupClientQuestions } from '../../utils/briefFormatter';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { CopyButton } from '../ui/CopyButton';
import { ConflictDetection } from '../results/ConflictDetection';

function formatTimestamp(isoString) {
  if (!isoString) return 'Unknown time';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  return parsed.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

const COMMENT_TYPE_BADGES = {
  comment: { label: 'Comment', tone: 'neutral' },
  change_request: { label: 'Changes Requested', tone: 'unclear' },
  approval: { label: 'Approved', tone: 'confirmed' },
};

export function SharedBriefView({
  briefId,
  shareToken,
  initialBrief = null,
  onBriefUpdated,
  onBackHome,
  onOpenAnalyzer,
}) {
  const [brief, setBrief] = useState(initialBrief);
  const [isLoading, setIsLoading] = useState(!initialBrief);
  const [loadError, setLoadError] = useState(null);

  const [reviewerName, setReviewerName] = useState('');
  const [reviewerRole, setReviewerRole] = useState('Reviewer');
  const [commentBody, setCommentBody] = useState('');
  const [changeReason, setChangeReason] = useState('');
  const [approvalNote, setApprovalNote] = useState('');

  const [actionError, setActionError] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);
  const [activeAction, setActiveAction] = useState(null);
  const [expandedRevision, setExpandedRevision] = useState(null);
  const onBriefUpdatedRef = useRef(onBriefUpdated);

  useEffect(() => {
    onBriefUpdatedRef.current = onBriefUpdated;
  }, [onBriefUpdated]);

  const fetchBriefData = async (signal) => {
    const fetched = await getSharedBrief(briefId, shareToken, { signal });
    setBrief(fetched);
    onBriefUpdatedRef.current?.(fetched);
  };

  const handleRetryLoad = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      await fetchBriefData();
    } catch (error) {
      if (error?.name === 'AbortError') return;
      setLoadError(
        error?.message || 'Unable to load this shared project brief.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    getSharedBrief(briefId, shareToken, { signal: controller.signal })
      .then((fetched) => {
        if (!active) return;
        setBrief(fetched);
        setLoadError(null);
        onBriefUpdatedRef.current?.(fetched);
      })
      .catch((error) => {
        if (!active || error?.name === 'AbortError') return;
        setLoadError(
          error?.message || 'Unable to load this shared project brief.',
        );
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [briefId, shareToken]);

  const validateReviewer = () => {
    const trimmedName = reviewerName.trim();
    if (!trimmedName) {
      setActionError('Please enter your reviewer name before submitting feedback.');
      return null;
    }
    return trimmedName;
  };

  const handleAddComment = async (event) => {
    event.preventDefault();
    if (activeAction) return;
    setActionError(null);
    setActionSuccess(null);

    const author = validateReviewer();
    if (!author) return;

    const trimmedComment = commentBody.trim();
    if (trimmedComment.length < 2) {
      setActionError('Please enter a comment of at least 2 characters.');
      return;
    }

    setActiveAction('comment');
    try {
      const updated = await addBriefComment(briefId, shareToken, {
        authorName: author,
        authorRole: reviewerRole,
        body: trimmedComment,
      });
      setBrief(updated);
      onBriefUpdated?.(updated);
      setCommentBody('');
      setActionSuccess('Comment posted to the review thread.');
    } catch (error) {
      setActionError(error?.message || 'Unable to post comment.');
    } finally {
      setActiveAction(null);
    }
  };

  const handleRequestChanges = async (event) => {
    event.preventDefault();
    if (activeAction) return;
    setActionError(null);
    setActionSuccess(null);

    const author = validateReviewer();
    if (!author) return;

    const trimmedReason = changeReason.trim();
    if (trimmedReason.length < 2) {
      setActionError('Please describe the requested changes before submitting.');
      return;
    }

    setActiveAction('request-changes');
    try {
      const updated = await requestBriefChanges(briefId, shareToken, {
        authorName: author,
        authorRole: reviewerRole,
        reason: trimmedReason,
      });
      setBrief(updated);
      onBriefUpdated?.(updated);
      setChangeReason('');
      setActionSuccess('Changes requested. Review status updated.');
    } catch (error) {
      setActionError(error?.message || 'Unable to submit change request.');
    } finally {
      setActiveAction(null);
    }
  };

  const handleApprove = async () => {
    if (activeAction) return;
    setActionError(null);
    setActionSuccess(null);

    const author = validateReviewer();
    if (!author) return;

    setActiveAction('approve');
    try {
      const updated = await approveSharedBrief(briefId, shareToken, {
        authorName: author,
        authorRole: reviewerRole,
        note: approvalNote.trim() || undefined,
      });
      setBrief(updated);
      onBriefUpdated?.(updated);
      setApprovalNote('');
      setActionSuccess(`Brief approved by ${author}.`);
    } catch (error) {
      setActionError(error?.message || 'Unable to approve this brief.');
    } finally {
      setActiveAction(null);
    }
  };

  if (isLoading && !brief) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <Card className="flex items-center gap-3 p-6">
          <Loader2
            className="h-5 w-5 animate-spin text-brand-600"
            aria-hidden="true"
          />
          <div role="status" aria-live="polite">
            <p className="text-sm font-semibold text-slate-900">
              Loading shared project brief...
            </p>
            <p className="text-xs text-slate-600">
              Validating share link and loading comments and revision history.
            </p>
          </div>
        </Card>
      </section>
    );
  }

  if (loadError && !brief) {
    return (
      <section className="mx-auto max-w-4xl space-y-4 px-4 py-12 sm:px-6 lg:px-8">
        <Card className="space-y-4 border-missing-200 bg-missing-50/40 p-6">
          <div role="alert" className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-missing-700"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h1 className="text-lg font-bold text-slate-900">
                Unable to Open Shared Brief
              </h1>
              <p className="text-sm text-slate-700">{loadError}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={handleRetryLoad}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </Button>
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={onBackHome}
            >
              Back to Home
            </Button>
          </div>
        </Card>
      </section>
    );
  }

  if (!brief) {
    return null;
  }

  const industryOption = getIndustryOption(brief.industry);
  const statusTone = REVIEW_STATUS_TONES[brief.reviewStatus] || 'neutral';
  const shareUrl = buildShareUrl(brief.id, shareToken);
  const questionGroups = groupClientQuestions(brief.clientQuestions || []);
  const comments = brief.comments || [];
  const revisions = brief.revisions || [];

  return (
    <section className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      {/* Top navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onBackHome}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Home
          </Button>
          <Button variant="secondary" size="sm" onClick={onOpenAnalyzer}>
            New Analysis
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">Industry: {industryOption.label}</Badge>
          <Badge tone={statusTone}>{brief.reviewStatus}</Badge>
          <Badge tone="brand">Revision #{brief.currentRevisionNumber}</Badge>
          <CopyButton
            text={shareUrl}
            label="Copy Share Link"
            copiedLabel="Share Link Copied"
            variant="secondary"
            size="sm"
          />
        </div>
      </div>

      {/* Approval confirmation or access disclaimer */}
      {brief.reviewStatus === 'Approved' && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-confirmed-200 bg-confirmed-50 px-4 py-3.5 text-slate-900"
        >
          <CheckCircle2
            className="mt-0.5 h-5 w-5 shrink-0 text-confirmed-700"
            aria-hidden="true"
          />
          <div className="space-y-0.5 text-xs sm:text-sm">
            <p className="font-semibold text-slate-900">
              Final Brief Approved
            </p>
            <p className="text-slate-700">
              Approved by <span className="font-semibold">{brief.approvedBy}</span>
              {brief.approvedAt ? ` on ${formatTimestamp(brief.approvedAt)}` : ''}.
            </p>
          </div>
        </div>
      )}

      <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
        <ShieldAlert
          className="mt-0.5 h-4 w-4 shrink-0 text-slate-400"
          aria-hidden="true"
        />
        <span>
          Share-link access: anyone with this unique link and token can view, comment,
          request changes, or approve this brief (no user account login required).
        </span>
      </div>

      {/* Brief overview & content */}
      <Card className="space-y-6 p-5 sm:p-8">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-600">
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              Shared Project Brief
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {brief.title}
            </h1>
            <p className="text-xs text-slate-500">
              Owner: <span className="font-medium text-slate-700">{brief.ownerName}</span> ·
              Updated {formatTimestamp(brief.updatedAt)}
            </p>
          </div>

          <Badge tone={statusTone}>{brief.reviewStatus}</Badge>
        </div>

        <div className="space-y-5">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Project Overview
            </h2>
            <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
              {brief.summary || 'No project overview provided.'}
            </p>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="rounded-xl border border-confirmed-200/80 bg-confirmed-50/30 p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-confirmed-700">
                Confirmed Requirements
              </h3>
              <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-700 sm:text-sm">
                {brief.confirmedText || 'None listed.'}
              </p>
            </div>

            <div className="rounded-xl border border-unclear-200/80 bg-unclear-50/30 p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-unclear-700">
                Unclear Requirements
              </h3>
              <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-700 sm:text-sm">
                {brief.unclearText || 'None flagged.'}
              </p>
            </div>

            <div className="rounded-xl border border-missing-200/80 bg-missing-50/30 p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-missing-700">
                Missing Decisions
              </h3>
              <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-700 sm:text-sm">
                {brief.missingText || 'None identified.'}
              </p>
            </div>
          </div>

          {brief.deliverables?.length > 0 && (
            <div className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Deliverables ({brief.deliverables.length})
              </h2>
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {brief.deliverables.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5"
                  >
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-slate-900">
                        {item.title}
                      </p>
                      {item.description && (
                        <p className="text-xs text-slate-600">{item.description}</p>
                      )}
                    </div>
                    <Badge tone={item.completed ? 'confirmed' : 'unclear'}>
                      {item.completed ? 'Completed' : 'Pending'}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {questionGroups.length > 0 && (
            <div className="space-y-2.5">
              <h2 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <MessageSquareMore className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                Client Clarification Questions
              </h2>
              <div className="grid gap-3 md:grid-cols-2">
                {questionGroups.map(({ group, items }) => (
                  <div
                    key={group}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      {group}
                    </p>
                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700 sm:text-sm">
                      {items.map((q) => (
                        <li key={q.id}>• {q.question}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {brief.originalRequest && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Quote className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                Preserved Original Client Request
              </div>
              <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-800 sm:text-sm">
                {brief.originalRequest}
              </p>
            </div>
          )}
        </div>
      </Card>

      {brief.conflicts?.length > 0 && (
        <ConflictDetection
          items={brief.conflicts}
          originalRequest={brief.originalRequest}
        />
      )}

      {/* Review actions: Reviewer identity, Approve, Request Changes */}
      <Card className="space-y-5 p-5 sm:p-8">
        <div className="space-y-1 border-b border-slate-100 pb-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Review Decision &amp; Feedback
          </h2>
          <p className="text-xs text-slate-600 sm:text-sm">
            Enter your name to post comments, request changes, or approve the final brief.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="reviewer-name-input"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Reviewer Name
            </label>
            <input
              id="reviewer-name-input"
              type="text"
              value={reviewerName}
              onChange={(event) => setReviewerName(event.target.value)}
              disabled={Boolean(activeAction)}
              placeholder="e.g., Arjun Mehta"
              className="w-full rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </div>

          <div>
            <label
              htmlFor="reviewer-role-select"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Role
            </label>
            <select
              id="reviewer-role-select"
              value={reviewerRole}
              onChange={(event) => setReviewerRole(event.target.value)}
              disabled={Boolean(activeAction)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
            >
              <option value="Reviewer">Reviewer</option>
              <option value="Client">Client</option>
              <option value="Tech Lead">Tech Lead</option>
              <option value="Project Lead">Project Lead</option>
            </select>
          </div>
        </div>

        {actionError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-missing-200 bg-missing-50/70 px-3.5 py-2.5 text-xs text-slate-800 sm:text-sm"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-missing-700"
              aria-hidden="true"
            />
            <span>{actionError}</span>
          </div>
        )}

        {actionSuccess && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-confirmed-200 bg-confirmed-50/70 px-3.5 py-2.5 text-xs font-medium text-confirmed-700 sm:text-sm"
          >
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-confirmed-700"
              aria-hidden="true"
            />
            <span>{actionSuccess}</span>
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-2">
          {/* Request Changes */}
          <form
            onSubmit={handleRequestChanges}
            className="flex flex-col justify-between gap-3 rounded-xl border border-unclear-200/80 bg-unclear-50/30 p-4"
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <AlertTriangle
                  className="h-4 w-4 text-unclear-700"
                  aria-hidden="true"
                />
                Request Changes
              </div>
              <label htmlFor="change-request-input" className="sr-only">
                Requested Changes
              </label>
              <textarea
                id="change-request-input"
                rows={3}
                value={changeReason}
                onChange={(event) => setChangeReason(event.target.value)}
                disabled={Boolean(activeAction)}
                placeholder="Describe what needs to be updated before approval..."
                className="w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </div>

            <Button
              type="submit"
              variant="secondary"
              size="md"
              disabled={Boolean(activeAction)}
              className="w-full sm:w-auto"
            >
              {activeAction === 'request-changes'
                ? 'Submitting Changes...'
                : 'Request Changes'}
            </Button>
          </form>

          {/* Approve Brief */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-confirmed-200/80 bg-confirmed-50/30 p-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <CheckCircle2
                  className="h-4 w-4 text-confirmed-700"
                  aria-hidden="true"
                />
                Approve Final Brief
              </div>
              <label htmlFor="approval-note-input" className="sr-only">
                Optional Approval Note
              </label>
              <textarea
                id="approval-note-input"
                rows={3}
                value={approvalNote}
                onChange={(event) => setApprovalNote(event.target.value)}
                disabled={Boolean(activeAction)}
                placeholder="Optional sign-off note (e.g., Scope & milestones confirmed for sprint 1)..."
                className="w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </div>

            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={handleApprove}
              disabled={Boolean(activeAction)}
              className="w-full sm:w-auto"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {activeAction === 'approve' ? 'Approving...' : 'Approve Brief'}
            </Button>
          </div>
        </div>
      </Card>

      {/* Comments & Revision History */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Comments */}
        <Card className="space-y-5 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-brand-600" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-slate-900">
                Review Comments
              </h2>
            </div>
            <Badge tone="neutral">{comments.length}</Badge>
          </div>

          <form onSubmit={handleAddComment} className="space-y-3">
            <label htmlFor="new-comment-input" className="sr-only">
              Add Review Comment
            </label>
            <textarea
              id="new-comment-input"
              rows={3}
              value={commentBody}
              onChange={(event) => setCommentBody(event.target.value)}
              disabled={Boolean(activeAction)}
              placeholder="Add a comment or clarification note..."
              className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={Boolean(activeAction)}
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              {activeAction === 'comment' ? 'Posting...' : 'Add Comment'}
            </Button>
          </form>

          {comments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-5 text-center text-xs text-slate-500">
              No comments yet. Add feedback above to start the review thread.
            </div>
          ) : (
            <ul className="space-y-3">
              {comments.map((comment) => {
                const typeCfg =
                  COMMENT_TYPE_BADGES[comment.commentType] ||
                  COMMENT_TYPE_BADGES.comment;

                return (
                  <li
                    key={comment.id}
                    className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-slate-900">
                          {comment.authorName}
                        </span>
                        <Badge tone="neutral">{comment.authorRole}</Badge>
                        <Badge tone={typeCfg.tone}>{typeCfg.label}</Badge>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {formatTimestamp(comment.createdAt)}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                      {comment.body}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {/* Revision History */}
        <Card className="space-y-5 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <History className="h-5 w-5 text-brand-600" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-slate-900">
                Revision History
              </h2>
            </div>
            <Badge tone="brand">
              {revisions.length} {revisions.length === 1 ? 'revision' : 'revisions'}
            </Badge>
          </div>

          {revisions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-5 text-center text-xs text-slate-500">
              No revision history recorded yet.
            </div>
          ) : (
            <ul className="space-y-3">
              {revisions.map((rev) => {
                const isExpanded = expandedRevision === rev.id;
                const revStatusTone =
                  REVIEW_STATUS_TONES[rev.reviewStatus] || 'neutral';

                return (
                  <li
                    key={rev.id}
                    className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-slate-900">
                            Revision #{rev.revisionNumber}
                          </span>
                          <Badge tone={revStatusTone}>{rev.reviewStatus}</Badge>
                        </div>
                        <p className="text-xs text-slate-600">
                          {rev.changeSummary} · by{' '}
                          <span className="font-medium text-slate-800">
                            {rev.authorName}
                          </span>
                        </p>
                      </div>

                      <span className="text-[11px] text-slate-500">
                        {formatTimestamp(rev.createdAt)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedRevision(isExpanded ? null : rev.id)
                      }
                      className="text-xs font-medium text-brand-600 hover:text-brand-700 cursor-pointer"
                    >
                      {isExpanded ? 'Hide snapshot' : 'View snapshot'}
                    </button>

                    {isExpanded && (
                      <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-700">
                        <p className="font-semibold text-slate-900">
                          {rev.title}
                        </p>
                        <p className="whitespace-pre-wrap leading-relaxed">
                          {rev.summary}
                        </p>
                        {rev.confirmedText && (
                          <div>
                            <p className="font-semibold text-confirmed-700">
                              Confirmed
                            </p>
                            <p className="whitespace-pre-wrap">
                              {rev.confirmedText}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </section>
  );
}
