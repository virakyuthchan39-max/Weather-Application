import React, {type ChangeEvent, useEffect, useRef,useState } from 'react';
import { playAnimeClick, playButtonSound } from '../../../Effect_Service/Effect/sound_effect';
import ProfileChange from './profile_change';
import { savePersonalAccount } from '../../../Effect_Service/Api/service/personal_fetch';
interface PersonalInfoProps {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode: boolean;
  user: {
    id: number;
    gmail: string;
    account_type: string;
    username?: string;
    full_name?: string;
    profile: string;
    created_at:string
    bio?: string; 
    country:string
    region: string
    country_code:string
    darkmode: boolean;
    effect_on: boolean;
    profile_ok:boolean
    utc:string
  };
  isDelete: boolean;
  showDelete: boolean

  onDelete:() => void;
  onDeleteShow: () => void;
  onUserUpdate?: (updated: { profile: string; bio: string ,full_name:string}) => void;
}

const PersonalInfo: React.FC<PersonalInfoProps> = ({
  isOpen,onClose, isDarkMode, user,isDelete,onUserUpdate,onDelete, showDelete,onDeleteShow
}) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const [localProfile, setLocalProfile] = useState(user.profile || "");
  const [localName, setLocalName] = useState(user.full_name || user.username || "User");
  const [showProfileChange, setShowProfileChange] = useState(false);
  const [localBio, setLocalBio] = useState(""); 
  const [isBioEdite, setBioEdite] = useState(false)
  const [isNameEdite, setNameEdite] = useState(false)
  const handleSavePersonal = async () => {
  playButtonSound();
  try {
    const res = await savePersonalAccount({
      id: user.id,
      full_name: localName || user.full_name || user.username || "User",
      gmail: user.gmail,
      account_type: user.account_type,
      bio:  localBio,
      profile: localProfile || user.profile || "",
      region: user.region ,
      country_code: user.country_code,
      utc: user.utc,
      created_at: user.created_at,
      effect_on: user.effect_on === true,
      darkmode: user.darkmode
    });

    setLocalProfile(res.user_info.profile);
    setLocalBio(res.user_info.bio);
    setBioEdite(true);
    setNameEdite(true);

    if (onUserUpdate) {
      onUserUpdate({
        profile: res.user_info.profile,
        bio: res.user_info.bio,
        full_name: res.user_info.full_name,
      });
    }

    onClose();
  } catch (err) {
    console.error("Save personal failed:", err);
  }
};
   useEffect(() =>{
    if(isOpen) {
      setLocalBio( user.bio || "")
      setLocalProfile( user.profile || "")
      setLocalName(user.full_name || user.username || "User")
    }
   }, [isOpen, user])
  
  useEffect(() => {
    if (!isOpen || showProfileChange) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    window.addEventListener('mousedown',handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, onClose,showProfileChange]);

  

  const handleClose = () => { playAnimeClick(); onClose(); setBioEdite(true),setNameEdite(true)};
  const handleEditBio = (e: ChangeEvent<HTMLTextAreaElement>) => {
     setLocalBio(e.target.value)
     
  }
  const handleEditName = (e: ChangeEvent<HTMLInputElement>) => {
     setLocalName(e.target.value)
  }
  const safeName = localName.trim();
  
  const [isZoomed, setIsZoomed] = useState(false);
  const handleProfileClick = () => {
    setIsZoomed(true);
    setTimeout(() => setIsZoomed(false),2000);
  };
  if (!isOpen) return null;
  return (
    <>
      <div className="fixed inset-0 z-200 flex items-center justify-center bg-black/60 backdrop-blur-sm">
        <div
          ref={boxRef}
          className={`animate-modal-pop relative p-8 rounded-2xl shadow-2xl  max-w-md  w-full max-[2000px]:scale-80 mx-4 border border-white/10
            max-[1000px]:scale-75  [@media(max-height:700px)]:scale-65
            ${isDarkMode ? "bg-white/50 text-black" : "bg-black/50 text-white"}`}
        >
          <button
            onClick={handleClose}
            className="absolute top-3 right-3 cursor-pointer hover:scale-90 active:scale-80 transition-transform"
          >
            <img src="/Icon/weather icon/feature/exit.svg" className={`w-10 h-10 ${!isDarkMode ? "invert":""}`} alt="close" />
          </button>

          <h2 className="text-2xl font-bold text-center mb-6 border-b-2 border-dashed pb-3">
            Personal Information
          </h2>

          <div className="flex flex-col items-center mb-6">
            <img
              onClick={handleProfileClick}
              src={
                (localProfile) ||
                (user.profile) ||
                (isDarkMode && !user.profile_ok
                  ? "/Icon/weather icon/feature/daymode/profile_black.svg"
                  : "/Icon/weather icon/feature/darkmode/profile_white.svg")
              }
              alt="User profile"
              className={`w-24 h-24  ${isZoomed ? "scale-700 relative z-30 top-50 max-[500px]:scale-600 max-[400px]:scale-500" : "scale-100 relative z-0"} cursor-pointer duration-400
               transition-all ease-in-out rounded-full object-contain border-4
               border-cyan-400 drop-shadow-cyan-500 drop-shadow-lg/70 mb-3`}
            />
              
            <input 
              disabled={isNameEdite}
              onChange={handleEditName}
              className="text-xl font-bold focus:outline-none text-center mb-2 w-40 mr-3"
              minLength={3}
              maxLength={51} 
              value={ localName} />
            <button
                onClick={() => {playAnimeClick(),setNameEdite(!isNameEdite)}}
                className={`cursor-pointer`}>
                <img
         
                  src={!isDarkMode ? "/Icon/weather icon/feature/daymode/edite_black.svg":"/Icon/weather icon/feature/darkmode/edite_white.svg"}
                  
                  className = {`w-7 h-7 p-0.5 object-contain fixed  right-22.5 top-52 rounded-full
                  max-[500px]:right-[20%] max-[400px]:right-[15%]
             
                  ${!isDarkMode && isNameEdite ? " bg-white text-black border-gray-400":"bg-black text-white border-gray-900"}
                 ${!isNameEdite ? "bg-emerald-400":""}
                  active:scale-95 transition-all duration-300`}
                  alt="Edite icon"/>
          </button>
            <p className="text-md opacity-70">{user.account_type.toLowerCase() === "facebook" ? "": user.gmail}</p>
          </div>
          {safeName.length < 3 ?   <span className = "text-red-500 text-nowrap text-center mx-6 my-5  relative bottom-4 left-4 text-lg  \
          max-[500px]:text-md max-[500px]:-left-1 max-[400px]:text-sm ">Your name would be at least 3 characters</span>
          :
           ( safeName.length >= 51 ? <span className = "text-nowrap text-red-500 text-center  my-5   relative bottom-4 left-[4%] text-lg \
           max-[500px]:text-sm max-[500px]:left-[2%] max-[400px]:left-0">Your name can be only 50 characters at the limit</span>:"")
          
          }
          <button
                onClick={() => { playAnimeClick(); setShowProfileChange(true); }}
                className={`cursor-pointer`}>
                <img
                   src={!isDarkMode ? "/Icon/weather icon/feature/daymode/edite_black.svg":"/Icon/weather icon/feature/darkmode/edite_white.svg"}
                  className = {`w-8 h-8 p-0.5 object-contain fixed right-42.5 top-40 rounded-full
                  ${isZoomed ? "transition-opacity duration-500 opacity-0":"transition-opcatiy duration-500 delay-150 opacity-100"}
                    max-[500px]:right-[37%] max-[400px]:right-[34%]
                  ${!isDarkMode ? " bg-white text-black border-gray-400":"bg-black text-white border-gray-900"}
                  active:scale-95 transition-all duration-300`}
                  alt="Edite icon"/>
          </button>

          <div className={`rounded-xl p-4 mb-4 ${isDarkMode ? "bg-gray-200" : "bg-gray-800"}`}>
                  <div className="mb-3">
                      <span className="text-sm font-bold opacity-70">User ID</span>
                      <p className="text-lg">- #{user.id}</p>
                  </div>
                  <div className = "mb-3">
                     <span className="text-sm font-bold opacity-70">Account</span>
                       <p className="text-md opacity-90 mb-5 flex">- {user.account_type}
                          {(user.account_type && user.account_type !== "" ) &&                         
                              <img
                                src={user.account_type.toLowerCase() === "github" ? "/Icon/weather icon/feature/github.svg"
                                  :
                                  (user.account_type.toLowerCase() === "google" ? "/Icon/weather icon/feature/google.svg"
                                  :
                                  (user.account_type.toLowerCase() === "facebook" ? "/Icon/Facebook logo.avif": "/Icon/weather icon/feature/darkmode/profile_white.svg"))}
                                alt="Brand Icon"
                                className={`
                                  ${user.account_type.toLowerCase() === "regular" && isDarkMode ? "invert":""}
                                  ${user.account_type.toLowerCase() === "github" && !isDarkMode ? "invert":""} 
                                  w-8 h-8 ml-2 scale-70 relative bottom-1  object-contain rounded-sm `}
                              />
                          }
                        </p>
                  </div>
                  <div className = "mb-3 ">
                      <span className="text-sm block font-bold opacity-70">Bio</span>
                        <textarea
                          value={localBio}
                          disabled={isBioEdite}
                          onChange={handleEditBio}
                          maxLength={100}
                          placeholder="Write your bio..."
                          dir="ltr"
                          className={`w-full min-h-full  text-md italic pl-1 pr-6 bg-transparent  custom-scrollbar-right resize-none focus:outline-none text-left [direction:ltr] 
                          ${isDarkMode ? "text-black" : "text-white"}`}
                          rows={4}
                        />
                  
                      <img
                          onClick={() =>{playAnimeClick(),setBioEdite(!isBioEdite)}}
                          src={!isDarkMode ? "/Icon/weather icon/feature/daymode/edite_black.svg":"/Icon/weather icon/feature/darkmode/edite_white.svg"}
                          
                          className = {`w-6 h-6 p-0.5 object-contain cursor-pointer absolute right-12 top-125 bottom-0 rounded-full
                     
                      ${(!isDarkMode && isBioEdite ? " bg-white text-black  border-gray-400":"bg-black text-white border-gray-900")}
                      ${!isBioEdite ? "bg-emerald-400":""}
                        active:scale-95 transition-all duration-300`}
                          alt="Edite icon"/>
                      {!isBioEdite && <span className= {` ${!isDarkMode ? "text-white":"text-black"} opacity-50 relative left-[90%] text-sm ${localBio.length >= 100 ? "text-red-400 opacity-80":"opacity-70"}
               
                      `}>{localBio.length}/100</span>}
                  </div>
                  <div className = "mb-3">
                      <span className="text-sm font-bold opacity-70">Joined at:</span>
                      <p className="text-md italic opacity-90">
                      - {user.created_at ? `Local Time: ${user.created_at}`: "???"} 
                       <span className="text-md italic flex opacity-90">      
                           - {user.utc ? `GMT${user.utc}`:"???"}       
                            {(user.country_code && user.country_code !== "" ) &&                         
                                <img
                                  src={`https://flagcdn.com/w80/${user.country_code.toLowerCase()}.png`} 
                                  alt="Country Flag"
                                  className="w-8 h-8 ml-2 scale-90 relative rounded-xl bottom-1 left-2 object-contain"
                                />
                            }
                 
                      </span>
                      </p>
                  </div>
                  <div className = "mb-3">
                      <span className="text-sm font-bold opacity-70">Location:</span>
                      <p className="text-md italic flex opacity-90">
                           -  { 
                            (user.region !== undefined) ?
                            user.region
                            :
                            "???"}
                          
                            {(user.country_code && user.country_code !== "" ) &&                         
                                <img
                                  src={`https://flagcdn.com/w80/${user.country_code.toLowerCase()}.png`} 
                                  alt="Country Flag"
                                  className="w-8 h-8 ml-2 scale-90 relative rounded-xl bottom-1 left-2 object-contain"
                                />
                            }
                 
                      </p>
                  </div>
                  <div>
            </div>

          </div>

          <div className="flex text-nowrap justify-center gap-10 mt-6">
            <button
              onClick={handleSavePersonal}
              className={`px-6 py-2 rounded-xl  border-b-6 font-bold
                hover:opacity-80 hover:translate-y-1 hover:border-b-4
                ${!isDarkMode ? "bg-white text-black border-gray-400":"bg-black text-white border-gray-900"}
                active:border-b-0 active:translate-y-2 active:scale-95 transition-all duration-300`}
            >
              Save
            </button>
            <button
              onClick={() => {playButtonSound(),onDeleteShow()}}
              className="px-6 py-2 rounded-xl bg-red-700 border-b-6 border-red-900 text-white font-bold
                hover:bg-red-500 hover:translate-y-1 hover:border-b-4
                active:border-b-0 active:translate-y-2 active:scale-95 transition-all duration-300"
            >
              Delete Account
            </button>
          </div>
        </div>
      
      </div>
        <ProfileChange
              isOpen={showProfileChange}
              onClose={() => setShowProfileChange(false)}
              isDarkMode={isDarkMode}
              currentProfile={localProfile || user.profile}
              onSave={(dataUrl) => {
                  setLocalProfile(dataUrl);
                  setShowProfileChange(false);
              }}
              />
      {showDelete && (
        <div className="fixed inset-0 z-200 flex items-center justify-center bg-black/60 backdrop-blur-sm transition-opacity">
          <div className={`p-8 rounded-2xl shadow-2xl max-w-lg w-full mx-4 ${isDarkMode ? "bg-white text-black" : "bg-black text-white"} border border-white/10`}>
            <h3 className="text-xl block font-bold mb-6 text-center 
             max-[700px]:text-lg">
              Are you sure you want to delete your own account?
              <picture>
                  <source srcSet="/Background/feature/weather/avif/cry_girl.avif" type="image/avif" />
                  <source srcSet="/Background/feature/weather/webp/not_found.we" type="image/webp" />
                  <img 
                    src="/Background/feature/weather/webp/not_found.we" 
                    alt="anime girl crying icon" 
                    loading="lazy"
                    className="w-30 opacity-80 relative drop-shadow-lg/20  drop-shadow-blue-400 top-0 left-[35%] h-30 object-contain 
                    max-[500px]:left-[30%]" 
                  />
      
            </picture>
              <span className = "block text-red-500 my-2 text-sm">
              Your data might be vanishing during  account execution
              </span>
            </h3>
            
            <div className="flex justify-center cursor-pointer gap-6">
              <button 
                disabled={isDelete}
                onClick={() => {playButtonSound(),onDelete()}}
                className=" px-8 py-2 rounded-xl bg-red-600 border-b-8 border-red-900   text-white font-bold transition-all duration-300 active:scale-95
                hover:bg-red-500 hover:border-b-7 hover:translate-y-1
                active:border-b-0 active:text-blue-500 active:translate-y-2
                disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isDelete ? "Working...":"Yes"}
              </button>
              <button 
                onClick={() => { playButtonSound(); onDeleteShow(); }}
                className={`px-8 py-2 rounded-xl font-bold transition-all duration-200 active:scale-95
                   ${isDarkMode ? "bg-gray-900 border-b-8 border-black  hover:bg-gray-600 text-white \
                    hover:border-b-7 hover:translate-y-1 \
                    active:border-b-0 active:text-blue-500 active:translate-y-2" 
                    : 
                    "bg-gray-50 border-b-8 border-gray-500 hover:bg-gray-400 text-black  \
                    hover:border-b-7 hover:translate-y-1 \
                    active:border-b-0 active:text-blue-500 active:translate-y-2"}`}
              >
                No
              </button>
            </div>
          </div>
        </div>
      )}      
      </>      
  );
};

export default PersonalInfo;