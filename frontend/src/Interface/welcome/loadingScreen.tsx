import React, { useState, useEffect } from 'react';

interface LoadingScreenProps {
  onComplete: () => void;
}

const LoadingScreen: React.FC<LoadingScreenProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [isFading, setIsFading] = useState(false);

  useEffect(() => {
    // កំណត់រយៈពេលសម្រាប់ការ Load (ឧទាហរណ៍ 2.5 វិនាទី)
    const duration = 2500; 
    const intervalTime = 30; // Update រៀងរាល់ 30ms
    const step = 100 / (duration / intervalTime);

    const timer = setInterval(() => {
      setProgress((prev) => {
        const next = prev + step;
        if (next >= 100) {
          clearInterval(timer);
          return 100;
        }
        return next;
      });
    }, intervalTime);

    return () => clearInterval(timer);
  }, []);

  // ពេល Progress ដល់ 100% ធ្វើឱ្យវា Fade Out
  useEffect(() => {
    if (progress >= 100) {
      setIsFading(true);
      const fadeTimer = setTimeout(() => {
        onComplete(); // ប្រាប់ App ថាការ Load ចប់ហើយ
      }, 800); // រង់ចាំ 0.8 វិនាទីឱ្យ CSS Fade ចប់សិន
      return () => clearTimeout(fadeTimer);
    }
  }, [progress, onComplete]);

  return (
    <div
      className={`fixed inset-0 z-9999 flex flex-col items-center justify-center bg-black text-white transition-opacity duration-700 ease-in-out ${
        isFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* រូបភាព ឬ Logo របស់អ្នក (Optional) */}
      <div className="mb-15 animate-pulse scale-400 relative top-0">
        <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><title>180-ring</title><path fill="#fffbfb" d="M12,4a8,8,0,0,1,7.89,6.7A1.53,1.53,0,0,0,21.38,12h0a1.5,1.5,0,0,0,1.48-1.75,11,11,0,0,0-21.72,0A1.5,1.5,0,0,0,2.62,12h0a1.53,1.53,0,0,0,1.49-1.3A8,8,0,0,1,12,4Z"><animateTransform attributeName="transform" dur="0.75s" repeatCount="indefinite" type="rotate" values="0 12 12;360 12 12"/></path></svg>

      </div>

      {/* បន្ទាត់ Progress Bar */}
      <div className="w-64 h-2 bg-gray-800 rounded-full overflow-hidden relative">
        <div
          className="h-full bg-linear-to-r from-cyan-400 to-blue-600 transition-all duration-100 ease-linear"
          style={{ width: `${progress}%` }}
        />
        
      </div>

      {/* លេខ % */}
      <div className="mt-4 text-2xl font-bold font-welcome tracking-widest text-cyan-400">
        {Math.floor(progress)}%
      </div>
      
      <p className="mt-2 text-sm text-gray-400 font-welcome">
        Loading Weather Application...
      </p>
    </div>
  );
};

export default LoadingScreen;