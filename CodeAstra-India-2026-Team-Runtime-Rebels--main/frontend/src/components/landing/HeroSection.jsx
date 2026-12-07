import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  FileText,
  HelpCircle,
  ListChecks,
  Quote,
  Sparkles,
} from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

export function HeroSection({ onOpenAnalyzer, onSeeHowItWorks }) {
  return (
    <section
      id="home"
      className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-white via-slate-50/70 to-slate-50"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-24">
        <div className="space-y-6 lg:col-span-6">
          <Badge tone="brand">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Built for IT &amp; Software Teams
          </Badge>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl lg:leading-[1.12]">
            From Vague Requests to Clear Project Briefs.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Turn unclear client requirements into structured project briefs,
            actionable deliverables and the right questions to ask.
          </p>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
            <Button
              variant="primary"
              size="lg"
              onClick={onOpenAnalyzer}
              className="w-full sm:w-auto"
            >
              Create Your Project Brief
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>

            <Button
              variant="secondary"
              size="lg"
              onClick={onSeeHowItWorks}
              className="w-full sm:w-auto"
            >
              See How It Works
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-confirmed-700" aria-hidden="true" />
              Evidence-backed classification
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ListChecks className="h-4 w-4 text-brand-600" aria-hidden="true" />
              Editable brief &amp; checklist
            </span>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-lg shadow-slate-200/60 sm:p-5"
            aria-label="BriefReady workspace preview"
          >
            {/* Window header */}
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                <span className="ml-2 text-xs font-medium text-slate-500">
                  BriefReady Workspace Preview
                </span>
              </div>
              <Badge tone="brand">Sample Preview</Badge>
            </div>

            {/* Client request input snippet */}
            <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <Quote className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                Original Client Request
              </div>
              <p className="text-xs leading-relaxed text-slate-700 sm:text-sm">
                &ldquo;I need an e-commerce website where customers can buy products.
                It should look modern and be completed soon.&rdquo;
              </p>
            </div>

            {/* 3-way classification preview */}
            <div className="grid gap-3 sm:grid-cols-3">
              <Card padding="p-3" className="border-confirmed-200 bg-confirmed-50/50">
                <div className="mb-1.5 flex items-center justify-between">
                  <Badge tone="confirmed">Confirmed</Badge>
                  <CheckCircle2
                    className="h-3.5 w-3.5 text-confirmed-700"
                    aria-hidden="true"
                  />
                </div>
                <p className="text-xs font-semibold text-slate-900">
                  E-commerce storefront
                </p>
                <p className="mt-1 text-[11px] text-slate-600">
                  &ldquo;buy products&rdquo;
                </p>
              </Card>

              <Card padding="p-3" className="border-unclear-200 bg-unclear-50/50">
                <div className="mb-1.5 flex items-center justify-between">
                  <Badge tone="unclear">Unclear</Badge>
                  <AlertCircle
                    className="h-3.5 w-3.5 text-unclear-700"
                    aria-hidden="true"
                  />
                </div>
                <p className="text-xs font-semibold text-slate-900">
                  &ldquo;Modern&rdquo; &amp; &ldquo;soon&rdquo;
                </p>
                <p className="mt-1 text-[11px] text-slate-600">
                  Needs style &amp; date
                </p>
              </Card>

              <Card padding="p-3" className="border-missing-200 bg-missing-50/50">
                <div className="mb-1.5 flex items-center justify-between">
                  <Badge tone="missing">Missing</Badge>
                  <HelpCircle
                    className="h-3.5 w-3.5 text-missing-700"
                    aria-hidden="true"
                  />
                </div>
                <p className="text-xs font-semibold text-slate-900">
                  Payments &amp; SKUs
                </p>
                <p className="mt-1 text-[11px] text-slate-600">
                  Not yet specified
                </p>
              </Card>
            </div>

            {/* Bottom output strip */}
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
                <FileText className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900">
                    Structured Brief Ready
                  </p>
                  <p className="truncate text-[11px] text-slate-500">
                    Editable scope &amp; risks
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
                <ListChecks className="h-4 w-4 shrink-0 text-confirmed-700" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900">
                    5 Deliverables + 5 Questions
                  </p>
                  <p className="truncate text-[11px] text-slate-500">
                    Ready to copy for client call
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
