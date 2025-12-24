import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownViewProps {
  content: string;
  title: string;
  onDownload: () => void;
  onNextPhase: () => void;
  onStartOver: () => void;
  nextPhaseLabel: string;
}

const MarkdownView: React.FC<MarkdownViewProps> = ({ 
  content, 
  title, 
  onDownload, 
  onNextPhase, 
  onStartOver,
  nextPhaseLabel 
}) => {
  return (
    <div className="flex flex-col h-full bg-slate-50">
      {/* Header */}
      <div className="flex-none bg-white border-b border-slate-200 p-4 shadow-sm z-10 flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center text-brand-600">
            <i className="fas fa-file-alt text-xl"></i>
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800">{title}</h2>
            <p className="text-xs text-slate-500">由 IdeaValidator AI 生成</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
           <button
            onClick={onStartOver}
            className="px-4 py-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors text-sm font-medium"
          >
            <i className="fas fa-redo mr-2"></i> 重新开始
          </button>
          <button
            onClick={onDownload}
            className="px-4 py-2 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 hover:text-brand-600 hover:border-brand-300 rounded-lg transition-all text-sm font-medium shadow-sm flex items-center gap-2"
          >
            <i className="fas fa-download"></i> 下载文档
          </button>
        </div>
      </div>

      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8 scrollbar-hide">
        <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 p-8 md:p-12 min-h-[500px]">
          <div className="markdown-body prose prose-slate max-w-none prose-headings:font-bold prose-h1:text-3xl prose-h2:text-2xl prose-h3:text-xl prose-a:text-brand-600 hover:prose-a:text-brand-700">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {content}
            </ReactMarkdown>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex-none bg-white border-t border-slate-200 p-4 z-10">
        <div className="max-w-4xl mx-auto flex justify-end">
          <button
            onClick={onNextPhase}
            className="bg-brand-600 hover:bg-brand-700 text-white font-bold py-3 px-8 rounded-xl transition-all shadow-lg shadow-brand-500/30 flex items-center gap-2 transform hover:-translate-y-0.5"
          >
            {nextPhaseLabel} <i className="fas fa-arrow-right"></i>
          </button>
        </div>
      </div>
    </div>
  );
};

export default MarkdownView;
