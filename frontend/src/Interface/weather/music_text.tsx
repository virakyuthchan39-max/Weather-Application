import React, { useState, useEffect, useMemo } from 'react';

export interface LyricCue {
  time: number; // វិនាទី (ឧ. 12.5)
  text: string; // ឃ្លាខ្លី ~6 ពាក្យ
}

export function parseLrcToShortCues(lrcContent: string, maxWords = 60): LyricCue[] {
  const lines = lrcContent.split('\n');
  const cues: LyricCue[] = [];
  // ចាប់យកទម្រង់ [mm:ss.xx] ឬ [mm:ss.xxx]
  const timeRegex = /\[(\d{2}):(\d{2})\.(\d{2,3})\]/;

  for (const line of lines) {
    const match = timeRegex.exec(line);
    if (!match) continue;

    const minutes = parseInt(match[1], 10);
    const seconds = parseInt(match[2], 10);
    const msStr = match[3].padEnd(3, '0'); // បំប្លែង 2 ខ្ទង់ទៅ 3 ខ្ទង់ (ms)
    const milliseconds = parseInt(msStr, 10);

    const timeInSeconds = minutes * 60 + seconds + milliseconds / 1000;

    // យកអត្ថបទខាងក្រោយ timestamp ហើយកាត់ត្រឹម maxWords (6 ពាក្យ)
    const rawText = line.replace(timeRegex, '').trim();
    if (!rawText) {
      cues.push({ time: timeInSeconds, text: ""});
      continue;
    }

    const words = rawText.split(/\s+/);
    const shortText =
      words.length > maxWords ? words.slice(0, maxWords).join(' ') + '...' : rawText;

    cues.push({ time: timeInSeconds, text: shortText });
  }

  return cues.sort((a, b) => a.time - b.time);
}



interface VibeCueProps {
  audioRef: React.RefObject<HTMLAudioElement | null>;
  lrcText?: string;       // មានសម្រាប់តែ 7 បទ Pop
  fallbackQuote: string;  // សម្រាប់ 13 បទ Instrumental ឬពេល Pause
  isPlaying: boolean;
  isDarkMode: boolean;
}

export const VibeCueDisplay: React.FC<VibeCueProps> = ({
  audioRef,
  lrcText,
  fallbackQuote,
  isDarkMode,
  isPlaying,
}) => {
  const [currentCue, setCurrentCue] = useState<string>(fallbackQuote);
  const [isFading, setIsFading] = useState(false);

  const cues = useMemo(() => {
    if (!lrcText) return [];
    return parseLrcToShortCues(lrcText, 60);
  }, [lrcText]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !isPlaying) {
      // ពេលផ្អាក ឬគ្មានអូឌីយ៉ូ ឱ្យវា Fade Out ហើយបង្ហាញ fallback
      setIsFading(true);
      const timer = setTimeout(() => {
        setCurrentCue(fallbackQuote);
        setIsFading(false);
      }, 500); // រង់ចាំ 500ms ឱ្យ Fade Out ចប់សិន
      return () => clearTimeout(timer);
    }

    const handleTimeUpdate = () => {
      const now = audio.currentTime;
      let activeText = fallbackQuote;
      
      for (let i = cues.length - 1; i >= 0; i--) {
        if (now >= cues[i].time) {
          activeText = cues[i].text === "" ? fallbackQuote : cues[i].text;
          break;
        }
      }

      if (activeText !== currentCue) {
        // ពេលឃ្លាផ្លាស់ប្តូរ ឱ្យវា Fade Out មុន
        setIsFading(true);
        setTimeout(() => {
          setCurrentCue(activeText);
          setIsFading(false);
        }, 300); // រង់ចាំ 300ms ឱ្យ Fade Out ចប់សិន
      }
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    return () => audio.removeEventListener('timeupdate', handleTimeUpdate);
  }, [audioRef, cues, fallbackQuote, isPlaying, currentCue]);

  return (
    <p
      className={`
        ${!isDarkMode ? "text-cyan-400" : "text-blue-600"}
        text-3xl italic opacity-80 transition-opacity duration-500
        ${isFading ? "animate-fadeOut" : "animate-fadeIn"} 
        px-5 truncate w-100 text-wrap
        max-[1100px]:text-2xl max-[900px]:text-lg max-[900px]:px-20 text-[800px]:text-sm 
        max-[800px]:px-25 max-[700px]:px-5 max-[700px]:w-55 max-[650px]:text-[0.95rem] max-[650px]:w-60 max-[650px]:px-5  max-[500px]:px-5 max-[400px]:px-25
      `}
    >
      {currentCue}
    </p>
  );
};