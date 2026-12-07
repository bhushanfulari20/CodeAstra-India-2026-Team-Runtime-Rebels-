import { AlertCircle, CheckCircle2, HelpCircle } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';

export function AnalysisSummary({
  confirmedCount,
  unclearCount,
  missingCount,
}) {
  const cards = [
    {
      id: 'confirmed-section',
      label: 'Confirmed Requirements',
      count: confirmedCount,
      tone: 'confirmed',
      badgeText: 'Confirmed',
      description: 'Explicitly stated in the original client request.',
      icon: CheckCircle2,
      iconClass: 'text-confirmed-700',
      borderClass: 'border-confirmed-200/80 hover:border-confirmed-200',
    },
    {
      id: 'unclear-section',
      label: 'Unclear Requirements',
      count: unclearCount,
      tone: 'unclear',
      badgeText: 'Needs Definition',
      description: 'Subjective or ambiguous statements requiring clarity.',
      icon: AlertCircle,
      iconClass: 'text-unclear-700',
      borderClass: 'border-unclear-200/80 hover:border-unclear-200',
    },
    {
      id: 'missing-section',
      label: 'Missing Decisions',
      count: missingCount,
      tone: 'missing',
      badgeText: 'Missing Info',
      description: 'Essential scope or technical choices not yet mentioned.',
      icon: HelpCircle,
      iconClass: 'text-missing-700',
      borderClass: 'border-missing-200/80 hover:border-missing-200',
    },
  ];

  const handleJump = (sectionId) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <button
            key={card.id}
            type="button"
            onClick={() => handleJump(card.id)}
            className="text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 rounded-xl cursor-pointer"
          >
            <Card
              className={`h-full transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md ${card.borderClass}`}
            >
              <div className="flex items-center justify-between gap-2">
                <Badge tone={card.tone}>{card.badgeText}</Badge>
                <Icon className={`h-5 w-5 ${card.iconClass}`} aria-hidden="true" />
              </div>
              <p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
                {card.count}
              </p>
              <h2 className="mt-1 text-sm font-semibold text-slate-900">
                {card.label}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {card.description}
              </p>
            </Card>
          </button>
        );
      })}
    </div>
  );
}
