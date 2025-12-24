export enum Sender {
  User = 'user',
  AI = 'ai'
}

export interface Message {
  id: string;
  text: string;
  sender: Sender;
  timestamp: number;
}

export enum AppStep {
  IdeaInput = 'IDEA_INPUT',
  Chat = 'CHAT', // MRD Chat
  Report = 'REPORT', // MRD Report
  PrdChat = 'PRD_CHAT',
  PrdReport = 'PRD_REPORT'
}

export interface ChatState {
  messages: Message[];
  isTyping: boolean;
}