
import React from 'react';
import { AppStatus } from '../types';

interface ProcessTrackerProps {
  status: AppStatus;
}

const steps = [
  { status: AppStatus.ANALYZING, label: 'Analyzing Document', icon: '📄' },
  { status: AppStatus.GENERATING_SCRIPT, label: 'Writing Script', icon: '✍️' },
  { status: AppStatus.GENERATING_AUDIO, label: 'Generating Voice', icon: '🎙️' },
];

export const ProcessTracker: React.FC<ProcessTrackerProps> = ({ status }) => {
  const currentIndex = steps.findIndex(s => s.status === status);
  
  if (status === AppStatus.IDLE || status === AppStatus.COMPLETED) return null;

  return (
    <div className="w-full max-w-2xl mx-auto my-8 p-6 bg-white rounded-2xl shadow-sm border border-emerald-100">
      <div className="flex justify-between relative">
        <div className="absolute top-1/2 left-0 w-full h-0.5 bg-emerald-50 -translate-y-1/2 z-0" />
        {steps.map((step, idx) => {
          const isDone = idx < currentIndex;
          const isActive = idx === currentIndex;
          
          return (
            <div key={step.label} className="relative z-10 flex flex-col items-center">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500 ${
                isDone ? 'bg-emerald-500 text-white' : 
                isActive ? 'bg-emerald-600 text-white ring-4 ring-emerald-100' : 
                'bg-white border-2 border-emerald-100 text-emerald-200'
              }`}>
                {isDone ? '✓' : step.icon}
              </div>
              <span className={`mt-2 text-xs font-semibold ${
                isActive ? 'text-emerald-700' : 'text-emerald-300'
              }`}>
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-8 text-center">
        <p className="text-emerald-800 font-medium animate-pulse">
          {steps[currentIndex]?.label || 'Processing...'}
        </p>
        <p className="text-emerald-600/70 text-sm mt-1">
          NurCast is using Gemini to craft your scholarly podcast.
        </p>
      </div>
    </div>
  );
};
