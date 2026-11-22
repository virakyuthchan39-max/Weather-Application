import React, { useState, useEffect } from 'react';

interface LoadingScreenProps {
  isDataLoaded: boolean; // ទទួលស្ថានភាពពី App ថា API ទាញចប់ឬនៅ (true/false)
  onComplete: () => void;
}

const LoadingScreen: React.FC<LoadingScreenProps> = ({ isDataLoaded, onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [isFading, setIsFading] = useState(false);

  useEffect(() => {
    const intervalTime = 30;
    const timer = setInterval(() => {
      setProgress((prev) => {
        // 1. បើទិន្នន័យ API មិនទាន់មកដល់ទេ ឱ្យវាឈប់ស្លេះត្រឹម 90% (ការពារការគាំង ឬលោតមុនពេលទិន្នន័យមក)
        if (!isDataLoaded && prev >= 90) {
          return 90;
        }

        // 2. បើទិន្នន័យ API មកដល់ហើយ (isDataLoaded = true) ឬវាដល់ 100% ហើយ
        if (prev >= 100) {
          clearInterval(timer);
          return 100;
        }

        // បន្ថភាគរយបន្តិចម្តងៗ (បើទិន្នន័យមកដល់ហើយ ឱ្យវាលោតរត់ទៅ 100% លឿនបន្តិច)
        const increment = isDataLoaded ? 4 : 1.2;
        return Math.min(prev + increment, 100);
      });
    }, intervalTime);

    return () => clearInterval(timer);
  }, [isDataLoaded]);

  // ពេល Progress ដល់ 100% ធ្វើឱ្យវា Fade Out
  useEffect(() => {
    if (progress >= 100) {
      setIsFading(true);
      const fadeTimer = setTimeout(() => {
        onComplete(); 
      }, 700); 
      return () => clearTimeout(fadeTimer);
    }
  }, [progress, onComplete]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-black text-white transition-opacity duration-700 ease-in-out ${
        isFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="mb-12 animate-pulse scale-150">
        <svg xmlns="http://www.w3.org/2000/svg" width="2em" height="2em" viewBox="0 0 24 24">
          <path fill="#fffbfb" d="M12,4a8,8,0,0,1,7.89,6.7A1.53,1.53,0,0,0,21.38,12h0a1.5,1.5,0,0,0,1.48-1.75,11,11,0,0,0-21.72,0A1.5,1.5,0,0,0,2.62,12h0a1.53,1.53,0,0,0,1.49-1.3A8,8,0,0,1,12,4Z">
            <animateTransform attributeName="transform" dur="0.75s" repeatCount="indefinite" type="rotate" values="0 12 12;360 12 12"/>
          </path>
        </svg>
      </div>

      <div className="w-64 h-2 bg-gray-800 rounded-full overflow-hidden relative">
        <div
          className="h-full bg-linear-to-r from-cyan-400 to-blue-600 transition-all duration-100 ease-linear"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="mt-4 text-2xl font-bold tracking-widest text-cyan-400">
        {Math.floor(progress)}%
      </div>
      
      <p className="mt-2 text-sm text-gray-400">
        {isDataLoaded ? 'Finalizing Weather Data...' : 'Connecting to Weather Satellites...'}
      </p>
    </div>
  );
};

export default LoadingScreen;