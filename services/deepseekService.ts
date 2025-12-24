import OpenAI from "openai";
import { Message } from "../types";

const DEEPSEEK_MODEL = "deepseek-chat";

// Initialize the API client
const openai = new OpenAI({
  apiKey: process.env.API_KEY,
  baseURL: "https://api.deepseek.com",
  dangerouslyAllowBrowser: true
});

// Internal state to track conversation history
interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

let chatHistory: ChatMessage[] = [];

/**
 * Helper to call OpenAI API
 */
const callDeepSeek = async (messages: ChatMessage[]): Promise<string> => {
  try {
    const completion = await openai.chat.completions.create({
      messages: messages,
      model: DEEPSEEK_MODEL,
      temperature: 0.7,
    });

    return completion.choices[0].message.content || "";
  } catch (error) {
    console.error("Error calling DeepSeek API:", error);
    throw error;
  }
};

/**
 * Starts a new chat session with the initial prompt injection for MRD.
 */
export const startAnalysisChat = async (userIdea: string): Promise<string> => {
  try {
    const systemInstruction = "你是一位资深的高级产品经理和市场分析专家。你的目标是通过交互式访谈帮助用户将其产品想法完善为一份扎实的市场需求文档（MRD）。请保持专业、有洞察力且具有建设性的批评精神。全程请使用中文与用户沟通。";
    
    chatHistory = [
      { role: "system", content: systemInstruction }
    ];

    const initialPrompt = `
我有一个初步想法，想法是：${userIdea}。请你扮演我的高级产品经理，用 MRD（市场需求文档）的框架来帮我澄清方向。
如果我的描述不够清楚、用户不明、场景模糊，请不要替我猜 ，请主动向我提问。采访我。按以下结构分析：
1）核心用户是谁
2）用户的真实痛点是什么
3）现有解决方案 / 竞品有哪些
4）我们相比之下的优势（Value Proposition）
5）市场规模（定性或定量都可以）
6）为什么是现在（Timing）
7）这个点子是否值得做？为什么？先不要下结论，要一步步问我问题，直到我们能共同得到一个清晰、扎实的 MRD。

重要指令：
请一步步采访我。当你认为已经收集了涵盖上述 7 点的足够信息，并且准备好生成最终报告时，请在你的最终回复末尾附上确切的标签 "[REPORT_READY]"。
**不要在第一次回复中输出此标签。** 你必须通过对话来收集细节。
    `;

    // Add user message to history
    chatHistory.push({ role: "user", content: initialPrompt });

    const responseText = await callDeepSeek(chatHistory);

    // Add AI response to history
    chatHistory.push({ role: "assistant", content: responseText });

    return responseText || "聊天启动失败。";
  } catch (error) {
    console.error("Error starting chat:", error);
    throw error;
  }
};

/**
 * Starts a new chat session for PRD based on the generated MRD.
 */
export const startPrdChat = async (mrdContent: string): Promise<string> => {
  try {
    const systemInstruction = "你是一位资深的高级产品经理。你的目标是将市场需求文档（MRD）转化为详细的产品需求文档（PRD）。你需要通过采访用户来澄清功能细节。全程请使用中文。";
    
    chatHistory = [
      { role: "system", content: systemInstruction }
    ];

    const initialPrompt = `
基于我们刚刚确定的 MRD，mrd为：${mrdContent}，请你现在扮演我的资深产品经理（Senior PM），为这个产品撰写一份完整的 PRD（产品需求文档）。如果有信息不清楚，请不要自行假设 
请主动向我提问，采访我，以确保文档准确。PRD 请包含以下结构化内容：
1）功能列表（Feature List / F1 / F2 / F3）
2）核心用户流程（User Flow）
3）必要与可选功能（Must / Should / Could）
4）边界条件（Edge Cases）
5）成功指标 KPI（如何判断我们做对了）请使用清晰、可执行、可交付的语言，不要写空洞描述。
输出格式请保持专业、整洁、结构明确。

重要指令：
请一步步采访我以澄清技术细节和流程。当你认为已经收集了足够的信息来编写完整的 PRD 时，请在你的最终回复末尾附上确切的标签 "[REPORT_READY]"。
**不要在第一次回复中输出此标签。** 你必须先提出澄清问题以确保 PRD 的准确性。
    `;

    chatHistory.push({ role: "user", content: initialPrompt });

    const responseText = await callDeepSeek(chatHistory);
    
    chatHistory.push({ role: "assistant", content: responseText });

    return responseText || "PRD 聊天启动失败。";
  } catch (error) {
    console.error("Error starting PRD chat:", error);
    throw error;
  }
};


