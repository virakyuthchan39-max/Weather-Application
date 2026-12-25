import React, { useState, useEffect } from 'react';
import "./account.css";
import { playButtonSound } from '../../Effect_Service/Effect/sound_effect';
import ForgotEmoji from "/Icon/Welcome/account_emoji.avif"; // អ្នកអាចប្តូររូបផ្សេងបាន
import {
  forgotPassword,
  resetPassword,
  resendResetOtp,
  loginAccount,
  saveRefreshToken,
  saveToken,
  saveUserInfo,
  UserInfo
} from '../../Effect_Service/Api/service/fetch.tsx';

interface ForgotPasswordProps {
  onSwitchToLogin: () => void;
  onSwitchToHome: () => void;
  onResetSuccess?: (user: UserInfo) => void
}

const ForgotPassword: React.FC<ForgotPasswordProps> = ({
  onSwitchToLogin,
  onSwitchToHome,
  onResetSuccess,
}) => {
  const [step, setStep] = useState<"email" | "reset">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);

  // Countdown សម្រាប់ Resend OTP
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

  // ---------- Step 1: ស្នើសុំ OTP ----------
  const handleRequestOtp = async (e: React.SubmitEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setLoading(true);
    try {
      await forgotPassword({ gmail: email });
      setSuccessMsg("If the email exists and is verified, an OTP has been sent.");
      setStep("reset");
      setResendCooldown(60);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  // ---------- Step 2: បញ្ជាក់ OTP និងប្តូរ Password ----------
  const handleResetPassword = async (e: React.SubmitEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (otp.length !== 6) {
      setErrorMsg("Please enter the 6-digit OTP.");
      return;
    }
    if (newPassword.length < 8) {
      setErrorMsg("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
  await resetPassword({ gmail: email, otp, new_password: newPassword });
  setSuccessMsg("Password reset successfully! Logging you in...");

    // Auto login
    const loginRes = await loginAccount({ gmail: email, password: newPassword });
    saveToken(loginRes.access_token);
    saveRefreshToken(loginRes.refresh_token);
    saveUserInfo(loginRes.user_info);

    // បន្តទៅ DataStreaming តាមរយៈ onResetSuccess
    setTimeout(() => {
        onResetSuccess?.(loginRes.user_info);
    }, 1000);
    } catch (err) {
  setErrorMsg(err instanceof Error ? err.message : "Something went wrong");
} finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setErrorMsg("");
    setSuccessMsg("");
    if (resendCooldown > 0) return;
    setLoading(true);
    try {
      await resendResetOtp({ gmail: email, purpose: "reset" });
      setSuccessMsg("A new OTP has been sent to your email.");
      setResendCooldown(60);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to resend OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchToLogin = () => {
    playButtonSound();
    onSwitchToLogin();
  };

  const handleToHome = () => {
    playButtonSound();
    onSwitchToHome();
  };

  // Reuse styles ដូច Login/SignUp
  const reuse_form: string = "w-100 max-w-full drop-shadow-lg/60 drop-shadow-blue-600 rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-white placeholder-gray-400 \
    focus:border-cyan-400 focus:drop-shadow-cyan-600 focus:drop-shadow-lg/60 focus:outline-none focus:border-3 \
    max-[500px]:w-80";
  const reuse_label: string = "mb-1 block text-md font-semibold text-gray-300";

  return (
    <div className="block font-welcome mx-auto w-full max-w-md rounded-2xl bg-black/40 p-8 text-white shadow-2xl backdrop-blur-[-1px]">
      <h2 className="flex -mb-10 text-nowrap text-center text-3xl pl-25 font-bold text-cyan-400 relative max-[400px]:right-10">
        Recover
        <img
          src={ForgotEmoji}
          alt="Emoji"
          className="w-25 h-25 relative scale-80 drop-shadow-lg/80 -top-8 right-4"
        />
      </h2>
      <h2 className="mb-6 pr-3 text-center text-3xl font-bold text-cyan-400 max-[500px]:text-2xl">
        {step === "email" ? "Forgot Password" : "Reset Password"}
      </h2>

      {/* ---------- STEP 1: EMAIL ---------- */}
      {step === "email" && (
        <form onSubmit={handleRequestOtp} className="flex flex-col gap-4 justify-center items-center">
          <div>
            <label className={reuse_label}>Gmail / Email</label>
            <input
              autoComplete="email"
              type="email"
              name="email"
              placeholder="Enter your registered Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className={reuse_form}
            />
          </div>

          {successMsg ? (
            <p className="text-center text-xl italic font-bold text-green-400 drop-shadow-green-700 drop-shadow-md/90">{successMsg}</p>
          ) : (
            <p className="text-center text-xl italic font-bold text-red-400 drop-shadow-red-700 drop-shadow-md/90">{errorMsg}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            onClick={playButtonSound}
            className="block items-center mt-8 w-[60%] mx-auto rounded-lg bg-green-800 py-3 text-xl text-white font-bold border-b-8 border-green-900 transition-all \
              hover:bg-green-400 hover:border-b-6 hover:translate-y-2 hover:duration-300 hover:delay-150 hover:drop-shadow-green-500 hover:drop-shadow-lg/30 \
              active:scale-[0.98] active:border-b-0 active:translate-y-4 active:bg-green-400 active:text-blue-500 active:duration-100 \
              disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? "Sending…" : "Send OTP"}
          </button>
        </form>
      )}

      {/* ---------- STEP 2: OTP + NEW PASSWORD ---------- */}
      {step === "reset" && (
        <form onSubmit={handleResetPassword} className="flex flex-col gap-4 justify-center items-center">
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

          <div className="relative">
            <label className={reuse_label}>New Password</label>
            <input
              autoComplete="new-password"
              type={showPassword ? "text" : "password"}
              minLength={8}
              name="newPassword"
              placeholder="Enter new password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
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
                className="w-5 h-5 scale-110 relative top-1 opacity-90"
              />
            </button>
          </div>

          <div className = "relative">
            <label className={reuse_label}>Confirm Password</label>
            <input
              autoComplete="new-password"
              type={showConfirmPassword ? "text" : "password"}
              minLength={8}
              name="confirmPassword"
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className={reuse_form}
            />
              <button
              type="button"
              onClick={() => setShowConfirmPassword(prev => !prev)}
              className="absolute right-3 top-9 cursor-pointer hover:scale-110 active:scale-95 transition-transform"
              aria-label={showConfirmPassword  ? "Hide password" : "Show password"}
            >
              <img
                src={
                  showConfirmPassword 
                    ? "/Icon/weather icon/feature/darkmode/visible_white.svg"
                    : "/Icon/weather icon/feature/visible_disabled.svg"
                }
                alt={showConfirmPassword ? "Hide password" : "Show password"}
                className="w-5 h-5 scale-110 relative top-1 opacity-90"
              />
            </button>
          </div>

          {successMsg ? (
            <p className="text-center text-xl italic font-bold text-green-400 drop-shadow-green-700 drop-shadow-md/90">{successMsg}</p>
          ) : (
            <p className="text-center text-xl italic font-bold text-red-400 drop-shadow-red-700 drop-shadow-md/90">{errorMsg}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            onClick={playButtonSound}
            className="block items-center mt-8 w-[60%] mx-auto rounded-lg bg-green-800 py-3 text-xl text-white font-bold border-b-8 border-green-900 transition-all \
              hover:bg-green-400 hover:border-b-6 hover:translate-y-2 hover:duration-300 hover:delay-150 hover:drop-shadow-green-500 hover:drop-shadow-lg/30 \
              active:scale-[0.98] active:border-b-0 active:translate-y-4 active:bg-green-400 active:text-blue-500 active:duration-100 \
              disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? "Resetting…" : "Reset Password"}
          </button>

          <button
            type="button"
            onClick={handleResendOtp}
            disabled={resendCooldown > 0 || loading}
            className="text-sm italic text-cyan-400 hover:text-blue-900 hover:underline transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : "Resend OTP"}
          </button>
        </form>
      )}

      {/* Toggle Links */}
      <p className="mt-6 text-center text-md text-gray-300">
        Remembered your password?{" "}
        <button
          type="button"
          onClick={handleSwitchToLogin}
          className="font-bold italic text-cyan-400 hover:text-blue-900 hover:underline animate-[pulse_3s_linear_infinite]"
        >
          Continue to Login
        </button>
      </p>
      <span className="block mt-4 text-xl text-center text-white italic">or</span>
      <button
        type="button"
        onClick={handleToHome}
        className="font-bold px-32 italic text-nowrap hover:text-blue-900 text-cyan-400 mt-4 hover:underline animate-[pulse_3s_linear_infinite] max-[500px]:px-32 max-[450px]:px-30 max-[400px]:px-20"
      >
        Go to back home
      </button>
    </div>
  );
};

export default ForgotPassword;