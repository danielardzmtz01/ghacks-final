import { GoogleGenAI, Type, Modality } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

// Create a separate instance for Veo that can be re-initialized with the user's key
export const getVeoAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY || process.env.GEMINI_API_KEY || "" });

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

export async function generateQuizQuestions(certificationTitle: string, chapterTitle: string, chapterSummary: string, keyConcepts: string[] = [], count: number = 5, isRetry: boolean = false): Promise<QuizQuestion[]> {
  const prompt = `Generate ${count} multiple-choice questions for a ${certificationTitle} certification study guide based on the following chapter:
  
  Chapter: ${chapterTitle}
  Summary: ${chapterSummary}
  Key Concepts: ${keyConcepts.join(", ")}
  
  ${isRetry ? "This is a retry. Generate DIFFERENT questions than before, but follow the exact same order of topics/concepts to assess the same areas." : "Distribute the questions evenly across the key concepts, following the order of the concepts."}
  
  The questions should be challenging and similar to what would appear on a ${certificationTitle} exam.
  
  CRITICAL: The explanation for EACH question MUST include a Markdown link to a verified site (e.g., [Google Cloud Docs](https://cloud.google.com/...)), preferably but not limited to Google Cloud documentation and Google Skills page for learning paths, lessons, or labs. You can also include other type of links if they are relevant and from verified sites. Use the googleSearch tool to find the most up-to-date and relevant links.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              minItems: 4,
              maxItems: 4
            },
            correctAnswer: { type: Type.INTEGER, description: "Index of the correct option (0-3)" },
            explanation: { type: Type.STRING, description: "Explanation of the correct answer, MUST include a link to verified documentation." }
          },
          required: ["question", "options", "correctAnswer", "explanation"]
        }
      },
      tools: [{ googleSearch: {} }]
    }
  });

  try {
    const questions: QuizQuestion[] = JSON.parse(response.text || "[]");
    return questions.map(q => {
      const optionsWithIndex = q.options.map((opt, idx) => ({ text: opt, isCorrect: idx === q.correctAnswer }));
      for (let i = optionsWithIndex.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [optionsWithIndex[i], optionsWithIndex[j]] = [optionsWithIndex[j], optionsWithIndex[i]];
      }
      return {
        ...q,
        options: optionsWithIndex.map(o => o.text),
        correctAnswer: optionsWithIndex.findIndex(o => o.isCorrect)
      };
    });
  } catch (e) {
    console.error("Failed to parse quiz questions", e);
    return [];
  }
}

export async function generateFinalQuizFeedback(certificationTitle: string, score: number, total: number, incorrectQuestions: {question: string, correctAnswer: string, userAnswer: string}[]): Promise<string> {
  const prompt = `The user just completed the final quiz for the ${certificationTitle} certification.
  They scored ${score} out of ${total}.
  
  Here are the questions they got wrong:
  ${incorrectQuestions.map(q => `
  Question: ${q.question}
  Correct Answer: ${q.correctAnswer}
  User Answer: ${q.userAnswer}
  `).join('\n')}
  
  Please provide a brief, encouraging feedback summary of their performance. 
  Then, based on the questions they got wrong, provide a list of specific topics they need to study more.
  CRITICAL: For each topic, you MUST provide a Markdown link to a verified site (e.g., [Google Cloud Docs](https://cloud.google.com/...)), preferably Google Cloud documentation or Google Skills page. Use the googleSearch tool to find the most up-to-date and relevant links.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      tools: [{ googleSearch: {} }]
    }
  });

  let text = response.text || "I'm sorry, I couldn't generate feedback.";
  
  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (chunks && chunks.length > 0) {
    text += "\n\n### Suggested Study Links\n";
    const uniqueUrls = new Set<string>();
    chunks.forEach((chunk: any) => {
      if (chunk.web?.uri && chunk.web?.title && !uniqueUrls.has(chunk.web.uri)) {
        uniqueUrls.add(chunk.web.uri);
        text += `- [${chunk.web.title}](${chunk.web.uri})\n`;
      }
    });
  }

  return text;
}

