import {
  CheckSquare,
  FileText,
  GitBranch,
  MessageSquareMore,
  Quote,
  Sparkles,
} from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';

const FEATURES = [
  {
    title: 'Smart Request Analyzer',
    description:
      'Paste raw client emails, chat threads, or discovery notes and validate them cleanly before generating insights.',
    icon: Sparkles,
  },
  {
    title: 'Requirement Classification',
    description:
      'Clearly separates Confirmed Requirements, Unclear Requirements, and Missing Decisions so nothing is assumed.',
    icon: GitBranch,
  },
  {
    title: 'Evidence Linking',
    description:
      'Attaches the exact original client wording to every requirement so your team can trace decisions back to the source.',
    icon: Quote,
  },
  {
    title: 'AI Brief Generator',
    description:
      'Produces an organized, editable project brief with summary, confirmed scope, clarifications, and risks.',
    icon: FileText,
  },
  {
    title: 'Deliverables Checklist',
    description:
      'Turns extracted scope into an interactive checklist where teammates can track and review deliverables.',
    icon: CheckSquare,
  },
  {
    title: 'Client Question Generator',
    description:
      'Creates grouped, ready-to-copy clarification questions to resolve ambiguities before estimation or kickoff.',
    icon: MessageSquareMore,
  },
];

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="scroll-mt-20 border-t border-slate-200/80 bg-slate-50 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Badge tone="neutral">Everything Before Kickoff</Badge>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Built to Eliminate Scope Guesswork
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            Give engineers, designers, and project leads a single source of truth from
            the very first client conversation.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card
                key={feature.title}
                className="transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
              >
                <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-brand-100 bg-brand-50 text-brand-600">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-semibold text-slate-900">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {feature.description}
                </p>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
