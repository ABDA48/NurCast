
import React, { useRef, useState } from 'react';
import { PodcastScript, SpeakerId } from '../types';

interface PodcastPlayerProps {
  script: PodcastScript;
  audioUrl: string;
}

const speakerMeta: Record<SpeakerId, { name: string; icon: string; color: string; bg: string }> = {
  Amina: { name: 'Amina', icon: '🧕', color: 'text-rose-600', bg: 'bg-rose-50 border-rose-200' },
  Yusuf: { name: 'Yusuf', icon: '🎙️', color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200' },
  Abdillah: { name: 'Abdillah', icon: '🕌', color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200' },
};

export const PodcastPlayer: React.FC<PodcastPlayerProps> = ({ script, audioUrl }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) audioRef.current.pause();
      else audioRef.current.play();
      setIsPlaying(!isPlaying);
    }
  };

  const updateProgress = () => {
    if (audioRef.current) {
      setProgress((audioRef.current.currentTime / audioRef.current.duration) * 100);
    }
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = audioUrl;
    link.download = `${script.title.replace(/\s+/g, '_').toLowerCase()}.wav`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      <div className="bg-white rounded-3xl shadow-2xl overflow-hidden border border-emerald-50">
        <div className="bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800 p-10 text-white flex flex-col items-center relative overflow-hidden">
          {/* Download Button Top Right */}
          <button 
            onClick={handleDownload}
            className="absolute top-6 right-6 p-3 bg-white/10 hover:bg-white/20 border border-white/20 rounded-2xl transition-all group z-20"
            title="Download Podcast"
          >
            <svg className="w-6 h-6 text-emerald-200 group-hover:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
            </svg>
          </button>

          {isPlaying && (
            <div className="absolute inset-0 opacity-10 flex items-center justify-center pointer-events-none">
              {[...Array(24)].map((_, i) => (
                <div key={i} className="w-1.5 mx-1 bg-white rounded-full animate-bounce" style={{ height: `${20 + Math.random() * 80}%`, animationDuration: `${0.6 + Math.random()}s` }} />
              ))}
            </div>
          )}

          <div className="relative z-10 w-24 h-24 bg-white/10 backdrop-blur-md rounded-full flex items-center justify-center mb-6 shadow-2xl border border-white/20">
            <span className="text-5xl">📻</span>
          </div>
          
          <h2 className="relative z-10 text-3xl font-bold mb-2 font-arabic text-center">{script.title}</h2>
          <div className="relative z-10 flex flex-wrap justify-center gap-2 mb-8">
            {Array.from(new Set(script.segments.map(s => s.speaker))).map(sid => (
              <span key={sid} className="bg-white/10 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border border-white/10">
                {speakerMeta[sid].icon} {speakerMeta[sid].name}
              </span>
            ))}
          </div>
          
          <div className="relative z-10 w-full max-w-md mb-8">
            <div className="h-1.5 w-full bg-white/20 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-400" style={{ width: `${progress}%` }} />
            </div>
          </div>

          <div className="flex items-center gap-4 relative z-10">
            <button onClick={togglePlay} className="w-20 h-20 bg-white text-emerald-900 rounded-full flex items-center justify-center shadow-2xl hover:scale-110 active:scale-95 transition-all">
              {isPlaying ? (
                <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
              ) : (
                <svg className="w-10 h-10 translate-x-1" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
              )}
            </button>
          </div>
          <audio ref={audioRef} src={audioUrl} onTimeUpdate={updateProgress} onEnded={() => setIsPlaying(false)} className="hidden" />
        </div>

        <div className="p-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-2 space-y-6">
            <h3 className="text-emerald-900 font-bold flex items-center gap-2 text-lg">
              <span className="text-xl">🎙️</span> Dialogue
            </h3>
            <div className="space-y-4 max-h-[500px] overflow-y-auto pr-4 custom-scrollbar">
              {script.segments.map((segment, idx) => (
                <div key={idx} className={`flex flex-col ${segment.speaker === 'Amina' ? 'items-start' : 'items-end'}`}>
                  <div className={`max-w-[85%] p-4 rounded-2xl border-l-4 ${speakerMeta[segment.speaker].bg} ${speakerMeta[segment.speaker].color.replace('text', 'border')}`}>
                    <span className={`text-[10px] font-black uppercase mb-1 block ${speakerMeta[segment.speaker].color}`}>
                      {speakerMeta[segment.speaker].icon} {speakerMeta[segment.speaker].name}
                    </span>
                    <p className="text-gray-900 text-sm leading-relaxed">{segment.text}</p>
                  </div>
                </div>
              ))}
              <div className="bg-stone-50 p-6 rounded-2xl border-l-4 border-stone-800 italic text-stone-700 text-sm">
                <span className="font-bold block mb-2 uppercase tracking-widest text-[10px]">Conclusion</span>
                {script.conclusion}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-emerald-50 p-6 rounded-3xl border border-emerald-100">
              <h3 className="text-emerald-900 font-bold mb-4 flex items-center gap-2">
                <span className="text-xl">📖</span> Core Lessons
              </h3>
              <ul className="space-y-3">
                {script.lessons.map((lesson, i) => (
                  <li key={i} className="flex gap-3 text-sm text-emerald-800">
                    <span className="flex-shrink-0 w-6 h-6 bg-emerald-200 rounded-full flex items-center justify-center font-bold text-xs">{i + 1}</span>
                    <span>{lesson}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