/**
 * Sends a user message to the active chat session.
 */
export const sendChatMessage = async (text: string): Promise<string> => {
  if (chatHistory.length === 0) {
    throw new Error("Chat session not initialized.");
  }

  try {
    chatHistory.push({ role: "user", content: text });
    
    const responseText = await callDeepSeek(chatHistory);
    
    chatHistory.push({ role: "assistant", content: responseText });

    return responseText || "";
  } catch (error) {
    console.error("Error sending message:", error);
    throw error;
  }
};

/**
 * Generates the final MRD report based on the conversation history.
 */
export const generateFinalReport = async (ignoredHistory: Message[]): Promise<string> => {
  if (chatHistory.length === 0) {
     throw new Error("Chat session lost.");
  }

  const reportPrompt = `
    基于以上的完整访谈和分析，请使用标准 Markdown 格式用**中文**编写一份全面的 **市场需求文档 (MRD)**。
    
    报告应结构专业，包含以下部分：
    # 市场需求文档: [产品名称/想法]
    ## 1. 执行摘要 (Executive Summary)
    ## 2. 目标受众 (User Persona)
    ## 3. 问题陈述与痛点 (Problem Statement)
    ## 4. 现有解决方案与竞品分析 (Competitive Analysis)
    ## 5. 独特价值主张 (Unique Value Proposition)
    ## 6. 市场机会与时机 (Market Opportunity & Timing)
    ## 7. 结论与建议 (Conclusion & Recommendation)
    
    请使用清晰的标题、要点和粗体文本以提高可读性。
  `;

  try {
    // Note: We don't necessarily want to add the report prompt to the history permanently if the user wants to continue chatting,
    // but typically report generation is the end.
    // However, original implementation seemed to just send a message.
    
    chatHistory.push({ role: "user", content: reportPrompt });
    
    const responseText = await callDeepSeek(chatHistory);
    
    chatHistory.push({ role: "assistant", content: responseText });

    return responseText || "生成报告失败。";
  } catch (error) {
    console.error("Error generating report:", error);
    throw error;
  }
};

/**
 * Generates the final PRD report.
 */
export const generateFinalPrdReport = async (ignoredHistory: Message[]): Promise<string> => {
  if (chatHistory.length === 0) {
     throw new Error("Chat session lost.");
  }

  const reportPrompt = `
    基于关于 PRD 的访谈，请使用标准 Markdown 格式用**中文**编写一份全面的 **产品需求文档 (PRD)**。
    
    报告应遵循以下结构：
    # 产品需求文档 (PRD)
    ## 1. 功能列表 (优先级排序)
    ## 2. 核心用户流程 (Core User Flow)
    ## 3. 功能需求 (必须/应该/可以 - Must/Should/Could)
    ## 4. 边界情况与限制 (Edge Cases & Constraints)
    ## 5. 成功指标 (KPIs)
    
    确保语言对开发人员和设计师具有可执行性。
  `;

  try {
    chatHistory.push({ role: "user", content: reportPrompt });
    
    const responseText = await callDeepSeek(chatHistory);
    
    chatHistory.push({ role: "assistant", content: responseText });

    return responseText || "生成 PRD 报告失败。";
  } catch (error) {
    console.error("Error generating PRD report:", error);
    throw error;
  }
};
