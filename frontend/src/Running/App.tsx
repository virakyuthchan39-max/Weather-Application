import React, { useState ,lazy,Suspense,useEffect} from 'react';
import "leaflet/dist/leaflet.css";
import { saveToken, saveUserInfo ,clearUserInfo,clearToken, saveRefreshToken} from '../Effect_Service/Api/service/fetch';
const Weather = lazy(() => import('../Interface/weather/Weather.tsx'));
import Account from '../Interface/welcome/account.tsx';
import { fetchWelcomeSignIn,fetchWelcomeLogin,fetchNotificationUpdate } from '../Effect_Service/Api/service/notification_fetch';
import { getPersonalAccount } from '../Effect_Service/Api/service/personal_fetch';
import { GoogleReCaptchaProvider } from 'react-google-recaptcha-v3';
import { fetchNotificationsList } from '../Effect_Service/Api/service/notification_fetch';
import LoadingScreen from '../Interface/welcome/loadingScreen';
export const App: React.FC = () => {
  // ទាញយក Object ពី LocalStorage
  const [daysLeft, setDaysLeft] = useState<number>(7);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(true)
  const [hasChatUnread, setHasChatUnread] = useState(true);// set chat unread
  const [user, setUser] = useState<any>(() => {
    const savedUser = localStorage.getItem("weather_user");
    return savedUser ? JSON.parse(savedUser) : null;
  });
  useEffect(() => {
      const calculateDaysLeft = () => {
        const now = new Date().getTime();
        const expiryTime = now + (7* 24* 60 * 60 * 1000);
        const distance = expiryTime - now

        if (distance < 0) {
          setDaysLeft(0);
        } else {
          // បំប្លែងមីលីវិនាទី ទៅជាចំនួនថ្ងៃ
          const days = Math.ceil(distance / (1000 * 60 * 60 * 24));
          setDaysLeft(days);
        }
      };

      calculateDaysLeft();
      // ឆ្ពិនិត្យមើលរៀងរាល់ ១ម៉ោងម្តង ឬ១នាទីម្តង គ្រប់គ្រាន់សម្រាប់ TTL គិតជាថ្ងៃ
      const timer = setInterval(calculateDaysLeft, 60000); 

      return () => clearInterval(timer);
    }, []);

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const handleLoginSuccess = async (userData: any,token:string,refresh_token:string) => {
    localStorage.setItem("weather_user", JSON.stringify(userData));
    setUser(userData);
    saveToken(token);
    saveRefreshToken(refresh_token);
    saveUserInfo(userData);
    await mergePersonalInfo(userData);

    // ✅ ហៅ API ទាញយក Notification តែម្តងគត់នៅទីនេះ
    try {
       await fetchNotificationUpdate(userData.id,userData.gmail,userData.account_type,daysLeft)
        const notifRes = await fetchWelcomeLogin(userData.id, userData.gmail, userData.account_type,daysLeft);
        if (notifRes && notifRes.notifcation_info) {
              try{
                  const res = await fetchNotificationsList(userData.gmail, userData.account_type);   // ✅
                  const readSet= new Set<string>();
                  res.notifcations.forEach((n:any) => {
                    if(n.is_read) readSet.add(n.notification_id)
                  })
                 }catch(err){
                  console.error("Failed to load notifications", err);
              }
        }
    } catch (err) {
        console.error("No welcome notification", err);
    }

  };
    const handleRegisterSuccess = async (userData: any,token:string,refresh_token:string) => {
    localStorage.setItem("weather_user", JSON.stringify(userData));
    setUser(userData);
    saveToken(token);
    saveRefreshToken(refresh_token)
    saveUserInfo(userData);
    await mergePersonalInfo(userData);

    try {
        await fetchNotificationUpdate(userData.id,userData.gmail,userData.account_type,daysLeft)
        await fetchWelcomeSignIn(userData.id, userData.gmail, userData.account_type,daysLeft);
          try{
              const res = await fetchNotificationsList(userData.gmail,userData.account_type);
              const readSet= new Set<string>();
              res.notifcations.forEach((n:any) => {
                if(n.is_read) readSet.add(n.notification_id)
              })
             }catch(err){
              console.error("Failed to load notifications", err);
            }
    } catch (err) {
        console.error("No welcome notification", err);
    }
  };
  
    const handleLogout = () => {
      setIsLoggingOut(true); 
      setTimeout(() => {
        localStorage.removeItem("weather_user"); 
        setUser(null);
        setIsLoggingOut(false);
        clearToken();
        clearUserInfo();
      }, 1000); 
    };
    
  const handleUserUpdate = (updated: Partial<typeof user>) => {
    setUser((prev: any) => {
      const next = { ...prev, ...updated };
      localStorage.setItem("weather_user", JSON.stringify(next));
      return next;
    });
  };

  const mergePersonalInfo = async (userData: any) => {
    try {
      const personal = await getPersonalAccount(
        userData.gmail,
        userData.account_type,
        userData.id
      );
      if (personal && personal.user_info) {
        const merged = {
          ...userData,
          profile:   personal.user_info.profile   || userData.profile   || "",
          bio: personal.user_info.bio       || "",
          region: personal.user_info.region || "",
          country_code: personal.user_info.country_code ,
          utc: personal.user_info.utc,
          darkmode: personal.user_info.darkmode,
          effect_on:personal.user_info.effect_on,
          created_at: personal.user_info.created_at,
          profile_ok: personal.user_info.profile_ok,
          full_name: personal.user_info.full_name || userData.full_name || userData.username || "",
          
        };
        localStorage.setItem("weather_user", JSON.stringify(merged));
        setUser(merged);
        return merged;
      }
    } catch (err) {
      // មិនទាន់មាន PersonalInfo row → ប្រើ userData ដើម
    }
    return userData;
  };


   useEffect(() => {
      const initializeApp = async () => {
        try {
          if (user) {
            // បើមាន User ស្រាប់ អាចហៅផ្ទៀងផ្ទាត់ ឬទាញយក Personal Account បន្ថែម
            const personal = await getPersonalAccount(user.gmail, user.account_type, user.id);
            if (personal && personal.user_info) {
              const merged = {
                ...user,
                profile: personal.user_info.profile || user.profile || "",
                bio: personal.user_info.bio || "",
                region: personal.user_info.region || "",
                country_code: personal.user_info.country_code || "",
                utc: personal.user_info.utc,
                created_at: personal.user_info.created_at,
                effect_on:personal.user_info.effect_on,
                darkmode: personal.user_info.darkmode,
                profile_ok: personal.user_info.profile_ok,
                full_name: personal.user_info.full_name || user.full_name || user.username || "",
              };
              localStorage.setItem("weather_user", JSON.stringify(merged));
              setUser(merged);
            }
          }
          
         
          await new Promise((resolve) => setTimeout(resolve, 600));

        } catch (err) {
          console.error("Initialization error:", err);
        } finally {
          // ✅ ពេលដំណើរការគ្រប់យ៉ាងរួចរាល់ ផ្លាស់ប្តូរជា true ដើម្បីឱ្យ Loading Screen រត់ដល់ 100%
          setIsDataLoaded(true);
        }
      };

      initializeApp();
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 5000);   // ✅ 5s fallback
    return () => clearTimeout(timer);
  }, []);
  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-black">
      {/* បង្ហាញ Loading Screen ដំបូងបង្អស់ */}
      {isLoading && (
        <LoadingScreen isDataLoaded={isDataLoaded} onComplete={() => setIsLoading(false)} />
      )}

      {/* ពេល Loading ចប់ ទើបបង្ហាញ Content */}
      {!isLoading && (
        <div className={`w-full h-full transition-opacity duration-1000 ease-in-out ${isLoggingOut ? "opacity-0" : "opacity-100"}`}>
          
          {/* ✅ 2. ប្រើ Suspense ដើម្បីបង្ហាញ Fallback ពេលកំពុងរង់ចាំ Download Component */}
          <Suspense>
            {user ? (
              <Weather 
                user={user} 
                onLogout={handleLogout} 
                ttl={daysLeft} 
                hasUnread={hasChatUnread}
                onUnreadChange={setHasChatUnread}
                onUserUpdate={handleUserUpdate} 
              /> 
            ) : (
              <GoogleReCaptchaProvider reCaptchaKey="6LeyyS8uAAAAAG7ycA6C5Muwt7fqlKnF0BlF4DT-">
                <Account 
                  onLoginSuccess={handleLoginSuccess} 
                  onRegisterSuccess={handleRegisterSuccess}
                />
              </GoogleReCaptchaProvider>
            )}
          </Suspense>

        </div>
      )}
    </main>
  );
};

export default App;
