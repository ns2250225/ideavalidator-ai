import React, { useState } from 'react';
import { AppStep, Message, Sender } from './types';
import { startAnalysisChat, generateFinalReport, startPrdChat, generateFinalPrdReport } from './services/deepseekService';
import ChatInterface from './components/ChatInterface';
import MarkdownView from './components/MarkdownView';

const App: React.FC = () => {
  const [step, setStep] = useState<AppStep>(AppStep.IdeaInput);
  const [userIdea, setUserIdea] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  // Chat History States
  const [mrdMessages, setMrdMessages] = useState<Message[]>([]);
  const [prdMessages, setPrdMessages] = useState<Message[]>([]);
  
  // Report Content States
  const [mrdContent, setMrdContent] = useState('');
  const [prdContent, setPrdContent] = useState('');
  
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // --- MRD Phase Handlers ---

  const handleStartAnalysis = async () => {
    if (!userIdea.trim()) return;
    
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const initialResponse = await startAnalysisChat(userIdea);
      const initialMessages: Message[] = [
        {
          id: 'init-user',
          text: `我的想法是：${userIdea}`,
          sender: Sender.User,
          timestamp: Date.now()
        },
        {
          id: 'init-ai',
          text: initialResponse,
          sender: Sender.AI,
          timestamp: Date.now() + 1
        }
      ];
      setMrdMessages(initialMessages);
      setStep(AppStep.Chat);
    } catch (e) {
      setErrorMsg("无法连接到 AI 分析师，请重试。");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateMrdReport = async (history: Message[]) => {
    setIsLoading(true);
    try {
      const report = await generateFinalReport(history);
      setMrdContent(report);
      setStep(AppStep.Report);
    } catch (e) {
      alert("生成 MRD 报告失败，请重试。");
    } finally {
      setIsLoading(false);
    }
  };

  // --- PRD Phase Handlers ---

  const handleStartPrdAnalysis = async () => {
    setIsLoading(true);
    try {
      const initialResponse = await startPrdChat(mrdContent);
      const initialMessages: Message[] = [
        {
          id: 'init-ai-prd',
          text: initialResponse,
          sender: Sender.AI,
          timestamp: Date.now()
        }
      ];
      setPrdMessages(initialMessages);
      setStep(AppStep.PrdChat);
    } catch (e) {
      alert("开始 PRD 分析失败，请重试。");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGeneratePrdReport = async (history: Message[]) => {
    setIsLoading(true);
    try {
      const report = await generateFinalPrdReport(history);
      setPrdContent(report);
      setStep(AppStep.PrdReport);
    } catch (e) {
      alert("生成 PRD 报告失败，请重试。");
    } finally {
      setIsLoading(false);
    }
  };

  // --- Utilities ---

  const handleDownloadReport = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleStartOver = () => {
    setStep(AppStep.IdeaInput);
    setUserIdea('');
    setMrdMessages([]);
    setPrdMessages([]);
    setMrdContent('');
    setPrdContent('');
  };

  return (
    <div className="h-full w-full flex flex-col">
      {/* Loading Overlay */}
      {isLoading && (
        <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mb-4"></div>
          <p className="text-slate-600 font-medium animate-pulse">
            {step === AppStep.IdeaInput && "分析师正在准备问题..."}
            {step === AppStep.Chat && "正在起草您的市场需求文档 (MRD)..."}
            {step === AppStep.Report && "正在分析 MRD 以生成产品需求..."}
            {step === AppStep.PrdChat && "正在起草您的产品需求文档 (PRD)..."}
          </p>
        </div>
      )}

      {/* Step 1: Idea Input */}
      {step === AppStep.IdeaInput && (
        <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-brand-50 to-slate-100 p-6">
          <div className="max-w-2xl w-full">
            <div className="text-center mb-10">
              <div className="inline-block p-4 rounded-full bg-brand-100 text-brand-600 mb-4 shadow-inner">
                <i className="fas fa-lightbulb text-3xl"></i>
              </div>
              <h1 className="text-4xl font-extrabold text-slate-900 mb-3 tracking-tight">
                IdeaValidator AI
              </h1>
              <p className="text-slate-600 text-lg">
                将您的初步想法转化为扎实的市场需求文档 (MRD) 和产品需求文档 (PRD)。
              </p>
            </div>

            <div className="bg-white rounded-2xl shadow-xl p-8 border border-slate-100 transform transition-all hover:scale-[1.01]">
              <label htmlFor="idea" className="block text-sm font-semibold text-slate-700 mb-3 uppercase tracking-wide">
                您的产品想法是什么？
              </label>
              <textarea
                id="idea"
                className="w-full h-40 p-4 rounded-xl border border-slate-200 text-slate-700 placeholder-slate-400 focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none resize-none bg-slate-50 transition-all"
                placeholder="例如：一个连接本地农民和城市家庭的移动应用，用于每周的蔬菜盒配送..."
                value={userIdea}
                onChange={(e) => setUserIdea(e.target.value)}
              />
              
              {errorMsg && (
                <div className="mt-4 p-3 bg-red-50 text-red-600 rounded-lg text-sm flex items-center gap-2">
                  <i className="fas fa-exclamation-circle"></i> {errorMsg}
                </div>
              )}

              <button
                onClick={handleStartAnalysis}
                disabled={!userIdea.trim() || isLoading}
                className="mt-6 w-full bg-brand-600 hover:bg-brand-700 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-brand-500/30 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                开始分析 <i className="fas fa-arrow-right"></i>
              </button>
            </div>
            
            <p className="text-center text-slate-400 text-sm mt-8">
              由 DeepSeek V3 提供支持
            </p>
          </div>
        </div>
      )}

      {/* Step 2: MRD Chat */}
      {step === AppStep.Chat && (
        <ChatInterface 
          initialMessages={mrdMessages} 
          onGenerateReport={handleGenerateMrdReport}
          reportType="MRD" 
        />
      )}

      {/* Step 3: MRD Report View */}
      {step === AppStep.Report && (
        <MarkdownView
          content={mrdContent}
          title="市场需求文档 (MRD)"
          onDownload={() => handleDownloadReport(mrdContent, 'market-requirements.md')}
          onNextPhase={handleStartPrdAnalysis}
          onStartOver={handleStartOver}
          nextPhaseLabel="生成 PRD"
        />
      )}

      {/* Step 4: PRD Chat */}
      {step === AppStep.PrdChat && (
        <ChatInterface 
          initialMessages={prdMessages} 
          onGenerateReport={handleGeneratePrdReport}
          reportType="PRD" 
        />
      )}

      {/* Step 5: PRD Report View */}
      {step === AppStep.PrdReport && (
        <MarkdownView
          content={prdContent}
          title="产品需求文档 (PRD)"
          onDownload={() => handleDownloadReport(prdContent, 'product-requirements.md')}
          onNextPhase={handleStartOver}
          onStartOver={handleStartOver}
          nextPhaseLabel="开始新项目"
        />
      )}
    </div>
  );
};

export default App;
