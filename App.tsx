
import React, { useState, useMemo } from 'react';
import { AppStatus, PodcastDuration, PodcastScript, Language, SpeakerId } from './types';
import { generatePodcastScript, generatePodcastAudio, decodeAudioBuffer } from './services/geminiService';
import { ProcessTracker } from './components/ProcessTracker';
import { PodcastPlayer } from './components/PodcastPlayer';

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [duration, setDuration] = useState<PodcastDuration>('5');
  const [language, setLanguage] = useState<Language>('en');
  // Defaulting to Amina and Abdillah to encourage the user to use Amina as the starter
  const [selectedSpeakers, setSelectedSpeakers] = useState<SpeakerId[]>(['Amina', 'Abdillah']);
  const [file, setFile] = useState<File | null>(null);
  const [script, setScript] = useState<PodcastScript | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showArchitecture, setShowArchitecture] = useState(false);

  const i18n = useMemo(() => ({
    en: {
      tag: "High-Fidelity Islamic Audio LM",
      welcome: "Voices of Wisdom",
      subtitle: "Experience profound scholarly dialogue. Amina will introduce the session.",
      uploadLabel: "Upload Islamic Document",
      durationLabel: "Episode Length",
      langLabel: "Dialogue Language",
      speakersLabel: "Choose exactly 2 Personages",
      generateBtn: "Generate Voices of Wisdom Podcast",
      startNew: "Start New Session",
      mins: "MINS",
      errorPrefix: "Error: ",
      minSpeakers: "Please select exactly 2 personages. Amina must be one for the best intro."
    },
    fr: {
      tag: "Audio LM Islamique Haute Fidélité",
      welcome: "Voices of Wisdom",
      subtitle: "Vivez un dialogue savant profond. Amina introduira la session.",
      uploadLabel: "Téléverser un Document Islamique",
      durationLabel: "Durée de l'Épisode",
      langLabel: "Langue du Dialogue",
      speakersLabel: "Choisir exactement 2 Personnages",
      generateBtn: "Générer le Podcast Voices of Wisdom",
      startNew: "Nouvelle Session",
      mins: "MINS",
      errorPrefix: "Erreur : ",
      minSpeakers: "Veuillez sélectionner exactement 2 personnages."
    }
  }[language]), [language]);

  const toggleSpeaker = (id: SpeakerId) => {
    setSelectedSpeakers(prev => {
      if (prev.includes(id)) {
        return prev.filter(s => s !== id);
      } else {
        if (prev.length >= 2) {
          return [prev[1], id];
        }
        return [...prev, id];
      }
    });
  };

  const startGeneration = async () => {
    if (!file) return setError(language === 'fr' ? "Document manquant." : "File missing.");
    if (selectedSpeakers.length !== 2) return setError(i18n.minSpeakers);

    try {
      setStatus(AppStatus.ANALYZING);
      setError(null);
      
      const base64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(file!);
        reader.onload = () => resolve((reader.result as string).split(',')[1]);
      });
      
      setStatus(AppStatus.GENERATING_SCRIPT);
      const generatedScript = await generatePodcastScript(base64, file.type, duration, language, selectedSpeakers);
      setScript(generatedScript);

      setStatus(AppStatus.GENERATING_AUDIO);
      const audioBase64 = await generatePodcastAudio(generatedScript);
      
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const decodedBuffer = await decodeAudioBuffer(audioBase64, audioCtx);
      const url = bufferToWavUrl(decodedBuffer);
      setAudioUrl(url);

      setStatus(AppStatus.COMPLETED);
    } catch (err: any) {
      console.error(err);
      setError(`${i18n.errorPrefix}${err.message || 'Unknown error'}`);
      setStatus(AppStatus.ERROR);
    }
  };

  const bufferToWavUrl = (buffer: AudioBuffer): string => {
    const length = buffer.length * 2 + 44;
    const arrayBuffer = new ArrayBuffer(length);
    const view = new DataView(arrayBuffer);
    const writeString = (v: DataView, o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    
    writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + buffer.length * 2, true);
    writeString(view, 8, 'WAVE');
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, buffer.sampleRate, true);
    view.setUint32(28, buffer.sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(view, 36, 'data');
    view.setUint32(40, buffer.length * 2, true);
    
    const channelData = buffer.getChannelData(0);
    for (let i = 0; i < channelData.length; i++) {
      const sample = Math.max(-1, Math.min(1, channelData[i]));
      view.setInt16(44 + i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
    }
    return URL.createObjectURL(new Blob([arrayBuffer], { type: 'audio/wav' }));
  };

  const reset = () => { setFile(null); setScript(null); setAudioUrl(null); setStatus(AppStatus.IDLE); setError(null); };

  return (
    <div className="min-h-screen pb-20 bg-[#fdfbf7]">
      <header className="bg-white/80 backdrop-blur-md sticky top-0 z-50 border-b border-emerald-100 py-4 px-6 shadow-sm">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-emerald-800 rounded-xl flex items-center justify-center text-white text-2xl shadow-xl">🕌</div>
            <div>
              <h1 className="text-2xl font-black text-emerald-950 leading-none">NurCast</h1>
              <p className="text-[10px] text-emerald-600 font-bold uppercase tracking-widest mt-1">{i18n.tag}</p>
            </div>
          </div>
          <div className="flex bg-stone-100 rounded-full p-1 border border-stone-200">
             <button onClick={() => setLanguage('en')} className={`px-3 py-1 rounded-full text-xs font-black transition-all ${language === 'en' ? 'bg-white text-emerald-800 shadow-sm' : 'text-stone-400'}`}>EN</button>
             <button onClick={() => setLanguage('fr')} className={`px-3 py-1 rounded-full text-xs font-black transition-all ${language === 'fr' ? 'bg-white text-emerald-800 shadow-sm' : 'text-stone-400'}`}>FR</button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        {status === AppStatus.IDLE || status === AppStatus.ERROR ? (
          <div className="max-w-3xl mx-auto bg-white p-10 rounded-[3rem] shadow-2xl border border-emerald-50 text-center">
            <h2 className="text-4xl font-black text-emerald-950 mb-3 font-arabic">{i18n.welcome}</h2>
            <p className="text-emerald-700/60 font-medium mb-10">{i18n.subtitle}</p>

            <div className="space-y-8 text-left">
              <div className="relative group">
                <input type="file" accept=".pdf,.txt,.docx" onChange={(e) => setFile(e.target.files?.[0] || null)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
                <div className={`p-10 border-4 border-dashed rounded-3xl transition-all ${file ? 'border-emerald-500 bg-emerald-50/50' : 'border-stone-200 group-hover:border-emerald-300'}`}>
                  {file ? <div className="text-emerald-800 font-black flex items-center justify-center gap-3">📄 {file.name}</div> : <div className="text-center font-black text-emerald-800">{i18n.uploadLabel}</div>}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <label className="text-xs font-black text-emerald-900 mb-3 block uppercase tracking-widest">{i18n.durationLabel}</label>
                  <div className="grid grid-cols-3 gap-2 bg-stone-100 p-1 rounded-xl">
                    {['5', '7', '10'].map(d => (
                      <button key={d} onClick={() => setDuration(d as any)} className={`py-2 rounded-lg font-black text-xs ${duration === d ? 'bg-emerald-800 text-white shadow-md' : 'text-stone-500'}`}>{d} {i18n.mins}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-black text-emerald-900 mb-3 block uppercase tracking-widest">{i18n.speakersLabel}</label>
                  <div className="grid grid-cols-3 gap-2 bg-stone-100 p-1 rounded-xl">
                    {(['Amina', 'Yusuf', 'Abdillah'] as SpeakerId[]).map(id => (
                      <button key={id} onClick={() => toggleSpeaker(id)} className={`py-2 rounded-lg font-black text-[10px] ${selectedSpeakers.includes(id) ? 'bg-emerald-800 text-white shadow-md ring-2 ring-emerald-400' : 'text-stone-500'}`}>
                        {id === 'Amina' ? '🧕' : id === 'Yusuf' ? '🎙️' : '🕌'} {id.toUpperCase()}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-stone-400 mt-2 italic font-medium">Exactly 2 speakers required. Select Amina to have her speak first.</p>
                </div>
              </div>

              {error && <div className="bg-red-50 text-red-600 p-5 rounded-2xl text-xs font-bold border border-red-100">{error}</div>}

              <button onClick={startGeneration} disabled={!file || selectedSpeakers.length !== 2 || status !== AppStatus.IDLE} className="w-full py-5 rounded-2xl bg-emerald-600 text-white font-black text-xl shadow-xl hover:bg-emerald-700 hover:-translate-y-1 active:scale-95 transition-all disabled:opacity-50">
                {i18n.generateBtn} 🎙️
              </button>
            </div>
          </div>
        ) : status === AppStatus.COMPLETED && script && audioUrl ? (
          <div className="space-y-12 animate-in fade-in duration-700">
            <PodcastPlayer script={script} audioUrl={audioUrl} />
            <div className="flex justify-center pb-10"><button onClick={reset} className="font-black border-4 border-emerald-800 px-10 py-4 rounded-2xl text-emerald-800 hover:bg-emerald-800 hover:text-white transition-all">{i18n.startNew} 🔄</button></div>
          </div>
        ) : (
          <div className="mt-20"><ProcessTracker status={status} /></div>
        )}
      </main>
      <div className="fixed -bottom-20 -left-20 pointer-events-none opacity-5 text-[30rem] font-arabic text-emerald-950">الله</div>
    </div>
  );
};

export default App;
