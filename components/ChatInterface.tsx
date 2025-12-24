import React, { useState, useEffect, useRef } from 'react';
import { Message, Sender } from '../types';
import { sendChatMessage } from '../services/deepseekService';

interface ChatInterfaceProps {
  initialMessages: Message[];
  onGenerateReport: (history: Message[]) => void;
  reportType?: string; // 'MRD' or 'PRD'
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ 
  initialMessages, 
  onGenerateReport, 
  reportType = 'MRD' 
}) => {
  // Initialize state by processing initialMessages to strip tags if present.
  // This prevents the tag from flashing on screen.
  const [messages, setMessages] = useState<Message[]>(() => {
    return initialMessages.map(msg => {
      if (msg.sender === Sender.AI && msg.text.includes('[REPORT_READY]')) {
        return { ...msg, text: msg.text.replace('[REPORT_READY]', '').trim() };
      }
      return msg;
    });
  });

  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  
  // Initialize ready state.
  const [isReportReady, setIsReportReady] = useState(() => {
    if (initialMessages.length > 0) {
      const lastMsg = initialMessages[initialMessages.length - 1];
      if (lastMsg.sender === Sender.AI && lastMsg.text.includes('[REPORT_READY]')) {
        return true;
      }
    }
    return false;
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      text: inputValue,
      sender: Sender.User,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMsg]);
    setInputValue('');
    setIsTyping(true);
    setIsReportReady(false); // Reset ready state while typing new info

    try {
      const rawResponseText = await sendChatMessage(userMsg.text);
      
      let displayText = rawResponseText;
      let readySignal = false;

      if (rawResponseText.includes('[REPORT_READY]')) {
        readySignal = true;
        displayText = rawResponseText.replace('[REPORT_READY]', '').trim();
      }

      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        text: displayText,
        sender: Sender.AI,
        timestamp: Date.now()
      };
      
      setMessages(prev => [...prev, aiMsg]);
      
      if (readySignal) {
        setIsReportReady(true);
      }

    } catch (error) {
      console.error(error);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 relative">
      {/* Header */}
      <div className="flex-none bg-white border-b border-slate-200 p-4 shadow-sm z-10 flex justify-between items-center">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <i className="fas fa-robot text-brand-500"></i> 创意分析师 ({reportType})
          </h2>
          <p className="text-xs text-slate-500">正在通过 AI 完善您的需求</p>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 scrollbar-hide pb-32">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex w-full ${msg.sender === Sender.User ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] md:max-w-[70%] rounded-2xl p-4 shadow-sm text-sm md:text-base leading-relaxed whitespace-pre-wrap ${
                msg.sender === Sender.User
                  ? 'bg-brand-600 text-white rounded-br-none'
                  : 'bg-white text-slate-800 border border-slate-200 rounded-bl-none'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start w-full">
            <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-none p-4 shadow-sm flex gap-1 items-center h-12">
              <div className="w-2 h-2 bg-slate-400 rounded-full typing-dot"></div>
              <div className="w-2 h-2 bg-slate-400 rounded-full typing-dot"></div>
              <div className="w-2 h-2 bg-slate-400 rounded-full typing-dot"></div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Popup Report Button */}
      {isReportReady && (
        <div className="absolute bottom-[90px] left-0 right-0 px-4 flex justify-center z-20 pointer-events-none">
          <div className="animate-slide-up w-full max-w-lg pointer-events-auto">
             <div className="bg-gradient-to-r from-brand-600 to-brand-500 text-white p-5 rounded-2xl shadow-2xl flex flex-col items-center text-center pulse-glow border border-brand-400">
                <div className="mb-3 text-2xl">
                  <i className="fas fa-check-circle"></i>
                </div>
                <h3 className="text-lg font-bold mb-1">分析完成！</h3>
                <p className="text-brand-50 text-sm mb-4">我们已经收集了足够的信息来构建您的 {reportType}。</p>
                <button 
                  onClick={() => onGenerateReport(messages)}
                  className="bg-white text-brand-700 hover:bg-slate-50 font-bold py-3 px-8 rounded-xl transition-colors shadow-sm w-full"
                >
                  生成 {reportType}
                </button>
             </div>
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="flex-none bg-white p-4 border-t border-slate-200 z-30">
        <div className="max-w-4xl mx-auto flex gap-3">
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isReportReady ? `分析完成。点击“生成 ${reportType}”或继续聊天...` : "请输入您的回答..."}
            disabled={isTyping}
            className="flex-1 border border-slate-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent resize-none h-[60px] max-h-[120px] text-slate-700 disabled:opacity-50"
          />
          <button
            onClick={handleSendMessage}
            disabled={!inputValue.trim() || isTyping}
            className="bg-brand-600 text-white rounded-xl w-14 h-[60px] flex items-center justify-center hover:bg-brand-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            <i className="fas fa-paper-plane text-lg"></i>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;