export async function askTutor(question: string, context: string, certificationTitle?: string, learningStyle: string = 'Reading'): Promise<string> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ 
      parts: [{ 
        text: `You are an expert ${certificationTitle || 'Google Cloud'} tutor. Your goal is to teach the student effectively.
        
        CERTIFICATION: ${certificationTitle || 'Google Cloud'}
        LEARNING STYLE: ${learningStyle}
        CHAPTER CONTEXT: ${context}
        
        STUDENT QUESTION: ${question}` 
      }] 
    }],
    config: {
      systemInstruction: `You are a world-class ${certificationTitle || 'Google Cloud'} tutor. When teaching: 
      1. Explain complex concepts using analogies. 
      2. Break down relevant GCP services into 'When to use' and 'Key features'. 
      3. Provide small code snippets or SQL examples where relevant. 
      4. Ask the student a follow-up question at the end to check their understanding. 
      5. Use Markdown for clear formatting.
      6. IMPORTANT: If you use tables, ensure they follow standard Markdown syntax with each row on its own line. Never use double pipes "||" to separate rows.
      7. ALWAYS stay within the context of the ${certificationTitle || 'Google Cloud'} certification. Do not mention other certifications unless explicitly asked.
      8. Tailor your explanation to a ${learningStyle} learner. If 'Visual diagrams', use Mermaid.js code blocks. If 'Video', use timestamps and visual descriptions. If 'Practice-focused', provide CLI commands or console steps.
      9. CRITICAL: All generated content and suggested material MUST include a Markdown link to a verified site (e.g., [Google Cloud Docs](https://cloud.google.com/...)), preferably but not limited to Google Cloud documentation and Google Skills page for learning paths, lessons, or labs. You can also include other type of links if they are relevant and from verified sites. Use the googleSearch tool to find the most up-to-date and relevant links.`,
      tools: [{ googleSearch: {} }]
    }
  });

  let text = response.text || "I'm sorry, I couldn't generate a response.";
  
  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (chunks && chunks.length > 0) {
    text += "\n\n### References\n";
    const uniqueUrls = new Set<string>();
    chunks.forEach((chunk: any) => {
      if (chunk.web?.uri && chunk.web?.title && !uniqueUrls.has(chunk.web.uri)) {
        uniqueUrls.add(chunk.web.uri);
        text += `- [${chunk.web.title}](${chunk.web.uri})\n`;
      }
    });
  }

  return text;
}

