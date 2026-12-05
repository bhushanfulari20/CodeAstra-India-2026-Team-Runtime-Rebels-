import { ClipboardPaste, FileCheck2, ScanSearch } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';

const STEPS = [
  {
    number: '01',
    title: 'Submit Your Request',
    description: "Paste the client's original project description.",
    icon: ClipboardPaste,
  },
  {
    number: '02',
    title: 'Analyze Requirements',
    description: 'Identify confirmed, unclear and missing information.',
    icon: ScanSearch,
  },
  {
    number: '03',
    title: 'Generate Your Brief',
    description: 'Get an organized project brief and actionable checklist.',
    icon: FileCheck2,
  },
];

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="scroll-mt-20 bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Badge tone="brand">Simple 3-Step Workflow</Badge>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            How BriefReady Works
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            Go from an ambiguous client email or chat message to a team-ready project
            brief in three focused steps.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <Card
                key={step.number}
                className="relative flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-100 hover:shadow-md"
              >
                <div>
                  <div className="mb-5 flex items-center justify-between">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-400">
                      STEP {step.number}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {step.description}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
