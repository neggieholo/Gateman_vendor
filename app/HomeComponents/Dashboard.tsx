"use client";

import { useMemo, useState } from "react";
import {
  Briefcase,
  Star,
  Building2,
  ChevronRight,
  Info,
  CheckCircle2,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { useUser } from "../UserContext";
import { useRouter } from "next/navigation";

export default function VendorDashboard() {
  const { user } = useUser();
  const router = useRouter();
  const [showKYCModal, setShowKYCModal] = useState(false);

  const isVerified = user?.verification_status === "verified";

  const bannerContent = useMemo(() => {
    if (isVerified) return null;

    const step = user?.verification_step || 0;

    switch (step) {
      case 0:
        return {
          title: "Verification Required",
          desc: "Complete KYC to enable job applications and payments.",
          color: "amber",
        };
      case 1:
        return {
          title: "KYC Progress: 33%",
          desc: "Step 1 complete. Upload business registration to proceed.",
          color: "amber",
        };
      case 2:
        return {
          title: "KYC Progress: 66%",
          desc: "Step 2 complete. Provide your ID details.",
          color: "amber",
        };
      case 3:
        return {
          title: "Final Step: Liveness",
          desc: "Take a selfie to finalize your request.",
          color: "amber",
        };
      case 4:
        return {
          title: "Verification Pending",
          desc: "Our team is reviewing your documents (24-48hrs).",
          color: "blue",
        };
      default:
        return {
          title: "KYC Update",
          desc: "Follow instructions to verify your account.",
          color: "amber",
        };
    }
  }, [user?.verification_step, isVerified]);

  const handleJobClick = () => {
    if (!isVerified) {
      setShowKYCModal(true);
    } else {
      router.push("/vendor/jobs");
    }
  };

  const formattedBalance = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
  }).format(user?.wallet_balance || 0);

  return (
    <div className="relative space-y-8 pb-24 md:pb-8">
      {/* 1. Dynamic KYC Banner */}
      {!isVerified && bannerContent && (
        <div
          className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${
            bannerContent.color === "blue"
              ? "bg-blue-50 border-blue-100 text-blue-800"
              : "bg-amber-50 border-amber-100 text-amber-800"
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-full ${bannerContent.color === "blue" ? "bg-blue-100" : "bg-amber-100"}`}
            >
              <Info size={18} />
            </div>
            <div>
              <p className="text-sm font-bold">{bannerContent.title}</p>
              <p className="text-xs opacity-80">{bannerContent.desc}</p>
            </div>
          </div>
          {user?.verification_step !== 4 && (
            <button
              className="flex items-center gap-1 text-xs font-black uppercase bg-amber-200/50 px-3 py-2 rounded-lg hover:bg-amber-200"
              onClick={() => router.push("/home/kyc")}
            >
              {user?.verification_step === 0 ? "Verify Now" : "Continue"}{" "}
              <ChevronRight size={14} />
            </button>
          )}
        </div>
      )}

      {/* 2. Headline */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
            Vendor Overview
          </h1>
          <p className="text-slate-500 font-medium">
            Manage your service performance
          </p>
        </div>
        <div className="text-right">
          <span className="text-xs font-bold text-slate-400 uppercase">
            Rating
          </span>
          <div className="flex items-center gap-1 text-xl font-bold text-slate-900">
            <Star size={18} className="fill-amber-400 text-amber-400" />{" "}
            {user?.average_rating || "0.0"}
          </div>
        </div>
      </div>

      <div className="bg-indigo-600 p-6 rounded-3xl shadow-lg text-white relative overflow-hidden">
        <div className="relative z-10">
          <span className="text-xs font-bold opacity-80 uppercase tracking-widest">
            Escrow Balance
          </span>
          <div className="text-4xl font-black mt-2 tracking-tighter">
            {formattedBalance}
          </div>
        </div>
        {/* Subtle decorative circle */}
        <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
      </div>

      {/* 3. Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl w-fit mb-4">
            <Briefcase size={24} />
          </div>
          <div className="text-4xl font-bold text-slate-900">3</div>
          <div className="text-sm text-slate-500">Active Service Jobs</div>
        </div>
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl w-fit mb-4">
            <Building2 size={24} />
          </div>
          <div className="text-4xl font-bold text-slate-900">8</div>
          <div className="text-sm text-slate-500">Connected Estates</div>
        </div>
      </div>

      {/* 4. Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <button
          onClick={handleJobClick}
          className="group relative bg-slate-900 text-white p-8 rounded-3xl shadow-xl flex flex-col items-start justify-between min-h-40 overflow-hidden"
        >
          {!isVerified && (
            <Lock size={20} className="absolute top-4 right-4 text-slate-600" />
          )}
          <div className="p-3 bg-white/10 rounded-2xl mb-4">
            <CheckCircle2 size={28} className="text-indigo-400" />
          </div>
          <div className="text-left">
            <span className="block font-bold text-xl mb-1">
              Service Requests
            </span>
            <span className="text-sm text-slate-400">
              Apply for new jobs in your area
            </span>
          </div>
        </button>

        <button className="bg-white border border-slate-200 p-8 rounded-3xl shadow-sm flex flex-col items-start justify-between min-h-40 hover:shadow-lg transition-all">
          <div className="p-3 bg-slate-50 text-slate-600 rounded-2xl mb-4">
            <Building2 size={28} />
          </div>
          <div className="text-left">
            <span className="block font-bold text-xl mb-1">
              Estate Marketplace
            </span>
            <span className="text-sm text-slate-500">
              Browse and join more estates
            </span>
          </div>
        </button>
      </div>

      {/* 5. KYC Modal (Same as your Admin one but Vendor focused) */}
      {showKYCModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl">
            <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mb-6">
              <ShieldCheck size={32} />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 mb-2">
              Identity Verification
            </h3>
            <p className="text-slate-500 mb-8">
              To accept jobs and receive payments, you must complete your vendor
              verification. This protects the estates and your earnings.
            </p>
            <div className="flex flex-col gap-3">
              <button
                className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold"
                onClick={() => router.push("/home/kyc")}
              >
                {user?.verification_step === 0
                  ? "Start Now"
                  : "Continue Progress"}
              </button>
              <button
                className="w-full py-4 bg-slate-50 text-slate-400 rounded-2xl font-bold"
                onClick={() => setShowKYCModal(false)}
              >
                Maybe Later
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
