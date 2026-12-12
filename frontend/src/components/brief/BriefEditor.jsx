import {
  AlertTriangle,
  ArrowLeft,
  FileText,
  Quote,
  RotateCcw,
} from 'lucide-react';
import { getIndustryOption } from '../../services/briefApi';
import {
  createInitialEditedBrief,
  formatCompleteBriefText,
} from '../../utils/briefFormatter';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { CopyButton } from '../ui/CopyButton';
import { BriefSection } from './BriefSection';
import { ClientQuestions } from './ClientQuestions';
import { DeliverablesChecklist } from './DeliverablesChecklist';
import { ShareBriefPanel } from './ShareBriefPanel';

const SECTION_LINKS = [
  { id: 'share-review-section', label: 'Share & Review' },
  { id: 'brief-content-section', label: 'Project Brief' },
  { id: 'deliverables-section', label: 'Deliverables' },
  { id: 'questions-section', label: 'Client Questions' },
  { id: 'original-request-section', label: 'Original Request' },
];

export function BriefEditor({
  analysisResult,
  originalRequest,
  editedBrief,
  deliverables,
  sharedSession,
  onBriefShared,
  onRevisionSaved,
  onOpenSharedView,
  onUpdateBriefField,
  onResetBrief,
  onToggleDeliverable,
  onBackToResults,
  onBackToAnalyzer,
}) {
  if (!analysisResult || !editedBrief) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <Card className="space-y-4 text-center">
          <h1 className="text-xl font-bold text-slate-900">
            No Project Brief Loaded
          </h1>
          <p className="text-sm text-slate-600">
            Analyze a client project request first to generate an editable project brief.
          </p>
          <div>
            <Button variant="primary" size="md" onClick={onBackToAnalyzer}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Go to Analyzer
            </Button>
          </div>
        </Card>
      </section>
    );
  }

  const isSample = Boolean(analysisResult.isSampleData);
  const industryOption = getIndustryOption(analysisResult.industry);
  const baselineBrief = createInitialEditedBrief(analysisResult);
  const effectiveOriginalRequest =
    originalRequest || analysisResult.originalRequest || '';

  const isAnyModified =
    editedBrief.title !== baselineBrief.title ||
    editedBrief.summary !== baselineBrief.summary ||
    editedBrief.confirmedText !== baselineBrief.confirmedText ||
    editedBrief.unclearText !== baselineBrief.unclearText ||
    editedBrief.missingText !== baselineBrief.missingText;

  const completeBriefText = formatCompleteBriefText({
    editedBrief,
    originalRequest: effectiveOriginalRequest,
    deliverables,
    clientQuestions: analysisResult.clientQuestions || [],
  });

  const handleJump = (sectionId) => {
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      {/* Top navigation & export bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onBackToResults}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Analysis Results
          </Button>
          <Button variant="secondary" size="sm" onClick={onBackToAnalyzer}>
            New Request
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isAnyModified && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onResetBrief}
              title="Restore all brief sections to the original analysis output"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset All Edits
            </Button>
          )}
          <CopyButton
            text={completeBriefText}
            label="Copy Complete Brief"
            copiedLabel="Complete Brief Copied"
            variant="primary"
            size="md"
          />
        </div>
      </div>

      {/* Explicit demonstration banner */}
      {isSample && (
        <div
          role="note"
          className="flex items-start gap-3 rounded-xl border border-unclear-200 bg-unclear-50 px-4 py-3.5 text-slate-900"
        >
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-unclear-700"
            aria-hidden="true"
          />
          <div className="space-y-0.5 text-xs sm:text-sm">
            <p className="font-semibold text-slate-900">
              Demonstration Mode — Not Live AI Analysis
            </p>
            <p className="text-slate-700">
              {analysisResult.sampleNotice ||
                'Editing sample demonstration brief data for frontend testing.'}
            </p>
          </div>
        </div>
      )}

      {/* Header + quick section navigation */}
      <Card className="space-y-5 p-5 sm:p-8">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-600">
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              Project Brief Editor
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Review, Edit &amp; Share Your Project Brief
            </h1>
            <p className="max-w-2xl text-sm text-slate-600">
              Refine any section below without altering the preserved original client
              request or analysis findings, track deliverables, and copy questions for
              your client.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral">Industry: {industryOption.label}</Badge>
            <Badge tone={isSample ? 'unclear' : 'brand'}>
              {isSample ? 'Sample Data' : 'Editable Brief'}
            </Badge>
          </div>
        </div>

        <nav
          aria-label="Brief Editor Sections"
          className="flex flex-wrap items-center gap-2"
        >
          {SECTION_LINKS.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => handleJump(link.id)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-brand-100 hover:bg-brand-50 hover:text-brand-700 cursor-pointer"
            >
              {link.label}
            </button>
          ))}
        </nav>
      </Card>

      {/* Collaborative Share & Review Panel */}
      <div id="share-review-section" className="scroll-mt-24">
        <ShareBriefPanel
          analysisResult={analysisResult}
          originalRequest={effectiveOriginalRequest}
          editedBrief={editedBrief}
          deliverables={deliverables}
          sharedSession={sharedSession}
          onBriefShared={onBriefShared}
          onRevisionSaved={onRevisionSaved}
          onOpenSharedView={onOpenSharedView}
        />
      </div>

      {/* Editable brief sections */}
      <div id="brief-content-section" className="scroll-mt-24 space-y-5">
        <BriefSection
          id="title"
          label="Project Title"
          description="Clear working title for this client engagement."
          value={editedBrief.title}
          onChange={(val) => onUpdateBriefField('title', val)}
          onReset={() => onUpdateBriefField('title', baselineBrief.title)}
          isModified={editedBrief.title !== baselineBrief.title}
          multiline={false}
          placeholder="Enter a project title..."
        />

        <BriefSection
          id="summary"
          label="Project Overview"
          description="High-level summary of the goal, scope boundaries, and readiness."
          value={editedBrief.summary}
          onChange={(val) => onUpdateBriefField('summary', val)}
          onReset={() => onUpdateBriefField('summary', baselineBrief.summary)}
          isModified={editedBrief.summary !== baselineBrief.summary}
          rows={4}
          placeholder="Summarize the project scope and objectives..."
        />

        <BriefSection
          id="confirmed"
          label="Confirmed Requirements"
          description="Requirements directly supported by the client's original request."
          badgeText="Confirmed"
          badgeTone="confirmed"
          value={editedBrief.confirmedText}
          onChange={(val) => onUpdateBriefField('confirmedText', val)}
          onReset={() =>
            onUpdateBriefField('confirmedText', baselineBrief.confirmedText)
          }
          isModified={editedBrief.confirmedText !== baselineBrief.confirmedText}
          rows={5}
        />

        <div className="grid gap-5 lg:grid-cols-2">
          <BriefSection
            id="unclear"
            label="Unclear Requirements"
            description="Ambiguous terms or subjective expectations needing definition."
            badgeText="Needs Clarity"
            badgeTone="unclear"
            value={editedBrief.unclearText}
            onChange={(val) => onUpdateBriefField('unclearText', val)}
            onReset={() =>
              onUpdateBriefField('unclearText', baselineBrief.unclearText)
            }
            isModified={editedBrief.unclearText !== baselineBrief.unclearText}
            rows={5}
          />

          <BriefSection
            id="missing"
            label="Missing Decisions"
            description="Critical product or technical choices absent from the request."
            badgeText="Missing Info"
            badgeTone="missing"
            value={editedBrief.missingText}
            onChange={(val) => onUpdateBriefField('missingText', val)}
            onReset={() =>
              onUpdateBriefField('missingText', baselineBrief.missingText)
            }
            isModified={editedBrief.missingText !== baselineBrief.missingText}
            rows={5}
          />
        </div>
      </div>

      {/* Interactive Deliverables Checklist */}
      <DeliverablesChecklist
        deliverables={deliverables}
        onToggleDeliverable={onToggleDeliverable}
      />

      {/* Grouped Client Questions */}
      <ClientQuestions questions={analysisResult.clientQuestions || []} />

      {/* Read-only Preserved Original Client Request */}
      <section id="original-request-section" className="scroll-mt-24">
        <Card className="space-y-3 border-slate-200 bg-slate-50/70">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Quote className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
              Preserved Original Client Request (Read-Only)
            </div>
            <CopyButton
              text={effectiveOriginalRequest}
              label="Copy Original"
              ariaLabel="Copy original client request"
            />
          </div>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
            {effectiveOriginalRequest || 'No original request text available.'}
          </p>
        </Card>
      </section>

      {/* Bottom actions */}
      <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Button variant="secondary" size="md" onClick={onBackToResults}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Analysis Results
        </Button>

        <CopyButton
          text={completeBriefText}
          label="Copy Complete Brief"
          copiedLabel="Complete Brief Copied"
          variant="primary"
          size="md"
        />
      </Card>
    </section>
  );
}
