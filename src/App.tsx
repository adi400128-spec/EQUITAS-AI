import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  ShieldAlert, 
  FileUp, 
  Settings2, 
  PieChart as LucidePieChart, 
  Info, 
  ChevronRight,
  ChevronLeft,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Menu,
  X,
  History,
  Lightbulb,
  ArrowRight,
  Sun,
  Moon,
  Users,
  Search,
  BookOpen,
  User,
  LayoutDashboard
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Papa from 'papaparse';
import { 
  BarChart, 
  Bar as ReBar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell, 
  PieChart as RePieChart, 
  Pie,
  Legend,
  LabelList
} from 'recharts';
import { cn } from './lib/utils';
import { AuditData, AuditStep, AuditConfig, AuditResults, View, AuditCategory } from './types';
import { generateFairnessInsights } from './services/geminiService';

export default function App() {
  const [step, setStep] = useState<AuditStep>('upload');
  const [activeView, setActiveView] = useState<View>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [auditHistory, setAuditHistory] = useState<AuditData[]>([]);
  const [currentAudit, setCurrentAudit] = useState<Partial<AuditData>>({
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
  });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [simulationRates, setSimulationRates] = useState<{ privileged: number, unprivileged: number }>({ privileged: 0.8, unprivileged: 0.6 });

  const calculateSimulatedMetrics = () => {
    const di = simulationRates.unprivileged / (simulationRates.privileged || 0.01);
    const spd = simulationRates.unprivileged - simulationRates.privileged;
    return { di, spd };
  };

  const simulated = calculateSimulatedMetrics();

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      Papa.parse(file, {
        header: true,
        dynamicTyping: true,
        complete: (results) => {
          setCurrentAudit(prev => ({ 
            ...prev, 
            data: results.data,
            name: file.name.replace('.csv', '').replace('.json', '')
          }));
          setStep('config');
        },
      });
    }
  };

  const runAnalysis = async (config: AuditConfig) => {
    setIsAnalyzing(true);
    try {
      const response = await fetch('/api/analyze-bias', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: currentAudit.data, ...config }),
      });
      const resultData = await response.json();
      
      const insights = await generateFairnessInsights(resultData.results, resultData.dataSummary);
      
      const verdict = resultData.results.disparateImpact < 0.8 ? 'biased' : resultData.results.disparateImpact > 1.2 ? 'warning' : 'unbiased';
      
      const updatedResults = { 
        ...resultData.results, 
        biasVerdict: verdict,
        detectedSensitive: resultData.detectedSensitive, 
        dataSummary: resultData.dataSummary 
      };

      const completedAudit: AuditData = {
        ...currentAudit as AuditData,
        config,
        results: updatedResults,
        insights
      };

      setCurrentAudit(completedAudit);
      setAuditHistory(prev => [completedAudit, ...prev]);
      setStep('analysis');
    } catch (error) {
      console.error('Analysis failed:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className={cn(
      "flex h-screen font-sans transition-colors duration-300",
      isDarkMode ? "bg-stone-950 text-stone-100" : "bg-[#F5F5F0] text-stone-900"
    )}>
      {/* Sidebar */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.aside
            initial={{ x: -300 }}
            animate={{ x: 0 }}
            exit={{ x: -300 }}
            className={cn(
              "w-72 border-r flex flex-col z-20 transition-colors",
              isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"
            )}
          >
            <div className="p-8 border-b border-stone-100/10">
              <div className="flex items-center gap-3">
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center transition-colors",
                  isDarkMode ? "bg-stone-100 text-stone-900" : "bg-stone-900 text-white"
                )}>
                  <ShieldAlert size={24} />
                </div>
                <h1 className="font-bold text-xl tracking-tight">Equitas AI</h1>
              </div>
            </div>

            <nav className="flex-1 px-4 py-8 space-y-2">
              <NavItem 
                icon={<LayoutDashboard size={20} />} 
                label="Dashboard" 
                active={activeView === 'dashboard'} 
                onClick={() => setActiveView('dashboard')}
                isDarkMode={isDarkMode} 
              />
              <NavItem 
                icon={<History size={20} />} 
                label="Past Audits" 
                active={activeView === 'history'} 
                onClick={() => setActiveView('history')}
                isDarkMode={isDarkMode}
              />
              <NavItem 
                icon={<BookOpen size={20} />} 
                label="Guidance" 
                active={activeView === 'guidance'} 
                onClick={() => setActiveView('guidance')}
                isDarkMode={isDarkMode}
              />
              <NavItem 
                icon={<Settings2 size={20} />} 
                label="Settings" 
                active={activeView === 'settings'} 
                onClick={() => setActiveView('settings')}
                isDarkMode={isDarkMode}
              />
            </nav>

            <div className="p-8 border-t border-stone-100/10">
              <div className={cn(
                "rounded-2xl p-4 flex items-center justify-between",
                isDarkMode ? "bg-stone-800" : "bg-stone-50"
              )}>
                <div className="flex items-center gap-3">
                  {isDarkMode ? <Moon size={18} /> : <Sun size={18} />}
                  <span className="text-sm font-medium">Dark Mode</span>
                </div>
                <button 
                  onClick={() => setIsDarkMode(!isDarkMode)}
                  className={cn(
                    "w-10 h-5 rounded-full relative transition-colors",
                    isDarkMode ? "bg-green-600" : "bg-stone-300"
                  )}
                >
                  <div className={cn(
                    "absolute top-1 w-3 h-3 bg-white rounded-full transition-all",
                    isDarkMode ? "right-1" : "left-1"
                  )} />
                </button>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      <main className="flex-1 flex flex-col overflow-hidden relative">
        <header className={cn(
          "h-20 border-b flex items-center justify-between px-8 z-10 transition-colors",
          isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-100"
        )}>
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className={cn(
              "p-2 rounded-lg transition-colors",
              isDarkMode ? "hover:bg-stone-800" : "hover:bg-stone-100"
            )}
          >
            {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-semibold">Auditor Pro</p>
              <p className="text-xs text-stone-400">Enterprise Edition</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-stone-200 border-2 border-white shadow-sm flex items-center justify-center">
              <User size={20} className="text-stone-500" />
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-5xl mx-auto">
            {activeView === 'dashboard' && (
              <>
                <div className="flex items-center gap-2 mb-8 overflow-x-auto no-scrollbar py-2">
                  <StepIndicator step="upload" current={step} onStepClick={setStep} icon={<FileUp size={16} />} title="Upload" isDarkMode={isDarkMode} />
                  <ArrowRight size={14} className="text-stone-300 flex-shrink-0" />
                  <StepIndicator step="config" current={step} onStepClick={(s) => currentAudit.data && setStep(s)} icon={<Settings2 size={16} />} title="Source" isDarkMode={isDarkMode} />
                  <ArrowRight size={14} className="text-stone-300 flex-shrink-0" />
                  <StepIndicator step="analysis" current={step} onStepClick={(s) => currentAudit.results && setStep(s)} icon={<BarChart3 size={16} />} title="Audit" isDarkMode={isDarkMode} />
                  <ArrowRight size={14} className="text-stone-300 flex-shrink-0" />
                  <StepIndicator step="individual" current={step} onStepClick={(s) => currentAudit.results && setStep(s)} icon={<Search size={16} />} title="Inspect" isDarkMode={isDarkMode} />
                  <ArrowRight size={14} className="text-stone-300 flex-shrink-0" />
                  <StepIndicator step="mitigation" current={step} onStepClick={(s) => currentAudit.results && setStep(s)} icon={<Lightbulb size={16} />} title="Mitigate" isDarkMode={isDarkMode} />
                </div>

                <AnimatePresence mode="wait">
                  {step === 'upload' && (
                    <motion.div
                      key="upload"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      className={cn(
                        "rounded-3xl p-12 border shadow-sm text-center transition-colors",
                        isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"
                      )}
                    >
                      <div className="w-20 h-20 bg-stone-500/10 rounded-full flex items-center justify-center mx-auto mb-6 text-stone-500">
                        <FileUp size={40} />
                      </div>
                      <h2 className="text-3xl font-bold mb-4 tracking-tight">Upload system data</h2>
                      <p className="text-stone-500 mb-8 max-w-sm mx-auto">
                        Accepts CSV/JSON datasets from hiring platforms, loan systems, or healthcare triage models.
                      </p>
                      
                      <label className={cn(
                        "inline-flex items-center px-8 py-4 rounded-2xl font-semibold cursor-pointer transition-all shadow-xl active:scale-95",
                        isDarkMode ? "bg-stone-100 text-stone-900 hover:bg-white shadow-stone-100/5" : "bg-stone-900 text-white hover:bg-stone-800 shadow-stone-900/10"
                      )}>
                        Select Database
                        <input type="file" className="hidden" accept=".csv,.json" onChange={handleFileUpload} />
                      </label>
                      
                      <div className="mt-12 flex items-center justify-center gap-8 opacity-30 grayscale underline-offset-4">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Compliance Standard</span>
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded-full border-2 border-stone-400" />
                          <span className="text-[10px] font-bold">GDPR AI</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded-full border-2 border-stone-400" />
                          <span className="text-[10px] font-bold">NIST FAIR</span>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {step === 'config' && (
                    <ConfigStep 
                      data={currentAudit.data || []} 
                      onRun={(config) => runAnalysis(config)} 
                      onBack={() => setStep('upload')}
                      isAnalyzing={isAnalyzing}
                      isDarkMode={isDarkMode}
                    />
                  )}

                  {step === 'analysis' && currentAudit.results && (
                    <AnalysisResults 
                      results={currentAudit.results} 
                      insights={currentAudit.insights || ''}
                      onContinue={() => setStep('individual')}
                      onBack={() => setStep('config')}
                      isDarkMode={isDarkMode}
                    />
                  )}

                  {step === 'individual' && currentAudit.data && (
                    <IndividualAnalysis 
                      data={currentAudit.data}
                      config={currentAudit.config as AuditConfig}
                      onContinue={() => setStep('mitigation')}
                      onBack={() => setStep('analysis')}
                      isDarkMode={isDarkMode}
                    />
                  )}

                  {step === 'mitigation' && currentAudit.results && (
                     <MitigationView 
                        insights={currentAudit.insights || ''}
                        simulationRates={simulationRates}
                        setSimulationRates={setSimulationRates}
                        simulated={simulated}
                        isDarkMode={isDarkMode}
                        onRestart={() => {
                            setStep('upload');
                            setCurrentAudit({ id: crypto.randomUUID(), timestamp: new Date().toISOString() });
                        }}
                     />
                  )}
                </AnimatePresence>
              </>
            )}

            {activeView === 'history' && (
              <HistoryView 
                history={auditHistory} 
                isDarkMode={isDarkMode} 
                onViewAudit={(audit) => {
                  setCurrentAudit(audit);
                  setActiveView('dashboard');
                  setStep('analysis');
                }}
              />
            )}

            {activeView === 'guidance' && (
              <GuidanceView isDarkMode={isDarkMode} />
            )}

            {activeView === 'settings' && (
              <SettingsView isDarkMode={isDarkMode} />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function NavItem({ icon, label, active = false, onClick, isDarkMode }: { icon: React.ReactNode, label: string, active?: boolean, onClick: () => void, isDarkMode: boolean }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all font-medium",
        active 
          ? (isDarkMode ? "bg-stone-100 text-stone-900" : "bg-stone-900 text-white shadow-lg shadow-stone-900/10") 
          : (isDarkMode ? "text-stone-400 hover:bg-stone-800 hover:text-stone-200" : "text-stone-500 hover:bg-stone-50 hover:text-stone-900")
      )}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

function StepIndicator({ step, current, icon, title, isDarkMode, onStepClick }: { step: AuditStep, current: AuditStep, icon: React.ReactNode, title: string, isDarkMode: boolean, onStepClick?: (step: AuditStep) => void }) {
  const steps: AuditStep[] = ['upload', 'config', 'analysis', 'individual', 'mitigation'];
  const currentIndex = steps.indexOf(current);
  const stepIndex = steps.indexOf(step);
  const isCompleted = stepIndex < currentIndex;
  const isActive = step === current;
  const isAvailable = stepIndex <= currentIndex || isCompleted;

  return (
    <button 
      disabled={!isAvailable}
      onClick={() => isAvailable && onStepClick?.(step)}
      className={cn(
        "flex items-center gap-2 px-4 py-2 rounded-full whitespace-nowrap transition-all",
        isActive ? (isDarkMode ? "bg-stone-800 text-stone-100 border border-stone-700" : "bg-white border border-stone-200 shadow-sm text-stone-900 font-bold") : 
        isCompleted ? "text-green-600" : (isDarkMode ? "text-stone-600" : "text-stone-400"),
        isAvailable ? "cursor-pointer hover:opacity-80" : "cursor-not-allowed opacity-50"
      )}
    >
      <div className={cn(
        "w-6 h-6 rounded-full flex items-center justify-center text-[10px]",
        isActive ? (isDarkMode ? "bg-stone-100 text-stone-900" : "bg-stone-900 text-white") : 
        isCompleted ? "bg-green-100 text-green-600" : (isDarkMode ? "bg-stone-800" : "bg-stone-200")
      )}>
        {isCompleted ? <CheckCircle2 size={12} /> : icon}
      </div>
      <span className="text-xs uppercase tracking-wider font-bold">{title}</span>
    </button>
  );
}

function ConfigStep({ data, onRun, isAnalyzing, isDarkMode, onBack }: { data: any[], onRun: (config: AuditConfig) => void, isAnalyzing: boolean, isDarkMode: boolean, onBack?: () => void }) {
  const columns = data.length > 0 ? Object.keys(data[0]) : [];
  const [config, setConfig] = useState<AuditConfig>({
    category: 'general',
    sensitiveAttribute: '',
    unprivilegedValue: '',
    privilegedValue: '',
    outcomeAttribute: '',
    favorableOutcome: ''
  });

  const uniqueValues = (attr: string) => {
    if (!attr) return [];
    return Array.from(new Set(data.map(row => row[attr]))).filter(v => v !== null && v !== undefined);
  };

  const getFavorableSuggestions = () => {
    if (config.category === 'loan') return ['Approved', 'Accepted', '1', 'Yes'];
    if (config.category === 'hr') return ['Hired', 'Promoted', 'Selected', 'Qualified'];
    return [];
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        "rounded-3xl p-8 border shadow-sm transition-colors",
        isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"
      )}
    >
      <div className="mb-8">
        <h2 className="text-2xl font-bold mb-2">Audit Settings</h2>
        <p className="text-stone-500">Configure parameters based on your business vertical.</p>
      </div>

      {/* Audit Category Selector */}
      <div className="flex gap-4 mb-10 overflow-x-auto no-scrollbar pb-2">
        <CategoryCard 
          id="loan" label="Loan Approval" icon={<LucidePieChart size={20} />} 
          active={config.category === 'loan'} 
          onClick={() => setConfig({ ...config, category: 'loan' })}
          isDarkMode={isDarkMode}
        />
        <CategoryCard 
          id="hr" label="HR Audit" icon={<Users size={20} />} 
          active={config.category === 'hr'} 
          onClick={() => setConfig({ ...config, category: 'hr' })}
          isDarkMode={isDarkMode}
        />
        <CategoryCard 
          id="general" label="General/Other" icon={<Settings2 size={20} />} 
          active={config.category === 'general'} 
          onClick={() => setConfig({ ...config, category: 'general' })}
          isDarkMode={isDarkMode}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <SectionHeader icon={<ShieldAlert size={14} />} title="Demographic Anchor" isDarkMode={isDarkMode} />
          
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-stone-500 mb-2">Sensitive Attribute</label>
            <select 
              className={cn(
                "w-full rounded-2xl px-4 py-3 outline-none focus:ring-2 transition-colors",
                isDarkMode ? "bg-stone-800 focus:ring-stone-600" : "bg-stone-50 focus:ring-stone-900"
              )}
              value={config.sensitiveAttribute}
              onChange={(e) => setConfig({ ...config, sensitiveAttribute: e.target.value })}
            >
              <option value="">Select identity column...</option>
              {columns.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <p className="text-[10px] text-stone-500 mt-2">Example: gender, race, age_group</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-stone-500 mb-2">Privileged Group</label>
              <select 
                className={cn(
                  "w-full rounded-2xl px-4 py-3 outline-none focus:ring-2",
                  isDarkMode ? "bg-stone-800 focus:ring-stone-600" : "bg-stone-50 focus:ring-stone-900"
                )}
                value={config.privilegedValue}
                onChange={(e) => setConfig({ ...config, privilegedValue: e.target.value })}
              >
                <option value="">Value...</option>
                {uniqueValues(config.sensitiveAttribute).map(v => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-stone-500 mb-2">Unprivileged</label>
              <select 
                className={cn(
                  "w-full rounded-2xl px-4 py-3 outline-none focus:ring-2",
                  isDarkMode ? "bg-stone-800 focus:ring-stone-600" : "bg-stone-50 focus:ring-stone-900"
                )}
                value={config.unprivilegedValue}
                onChange={(e) => setConfig({ ...config, unprivilegedValue: e.target.value })}
              >
                <option value="">Value...</option>
                {uniqueValues(config.sensitiveAttribute).map(v => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <SectionHeader icon={<TrendingUp size={14} />} title="System Outcome" isDarkMode={isDarkMode} />

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-stone-500 mb-2">Target Decision Column</label>
            <select 
              className={cn(
                "w-full rounded-2xl px-4 py-3 outline-none focus:ring-2",
                isDarkMode ? "bg-stone-800 focus:ring-stone-600" : "bg-stone-50 focus:ring-stone-900"
              )}
              value={config.outcomeAttribute}
              onChange={(e) => setConfig({ ...config, outcomeAttribute: e.target.value })}
            >
              <option value="">Select outcome column...</option>
              {columns.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <p className="text-[10px] text-stone-500 mt-2">Example: status, decision, prediction</p>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-stone-500 mb-2">Favorable Outcome</label>
            <select 
              className={cn(
                "w-full rounded-2xl px-4 py-3 outline-none focus:ring-2",
                isDarkMode ? "bg-stone-800 focus:ring-stone-600" : "bg-stone-50 focus:ring-stone-900"
              )}
              value={config.favorableOutcome}
              onChange={(e) => setConfig({ ...config, favorableOutcome: e.target.value })}
            >
              <option value="">Value...</option>
              {uniqueValues(config.outcomeAttribute).map(v => <option key={v} value={v}>{v}</option>)}
            </select>
            <div className="flex flex-wrap gap-2 mt-3">
              {getFavorableSuggestions().map(s => (
                <button 
                  key={s} 
                  onClick={() => setConfig({...config, favorableOutcome: s})}
                  className="text-[9px] px-2 py-1 bg-stone-100 dark:bg-stone-800 rounded-lg hover:bg-stone-200"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-12 flex justify-between items-center">
        <button
          onClick={() => onBack?.()}
          className={cn(
            "px-6 py-4 rounded-2xl font-bold transition-all active:scale-95 flex items-center gap-2",
            isDarkMode ? "text-stone-100 hover:bg-stone-800" : "text-stone-900 hover:bg-stone-100"
          )}
        >
          <ChevronLeft size={18} />
          Go Back
        </button>
        <button
          onClick={() => onRun(config)}
          disabled={isAnalyzing || !config.sensitiveAttribute || !config.outcomeAttribute}
          className={cn(
            "flex items-center gap-2 px-10 py-4 rounded-2xl font-bold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-stone-800 transition-all shadow-xl active:scale-95",
            isDarkMode ? "bg-stone-100 text-stone-900 hover:bg-white" : "bg-stone-900 text-white"
          )}
        >
          {isAnalyzing ? "Processing AI Metrics..." : "Finalize & Launch Audit"}
          {!isAnalyzing && <ChevronRight size={20} />}
        </button>
      </div>
    </motion.div>
  );
}

function CategoryCard({ id, label, icon, active, onClick, isDarkMode }: any) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex-1 min-w-[150px] p-4 rounded-2xl border flex items-center gap-3 transition-all",
        active 
          ? (isDarkMode ? "bg-stone-100 text-stone-900 border-stone-100" : "bg-stone-900 text-white border-stone-900") 
          : (isDarkMode ? "bg-stone-900 border-stone-800 hover:border-stone-600" : "bg-white border-stone-200 hover:border-stone-400")
      )}
    >
      {icon}
      <span className="text-sm font-bold">{label}</span>
    </button>
  );
}

function SectionHeader({ icon, title, isDarkMode }: any) {
  return (
    <h3 className={cn(
      "flex items-center gap-2 font-bold text-[10px] uppercase tracking-[0.2em] mb-4",
      isDarkMode ? "text-stone-500" : "text-stone-400"
    )}>
      {icon}
      {title}
    </h3>
  );
}

function AnalysisResults({ results, insights, onContinue, isDarkMode, onBack }: { results: AuditResults, insights: string, onContinue: () => void, isDarkMode: boolean, onBack?: () => void }) {
  const isBiased = results.biasVerdict === 'biased';
  const isWarning = results.biasVerdict === 'warning';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-8"
    >
      {/* Verdict Header */}
      <div className={cn(
        "p-8 rounded-[40px] border flex flex-col md:flex-row items-center justify-between gap-8",
        isBiased ? "bg-red-500/10 border-red-500/20" : isWarning ? "bg-amber-500/10 border-amber-500/20" : "bg-green-500/10 border-green-500/20"
      )}>
        <div className="flex items-center gap-6 text-center md:text-left">
          <div className={cn(
            "w-20 h-20 rounded-full flex items-center justify-center shadow-lg",
            isBiased ? "bg-red-500 text-white" : isWarning ? "bg-amber-500 text-white" : "bg-green-500 text-white"
          )}>
            {isBiased ? <AlertTriangle size={36} /> : isWarning ? <Info size={36} /> : <CheckCircle2 size={36} />}
          </div>
          <div>
            <h2 className="text-3xl font-black tracking-tight mb-1">
              System Verdict: {results.biasVerdict.toUpperCase()}
            </h2>
            <p className="text-sm font-medium opacity-60">
              {isBiased ? "Critical bias detected beyond the 80% legal threshold." : isWarning ? "Moderate disparities identified. Mitigation recommended." : "No significant bias detected based on standard metrics."}
            </p>
          </div>
        </div>
        <button 
          onClick={onContinue}
          className={cn(
            "px-8 py-4 rounded-2xl font-bold transition-all active:scale-95 shadow-xl",
            isDarkMode ? "bg-stone-100 text-stone-900" : "bg-stone-900 text-white"
          )}
        >
          Deep Metadata Inspection
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MetricCard 
          title="Disparate Impact" 
          value={results.disparateImpact.toFixed(3)} 
          status={results.disparateImpact < 0.8 ? 'critical' : results.disparateImpact < 1 ? 'warning' : 'healthy'}
          description="The ratio of selection rates between groups. Standard threshold for bias is below 0.80."
          definition="Measures how much one group is selected relative to another. If DI < 0.8, there is potentially adverse impact."
          isDarkMode={isDarkMode}
        />
        <MetricCard 
          title="Statistical Parity" 
          value={results.statisticalParityDifference.toFixed(3)} 
          status={Math.abs(results.statisticalParityDifference) > 0.1 ? 'warning' : 'healthy'}
          description="Difference in success rates between groups. Ideally zero."
          definition="Measures the raw difference in outcome rates. Positive DI and Zero SPD indicate a perfectly balanced dataset."
          isDarkMode={isDarkMode}
        />
        <div className={cn(
          "p-8 rounded-3xl border transition-colors",
          isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"
        )}>
           <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest mb-4">Risk Assessment</p>
           <div className="space-y-4">
              <RiskItem label="Legal Risk" level={isBiased ? 'High' : isWarning ? 'Med' : 'Low'} isDarkMode={isDarkMode} />
              <RiskItem label="Ethical Risk" level={isBiased ? 'High' : isWarning ? 'High' : 'Low'} isDarkMode={isDarkMode} />
              <RiskItem label="Reputation" level={isWarning || isBiased ? 'High' : 'Low'} isDarkMode={isDarkMode} />
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className={cn(
          "p-8 rounded-3xl border transition-colors",
          isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"
        )}>
           <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
              <TrendingUp size={20} className="text-stone-400" />
              Outcome Distribution
           </h3>
           <div className="h-64 flex items-end gap-12 justify-center pb-8 border-b border-stone-100 dark:border-stone-800">
              <Bar value={75} label="Privileged" color={isDarkMode ? "bg-stone-100" : "bg-stone-900"} />
              <Bar value={results.disparateImpact * 75} label="Unprivileged" color={isDarkMode ? "bg-stone-700" : "bg-stone-300"} />
           </div>
           <p className="text-xs text-stone-500 mt-6 leading-relaxed">
             <strong>Outcome Distribution:</strong> Visualizes the 'success' rate for each group. 
             A balanced chart indicates equal opportunity regardless of demographic attributes.
           </p>
        </div>

        <div className={cn(
          "p-8 rounded-3xl border transition-colors",
          isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"
        )}>
          <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
            <Lightbulb size={20} className="text-stone-400" />
            AI Auditor Insights
          </h3>
          <div className={cn(
            "prose-stone prose-sm max-w-none prose-p:leading-relaxed prose-h4:text-xs prose-h4:uppercase prose-h4:tracking-widest",
            isDarkMode ? "text-stone-300" : "text-stone-600"
          )}>
             <div className="whitespace-pre-wrap">
                {insights || "Running semantic analysis on audit trace..."}
             </div>
          </div>
        </div>
      </div>

      <div className="flex justify-between items-center mt-12 bg-stone-500/5 p-8 rounded-3xl border border-stone-100 dark:border-stone-800">
        <div>
          <h4 className="text-sm font-bold mb-1">Audit Complete</h4>
          <p className="text-xs text-stone-500">Ready to examine individual decision traces?</p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={onBack}
            className={cn(
              "px-6 py-3 rounded-xl font-bold transition-all active:scale-95 flex items-center gap-2",
              isDarkMode ? "text-stone-300 hover:bg-stone-800" : "text-stone-600 hover:bg-white"
            )}
          >
            <ChevronLeft size={18} />
            Adjust Config
          </button>
          <button 
            onClick={onContinue}
            className={cn(
              "px-8 py-3 rounded-xl font-bold shadow-xl transition-all active:scale-95 flex items-center gap-2",
              isDarkMode ? "bg-stone-100 text-stone-900" : "bg-stone-900 text-white"
            )}
          >
            Start Inspection
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function RiskItem({ label, level, isDarkMode }: any) {
  const colors = {
    High: 'bg-red-500',
    Med: 'bg-amber-500',
    Low: 'bg-green-500'
  };
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm font-medium">{label}</span>
      <span className={cn("px-2 py-0.5 rounded text-[9px] font-black uppercase text-white", colors[level as keyof typeof colors])}>
        {level}
      </span>
    </div>
  );
}

function MetricCard({ title, value, status, description, definition, isDarkMode }: { title: string, value: string, status: 'healthy' | 'warning' | 'critical', description: string, definition: string, isDarkMode: boolean }) {
  const colors = {
    healthy: 'text-green-500',
    warning: 'text-amber-500',
    critical: 'text-red-500'
  };

  return (
    <div className={cn(
      "p-8 rounded-3xl border transition-colors relative group",
      isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"
    )}>
      <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
        <div className={cn(
          "p-4 rounded-xl text-[10px] w-48 shadow-2xl z-50",
          isDarkMode ? "bg-stone-800 text-stone-200" : "bg-stone-900 text-white"
        )}>
          {definition}
        </div>
      </div>
      <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest mb-4">{title}</p>
      <div className="flex items-end justify-between mb-4">
        <span className="text-4xl font-bold tracking-tight">{value}</span>
        <div className={cn("text-xs font-black uppercase", colors[status])}>
          {status}
        </div>
      </div>
      <p className="text-[10px] text-stone-400 leading-relaxed uppercase font-bold tracking-wide">{description}</p>
    </div>
  );
}

function Bar({ value, label, color }: { value: number, label: string, color: string }) {
  const clampedValue = Math.min(100, Math.max(0, value));
  return (
    <div className="flex flex-col items-center gap-4 h-full justify-end">
      <div className="text-xs font-bold">{clampedValue.toFixed(0)}%</div>
      <motion.div 
        initial={{ height: 0 }}
        animate={{ height: `${clampedValue}%` }}
        className={cn("w-16 rounded-t-xl", color)} 
      />
      <div className="text-[10px] font-bold uppercase tracking-widest text-stone-400">{label}</div>
    </div>
  );
}

function MitigationView({ insights, onRestart, simulationRates, setSimulationRates, simulated, isDarkMode }: { 
    insights: string, 
    onRestart: () => void,
    simulationRates: { privileged: number, unprivileged: number },
    setSimulationRates: React.Dispatch<React.SetStateAction<{ privileged: number, unprivileged: number }>>,
    simulated: { di: number, spd: number },
    isDarkMode: boolean
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
        >
            <div className={cn(
              "p-8 rounded-3xl border transition-colors",
              isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"
            )}>
                <h2 className="text-2xl font-bold mb-8 flex items-center gap-2">
                    <TrendingUp size={24} className="text-stone-400" />
                    "What-If" Outcome Simulation
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                    <div className="space-y-8">
                        <div className="space-y-4">
                            <div className="flex justify-between items-center">
                                <label className="text-sm font-bold">Privileged Positive Rate</label>
                                <span className={cn(
                                  "text-sm font-mono px-2 py-1 rounded",
                                  isDarkMode ? "bg-stone-800" : "bg-stone-100"
                                )}>{(simulationRates.privileged * 100).toFixed(0)}%</span>
                            </div>
                            <input 
                                type="range" min="0" max="1" step="0.01" 
                                value={simulationRates.privileged}
                                onChange={(e) => setSimulationRates({ ...simulationRates, privileged: parseFloat(e.target.value) })}
                                className={cn(
                                  "w-full h-2 rounded-lg appearance-none cursor-pointer accent-stone-500",
                                  isDarkMode ? "bg-stone-800" : "bg-stone-100"
                                )}
                            />
                        </div>
                        <div className="space-y-4">
                            <div className="flex justify-between items-center">
                                <label className="text-sm font-bold">Unprivileged Positive Rate</label>
                                <span className={cn(
                                  "text-sm font-mono px-2 py-1 rounded",
                                  isDarkMode ? "bg-stone-800" : "bg-stone-100"
                                )}>{(simulationRates.unprivileged * 100).toFixed(0)}%</span>
                            </div>
                            <input 
                                type="range" min="0" max="1" step="0.01" 
                                value={simulationRates.unprivileged}
                                onChange={(e) => setSimulationRates({ ...simulationRates, unprivileged: parseFloat(e.target.value) })}
                                className={cn(
                                  "w-full h-2 rounded-lg appearance-none cursor-pointer accent-stone-500",
                                  isDarkMode ? "bg-stone-800" : "bg-stone-100"
                                )}
                            />
                        </div>
                    </div>

                    <div className={cn(
                      "p-8 rounded-3xl border flex flex-col justify-center",
                      isDarkMode ? "bg-stone-800/50 border-stone-800" : "bg-stone-50 border-stone-100"
                    )}>
                        <div className="text-center mb-8">
                            <p className="text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Simulated Disparate Impact</p>
                            <p className={cn(
                                "text-5xl font-black tracking-tighter",
                                simulated.di < 0.8 ? "text-red-500" : "text-green-500"
                            )}>{simulated.di.toFixed(3)}</p>
                            <p className="text-xs text-stone-400 mt-2">Target: 0.800 — 1.250</p>
                        </div>
                        <div className={cn(
                          "h-2 rounded-full overflow-hidden",
                          isDarkMode ? "bg-stone-700" : "bg-stone-200"
                        )}>
                            <motion.div 
                                animate={{ width: `${Math.min(100, simulated.di * 50)}%` }}
                                className={cn("h-full transition-colors", simulated.di < 0.8 ? "bg-red-500" : "bg-green-500")} 
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div className={cn(
              "p-8 rounded-3xl border transition-colors",
              isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"
            )}>
                <h2 className="text-2xl font-bold mb-4">Strategic Recommendations</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <MitigationCard 
                        type="Pre-processing"
                        title="Re-weighing"
                        description="Adjust the weights of samples in the training data to ensure equality."
                        isDarkMode={isDarkMode}
                    />
                    <MitigationCard 
                        type="In-processing"
                        title="Fairness Constraints"
                        description="Add optimization constraints to the model training process to penalize bias."
                        isDarkMode={isDarkMode}
                    />
                    <MitigationCard 
                        type="Post-processing"
                        title="Threshold Tuning"
                        description="Adjust classification thresholds for different demographic groups."
                        isDarkMode={isDarkMode}
                    />
                </div>
            </div>

            <div className={cn(
              "p-12 rounded-[40px] shadow-2xl relative overflow-hidden",
              isDarkMode ? "bg-stone-100 text-stone-900" : "bg-stone-900 text-white"
            )}>
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl" />
                <h3 className="text-3xl font-bold mb-6">Expert AI Guidance</h3>
                <div className={cn(
                  "max-w-2xl leading-relaxed italic border-l-4 pl-8 py-2",
                  isDarkMode ? "text-stone-700 border-stone-300" : "text-stone-300 border-stone-700"
                )}>
                    {insights.split('Veridct').pop() || "Analyzing optimal mitigation paths for your specific model architecture..."}
                </div>
                <button 
                    onClick={onRestart}
                    className={cn(
                      "mt-12 px-8 py-4 rounded-2xl font-bold hover:scale-105 transition-transform",
                      isDarkMode ? "bg-stone-900 text-white" : "bg-white text-stone-900"
                    )}
                >
                    Start New Audit
                </button>
            </div>
        </motion.div>
    );
}

function IndividualAnalysis({ data, config, onContinue, isDarkMode, onBack }: { data: any[], config: AuditConfig, onContinue: () => void, isDarkMode: boolean, onBack?: () => void }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<any>(null);

  const filteredData = data.filter(row => 
    Object.values(row).some(val => 
      String(val).toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  const limitedData = filteredData.slice(0, 50);

  // Stats for the chart based on ALL filtered data
  const chartData = React.useMemo(() => {
    const counts: Record<string, { total: number, favorable: number }> = {};
    filteredData.forEach(row => {
      const attrValue = String(row[config.sensitiveAttribute]);
      const isFavorable = row[config.outcomeAttribute] === config.favorableOutcome;
      
      if (!counts[attrValue]) counts[attrValue] = { total: 0, favorable: 0 };
      counts[attrValue].total++;
      if (isFavorable) counts[attrValue].favorable++;
    });

    return Object.entries(counts).map(([name, stats]) => ({
      name,
      rate: Number((stats.favorable / stats.total * 100).toFixed(1)),
      count: stats.total
    }));
  }, [filteredData, config]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8"
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className={cn(
          "lg:col-span-2 p-8 rounded-3xl border transition-colors flex flex-col",
          isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"
        )}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
            <div>
              <h2 className="text-2xl font-bold mb-2">Metadata Inspector</h2>
              <p className="text-stone-500">Analyze individual decision samples for nuanced bias patterns.</p>
            </div>
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
              <input 
                type="text" 
                placeholder="Search records..."
                className={cn(
                  "pl-12 pr-6 py-3 rounded-2xl outline-none focus:ring-2 transition-all w-full md:w-64",
                  isDarkMode ? "bg-stone-800 focus:ring-stone-600" : "bg-stone-50 focus:ring-stone-900"
                )}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-stone-100 dark:border-stone-800 flex-1">
            <table className="w-full text-left text-sm border-collapse">
              <thead className={cn(
                "font-bold uppercase tracking-widest text-[10px]",
                isDarkMode ? "bg-stone-800 text-stone-400" : "bg-stone-50 text-stone-500"
              )}>
                <tr>
                  <th className="px-6 py-4 text-center">Status</th>
                  <th className="px-6 py-4">{config.sensitiveAttribute}</th>
                  <th className="px-6 py-4">{config.outcomeAttribute}</th>
                  <th className="px-6 py-4">Metadata Trace</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                {limitedData.map((row, idx) => {
                  const isFavorable = row[config.outcomeAttribute] === config.favorableOutcome;
                  
                  return (
                    <tr 
                      key={idx} 
                      className={cn(
                        "group cursor-pointer transition-colors",
                        isDarkMode ? "hover:bg-stone-800" : "hover:bg-stone-50"
                      )}
                      onClick={() => setSelectedRecord(row)}
                    >
                      <td className="px-6 py-4 text-center">
                        <div className={cn(
                          "w-2 h-2 rounded-full mx-auto",
                          isFavorable ? "bg-green-500" : "bg-red-500"
                        )} />
                      </td>
                      <td className="px-6 py-4 font-medium">{row[config.sensitiveAttribute]}</td>
                      <td className="px-6 py-4">
                        <span className={cn(
                          "px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                          isFavorable ? "text-green-600 bg-green-50" : "text-red-600 bg-red-50"
                        )}>
                          {row[config.outcomeAttribute]}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-stone-400 text-xs">
                        {JSON.stringify(row).slice(0, 50)}...
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className={cn(
          "p-8 rounded-3xl border transition-colors flex flex-col",
          isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"
        )}>
          <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
            <BarChart3 size={20} className="text-stone-400" />
            Filtered Outcome Rate
          </h3>
          <div className="flex-1 min-h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: -20, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={isDarkMode ? "#2d2d2d" : "#f0f0f0"} />
                <XAxis type="number" hide />
                <YAxis 
                  dataKey="name" 
                  type="category" 
                  tick={{ fontSize: 10, fontWeight: 700, fill: isDarkMode ? "#a8a29e" : "#78716c" }} 
                  width={80}
                />
                <Tooltip 
                  cursor={{ fill: 'transparent' }}
                  contentStyle={{ 
                    backgroundColor: isDarkMode ? '#1c1917' : '#fff', 
                    borderColor: isDarkMode ? '#2d2d2d' : '#e7e5e4',
                    borderRadius: '12px',
                    fontSize: '12px'
                  }}
                />
                <ReBar dataKey="rate" radius={[0, 4, 4, 0]}>
                  <LabelList 
                    dataKey="rate" 
                    position="right" 
                    formatter={(val: number) => `${val}%`}
                    style={{ fontSize: 10, fontWeight: 700, fill: isDarkMode ? "#a8a29e" : "#78716c" }}
                  />
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.rate > 50 ? "#22c55e" : "#ef4444"} />
                  ))}
                </ReBar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[10px] text-stone-400 uppercase font-black tracking-widest mt-6">
            Showing success rate (%) per identity group in current filter
          </p>
        </div>
      </div>

      <div className="flex justify-between items-center">
        <button 
          onClick={onBack}
          className={cn(
            "px-6 py-4 rounded-2xl font-bold transition-all active:scale-95 flex items-center gap-2",
            isDarkMode ? "text-stone-100 hover:bg-stone-800" : "text-stone-900 hover:bg-stone-100"
          )}
        >
          <ChevronLeft size={18} />
          Go Back
        </button>
        <button 
          onClick={onContinue}
          className={cn(
            "px-10 py-4 rounded-2xl font-bold shadow-xl transition-all active:scale-95 flex items-center gap-2",
            isDarkMode ? "bg-stone-100 text-stone-900" : "bg-stone-900 text-white"
          )}
        >
          View Mitigation Paths
          <ChevronRight size={18} />
        </button>
      </div>

      <AnimatePresence>
        {selectedRecord && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-8">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              onClick={() => setSelectedRecord(null)}
              className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm"
            />
            <motion.div
              layoutId="record-detail"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className={cn(
                "relative w-full max-w-lg rounded-3xl p-8 shadow-2xl transition-colors",
                isDarkMode ? "bg-stone-900 border border-stone-800" : "bg-white border border-stone-200"
              )}
            >
              <h3 className="text-xl font-bold mb-6">Decision Trace Detail</h3>
              <div className="space-y-4">
                {Object.entries(selectedRecord).map(([key, val]) => (
                  <div key={key} className="flex justify-between items-center py-2 border-b border-stone-100 dark:border-stone-800 last:border-0">
                    <span className="text-xs font-bold text-stone-400 uppercase tracking-widest">{key}</span>
                    <span className="text-sm font-medium">{String(val)}</span>
                  </div>
                ))}
              </div>
              <button 
                onClick={() => setSelectedRecord(null)}
                className="mt-8 w-full py-3 bg-stone-100 dark:bg-stone-800 rounded-xl font-bold text-sm"
              >
                Close Trace
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function HistoryView({ history, isDarkMode, onViewAudit }: { history: AuditData[], isDarkMode: boolean, onViewAudit: (audit: AuditData) => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "p-8 rounded-3xl border transition-colors min-h-[400px]",
        isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"
      )}
    >
      <h2 className="text-2xl font-bold mb-8">Past Audits</h2>
      {history.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-stone-400">
           <History size={48} className="mb-4 opacity-20" />
           <p>No audits recorded yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {history.map(audit => (
            <div 
              key={audit.id} 
              onClick={() => onViewAudit(audit)}
              className={cn(
                "p-6 rounded-2xl border transition-all flex items-center justify-between group cursor-pointer",
                isDarkMode ? "border-stone-800 hover:bg-stone-800" : "border-stone-100 hover:bg-stone-50"
              )}
            >
              <div className="flex items-center gap-6">
                <div className={cn(
                  "px-3 py-1 rounded font-black text-[10px] uppercase",
                  audit.results?.biasVerdict === 'biased' ? "bg-red-500 text-white" : "bg-green-500 text-white"
                )}>
                  {audit.results?.biasVerdict}
                </div>
                <div>
                  <h4 className="font-bold">{audit.config?.sensitiveAttribute} Audit</h4>
                  <p className="text-xs text-stone-400">{new Date(audit.timestamp).toLocaleDateString()} — {audit.config?.category.toUpperCase()}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-sm font-bold">{audit.results?.disparateImpact.toFixed(3)}</p>
                  <p className="text-[10px] text-stone-400 uppercase font-black tracking-widest">DI Impact</p>
                </div>
                <ChevronRight className="text-stone-300 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}

function GuidanceView({ isDarkMode }: { isDarkMode: boolean }) {
  const steps = [
    { title: "Upload Data", desc: "Connect your CSV or JSON database safely. Equitas handles the compliance layer.", icon: <FileUp size={24} /> },
    { title: "Define Anchors", desc: "Select which identity attributes (like gender) are protected and define selection targets.", icon: <Settings2 size={24} /> },
    { title: "Audit & Inspect", desc: "Run the Equitas Engine to see high-level bias scores or deep-dive into individual cases.", icon: <BarChart3 size={24} /> },
    { title: "Simulate & Fix", desc: "Use what-if scenarios to see how changing thresholds changes fairness outcomes.", icon: <Lightbulb size={24} /> }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-12"
    >
      <div className="text-center max-w-2xl mx-auto">
        <h2 className="text-4xl font-black mb-4">Ethical AI Roadmap</h2>
        <p className="text-stone-500">A step-by-step guide to achieving fairness in automated decision systems.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {steps.map((s, i) => (
          <div key={i} className={cn(
            "p-8 rounded-[40px] border flex gap-6 group hover:translate-y-[-4px] transition-all",
            isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"
          )}>
            <div className={cn(
              "w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0 transition-colors",
              isDarkMode ? "bg-stone-800 text-stone-100 group-hover:bg-stone-100 group-hover:text-stone-900" : "bg-stone-50 text-stone-900 group-hover:bg-stone-900 group-hover:text-white"
            )}>
              {s.icon}
            </div>
            <div>
              <div className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1">Phase 0{i+1}</div>
              <h3 className="text-xl font-bold mb-2">{s.title}</h3>
              <p className={cn(
                "text-sm leading-relaxed",
                isDarkMode ? "text-stone-400" : "text-stone-500"
              )}>{s.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

function SettingsView({ isDarkMode }: { isDarkMode: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "p-8 rounded-3xl border transition-colors",
        isDarkMode ? "bg-stone-900 border-stone-800" : "bg-white border-stone-200"
      )}
    >
      <h2 className="text-2xl font-bold mb-8">System Settings</h2>
      <div className="space-y-8 max-w-md">
        <div className="space-y-2">
          <label className="text-xs font-bold text-stone-400 uppercase tracking-widest">Compliance Engine</label>
          <div className={cn(
            "p-4 rounded-xl border flex items-center justify-between",
            isDarkMode ? "border-stone-800" : "border-stone-100"
          )}>
            <span className="text-sm font-medium">Auto-Update Compliance Rules</span>
            <div className="w-10 h-5 bg-green-500 rounded-full relative">
              <div className="absolute right-1 top-1 w-3 h-3 bg-white rounded-full" />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold text-stone-400 uppercase tracking-widest">AI Audit Level</label>
          <select className={cn(
            "w-full px-4 py-3 rounded-xl border outline-none",
            isDarkMode ? "bg-stone-800 border-stone-700" : "bg-white border-stone-100"
          )}>
            <option>Standard (Fast)</option>
            <option>Deep Trace (Accurate)</option>
            <option>Semantic Forensic</option>
          </select>
        </div>

        <div className="pt-8 border-t border-stone-100 dark:border-stone-800">
          <button className="w-full py-4 bg-red-500 text-white rounded-2xl font-bold text-sm shadow-xl shadow-red-500/20 active:scale-95 transition-all">
            Wipe Audit History
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function MitigationCard({ type, title, description, isDarkMode }: { type: string, title: string, description: string, isDarkMode: boolean }) {
    return (
        <div className={cn(
          "p-6 rounded-2xl border transition-colors",
          isDarkMode ? "bg-stone-800 border-stone-700" : "bg-stone-50 border-stone-100"
        )}>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400 mb-2 block">{type}</span>
            <h4 className="text-lg font-bold mb-2">{title}</h4>
            <p className="text-sm text-stone-500 leading-relaxed">{description}</p>
        </div>
    );
}

