 import React, { useState, useEffect, useRef } from 'react';
import "./account.css";
import { playButtonSound } from '../../Effect_Service/Effect/sound_effect';
import SignupEmoji from "/Icon/Welcome/account_emoji2.avif";
import { createAccount,verifyOtp, resendOtp, saveUserInfo, type CreateUserRequest ,UserInfo} from '../../Effect_Service/Api/service/fetch';
import { useRateLimit } from './requestLimit';
// fetch the google, github, facebook auth
import { googleSignIn, requestGoogleIdToken } from '../../Effect_Service/Api/ThirdParty/google_fetch';
import { useGoogleReCaptcha } from 'react-google-recaptcha-v3'
import {
  startGithubOAuth,
  saveGithubIntent,
  clearGithubIntent,
  githubSignIn,
} from '../../Effect_Service/Api/ThirdParty/github_fetch';
import { facebookSignIn, requestFacebookToken } from '../../Effect_Service/Api/ThirdParty/facebook_fetch';

interface SignUpProps {
  onSwitchToLogin: () => void;
  onSwitchToHome: () => void;
  onSuccess: (name:UserInfo ,token:string,refresh_token:string) => void;
  githubCode?: string | null;
}

export const SignUp: React.FC<SignUpProps> = ({ 
  onSwitchToLogin, 
  onSwitchToHome, 
  githubCode, 
  onSuccess,  
}) => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
  });

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const { executeRecaptcha } = useGoogleReCaptcha();
  const [showPassword, setShowPassword] = useState(false);
  const [step, setStep] = useState<"form" | "otp">("form");
  const [otp, setOtp] = useState("");
  const [otpLoading, setOtpLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [registeredEmail, setRegisteredEmail] = useState("");

  const { remaining, isLimited, trigger, clear } = useRateLimit();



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
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.SubmitEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    
    // 1. Check if reCAPTCHA is ready BEFORE setting loading
    if (!executeRecaptcha) {
      setErrorMsg("reCAPTCHA not ready yet. Please try again in a moment.");
      return;
    }

    setLoading(true);
  
    try {
      const recaptchaToken = await executeRecaptcha('signin_action');
      const payload: CreateUserRequest = {
        first_name: formData.firstName,
        last_name: formData.lastName,
        gmail: formData.email,
        password: formData.password,
        recaptcha_token: recaptchaToken
      };
      const res = await createAccount(payload); 
       clear();
      setRegisteredEmail(res.user_info.gmail);
      setSuccessMsg("OTP sent to your email. Please verify.");
      setStep("otp"); // ប្តូរទៅ OTP Container
    } catch (err:any) {
      const msg = err instanceof Error ? err.message : 'Something went wrong';
      const is429 =
      err?.status === 429 ||
      err?.data?.detail?.toLowerCase?.().includes("too many") ||
      err?.data?.detail?.toLowerCase?.().includes("rate limit") ||
      msg.includes("429") ||
      msg.toLowerCase().includes("too many") ||
      msg.toLowerCase().includes("rate limit");

    if (is429) {
      trigger();
    }
    } finally {
      setLoading(false);
  };
}
  // verify the email 
      const handleVerifyOtp = async (e: React.SubmitEvent) => {
      e.preventDefault();
      setErrorMsg('');
      setSuccessMsg('');
      if (otp.length !== 6) {
        setErrorMsg("Please enter the 6-digit code.");
        return;
      }
      setOtpLoading(true);
    
      try {
        const res = await verifyOtp({ gmail: registeredEmail, otp });
        saveUserInfo(res.user_info);
        setSuccessMsg("Email verified successfully!");
        onSuccess?.(res.user_info, res.access_token, res.refresh_token);
  
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Verification failed');
      } finally {
        setOtpLoading(false);
      }
    };

    const handleResendOtp = async () => {
      setErrorMsg('');
      setSuccessMsg('');
      if (resendCooldown > 0) return;
      setOtpLoading(true);
      try {
        await resendOtp({ gmail: registeredEmail, purpose: "verify" });
        setSuccessMsg("A new OTP has been sent.");
        setResendCooldown(60); // ៦០ វិនាទី
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to resend OTP');
      } finally {
        setOtpLoading(false);
      }
    };

    // Countdown effect សម្រាប់ Resend cooldown
    useEffect(() => {
      if (resendCooldown <= 0) return;
      const timer = setInterval(() => {
        setResendCooldown(prev => {
          if (prev <= 1) { clearInterval(timer); return 0; }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }, [resendCooldown]);

  const handleSwitch = () => {
    playButtonSound();
    onSwitchToLogin();
  };

  const handleToHome = () => {
    playButtonSound();
    onSwitchToHome();
  };

  // ---------- Google Sign In ----------
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    playButtonSound();
    setSuccessMsg("");
    setErrorMsg('');
    setGoogleLoading(true);

    try {
      const googleToken = await requestGoogleIdToken();
      const res = await googleSignIn(googleToken);
      setSuccessMsg("Account created successfully!");
      onSuccess?.(res.user_info, res.access_token,res.refresh_token);
    } catch (err:any) {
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
    } finally {
      setGoogleLoading(false);
    }
  };

  // ---------- GitHub Sign In ----------
  const [githubLoading, setGithubLoading] = useState(false);
  const hasExchanged = useRef(false);

  const handleGithubSignIn = () => {
    playButtonSound();
    setErrorMsg('');
    setSuccessMsg('');
    saveGithubIntent("signup"); // Save intent before redirecting
    startGithubOAuth();
  };

  useEffect(() => {
    if (!githubCode) return;
    if (hasExchanged.current) return;
    hasExchanged.current = true;

    const run = async () => {
      setGithubLoading(true);
      try {
        const res = await githubSignIn(githubCode);
        setSuccessMsg("Account created successfully!");
        clearGithubIntent();
        onSuccess?.(res.user_info, res.access_token,res.refresh_token);
      } catch (err:any) {
        hasExchanged.current = false;
        const errMsg = err instanceof Error ? err.message : "";
        if (errMsg.includes("bad_verification_code")) {
          setErrorMsg("");
        } 
        else if (errMsg.toLowerCase().includes("connection")) {setErrorMsg("Something went wrong with connection!")}
        else if (errMsg.includes("400")){setErrorMsg(errMsg.slice(34))}
        else {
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
        }
      } finally {
        setGithubLoading(false);
      }
    };
    run();
  }, [githubCode]);

  // ---------- Facebook Sign In ----------
  const [facebookLoading, setFacebookLoading] = useState(false);

  const handleFacebookSignIn = async () => {
    playButtonSound();
    setErrorMsg('');
    setSuccessMsg("");
    setFacebookLoading(true);

    try {
      const fbToken = await requestFacebookToken();
      const res = await facebookSignIn(fbToken);

      setSuccessMsg("Account created successfully!");
      
      onSuccess?.(res.user_info, res.access_token,res.refresh_token);
    } catch (err:any) {
      const errMsg = err instanceof Error ? err.message : "";
      if (errMsg.includes("bad_verification_code")) {
          setErrorMsg("");
        } 
        else if (errMsg.toLowerCase().includes("connection")) {setErrorMsg("Something went wrong with connection!")}
        else if (errMsg.includes("400")){setErrorMsg(errMsg.slice(37))}
        else {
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
        }
    } finally {
      setFacebookLoading(false);
    }
  };

   

   const reuse_button_logo:string = "flex h-12 w-12 items-center drop-shadow-lg/50 drop-shadow-blue-600 justify-center border-b-4 border-gray-500 rounded-full bg-white transition-all \
                                    hover:scale-110 hover:duration-150 \
                                    active:scale-95 active:border-b-0 active:translate-y-2 hover:duration:-100 \
                                    disabled:opacity-50 disabled:translate-none disabled:cursor-not-allowed disabled:scale-none disabled:border-b-4"
  const reuse_form:string = "w-full rounded-lg drop-shadow-lg/90 drop-shadow-blue-600  border border-white/20 bg-white/10 px-4 py-2 text-white placeholder-gray-400 \
             focus:border-cyan-400 focus:drop-shadow-cyan-600 focus:drop-shadow-lg/60 focus:outline-none focus:border-3"
   const reuse_label:string = "mb-1 block text-md font-semibold text-gray-300"
  if (step === "otp") {
  return (
    <div className="block font-welcome mx-auto w-full max-w-md rounded-2xl p-6 bg-black/40 text-white shadow-2xl backdrop-blur-[-1px] max-[500px]:ml-1">
      <h2 className="mb-6 text-center text-3xl font-bold text-cyan-400 max-[500px]:text-2xl">
        Verify Email
      </h2>
      <p className="text-center text-gray-300 mb-4">
        Enter the 6-digit code sent to <span className="text-cyan-400 font-bold">{registeredEmail}</span>
      </p>

      <form onSubmit={handleVerifyOtp} className="flex flex-col gap-4">
        <div>
          <label className={reuse_label}>Passcode / OTP</label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            name="otp"
            placeholder="Enter 6-digit code"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
            required
            className={`${reuse_form} text-center tracking-widest text-xl`}
          />
        </div>

        {successMsg ? (
          <p className='text-center text-xl italic font-bold text-green-400 drop-shadow-green-700 drop-shadow-md/90'>{successMsg}</p>
        ) : (
          <p className="text-center text-xl italic font-bold text-red-400 drop-shadow-red-700 drop-shadow-md/90">{errorMsg}</p>
        )}

        <button
          type="submit"
          disabled={otpLoading}
          onClick={playButtonSound}
          className="block items-center mt-6 w-[60%] mx-auto rounded-lg bg-green-800 py-3 text-xl text-white font-bold border-b-8 border-green-900 transition-all hover:bg-green-400 hover:border-b-6 hover:translate-y-2 hover:duration-300 hover:delay-150 hover:drop-shadow-green-500 hover:drop-shadow-lg/30 active:scale-[0.98] active:border-b-0 active:translate-y-4 active:bg-green-400 active:text-blue-500 active:duration-100 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {otpLoading ? 'Verifying…' : 'Verify OTP'}
        </button>
      </form>

      <div className="mt-4 flex justify-center gap-4">
        <button
          type="button"
          onClick={handleResendOtp}
          disabled={resendCooldown > 0 || otpLoading}
          className="text-sm italic text-cyan-400 hover:text-blue-900 hover:underline transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend OTP"}
        </button>
        <button
          type="button"
          onClick={() => { setStep("form"); setOtp(""); setErrorMsg(""); setSuccessMsg(""); }}
          className="text-sm italic text-cyan-400 hover:text-blue-900 hover:underline transition-all"
        >
          Back to Sign Up
        </button>
      </div>
    </div>
  );
}
  return (
     <div className="block font-welcome  mx-auto w-full max-w-md rounded-2xl  p-6 bg-black/40  text-white shadow-2xl backdrop-blur-[-1px]
      max-[500px]:ml-1 ">
      <h2 className="flex -mb-10 text-center text-3xl pl-20 font-bold text-cyan-400
        max-[500px]:text-2xl max-[500px]:text-nowrap max-[500px]:pl-20 max-[500px]:justify-between
        max-[600px]:pl-20
        max-[450px]:pl-25
 
        max-[400px]:pl-13
      ">
        Welcome User
      
        <img src ={SignupEmoji}
        alt= "Hello girl emoji"
         className = "w-25 h-25 relative drop-shadow-lg/80 -top-8 right-3 \
        max-[500px]:w-20 max-[500px]:h-20 max-[500px]:-top-6 max-[500px]:right-3 max-[450px]:right-9 max-[400px]:right-8 " />
        </h2>
      <h2 className="mb-6 text-center text-3xl font-bold text-cyan-400
        max-[500px]:text-2xl">
            Create Account</h2>

      {/* Social Login Section */}
       <div className="mb-6 flex justify-center border-b-4 pb-4 border-dashed gap-4">
       <button
            type="button"
            disabled={googleLoading || remaining > 0}
            onClick={handleGoogleSignIn}
            className={reuse_button_logo}
          >
            <img src="/Icon/Google logo.avif" alt="Google" className="h-8 w-8 object-contain" />
        </button>
        <button
            type="button"
            disabled={githubLoading || isLimited && remaining > 0}
            onClick={handleGithubSignIn}
            className={reuse_button_logo}
          >
            <img src="/Icon/Github logo.avif" alt="GitHub" className="h-12 w-12 object-contain" />
          </button>
        <button
            type="button"
            disabled={facebookLoading || isLimited && remaining > 0}
            onClick={handleFacebookSignIn}
            className={reuse_button_logo}
          >
            <img src="/Icon/Facebook logo.avif" alt="Facebook" className="h-8 w-8 object-contain" />
          </button>
      </div>

      <div className="text-center font-bold text-white/70 mb-10">
        <span className="bg-black/60 text-lg px-2">or register with guest account</span>
      </div>

      {/* Sign Up Form */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex gap-4">
          <div className="flex-1">
            <label className= {reuse_label}>First Name</label>
            <input
             autoComplete='given-name'
              type="text"
              name="firstName"
              placeholder="First Name"
              value={formData.firstName}
              onChange={handleChange}
              maxLength={26}
              required
              className = {reuse_form}
            />
            <span className = {`${formData.firstName.length >= 25 ? "text-red-500":"text-white"} font-bold opacity-70`}>{formData.firstName.length}/25</span>
          </div>
          <div className="flex-1">
            <label className= {reuse_label}>Last Name</label>
            <input
              autoComplete='family-name'
              type="text"
              name="lastName"
              maxLength={26}
              placeholder="Last Name"
              value={formData.lastName}
              onChange={handleChange}
              required
              className = {reuse_form}
            />
                <span className = {`${formData.lastName.length >= 25 ? "text-red-500":"text-white"} font-bold opacity-70`}>{formData.lastName.length}/25</span>
          </div>
        </div>

        <div>
          <label className = {reuse_label}>Gmail / Email</label>
          <input
            autoComplete='gmail'
            type="email"
            name="email"
            placeholder="Enter your email"
            value={formData.email}
            onChange={handleChange}
            required
            className = {reuse_form}
          />
        </div>

      <div className="relative">
        <label className={reuse_label}>Password</label>
        <input
          autoComplete="new-password"
          type={showPassword ? "text" : "password"}
          name="password"
          minLength={8}
          placeholder="Enter your password"
          value={formData.password}
          onChange={handleChange}
          required
          className={`${reuse_form} pr-12`}
        />
        <button
          type="button"
          onClick={() => setShowPassword(prev => !prev)}
          className="absolute right-3 top-9 cursor-pointer hover:scale-110 active:scale-95 transition-transform"
          aria-label={showPassword ? "Hide password" : "Show password"}
        >
          <img
            src={
              showPassword
                ? "/Icon/weather icon/feature/darkmode/visible_white.svg"
                : "/Icon/weather icon/feature/visible_disabled.svg"
            }
            alt={showPassword ? "Hide password" : "Show password"}
            className="w-5 h-5 scale-110  relative top-1 opacity-90"
          />
        </button>
      </div>


 
        
               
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
                <p className="text-xl italic font-bold text-red-400 drop-shadow-red-700 drop-shadow-md/90">
                      Too many requests! Please wait
                </p>
              )}
            </div>
          )}
            <button
                  type="submit"
                  disabled={loading || remaining > 0}
                  onClick={playButtonSound}
                  className="block items-center mt-6 w-[60%] mx-auto rounded-lg bg-green-800 py-3 text-xl text-white font-bold border-b-8 border-green-900 transition-all \
                  hover:bg-green-400 hover:border-b-6 hover:translate-y-2 hover:duration-300 hover:delay-150 hover:drop-shadow-green-500 hover:drop-shadow-lg/30 \
                  active:scale-[0.98] active:border-b-0 active:translate-y-4 active:bg-green-400 active:text-blue-500 active:duration-100 \
                  disabled:opacity-60 disabled:cursor-not-allowed"
                >
                 
                {loading
                  ? 'Signing up…'
                  : isLimited && remaining > 0
                    ? `Wait ${formatCountdown(remaining)}`
                    : 'Sign Up'}
                </button>
      </form>

      {/* Toggle Link */}
      <p className="mt-6 text-center text-md text-gray-300">
        Already have an account?{' '}
        <button
          type="button"
          onClick={handleSwitch}
           className="font-bold  italic text-cyan-400 hover:underline hover:text-blue-900 animate-[pulse_3s_linear_infinite]"
        >
          Continue to Login
        </button>
       <span className = "block mt-4 text-xl text-white italic">or</span>
       </p>
          <button
          type="button"
          onClick={handleToHome}
           className="font-bold px-35 text-nowrap italic text-cyan-400 mt-4 hover:underline animate-[pulse_3s_linear_infinite]
           hover:text-blue-900
           max-[500px]:px-32
           max[450px]:px-30
           max-[400px]:px-22
           "
        >
          Go to back home
        </button>
    </div>
  );

};

export default SignUp;