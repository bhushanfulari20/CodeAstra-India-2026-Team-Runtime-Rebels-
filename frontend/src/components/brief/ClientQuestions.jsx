import { MessageSquareMore } from 'lucide-react';
import {
  formatClientQuestionsText,
  groupClientQuestions,
} from '../../utils/briefFormatter';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { CopyButton } from '../ui/CopyButton';

export function ClientQuestions({ questions = [] }) {
  const grouped = groupClientQuestions(questions);

  return (
    <section id="questions-section" className="scroll-mt-24 space-y-4">
      <Card className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <MessageSquareMore
                className="h-5 w-5 text-brand-600"
                aria-hidden="true"
              />
              <h2 className="text-lg font-semibold text-slate-900">
                Questions for the Client
              </h2>
            </div>
            <p className="text-xs text-slate-600 sm:text-sm">
              Clarification questions grouped by topic, ready to send before kickoff.
            </p>
          </div>

          <CopyButton
            text={formatClientQuestionsText(questions)}
            label="Copy All Questions"
            ariaLabel="Copy all client questions"
          />
        </div>

        {grouped.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-slate-600">
            No client clarification questions were generated for this request.
          </div>
        ) : (
          <div className="space-y-6">
            {grouped.map(({ group, items }) => (
              <div key={group} className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {group}
                  </h3>
                  <Badge tone="brand">
                    {items.length} {items.length === 1 ? 'question' : 'questions'}
                  </Badge>
                </div>

                <ul className="space-y-2.5">
                  {items.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <p className="text-sm leading-relaxed text-slate-800">
                        {item.question}
                      </p>
                      <div className="shrink-0">
                        <CopyButton
                          text={item.question}
                          label="Copy"
                          variant="ghost"
                          size="sm"
                          ariaLabel={`Copy question: ${item.question}`}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Card>
    </section>
  );
}
