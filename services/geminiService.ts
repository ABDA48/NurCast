
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { PodcastDuration, PodcastScript, Language, SpeakerId } from "../types";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

function decodeBase64(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function decodeAudioBuffer(
  base64Data: string,
  ctx: AudioContext
): Promise<AudioBuffer> {
  const data = decodeBase64(base64Data);
  const dataInt16 = new Int16Array(data.buffer);
  const numChannels = 1;
  const sampleRate = 24000;
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export async function generatePodcastScript(
  fileBase64: string,
  mimeType: string,
  duration: PodcastDuration,
  language: Language,
  selectedSpeakers: SpeakerId[]
): Promise<PodcastScript> {
  const ai = getAI();
  const langName = language === 'fr' ? 'French' : 'English';
  
  const speakerDescriptions = {
    Amina: "Amina (Female voice, soft, curious, intellectual)",
    Yusuf: "Yusuf (Male voice, energetic, hosting style)",
    Abdillah: "Abdillah (Male voice, calm, scholarly tone)"
  };

  const activeSpeakers = selectedSpeakers.map(id => speakerDescriptions[id]).join(", ");

  const systemInstruction = `
    You are an expert Islamic media producer. Create an engaging, high-quality podcast script in ${langName} titled "Voices of Wisdom".
    
    Participants: Use ONLY these characters: ${activeSpeakers}. 
    Note: You MUST alternate between exactly 2 speakers.
    
    CRITICAL CONSTRAINT: Amina MUST always be the first person to speak.
    
    Structure:
    1. Opening: Amina starts by welcoming the listeners to the "Voices of Wisdom" podcast.
    2. Introduction: 'Assalamu Alaikum wa Rahmatullahi wa Barakatuh', Hamd, and Salawat.
    3. Dialogue: A natural, scholarly conversation based strictly on the uploaded document.
    4. Lessons: Extract 3-5 clear, actionable lessons from the text.
    5. Closing: At the very end of the dialogue, thank the audience for listening and give a proper Islamic goodbye (e.g., Ma'assalama, Fi Amanillah).
    6. Conclusion: A powerful, reflective summary in the conclusion field.
    
    Rules:
    - NO REPETITIONS of facts or phrases.
    - Ensure the conversation flows naturally.
    - Incorporate proper Islamic Adab (etiquette).
    - Match the target duration of ${duration} minutes.
    - Use phonetic spelling for Arabic terms within ${langName} context for better AI pronunciation.
  `;

  const prompt = `
    Analyze the attached document and generate a complete podcast script in ${langName} for ${duration} minutes for our podcast "Voices of Wisdom".
    Extract the core lessons and provide a definitive conclusion at the end.
    Participants: ${selectedSpeakers.join(", ")}.
    Remember: Amina speaks first.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: [
      {
        parts: [
          { inlineData: { data: fileBase64, mimeType } },
          { text: prompt }
        ]
      }
    ],
    config: {
      thinkingConfig: { thinkingBudget: 32768 },
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          lessons: { type: Type.ARRAY, items: { type: Type.STRING } },
          conclusion: { type: Type.STRING },
          segments: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                speaker: { type: Type.STRING, enum: ["Amina", "Yusuf", "Abdillah"] },
                text: { type: Type.STRING }
              },
              required: ["speaker", "text"]
            }
          }
        },
        required: ["title", "lessons", "conclusion", "segments"]
      }
    }
  });

  const parsed = JSON.parse(response.text || '{}');
  return { ...parsed, language };
}

export async function generatePodcastAudio(script: PodcastScript): Promise<string> {
  const ai = getAI();
  
  // Find which speakers are actually used in the script
  const speakersInScript = Array.from(new Set(script.segments.map(s => s.speaker)));
  
  // The API requires exactly 2 speaker configurations
  if (speakersInScript.length !== 2) {
    throw new Error(`The TTS model requires exactly 2 speakers, but the script contains ${speakersInScript.length}.`);
  }

  const fullText = script.segments
    .map(s => `${s.speaker}: ${s.text}`)
    .join('\n\n') + `\n\nConclusion: ${script.conclusion}`;

  const langContext = script.language === 'fr' 
    ? "The dialogue is in French. Maintain sacred Arabic pronunciation for Islamic terms."
    : "The dialogue is in English. Maintain sacred Arabic pronunciation for Islamic terms.";

  const voiceMapping: Record<SpeakerId, string> = {
    Amina: 'Kore',
    Yusuf: 'Puck',
    Abdillah: 'Fenrir'
  };

  const speakerVoiceConfigs = speakersInScript.map(sid => ({
    speaker: sid,
    voiceConfig: { prebuiltVoiceConfig: { voiceName: voiceMapping[sid] } }
  }));

  const prompt = `Convert this podcast script into a high-fidelity "Audio LM" experience for the podcast "Voices of Wisdom". 
  
  ${langContext}
  
  Voice Characterization:
  - Amina: Gentle female voice.
  - Yusuf: Warm male voice.
  - Abdillah: Resonant, scholarly male voice.
  
  Script:
  ${fullText}`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        multiSpeakerVoiceConfig: {
          speakerVoiceConfigs: speakerVoiceConfigs
        }
      }
    }
  });

  const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!audioData) throw new Error("Audio synthesis failed.");
  
  return audioData;
}
