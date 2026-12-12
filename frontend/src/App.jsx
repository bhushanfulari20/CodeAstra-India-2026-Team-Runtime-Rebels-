import { useEffect, useRef, useState } from 'react';
import { AnalyzerPage } from './components/analyzer/AnalyzerPage';
import { BriefEditor } from './components/brief/BriefEditor';
import { SharedBriefView } from './components/brief/SharedBriefView';
import { FeaturesSection } from './components/landing/FeaturesSection';
import { HeroSection } from './components/landing/HeroSection';
import { HowItWorksSection } from './components/landing/HowItWorksSection';
import { Footer } from './components/layout/Footer';
import { Navbar } from './components/layout/Navbar';
import { ResultsDashboard } from './components/results/ResultsDashboard';
import {
  buildShareUrl,
  DEFAULT_INDUSTRY,
  isSupportedIndustry,
} from './services/briefApi';
import { createInitialEditedBrief } from './utils/briefFormatter';

function getInitialShareParams() {
  if (typeof window === 'undefined' || !window.location?.search) {
    return null;
  }
  const params = new URLSearchParams(window.location.search);
  const briefId = params.get('briefId')?.trim();
  const token = params.get('token')?.trim();
  if (briefId && token) {
    return { briefId, token };
  }
  return null;
}

function updateBrowserUrl(nextUrl) {
  if (typeof window === 'undefined' || !window.history?.replaceState) {
    return;
  }
  try {
    window.history.replaceState(null, '', nextUrl);
  } catch {
    // Ignore history errors in restricted environments.
  }
}

export function App() {
  const [sharedLinkParams, setSharedLinkParams] = useState(() =>
    getInitialShareParams(),
  );
  const [activeView, setActiveView] = useState(() =>
    getInitialShareParams() ? 'shared-brief' : 'landing',
  );
  const [selectedIndustry, setSelectedIndustry] = useState(DEFAULT_INDUSTRY);
  const [originalRequest, setOriginalRequest] = useState('');
  const [analysisResult, setAnalysisResult] = useState(null);
  const [editedBrief, setEditedBrief] = useState(null);
  const [deliverables, setDeliverables] = useState([]);
  const [sharedSession, setSharedSession] = useState(null);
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

  const clearShareUrl = () => {
    if (sharedLinkParams) {
      setSharedLinkParams(null);
      updateBrowserUrl('/');
    }
  };

  const handleOpenAnalyzer = () => {
    pendingSectionRef.current = null;
    clearShareUrl();
    setActiveView('analyzer');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenResults = () => {
    pendingSectionRef.current = null;
    clearShareUrl();
    setActiveView('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenBriefEditor = () => {
    pendingSectionRef.current = null;
    clearShareUrl();
    setActiveView('brief-editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBriefShared = (createResponse) => {
    const shareUrl = buildShareUrl(
      createResponse.brief.id,
      createResponse.shareToken,
    );
    setSharedSession({
      brief: createResponse.brief,
      shareToken: createResponse.shareToken,
      shareUrl,
    });
  };

  const handleSharedBriefUpdated = (updatedBrief) => {
    setSharedSession((prev) =>
      prev && prev.brief?.id === updatedBrief?.id
        ? { ...prev, brief: updatedBrief }
        : prev,
    );
  };

  const handleOpenSharedView = (briefId, token) => {
    pendingSectionRef.current = null;
    setSharedLinkParams({ briefId, token });
    updateBrowserUrl(
      `/?briefId=${encodeURIComponent(briefId)}&token=${encodeURIComponent(token)}`,
    );
    setActiveView('shared-brief');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAnalysisSuccess = (result, rawOriginalRequest) => {
    setAnalysisResult(result);
    setSharedSession(null);
    if (isSupportedIndustry(result?.industry)) {
      setSelectedIndustry(result.industry);
    }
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
    clearShareUrl();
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
            industry={selectedIndustry}
            onIndustryChange={setSelectedIndustry}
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
            sharedSession={sharedSession}
            onBriefShared={handleBriefShared}
            onRevisionSaved={handleSharedBriefUpdated}
            onOpenSharedView={handleOpenSharedView}
            onUpdateBriefField={handleUpdateBriefField}
            onResetBrief={handleResetBrief}
            onToggleDeliverable={handleToggleDeliverable}
            onBackToResults={handleOpenResults}
            onBackToAnalyzer={handleOpenAnalyzer}
          />
        )}

        {activeView === 'shared-brief' && sharedLinkParams && (
          <SharedBriefView
            briefId={sharedLinkParams.briefId}
            shareToken={sharedLinkParams.token}
            initialBrief={
              sharedSession?.brief?.id === sharedLinkParams.briefId
                ? sharedSession.brief
                : null
            }
            onBriefUpdated={handleSharedBriefUpdated}
            onBackHome={() => handleNavigateSection('home')}
            onOpenAnalyzer={handleOpenAnalyzer}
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
