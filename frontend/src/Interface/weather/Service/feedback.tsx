import React, { useEffect, useRef, useState } from 'react';
import { playButtonSound } from '../../../Effect_Service/Effect/sound_effect';
import { FeedBack } from '../../../Effect_Service/Api/service/feedback_fetch';
import { useRateLimit } from '../../welcome/requestLimit';

interface FeedbackProps {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode: boolean;
  user: {
    id: number;
    gmail: string;
    account_type: string;
  };
}

const Feedback: React.FC<FeedbackProps> = ({ isOpen, onClose, isDarkMode, user }) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const [message, setMessage] = useState("");
  const [image, setImage] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
    const { remaining, isLimited, trigger, clear } = useRateLimit("feedback");
   function formatCountdown(totalSeconds: number): string {
  if (totalSeconds <= 0) return "0s";

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0 || hours > 0) parts.push(`${minutes}m`);
  parts.push(`${seconds}s`);

  return parts.join(" ");
}
  // 1. Click outside → close
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, onClose]);

  // 2. Reset when opened
  useEffect(() => {
    if (isOpen) {
      setMessage("");
      setImage("");
      setErrorMsg("");
      setSuccessMsg("");
      setLoading(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClose = () => { playButtonSound(); onClose(); };
  
  const handleSubmit = async () => {
    playButtonSound();
    setErrorMsg("");
    setSuccessMsg("");

    if (!message.trim()) {
      setErrorMsg("Please write your feedback message.");
      return;
    }

    setLoading(true);
    try {
      const now = new Date().toISOString();
      await FeedBack({
        id: user.id,
        image: image,
        gmail: user.gmail,
        account_type: user.account_type,
        sended_at: now,
        message: message,
      });
      clear()
      setSuccessMsg("Thank you for your feedback! ✅");
      setTimeout(() => onClose(), 1200);
    }catch (err:any) {
       const msg = err instanceof Error ? err.message : 'Something went wrong';
          setErrorMsg(msg);
          
          const is429 =
            err?.status === 429 ||
            msg.includes("429") ||
            msg.toLowerCase().includes("too many") ||
            msg.toLowerCase().includes("rate limit");
          if (is429) {
            trigger();
          }
      }finally {
      setLoading(false);
    }
  };
  const handleMessageChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    if (value.length > 255) return;
    setMessage(value);
  };

    const processFile = (file: File) => {
    const allowed = ['image/png', 'image/jpeg',`image/webp`, 'image/avif'];
    if (!allowed.includes(file.type)) {
      setErrorMsg("Only PNG, JPEG, WEBP, AVIF allowed.");
      return;
    }

    setErrorMsg("");
    const reader = new FileReader();
    reader.onload = () => {
      setImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files && e.target.files[0];
    if (file) processFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) processFile(file);
  };
  
  const isFull = message.length >= 255;

   return (
    <>
      <div 
        onClick={handleClose}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className="fixed inset-0 z-200 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      >
        {/* Full screen drop overlay */}
        {isDragging && (
          <div className="absolute inset-0 z-300 flex flex-col items-center justify-center bg-cyan-400/20 border-4 border-cyan-400 border-dashed backdrop-blur-md">
             <img 
               src="/Icon/weather icon/feature/darkmode/add_white.svg" 
               className="w-24 h-24 mb-4 animate-bounce" 
               alt="drop" 
             />
             <h1 className="text-4xl font-bold text-white drop-shadow-lg">
               Drop Image Here
             </h1>
          </div>
        )}

        <div
          onClick={(e) => e.stopPropagation()}
          ref={boxRef}
          className={`animate-modal-pop relative p-8 rounded-2xl shadow-2xl max-w-md scale-150  w-full mx-4 border border-white/10
           max-[700px]:scale-140
           max-[600px]:scale-115
            max-[500px]:scale-100
          ${isDarkMode ? "bg-white/60 text-black" : "bg-black/60 text-white"}`}
        >
          <button
            onClick={handleClose}
            className="absolute top-3 right-3 cursor-pointer hover:scale-90 active:scale-80 transition-transform"
          >
            <img src="/Icon/weather icon/feature/exit.svg" className={`w-10 h-10 ${!isDarkMode ? "invert":""}`} alt="close" />
          </button>

          <h2 className="text-2xl font-bold text-center mb-6 border-b-2 border-dashed pb-3">
            Feedback
          </h2>

          {/* Image upload & Preview */}
          <div className="mb-4 flex items-center gap-4">
            {/* Upload Button */}
            <button
              onClick={() => { playButtonSound(); fileInputRef.current?.click(); }}
              className={`flex items-center gap-2 px-4  cursor-pointer py-2 rounded-lg border font-bold transition-all duration-300
                ${isDarkMode ? "bg-gray-200 border-gray-400 text-black hover:bg-gray-300" : "bg-gray-800 border-gray-600 text-white hover:bg-gray-700"}`}
            >
              <img 
                src="/Icon/weather icon/feature/darkmode/add_white.svg" 
                className={`w-6 h-6 ${isDarkMode ? "invert":""} `} 
                alt="add icon" 
              />
              Add Image
            </button>

            {/* Hidden File Input */}
            <input
              type="file"
              ref={fileInputRef}
              accept=".png,.jpg,.jpeg,.avif,.webp"
              onChange={handleFileChange}
              className="hidden"
            />

            {/* Image Preview */}
            {image && (
              <div className="relative w-16 h-16">
                <img
                  src={image}
                  alt="preview"
                  className="w-full h-full object-cover rounded-lg border-2 border-cyan-400"
                />
                <button
                  onClick={() => { playButtonSound(); setImage(""); }}
                  className="absolute -top-2 -right-2 cursor-pointer bg-red-600 rounded-full w-6 h-6 flex items-center justify-center shadow-lg hover:scale-110 active:scale-90 transition-transform"
                >   
                  <img src="/Icon/weather icon/feature/red_cross.svg" className="w-4 h-4 invert-50" alt="delete button"/>
                </button>
              </div>
            )}
          </div>

          {/* Message textarea */}
          <div className="mb-4">
            <label className={`text-sm font-bold ${isDarkMode ? "text-gray-700" : "text-gray-300"}`}>
              Your Message:
            </label>
            <textarea
              value={message}
              onChange={handleMessageChange}
              placeholder="Write your feedback here..."
              rows={4}
              className={`w-full mt-1 rounded-lg px-3 py-2 resize-none focus:outline-none border
              ${isDarkMode ? "bg-gray-100 text-black border-gray-400" : "bg-gray-800 text-white border-gray-600"}`}
            />
            <p
              className={`text-right text-sm font-bold
              ${isFull ? "text-red-500 animate-pulse" : (isDarkMode ? "text-gray-600" : "text-gray-400")}`}
            >
              {message.length}/255
            </p>
            {isFull && (
              <p className="text-red-500 text-xs italic mt-1">
                Maximum length reached. Please shorten your message.
              </p>
            )}
          </div>

          {/* Status messages */}
           {successMsg ? (
      <p className="text-center text-xl italic font-bold text-green-400 drop-shadow-green-700 drop-shadow-md/90">
        {successMsg}
      </p>
    ) : (
      <div className="text-center">
        <p className="text-xl italic font-bold text-red-400 drop-shadow-red-700 drop-shadow-md/90">
          {errorMsg.includes("429")
            ? ``
            : errorMsg.includes("connection")
              ? "Something went wrong with connection"
              : errorMsg}
        </p>
        {isLimited && remaining > 0 && (
          <p className="text-xl italic font-bold text-red-400  drop-shadow-md/50">
             Too much request! Please wait
          </p>
        )}
      </div>
    )}

          {/* Submit button */}
          <div className="flex justify-center gap-4 mt-6">
            <button
              onClick={handleSubmit}
              disabled={loading || isLimited && remaining > 0}
              className={`px-8 py-2 rounded-xl border-b-6 font-bold cursor-pointer
              transition-all duration-300
              hover:translate-y-1 hover:border-b-4
              active:border-b-0 active:translate-y-2 active:scale-95
              disabled:opacity-60 disabled:cursor-not-allowed
              ${isDarkMode ? "bg-cyan-600 border-cyan-900 text-white" : "bg-cyan-500 border-cyan-800 text-white"}`}
            >
              {
              loading ? "Sending..." 
              : 
              (
                isLimited && remaining > 0 ? 
                `Wait ${formatCountdown(remaining)}`
                :
                "Send Feedback"
                
                )}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default Feedback;