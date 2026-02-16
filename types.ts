
export enum AppStatus {
  IDLE = 'IDLE',
  UPLOADING = 'UPLOADING',
  ANALYZING = 'ANALYZING',
  GENERATING_SCRIPT = 'GENERATING_SCRIPT',
  GENERATING_AUDIO = 'GENERATING_AUDIO',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export type PodcastDuration = '5' | '7' | '10';
export type Language = 'en' | 'fr';
export type SpeakerId = 'Amina' | 'Yusuf' | 'Abdillah';

export interface PodcastScript {
  title: string;
  language: Language;
  lessons: string[];
  conclusion: string;
  segments: {
    speaker: SpeakerId;
    text: string;
  }[];
}

export interface ProcessingStep {
  status: AppStatus;
  label: string;
  description: string;
}
