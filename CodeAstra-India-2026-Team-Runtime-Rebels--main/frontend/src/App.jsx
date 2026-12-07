import { useEffect, useRef, useState } from 'react';
import { AnalyzerPage } from './components/analyzer/AnalyzerPage';
import { BriefEditor } from './components/brief/BriefEditor';
import { FeaturesSection } from './components/landing/FeaturesSection';
import { HeroSection } from './components/landing/HeroSection';
import { HowItWorksSection } from './components/landing/HowItWorksSection';
import { Footer } from './components/layout/Footer';
import { Navbar } from './components/layout/Navbar';
import { ResultsDashboard } from './components/results/ResultsDashboard';
import { createInitialEditedBrief } from './utils/briefFormatter';

export function App() {
  const [activeView, setActiveView] = useState('landing');
  const [originalRequest, setOriginalRequest] = useState('');
  const [analysisResult, setAnalysisResult] = useState(null);
  const [editedBrief, setEditedBrief] = useState(null);
  const [deliverables, setDeliverables] = useState([]);
  const pendingSectionRef = useRef(null);

  useEffect(() => {
    if (activeView === 'landing' && pendingSectionRef.current) {
      const sectionId = pendingSectionRef.current;
      pendingSectionRef.current = null;

      if (sectionId === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const target = document.getElementById(sectionId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [activeView]);

  const handleOpenAnalyzer = () => {
    pendingSectionRef.current = null;
    setActiveView('analyzer');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenResults = () => {
    pendingSectionRef.current = null;
    setActiveView('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenBriefEditor = () => {
    pendingSectionRef.current = null;
    setActiveView('brief-editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAnalysisSuccess = (result, rawOriginalRequest) => {
    setAnalysisResult(result);
    setOriginalRequest(rawOriginalRequest);
    setEditedBrief(createInitialEditedBrief(result));
    setDeliverables(
      Array.isArray(result?.deliverables)
        ? structuredClone(result.deliverables)
        : [],
    );
    setActiveView('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateBriefField = (field, value) => {
    setEditedBrief((prev) => ({
      ...(prev || createInitialEditedBrief(analysisResult)),
      [field]: value,
    }));
  };

  const handleResetBrief = () => {
    if (analysisResult) {
      setEditedBrief(createInitialEditedBrief(analysisResult));
    }
  };

  const handleToggleDeliverable = (deliverableId) => {
    setDeliverables((prev) =>
      prev.map((item) =>
        item.id === deliverableId
          ? { ...item, completed: !item.completed }
          : item,
      ),
    );
  };

  const handleNavigateSection = (sectionId) => {
    if (activeView !== 'landing') {
      pendingSectionRef.current = sectionId;
      setActiveView('landing');
      return;
    }

    if (sectionId === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar
        activeView={activeView}
        onNavigateSection={handleNavigateSection}
        onOpenAnalyzer={handleOpenAnalyzer}
      />

      <main className="flex-1">
        {activeView === 'analyzer' && (
          <AnalyzerPage
            initialRequestText={originalRequest}
            onAnalysisSuccess={handleAnalysisSuccess}
            onBackHome={() => handleNavigateSection('home')}
          />
        )}

        {activeView === 'results' && (
          <ResultsDashboard
            analysisResult={analysisResult}
            originalRequest={originalRequest}
            onBackToAnalyzer={handleOpenAnalyzer}
            onContinueToEditor={handleOpenBriefEditor}
          />
        )}

        {activeView === 'brief-editor' && (
          <BriefEditor
            analysisResult={analysisResult}
            originalRequest={originalRequest}
            editedBrief={editedBrief}
            deliverables={deliverables}
            onUpdateBriefField={handleUpdateBriefField}
            onResetBrief={handleResetBrief}
            onToggleDeliverable={handleToggleDeliverable}
            onBackToResults={handleOpenResults}
            onBackToAnalyzer={handleOpenAnalyzer}
          />
        )}

        {activeView === 'landing' && (
          <>
            <HeroSection
              onOpenAnalyzer={handleOpenAnalyzer}
              onSeeHowItWorks={() => handleNavigateSection('how-it-works')}
            />
            <HowItWorksSection />
            <FeaturesSection />
          </>
        )}
      </main>

      <Footer
        onNavigateSection={handleNavigateSection}
        onOpenAnalyzer={handleOpenAnalyzer}
      />
    </div>
  );
}

export default App;