export async function generateStudyContent(certificationTitle: string, chapterTitle: string, chapterSummary: string, keyConcepts: string[], learningStyle: string = 'Reading', userFeedback?: string): Promise<string> {
  let prompt = `Generate a highly structured, professional study guide for the following chapter of the ${certificationTitle} certification.
  
  Chapter: ${chapterTitle}
  Summary: ${chapterSummary}
  Key Concepts: ${keyConcepts.join(", ")}
  
  ADAPT FOR LEARNING STYLE: ${learningStyle}
  `;

  if (userFeedback) {
    prompt += `
  USER FEEDBACK FROM PREVIOUS SECTION: "${userFeedback}"
  
  CRITICAL INSTRUCTION: The user provided the feedback above. You MUST adjust the content, style, depth, or formatting of this study guide to directly address and incorporate their feedback. If they asked for more examples, provide them. If they asked for simpler explanations, simplify the text. If they asked for a different tone, change it accordingly.
  `;
  }

  prompt += `
  The guide should be visually organized for effective learning. Use the following structure:
  
  # ${chapterTitle}
  
  ## 🎯 Executive Summary
  A concise overview of why this chapter is critical for the exam.
  
  ${learningStyle === 'Video' ? `
  ## 🎥 Video Study Session: ${chapterTitle}
  [VIDEO OUTLINE]
  0:00 - 2:00: Introduction to ${chapterTitle}
  2:00 - 5:00: Deep Dive into ${keyConcepts[0]}
  5:00 - 8:00: Understanding ${keyConcepts[1]}
  ...
  
  ### 📝 Video Script Highlights
  Provide key talking points as if this were a video script. Use timestamps and visual cues.
  ` : ''}
  
  ${learningStyle === 'Visual diagrams' ? `
  ## 🖼️ Visual Architecture & Flows
  Provide detailed Mermaid.js diagram code blocks for the core architectures in this chapter. 
  Also provide text-based visual descriptions for complex flows.
  ` : ''}
  
  ${learningStyle === 'Practice-focused' ? `
  ## 🛠️ Hands-on Lab: ${chapterTitle}
  Provide a step-by-step practice lab that the student can perform in the GCP Console to master these concepts.
  ` : ''}

  ## 🧠 Deep Dive: Core Concepts
  For each key concept (${keyConcepts.join(", ")}), provide:
  - **Definition**: A clear, technical explanation.
  - **Why it matters**: The exam-relevant significance.
  - **GCP Implementation**: How it's actually used in Google Cloud.
  
  ## 🏗️ Architecture & Design Patterns
  Describe common design patterns or architectural flows. ${learningStyle === 'Visual diagrams' ? 'Use Mermaid.js code blocks extensively.' : 'Use clear step-by-step lists.'}
  
  ## 📊 Comparison & Selection Criteria
  Create a Markdown table comparing similar services or options.
  
  IMPORTANT: Markdown tables MUST have one row per line. Do NOT combine rows on the same line.
  
  ## 💡 Best Practices & Common Pitfalls
  - **Do**: Recommended approaches.
  - **Don't**: Common mistakes to avoid on the exam.
  
  ## 🛠️ Quick Reference: GCP Services
  A table listing the key services involved, their primary use case, and a 'pro-tip' for the exam.
  
  Use Markdown for clear formatting with headers, bold text, lists, tables, and code blocks where appropriate. Use emojis to make sections distinct.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      systemInstruction: `You are a world-class Google Cloud expert and technical writer. Your goal is to create the most effective, visually structured study material for ${certificationTitle}, specifically tailored for a ${learningStyle} learner. 
      
      CRITICAL FORMATTING RULES:
      1. Use clear headings (H1, H2, H3).
      2. Use bold text for key terms.
      3. Use tables for comparisons.
      4. IMPORTANT: Markdown tables MUST follow standard syntax with each row on its own line. Never use double pipes "||" to separate rows.
      5. Use bullet points for lists.
      6. Use blockquotes for 'Exam Tips'.
      7. Use code blocks for SQL, CLI commands, or snippets.
      8. If the user is a 'Visual diagrams' learner, use Mermaid.js code blocks (e.g., \`\`\`mermaid) to describe architectures.
      9. If the user is a 'Video' learner, structure the content like a video script with timestamps.
      10. Ensure there is ample whitespace between sections.
      11. Use emojis to visually anchor different sections.
      12. CRITICAL: All generated content and suggested material MUST include a Markdown link to a verified site (e.g., [Google Cloud Docs](https://cloud.google.com/...)), preferably but not limited to Google Cloud documentation and Google Skills page for learning paths, lessons, or labs. You can also include other type of links if they are relevant and from verified sites. Use the googleSearch tool to find the most up-to-date and relevant links.
      
      Tone: Professional, authoritative, yet encouraging.`,
      tools: [{ googleSearch: {} }]
    }
  });

  let text = response.text || "Failed to generate study content. Please try again.";
  
  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (chunks && chunks.length > 0) {
    text += "\n\n## 🔗 Verified References & Further Reading\n";
    const uniqueUrls = new Set<string>();
    chunks.forEach((chunk: any) => {
      if (chunk.web?.uri && chunk.web?.title && !uniqueUrls.has(chunk.web.uri)) {
        uniqueUrls.add(chunk.web.uri);
        text += `- [${chunk.web.title}](${chunk.web.uri})\n`;
      }
    });
  }

  return text;
}

export async function generateAudioScript(certificationTitle: string, chapterTitle: string, chapterSummary: string, keyConcepts: string[]): Promise<string> {
  const prompt = `Create a detailed, conversational audio script for a study session about "${chapterTitle}" for the "${certificationTitle}" certification. 
  
  Chapter Summary: ${chapterSummary}
  Key Concepts: ${keyConcepts.join(", ")}
  
  The script should be professional, clear, and engaging. It should feel like a high-quality educational podcast.
  Structure:
  1. Welcome and Introduction to the topic.
  2. Deep dive into each key concept with real-world examples.
  3. Critical exam tips for these specific topics.
  4. Conclusion and encouragement.
  
  IMPORTANT: Provide ONLY the spoken text. Do not include [Intro Music], [Speaker Name], or stage directions. 
  Aim for approximately 600-800 words to provide a substantial 4-5 minute audio experience.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts: [{ text: prompt }] }],
  });

  return response.text || chapterSummary;
}

export async function generateAudio(text: string, certificationTitle: string = 'Google Cloud'): Promise<string | undefined> {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: `Read this study summary for the ${certificationTitle} certification clearly and professionally: ${text}` }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });

  return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
}

export async function startVideoGeneration(prompt: string) {
  const veoAi = getVeoAI();
  const operation = await veoAi.models.generateVideos({
    model: 'veo-3.1-fast-generate-preview',
    prompt: `${prompt}. The video should be a high-quality educational animation or professional presentation style, visually explaining the concepts clearly.`,
    config: {
      numberOfVideos: 1,
      resolution: '720p',
      aspectRatio: '16:9'
    }
  });
  return operation;
}

export async function pollVideoOperation(operation: any) {
  const veoAi = getVeoAI();
  return await veoAi.operations.getVideosOperation({ operation });
}
