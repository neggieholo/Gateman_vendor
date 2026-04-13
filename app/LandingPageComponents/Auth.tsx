/* eslint-disable @next/next/no-img-element */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useRef, useState } from "react";
import { db } from "../services/database";
import {
  Mail,
  Lock,
  User as UserIcon,
  ArrowRight,
  AlertCircle,
  Briefcase,
} from "lucide-react";
import { useUser } from "../UserContext";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { sendOtpApi } from "../services/apis";

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [isForgot, setIsForgot] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { setUser } = useUser();
  const router = useRouter();

  // Form State
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState(""); // This is Full Name for Vendors
  const [businessName, setBusinessName] = useState("");
  const [serviceCategory, setServiceCategory] = useState("");
  const [otp, setOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const [metadata, setMetadata] = useState("");
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [customCategory, setCustomCategory] = useState("");
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const validateEmail = (text: string) => {
    const cleanedEmail = text.trim();
    const reg = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (reg.test(cleanedEmail)) {
      return true;
    }
    return false;
  };

  const handleRequestOtp = async () => {
    const trimmedEmail = email.trim();
    if (!validateEmail(trimmedEmail)) {
      alert("Invalid Email. Check your email format.");
      setLoading(false);
      return;
    }

    setError("");

    try {
      const otpRes = await sendOtpApi(trimmedEmail);
      if (otpRes.success) {
        setMetadata(otpRes.metadata);
        setShowOtpInput(true);
      } else {
        setError(otpRes.message || "Failed to send OTP");
      }
    } catch (err) {
      setError("Network error");
    }
  };

  const handleOtpChange = (value: string, index: number) => {
    const cleanValue = value.replace(/[^0-9]/g, "").slice(-1); // Only last char
    const newOtp = [...otp];
    newOtp[index] = cleanValue;
    setOtp(newOtp);

    // Move focus forward
    if (cleanValue && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    const finalOtpString = newOtp.join("");
    if (finalOtpString.length === 6) {
      handleRegister(finalOtpString);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    // Move focus back on backspace if current field is empty
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  // Inside your component
  const handleCancelOtp = () => {
    setOtp(["", "", "", "", "", ""]); // Reset the 6 boxes
    setError(""); // Clear any previous "Invalid Code" errors
    setShowOtpInput(false); // Close the modal
  };

  const handleRegister = async (enteredOtp: string) => {
    const trimmedEmail = email.trim();

    setLoading(true);
    setError("");

    try {
      const res = await db.registerVendor({
        full_name: name,
        email: trimmedEmail,
        password,
        business_name: businessName,
        service_category:
          serviceCategory === "other" ? customCategory : serviceCategory,
        otp: enteredOtp,
        metadata,
      });

      if (res.success) {
        setShowOtpInput(false);
        // Direct to login after registration
        setIsLogin(true);
        setError(null);
        alert("Registration successful! Please sign in.");
      }
    } catch (err: any) {
      setError(err.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isForgot) {
        const res = await db.forgotPassword(email, "vendor");
        if (res.success) {
          alert("Reset link sent!");
          setIsForgot(false);
          setIsLogin(true);
        } else {
          setError(res.message || "Failed to send link");
        }
      } else if (isLogin) {
        const data = await db.authenticate(email, password);
        if (data.success) {
          setUser(data.user);
          router.push("/home/dashboard");
        } else {
          setError(data.error || "Login failed");
        }
      } else {
        handleRequestOtp();
      }
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-white">
      <div className="hidden lg:flex lg:w-1/2 relative bg-slate-900 overflow-hidden">
        <div className="absolute inset-0 bg-indigo-900/40 mix-blend-multiply z-10" />
        <img
          src="https://images.unsplash.com/photo-1621905251189-08b45d6a269e?q=80&w=2069&auto=format&fit=crop"
          alt="Modern Apartment"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="relative z-20 flex flex-col justify-between h-full p-16 text-white">
          <div className="relative w-full h-32 rounded-2xl flex items-center overflow-hidden">
            <Image
              src="/gateman_w_nobg_cropped.png"
              alt="GateMan Logo"
              fill
              priority
              className="object-contain"
            />
          </div>

          <div className="space-y-6 max-w-lg">
            <h1 className="text-5xl font-bold leading-tight">
              Grow Your
              <br />
              Business.
            </h1>
            <p className="text-lg text-indigo-100/90 leading-relaxed">
              Connect with thousands of residents in premium estates. Manage
              your service requests and build your reputation on GateMan.
            </p>
          </div>

          <div className="text-sm text-indigo-200/60 font-medium">
            © 2026 Gateman Inc. All rights reserved.
          </div>
        </div>
      </div>

      {/* Right Side - Auth Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-slate-100">
        <div className="w-full max-w-md space-y-8 bg-white p-8 md:p-12 rounded-[2.5rem] shadow-xl shadow-slate-200/50 border border-white">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-slate-900 tracking-tight mb-2">
              {isLogin
                ? "Welcome back"
                : isForgot
                  ? "Forgot Password"
                  : "Create an account"}
            </h2>
            <p className="text-slate-500">
              {isLogin
                ? "Enter your details to access your account"
                : isForgot
                  ? "Enter your email to reset your password"
                  : "Join your community today"}
            </p>
          </div>

          <div
            className={`${error ? "bg-rose-50" : "bg-white"} text-rose-600 p-1 h-8 rounded-xl flex items-center gap-3 text-sm font-bold ${error && "border border-rose-100"} animate-shake`}
          >
            {error && (
              <>
                <AlertCircle size={18} />
                {error}
              </>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {!isLogin && !isForgot && (
              <>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5 ml-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <UserIcon
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                      size={20}
                    />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:border-indigo-500 outline-none"
                      placeholder="e.g. Sunday Okoro"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5 ml-1">
                    Business Name (Optional)
                  </label>
                  <div className="relative">
                    <Briefcase
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                      size={20}
                    />
                    <input
                      type="text"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:border-indigo-500 outline-none"
                      placeholder="e.g. Okoro Plumbing Services"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5 ml-1">
                    Service Category
                  </label>
                  <div className="space-y-3">
                    <select
                      required
                      value={serviceCategory}
                      onChange={(e) => {
                        setServiceCategory(e.target.value);
                        if (e.target.value !== "other") setCustomCategory("");
                      }}
                      className="w-full px-4 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:border-indigo-500 outline-none font-medium transition-all"
                    >
                      <option value="">Select your trade</option>
                      <option value="plumbing">Plumbing</option>
                      <option value="electrical">Electrical</option>
                      <option value="cleaning">Cleaning</option>
                      <option value="carpentry">Carpentry</option>
                      <option value="other">Other (Please specify)</option>
                    </select>

                    {serviceCategory === "other" && (
                      <div className="animate-in slide-in-from-top-2 duration-200">
                        <input
                          type="text"
                          required
                          value={customCategory}
                          onChange={(e) => setCustomCategory(e.target.value)}
                          placeholder="What service do you provide?"
                          className="w-full px-4 py-3.5 bg-white border-2 border-indigo-100 rounded-2xl focus:border-indigo-500 outline-none font-medium placeholder:text-slate-400 shadow-sm"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5 ml-1">
                Email Address
              </label>
              <div className="relative">
                <Mail
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  size={20}
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:border-indigo-500 outline-none"
                  placeholder="vendor@email.com"
                />
              </div>
            </div>

            {!isForgot && (
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5 ml-1">
                  Password
                </label>
                <div className="relative">
                  <Lock
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    size={20}
                  />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:border-indigo-500 outline-none"
                    placeholder="••••••••"
                  />
                </div>
              </div>
            )}

            {isLogin && !isForgot && (
              <button
                type="button"
                onClick={() => {
                  setIsForgot(true);
                  setIsLogin(false);
                }}
                className="text-sm font-bold text-indigo-600 hover:underline"
              >
                Forgot password?
              </button>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center text-white bg-indigo-600 hover:bg-indigo-700 font-bold rounded-2xl text-lg px-5 py-4 transition-all shadow-lg active:scale-95 disabled:opacity-70"
            >
              {loading ? (
                <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  {isLogin
                    ? "Sign In"
                    : isForgot
                      ? "Get Reset Link"
                      : "Register Now"}{" "}
                  <ArrowRight size={20} className="ml-2" />
                </>
              )}
            </button>
          </form>

          <div className="text-center">
            {!isForgot && (
              <button
                type="button"
                onClick={() => {
                  setIsLogin(!isLogin);
                  setError(null);
                  setEmail("");
                  setPassword("");
                  setName("");
                }}
                className="text-sm font-medium text-slate-500 hover:text-indigo-600 transition-colors"
              >
                {isLogin
                  ? "Don't have an account? "
                  : "Already have an account? "}
                <span className="font-bold text-indigo-600">
                  {isLogin ? "Sign up" : "Sign in"}
                </span>
              </button>
            )}
          </div>

          {isForgot && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setIsForgot(false);
                  setIsLogin(true);
                  setError(null);
                }}
                className="text-sm font-medium text-slate-500 hover:text-indigo-600"
              >
                <span className="font-bold text-indigo-600">Back to Login</span>
              </button>
            </div>
          )}
        </div>
      </div>
      {/* OTP MODAL OVERLAY */}
      {showOtpInput && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-md rounded-[2.5rem] p-8 md:p-10 shadow-2xl scale-in-center border border-slate-100">
            <div className="text-center space-y-4 mb-8">
              <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Mail size={32} />
              </div>
              <h3 className="text-2xl font-bold text-slate-900">
                Verify your email
              </h3>
              <p className="text-slate-500 text-sm">
                We&apos;ve sent a 6-digit code to <br />
                <span className="font-semibold text-slate-900">{email}</span>
              </p>
            </div>

            <div className="flex justify-between gap-2 mb-8">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(e.target.value, index)}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                  className="w-12 h-14 text-center text-2xl font-bold bg-slate-50 border-2 border-slate-100 rounded-xl focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all outline-none"
                />
              ))}
            </div>

            <div className="space-y-4">
              <button
                onClick={() => handleRegister(otp.join(""))}
                disabled={loading || otp.some((d) => !d)}
                className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold text-lg shadow-lg shadow-indigo-200 active:scale-95 disabled:opacity-50 transition-all flex items-center justify-center"
              >
                {loading ? (
                  <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  "Verify & Register"
                )}
              </button>

              <button
                onClick={handleCancelOtp}
                className="w-full py-2 text-slate-500 font-medium hover:text-slate-800 transition-colors"
              >
                Cancel
              </button>
            </div>

            <div
              className={`mb-6 ${error ? "bg-rose-50" : "bg-transparent"} text-rose-600 p-3 min-h-[3rem] rounded-xl flex items-center gap-3 text-sm font-bold transition-all duration-300`}
            >
              {(error && !showOtpInput) && (
                <>
                  <AlertCircle size={18} className="shrink-0" />
                  <span className="animate-in slide-in-from-left-1">
                    {error}
                  </span>
                </>
              )}
            </div>

            <p className="text-center text-xs text-slate-400 mt-8">
              Didn&apos;t receive the code?{" "}
              <button
                onClick={handleRequestOtp}
                className="text-indigo-600 font-bold hover:underline"
              >
                Resend
              </button>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
