import React, { useEffect, useRef } from 'react';
import { playButtonSound, playAnimeClick } from '../../../Effect_Service/Effect/sound_effect';

interface SummaryProps {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode: boolean;
}

const Summary: React.FC<SummaryProps> = ({ isOpen, onClose, isDarkMode }) => {
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        playAnimeClick();
        onClose();
      }
    };

    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleClose = () => { playButtonSound(); onClose(); };

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 z-300 flex items-center justify-center bg-black/70 backdrop-blur-sm"
    >
      <div
        ref={boxRef}
        onClick={(e) => e.stopPropagation()}
        className={`animate-modal-pop relative w-[95vw] max-w-3xl h-full
          rounded-2xl p-6 shadow-2xl
          ${!isDarkMode ? "bg-black/50 text-white" : "bg-white/40 text-black"}`}
      >
        {/* Close Button */}
        <button
          onClick={handleClose}
          className="absolute top-3 right-3 cursor-pointer hover:scale-90 active:scale-80 transition-transform"
        >
          <img
            src="/Icon/weather icon/feature/exit.svg"
            className={`w-10 h-10 ${!isDarkMode ? "invert":""}`}
            alt="close"
          />
        </button>

        {/* Title */}
        <h2 className="text-2xl font-bold text-center mb-6 border-b-2 border-dashed pb-3">
          Summary
        </h2>

        {/* About Me */}
      <div className = "h-full overflow-y-auto  no-scrollbar">
        <section className="mb-6">
          <h3 className="text-xl font-bold mb-2 w-30 flex border-b-2 pb-2">About Me
              <img src="/Icon/weather icon/feature/about_me.svg" className ={`${!isDarkMode ? "invert":""} w-5 h-5 scale-200 relative left-4 p-0.5 mt-0.5`} alt= "About Me Icon"/>
          </h3>
          <p className="text-md leading-relaxed opacity-90 ">
            Hello, I’m Chan Virakyuth and  a high school student (Grade 10) who have a passionate self-taught full-stack developer
            from Cambodia. This Weather Application is part of my journey to learn
            real-world development — from UI/UX design, frontend engineering with
            React & TypeScript, to backend architecture with FastAPI, SQLModel,
            PostgreSQL, Redis, and containerized deployment using Docker.
          </p>
        </section>

        <section className="mb-6">
          <h3 className="text-xl font-bold mb-2 w-55 text-nowrap border-b-2 pb-2 flex">
            Weather Application 
            <img src="/Icon/weather icon/feature/weather_logo.svg" className ="w-5 h-5 scale-200 relative -right-5 pt-1" alt= "Weather Icon"/>
          </h3>
          <ul className="list-disc list-inside text-md leading-relaxed opacity-90 space-y-1">
              <li>Real-time weather data using OpenWeather API.</li>
              <li>Secure authentication (Regular + Google / GitHub / Facebook OAuth).</li>
              <li>Personal dashboard with favorites, notifications, music, and map forecast.</li>
              <li>Backend with FastAPI, SQLModel, async PostgreSQL, and Redis caching.</li>
              <li>Containerized with Docker for reproducible deployments.</li>
              <li>it sometimes demonstrate the misinformation about the real time weather so please verify and check more in the real weather app/application like ACCUWeather</li>
          </ul>
        </section>
        <section className="mb-4">
              <h3 className="text-xl font-bold flex text-nowrap mb-2 w-35 border-b-2 pb-2">
                Online Chat  <img src="/Icon/weather icon/feature/chat.svg" className ={`${!isDarkMode ? "invert":""} w-5 h-5 scale-180 relative -right-3 pt-1`}  alt= "Goal Icon"/>
              </h3>
              <ul className="text-md list-disc list-inside leading-relaxed opacity-90">

                  <li>In ths function, we create the demo online chat for fun time. it had the public and private chat. and you can enjoy to making friend in over here.</li>
                  <li>However we try our best to make the security and protection from stealing the data or getting bug.</li>
                  <li>Your Chatting data will save it in our database we never touch it unless it become emergency mode</li>
                  <li>Chatting data will remove if your account getting remove or delete (Only private mode).</li>
                  <li>By this time. we follow reference by imagine and telegram panel</li>
              </ul>
        </section>
     
        <section className="mb-6">
          <h3 className="text-xl flex font-bold mb-2 w-42 text-nowrap border-b-2 pb-2">Privacy / Policy
                 <img src="/Icon/weather icon/feature/security.svg" className ={`${!isDarkMode ? "invert":""} w-5 h-5 scale-210 relative -right-3 pt-1`}  alt= "Security Icon"/>
          </h3>
          <ul className="list-disc list-inside text-md leading-relaxed opacity-90 space-y-1">
            <li>We only store the account information you provide (email, name, profile picture, bio).</li>
            <li>Your location is used only to display weatherformation and favorites.</li>
            <li>Passwords for regular accounts are securely hashed with bcrypt.</li>
            <li>Tokens are short-lived and revoked on logout.</li>
            <li>We never sell or share your personal data with third parties.</li>
          </ul>
        </section>
        <section className="mb-6">
          <h3 className="text-xl flex font-bold mb-2 w-42 text-nowrap border-b-2 pb-2"> Account Deletion
                 <img src="/Icon/weather icon/feature/darkmode/profile_white.svg" className ={`${isDarkMode ? "invert":""} w-5 h-5 scale-190 relative -right-3 pt-1`}  alt= "Security Icon"/>
          </h3>
          <ul className="list-disc list-inside text-md leading-relaxed opacity-90 space-y-1">
            <li>You can delete your account along with your associated data in our service</li>
            <li>Go to Personal Info to find the delete button and confirm your decision to delete your account</li>
            <li><span className = "text-red-600 font-extrabold">Warning: </span>Your Data will vanish during the deleting execution</li>
          </ul>
        </section>
        <section className="mb-6">
          <h3 className="text-xl font-bold mb-2 text-nowrap flex w-45 border-b-2 pb-2">Copyright Music 
              <img
                src="/Icon/weather icon/feature/daymode/music_black.svg"
                className={`${!isDarkMode ? "invert":""} w-8 pb-1 ml-2 h-8`}
                alt="Music Icon in"
          />
          </h3>
          <p className="text-mdleading-relaxed opacity-90">
            All music tracks and anime image/icon used in this application are for demonstration and
            non-commercial purposes only. Credits belong to their respective artists
            and copyright holders. If you are the owner of any track and would like
            it removed, please contact the developer through the feedback form.
          </p>
          <nav className = "pl-1"> 
            <label  className = "mb-5 text-nowrap text-cyan-400  w-35 border-b-2 pb-0.5 flex">
             <span className = "animate-[spin_1.5s_linear_infinite] mr-2">☀</span> 
               Credit Music to:
            </label>
            <label className ="relative left-3 text-cyan-400 border-b-2 pb-0.5 text-nowrap flex w-25 ">
              <span className = "animate-[spin_1.5s_linear_infinite] mr-2">★</span> 
              Pop Music:</label>
            <ul className="mt-2 ">
             <li className=" hover:text-blue-400 active:text-blue-700 pl-10 active:pl-0 active:scale-80  hover:underline">
              <a href="https://www.justinbiebermusic.com/" target="_blank" rel="noopener noreferrer">
                ● Justin Bieber
              </a>
            </li>
             <li className=" hover:text-blue-400 active:text-blue-700 pl-10 active:pl-0 active:scale-80  hover:underline">
              <a href="https://porterrobinson.com/" target="_blank" rel="noopener noreferrer">
               ● Porter Robinson
              </a>
            </li>
            <li className=" hover:text-blue-400 active:text-blue-700 pl-10 active:pl-0 active:scale-80  hover:underline">
                <a href="https://alanwalker.com/" target="_blank" rel="noopener noreferrer">
                  ● Alan Walker
                </a>
              </li>
            <li className=" hover:text-blue-400 active:text-blue-700 pl-10 active:pl-0 active:scale-80  hover:underline">
                <a href="https://hstyles.co.uk/" target="_blank" rel="noopener noreferrer">
                  ● Harry Styles
                </a>
              </li>
             <li className=" hover:text-blue-400 active:text-blue-700 pl-10 active:pl-0 active:scale-80  hover:underline">
                <a href="https://wizkhalifa.com/" target="_blank" rel="noopener noreferrer">
                  ● Wiz Khalifa
                </a>
                /
                <a href="https://www.charlieputh.com/" target="_blank" rel="noopener noreferrer">
                  Charlie Puth
                </a>
              </li>
              <li className=" hover:text-blue-400 active:text-blue-700 pl-10 active:pl-0 active:scale-80  hover:underline">
                <a href="https://calvinharris.com/" target="_blank" rel="noopener noreferrer">
                  ● Calvin Harris
                </a>
              </li>
              <li className=" hover:text-blue-400 active:text-blue-700 pl-10 active:pl-0 active:scale-80  hover:underline">
                <a href="https://www.vanessacarlton.com/" target="_blank" rel="noopener noreferrer">
                  ● Vanessa Carlton
                </a>
              </li>
            </ul>
            <label className = "relative left-3 text-cyan-400  text-nowrap border-b-2 pb-0.5 flex w-35">
              <span className = "animate-[spin_1.5s_linear_infinite] mr-2">★</span> 
               Japanese Music:</label>
            <ul className="mt-2">
                <li className=" hover:text-blue-400 active:text-blue-700 pl-10 active:pl-0 active:scale-80  hover:underline">
                    <a href="https://imase.jp/" target="_blank" rel="noopener noreferrer">
                      ● Imase
                    </a>
                  </li>
                  <li className=" hover:text-blue-400 active:text-blue-700 pl-10 active:pl-0 active:scale-80  hover:underline">
                    <a href="https://fujiikaze.com/" target="_blank" rel="noopener noreferrer">
                      ● Fujii Kaze
                    </a>
                  </li>
                 <li className=" hover:text-blue-400 active:text-blue-700 pl-10 active:pl-0 active:scale-80 hover:underline">
                    <a href="https://radwimps.jp/" target="_blank" rel="noopener noreferrer">
                      ● RADWIMPS (Soundtrack)
                    </a>
                  </li>
                  
              </ul>
              <label className ="relative left-3 text-cyan-400 border-b-2   text-nowrap pb-0.5 flex w-33">
                 <span className = "animate-[spin_1.5s_linear_infinite] mr-2">★</span> 
                 Another Music:</label>
               <ul className="mt-2">
                <li className=" hover:text-blue-400 active:text-blue-700 pl-10 active:pl-0 active:scale-80  hover:underline">
                    <a href="https://pixabay.com/" target="_blank" rel="noopener noreferrer">
                      ● Pixabay (Soundtrack)
                    </a>
                  </li>
              </ul>
            <label  className = "mb-5 text-nowrap text-cyan-400  w-50 border-b-2 pb-0.5 flex">
             <span className = "animate-[spin_1.5s_linear_infinite] mr-2">☀</span> 
               Credit anime character to:
            </label>
             <ul className="mt-2">
                <li className="hover:text-blue-400 active:text-blue-700 pl-10 hover:underline">
                  <a href="https://bocchi.rocks/" target="_blank" rel="noopener noreferrer">
                    ● Ikuyo Kita — Bocchi the Rock! (Aki Hamaji / Aniplex / CloverWorks)
                  </a>
                </li>
                <li className="hover:text-blue-400 active:text-blue-700 pl-10 hover:underline">
                  <a href="https://pjsekai.sega.jp/" target="_blank" rel="noopener noreferrer">
                    ● Emu Otori — Project SEKAI (SEGA / Colorful Palette)
                  </a>
                </li>
                <li className="hover:text-blue-400 active:text-blue-700 pl-10 hover:underline">
                  <span>● Menhera-chan — Original creator/artist (verify official link)</span>
                </li>
              </ul>
              <p className="mt-3 relative left-10 text-sm opacity-80">
                Fan/non-commercial credit only; all character copyrights belong to their respective owners.
              </p>
          </nav>
        </section>

        {/* Goal */}
        <section className="mb-4">
          <h3 className="text-xl font-bold flex text-nowrap mb-2 w-18 border-b-2 pb-2">
            Goal <img src="/Icon/weather icon/feature/goal.svg" className ={`${!isDarkMode ? "invert":""} w-5 h-5 scale-160 relative -right-3 pt-1`}  alt= "Goal Icon"/>
          </h3>
          <p className="text-md leading-relaxed opacity-90">
              The main goal is to demonstrate my ability to build a complete,
              production-style full-stack application — covering authentication,
              REST APIs, database modeling, caching, async backend, and a rich,
              animated frontend. This project is my portfolio piece and will keep
              evolving with new features as I grow as a developer.
          </p>
        </section>

        <section className="mb-6">
          <h3 className="text-xl flex font-bold mb-2 w-38 text-nowrap border-b-2 pb-2">Support Me
                 <img src="/Icon/weather icon/feature/donate.svg" className ={` w-5 h-5 scale-210 relative left-5 pt-1`}  alt= "Security Icon"/>
          </h3>
          <ul className="text-md leading-relaxed opacity-90 space-y-1 block justify-center items-center">
            <li className ="mb-30 ">If you want to help. you can support me by scanning this ABA QR code!. GoodLuck :)</li>
               <picture>
                <source srcSet="/Background/feature/weather/avif/QR_CODE.avif" type="image/avif" />
                <source srcSet="/Background/feature/weather/webp/OR_CODE.webp" type="image/webp" />
                <img 
                  src="/Background/feature/weather/webp/OR_CODE.webp" 
                  alt="ABA QR Code" 
                  className= {`w-50 relative left-[35%]  border-2 border-white/20 scale-200 drop-shadow-lg/20  mb-50 h-50 mt-50 rounded-md object-contain 
                max-[600px]:left-[30%] 
                max-[500px]:mb-30 max-[500px]:scale-120 max-[500px]:mt-10 
                max-[450px]:left-[25%] max-[400px]:left-[15%] max-[400px]:scale-100`} 
              />
              </picture>
          </ul>
        </section>
        <section className="mb-4">
          <h3 className="text-xl font-bold flex text-nowrap mb-2 w-30 border-b-2 pb-2">
            My Social<img src="/Icon/weather icon/feature/daymode/detail_black.svg" className ={`${!isDarkMode ? "invert":""} w-5 h-5 scale-160 relative -right-3 pt-1`}  alt= "Goal Icon"/>
          </h3>
          <nav className="text-md gap-5 grid grid-cols-4 my-10 justify-items-center leading-relaxed opacity-90
          max-[800px]:grid-cols-2 max-[800px]:gap-10">
              <a href="https://github.com/virakyuthchan39-max" className = "flex active:scale-90 hover:scale-95">Github <img src = "/Icon/weather icon/feature/github.svg" className = {`${!isDarkMode ? "invert":""} w-5 h-5 scale-160 relative -right-3 pt-1`} alt="Github Icon"/></a>
              <a href="https://t.me/virakyuthchan" target="_blank" rel="noreferrer" className = "flex active:scale-90 hover:scale-95">Telegram<img src = "/Icon/weather icon/feature/telegram.svg" className = {` w-5 h-5 scale-160 relative -right-3 pt-1`} alt="Telegram Icon"/></a>
              <a href="mailto:virakyuthchan39@gmail.com" target="_blank" rel="noreferrer" className = "flex active:scale-90 hover:scale-95">Email<img src = "/Icon/weather icon/feature/google.svg" className = {` w-5 h-5 scale-160 relative -right-3 pt-1`} alt="Google Icon"/></a>
              <a href="https://x.com/vuthinchan" target="_blank" rel="noreferrer" className = "flex active:scale-90 hover:scale-95">X<img src = "/Icon/weather icon/feature/x.svg" className = {`${!isDarkMode ? "invert":""} w-5 h-5 scale-200 relative -right-5 pt-1`} alt="X app Icon"/></a>
          </nav>
          
        </section>
        
        <p className="text-center text-sm z-50 mb-50 italic flex-1 flex justify-center items-center mt-25 max-[600px]:scale-80 max-[500px]:block max-[500px]:left-15 max-[400px]:left-5 relative ">
            <picture>
                <source srcSet="/Background/feature/weather/avif/thank_you.avif" type="image/avif" />
                <source srcSet="/Background/feature/weather/webp/thank_you.webp" type="image/webp" />
                <img 
                  src="/Background/feature/weather/webp/thank_you.webp" 
                  alt="anime girl dissapoint mark" 
                  className= {`w-50 opacity-80 drop-shadow-lg/20  h-50 scale-125 object-contain 
                  `}
              />
              </picture>
              <span className="relative left-10 text-xl max-[500px]:-bottom-10 max-[500px]:-left-18 max-[400px]:-left-5">Thank you for visiting </span>
              <span className = "text-2xl relative left-10 top-1.5 drop-shadow-red-400 drop-shadow-lg/50  animate-[bounce_1.5s_linear_infinite] \
              max-[500px]:top-10  max-[500px]:-left-18 max-[400px]:-left-5  \
              ">❤️</span>
               <time title = "last update" dateTime="30 Dec 2026" className = {`absolute top-75 opacity-50 left-0 ${!isDarkMode ? "text-white":"text-black"} text-sm text-center`}>Last Update: 30 Dec 2026</time>
          </p>     
         
        </div> 
      </div>
    </div>
  );
};

export default Summary;