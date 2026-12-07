import { BrandLogo } from '../ui/BrandLogo';

export function Footer({ onNavigateSection, onOpenAnalyzer }) {
  const handleSection = (event, sectionId) => {
    event.preventDefault();
    onNavigateSection(sectionId);
  };

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-12 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="max-w-md space-y-3">
          <BrandLogo size="sm" />
          <p className="text-sm leading-relaxed text-slate-600">
            Built for IT and software development teams to turn vague client requests
            into structured project briefs, deliverables, and clear follow-up questions.
          </p>
        </div>

        <nav
          className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-medium text-slate-600"
          aria-label="Footer Navigation"
        >
          <a
            href="#home"
            onClick={(event) => handleSection(event, 'home')}
            className="transition-colors hover:text-slate-900"
          >
            Home
          </a>
          <a
            href="#how-it-works"
            onClick={(event) => handleSection(event, 'how-it-works')}
            className="transition-colors hover:text-slate-900"
          >
            How It Works
          </a>
          <a
            href="#features"
            onClick={(event) => handleSection(event, 'features')}
            className="transition-colors hover:text-slate-900"
          >
            Features
          </a>
          <button
            type="button"
            onClick={onOpenAnalyzer}
            className="text-brand-600 transition-colors hover:text-brand-700 cursor-pointer"
          >
            Create Brief
          </button>
        </nav>
      </div>

      <div className="border-t border-slate-100 bg-slate-50/70">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p>BriefReady — CodeAstra India 2026</p>
          <p>Structured clarity before sprint one.</p>
        </div>
      </div>
    </footer>
  );
}
