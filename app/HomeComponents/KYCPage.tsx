/* eslint-disable @next/next/no-img-element */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  RotateCcw,
  ArrowLeft,
  CheckCircle,
  Upload,
  Camera,
  ShieldCheck,
} from "lucide-react";
import { useRouter } from "next/navigation";
import imageCompression from "browser-image-compression";
import { useUser } from "../UserContext"; // Keeping your context logic
import { kycService } from "../services/apis";
import * as faceapi from "face-api.js";

const MODEL_URL =
  "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights";

const VendorKYC = () => {
  const { user, setUser } = useUser();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [hasConsent, setHasConsent] = useState(false);
  const [livenessStatus, setLivenessStatus] = useState("idle");
  const [capturedImages, setCapturedImages] = useState<string[]>([]);
  const [instruction, setInstruction] = useState("Align your face");
  const videoRef = useRef<HTMLVideoElement>(null);
  const [banks, setBanks] = useState<{ name: string; code: string }[]>([]);
  const [isResolving, setIsResolving] = useState(false);

  // Updated for Vendor Context
  const [formData, setFormData] = useState({
    businessName: "",
    cacNumber: "",
    tinNumber: "",
    vendorFullName: "",
    ninNumber: "",
    bvnNumber: "",
    phoneNumber: "", // Linked to BVN
    serviceCategory: "",
    businessAddress: "",
    consent_given: false,
    accountNumber: "",
    bankCode: "",
    accountName: "",
    bankName: "",
  });

  const [files, setFiles] = useState<{ [key: string]: File | null }>({
    cacCert: null,
    businessUtility: null,
    identityDoc: null, // NIN Slip or Intl Passport
    signature: null,
    referenceSelfie: null,
  });

  useEffect(() => {
    const fetchBanks = async () => {
      try {
        const res = await fetch("https://api.paystack.co/bank", {
          headers: {
            Authorization: `Bearer ${process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY}`,
          },
        });
        const data = await res.json();
        setBanks(data.data);
      } catch (err) {
        console.error("Failed to fetch banks");
      }
    };
    fetchBanks();
  }, []);

  // Liveness detection logic remains the same as it's a standard security feature
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (step === 3 && livenessStatus === "active") {
      const initLiveness = async () => {
        setInstruction("Loading detection engine...");
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        ]);
        const stream = await navigator.mediaDevices.getUserMedia({ video: {} });
        if (videoRef.current) videoRef.current.srcObject = stream;
        interval = setInterval(async () => {
          if (!videoRef.current) return;
          const detection = await faceapi
            .detectSingleFace(
              videoRef.current,
              new faceapi.TinyFaceDetectorOptions({
                inputSize: 160,
                scoreThreshold: 0.5,
              }),
            )
            .withFaceLandmarks();
          if (detection) handleDetectionLogic(detection);
          else setInstruction("No face detected. Move into view.");
        }, 800);
      };
      initLiveness();
    }
    return () => {
      if (interval) clearInterval(interval);
      if (videoRef.current?.srcObject)
        (videoRef.current.srcObject as MediaStream)
          .getTracks()
          .forEach((t) => t.stop());
    };
  }, [step, livenessStatus]);

  const captureSnap = () => {
    if (!videoRef.current) return "";
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext("2d")?.drawImage(videoRef.current, 0, 0);
    return canvas.toDataURL("image/jpeg", 0.7);
  };

  const handleDetectionLogic = (detection: any) => {
    const landmarks = detection.landmarks;
    const nose = landmarks.getNose();
    const jaw = landmarks.getJawOutline();
    const noseX = nose[6].x;
    const leftJawX = jaw[0].x;
    const rightJawX = jaw[16].x;
    const faceWidth = rightJawX - leftJawX;
    const nosePos = (noseX - leftJawX) / faceWidth;

    setCapturedImages((prev) => {
      if (prev.length === 0 && nosePos > 0.35 && nosePos < 0.65) {
        setInstruction("Center captured! Now turn LEFT.");
        return [captureSnap()];
      }
      if (prev.length === 1 && nosePos < 0.35) {
        setInstruction("Left captured! Now turn RIGHT.");
        return [...prev, captureSnap()];
      }
      if (prev.length === 2 && nosePos > 0.65) {
        setInstruction("Success! Capturing final snap.");
        setLivenessStatus("success");
        return [...prev, captureSnap()];
      }
      return prev;
    });
  };

  const resolveAccount = async (accountNumber: string, bankCode: string) => {
    if (accountNumber.length === 10 && bankCode) {
      setIsResolving(true);
      try {
        const res = await fetch(
          `/api/kyc/resolve-bank?accountNumber=${accountNumber}&bankCode=${bankCode}`,
        );
        const data = await res.json();
        if (data.status)
          setFormData((prev) => ({
            ...prev,
            accountName: data.data.account_name,
          }));
        else
          setFormData((prev) => ({ ...prev, accountName: "Invalid Account" }));
      } catch (err) {
        setFormData((prev) => ({
          ...prev,
          accountName: "Error connecting to server",
        }));
      } finally {
        setIsResolving(false);
      }
    }
  };

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    key: string,
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      const options = {
        maxSizeMB: 0.8,
        maxWidthOrHeight: 1920,
        useWebWorker: true,
      };
      const compressed = await imageCompression(file, options);
      setFiles((prev) => ({ ...prev, [key]: compressed }));
    }
  };

  const onSaveBusiness = async () => {
    if (
      !files.cacCert ||
      !formData.cacNumber ||
      !formData.accountNumber ||
      !formData.bankCode ||
      formData.accountName === "Invalid Account"
    ) {
      return alert(
        "Please provide valid business and settlement bank details.",
      );
    }
    setLoading(true);
    // Integration point: saveVendorDocs API
    const result = await kycService.saveVendorDocs({ ...formData, ...files });
    if (result.success) {
      setStep(2);
      if (user) setUser({ ...user, verification_step: 2 });
    } else alert(result.message);
    setLoading(false);
  };

  const onSaveIdentity = async () => {
    if (
      !formData.ninNumber ||
      !formData.bvnNumber ||
      !formData.phoneNumber ||
      !files.identityDoc
    ) {
      return alert(
        "NIN, BVN, and matched Phone Number are required for vendor verification.",
      );
    }
    setLoading(true);
    const result = await kycService.saveVendorIdentity({
      ...formData,
      ...files,
    });
    if (result.success) {
      setStep(3);
      if (user) setUser({ ...user, verification_step: 3 });
    } else alert(result.message);
    setLoading(false);
  };

  const submitFinalKYC = async () => {
    if (capturedImages.length < 3)
      return alert("Please complete liveness snapshots.");
    setLoading(true);
    try {
      const res = await kycService.finalizeKYC({
        selfiePhotos: capturedImages,
      });
      if (res.success) setStep(4);
      else alert(res.message || "Submission failed.");
    } catch (err) {
      alert("Connection error.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-8 bg-white shadow-2xl rounded-2xl border">
      {/* Navigation & Progress logic */}
      <div className="flex justify-between items-center mb-6">
        {step < 4 && (
          <button
            onClick={() => setStep(Math.max(0, step - 1))}
            className="flex items-center gap-2 text-gray-500 font-bold hover:text-indigo-600 transition"
          >
            <ArrowLeft size={20} /> BACK
          </button>
        )}
      </div>

      <div className="mb-8">
        <div className="flex justify-between mb-2">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-2 flex-1 mx-1 rounded-full ${step >= s ? "bg-indigo-600" : "bg-gray-200"}`}
            />
          ))}
        </div>
        <p className="text-xs font-bold text-gray-400 uppercase">
          Step {step > 3 ? 3 : step} of 3
        </p>
      </div>

      {/* STEP 0: VENDOR INTRO */}
      {step === 0 && (
        <div className="text-center py-6">
          <div className="w-20 h-20 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShieldCheck size={40} className="text-indigo-600" />
          </div>
          <h2 className="text-3xl font-black text-indigo-900 mb-4">
            Vendor Verification
          </h2>
          <p className="mb-8 text-gray-600 max-w-sm mx-auto">
            Verify your business identity to start receiving service requests
            and payments from estates.
          </p>
          <button
            onClick={() => setStep(1)}
            className="w-full bg-indigo-600 text-white p-4 rounded-xl font-bold shadow-lg"
          >
            Start KYC Process
          </button>
        </div>
      )}

      {/* STEP 1: BUSINESS & SETTLEMENT */}
      {step === 1 && (
        <div className="space-y-4 animate-in fade-in duration-300">
          <h3 className="text-xl font-bold text-indigo-900">
            Step 1: Business Details
          </h3>
          <div className="grid grid-cols-1 gap-4">
            <input
              placeholder="Registered Business Name"
              className="border-2 p-3 rounded-lg"
              onChange={(e) =>
                setFormData({ ...formData, businessName: e.target.value })
              }
            />
            <div className="grid grid-cols-2 gap-4">
              <input
                placeholder="CAC Number (RC/BN)"
                className="border-2 p-3 rounded-lg"
                onChange={(e) =>
                  setFormData({ ...formData, cacNumber: e.target.value })
                }
              />
              <input
                placeholder="TIN Number"
                className="border-2 p-3 rounded-lg"
                onChange={(e) =>
                  setFormData({ ...formData, tinNumber: e.target.value })
                }
              />
            </div>
          </div>

          <div className="pt-4 border-t">
            <h4 className="text-sm font-bold text-indigo-900 uppercase mb-3">
              Settlement Bank (Payout Account)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <select
                className="border-2 p-3 rounded-lg bg-white"
                onChange={(e) => {
                  const b = banks.find((x) => x.code === e.target.value);
                  setFormData({
                    ...formData,
                    bankCode: e.target.value,
                    bankName: b?.name || "",
                  });
                  if (formData.accountNumber.length === 10)
                    resolveAccount(formData.accountNumber, e.target.value);
                }}
              >
                <option value="">Select Bank</option>
                {banks.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b.name}
                  </option>
                ))}
              </select>
              <input
                placeholder="Account Number"
                maxLength={10}
                className="border-2 p-3 rounded-lg"
                value={formData.accountNumber}
                onChange={(e) => {
                  const v = e.target.value.replace(/\D/g, "");
                  setFormData({ ...formData, accountNumber: v });
                  if (v.length === 10 && formData.bankCode)
                    resolveAccount(v, formData.bankCode);
                }}
              />
            </div>
            {formData.accountName && (
              <div className="mt-2 p-2 bg-indigo-50 text-indigo-700 rounded text-sm font-bold">
                {formData.accountName}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FileUploadField
              label="CAC Certificate"
              onChange={(e) => handleFileUpload(e, "cacCert")}
              hasFile={!!files.cacCert}
            />
            <FileUploadField
              label="Business Utility"
              onChange={(e) => handleFileUpload(e, "businessUtility")}
              hasFile={!!files.businessUtility}
            />
          </div>

          <button
            onClick={onSaveBusiness}
            disabled={loading}
            className="w-full bg-indigo-600 text-white p-4 rounded-xl font-bold"
          >
            {loading ? "Saving..." : "Save & Continue"}
          </button>
        </div>
      )}

      {/* STEP 2: IDENTITY & BVN MATCH */}
      {step === 2 && (
        <div className="space-y-4 animate-in fade-in duration-300">
          <h3 className="text-xl font-bold text-indigo-900">
            Step 2: Identity Verification
          </h3>
          <p className="text-sm text-gray-500 italic">
            Please provide details linked to your BVN.
          </p>

          <div className="grid grid-cols-1 gap-4">
            <input
              placeholder="Full Name (As on BVN/NIN)"
              className="border-2 p-3 rounded-lg"
              onChange={(e) =>
                setFormData({ ...formData, vendorFullName: e.target.value })
              }
            />
            <div className="grid grid-cols-2 gap-4">
              <input
                placeholder="BVN (11 Digits)"
                maxLength={11}
                className="border-2 p-3 rounded-lg"
                onChange={(e) =>
                  setFormData({ ...formData, bvnNumber: e.target.value })
                }
              />
              <input
                placeholder="NIN (11 Digits)"
                maxLength={11}
                className="border-2 p-3 rounded-lg"
                onChange={(e) =>
                  setFormData({ ...formData, ninNumber: e.target.value })
                }
              />
            </div>
            <input
              placeholder="Phone Number (Bank Registered)"
              className="border-2 p-3 rounded-lg"
              onChange={(e) =>
                setFormData({ ...formData, phoneNumber: e.target.value })
              }
            />
          </div>

          <div className="grid grid-cols-2 gap-4 pt-4">
            <FileUploadField
              label="NIN Slip/ID Card"
              onChange={(e) => handleFileUpload(e, "identityDoc")}
              hasFile={!!files.identityDoc}
            />
            <FileUploadField
              label="Reference Selfie"
              onChange={(e) => handleFileUpload(e, "referenceSelfie")}
              hasFile={!!files.referenceSelfie}
            />
          </div>

          <button
            onClick={onSaveIdentity}
            disabled={loading}
            className="w-full bg-indigo-600 text-white p-4 rounded-xl font-bold"
          >
            Verify Identity
          </button>
        </div>
      )}

      {/* STEP 3 & 4: Liveness and Success remain largely similar, updated for "Vendor" text */}
      {step === 3 && (
        <div className="space-y-6">
          <h3 className="text-xl font-bold text-indigo-900 text-center">
            Step 3: Biometric Verification
          </h3>
          {!hasConsent ? (
            <div className="bg-indigo-50 p-6 rounded-2xl border-2 border-indigo-100">
              <p className="text-sm text-gray-600 mb-4 leading-relaxed">
                By proceeding, you agree to a liveness check to ensure your
                identity matches your BVN/NIN records.
              </p>
              <label className="flex items-center gap-3 p-4 bg-white rounded-xl border mb-4">
                <input
                  type="checkbox"
                  className="w-5 h-5"
                  checked={formData.consent_given}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      consent_given: e.target.checked,
                    })
                  }
                />
                <span className="text-sm font-bold">
                  I consent to biometric processing.
                </span>
              </label>
              <button
                disabled={!formData.consent_given}
                onClick={() => setHasConsent(true)}
                className="w-full bg-indigo-600 text-white p-4 rounded-xl font-bold"
              >
                Continue
              </button>
            </div>
          ) : (
            <div className="space-y-4 text-center">
              <div className="relative bg-black rounded-2xl aspect-video overflow-hidden border-4 border-indigo-600">
                {livenessStatus === "idle" ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
                    <button
                      onClick={() => setLivenessStatus("active")}
                      className="bg-indigo-600 px-8 py-3 rounded-xl font-bold"
                    >
                      Start Liveness Check
                    </button>
                  </div>
                ) : (
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    className="w-full h-full object-cover scale-x-[-1]"
                  />
                )}
                <div className="absolute bottom-4 left-0 right-0 flex justify-center">
                  <div className="bg-white/90 px-6 py-2 rounded-full font-bold text-indigo-600">
                    {instruction}
                  </div>
                </div>
              </div>
              <button
                disabled={capturedImages.length < 3 || loading}
                onClick={submitFinalKYC}
                className="w-full bg-indigo-600 text-white p-4 rounded-xl font-bold"
              >
                {loading ? "Submitting..." : "Submit for Approval"}
              </button>
            </div>
          )}
        </div>
      )}

      {step === 4 && (
        <div className="text-center py-12 space-y-6">
          <CheckCircle className="text-green-500 mx-auto" size={100} />
          <h2 className="text-3xl font-black text-indigo-900">
            Vendor Application Sent!
          </h2>
          <p className="text-gray-500 max-w-md mx-auto">
            We are verifying your BVN and business documents. Once approved, you
            will appear in the estate vendor listings.
          </p>
          <button
            onClick={() => router.push("/home/dashboard")}
            className="bg-indigo-600 text-white px-12 py-4 rounded-xl font-bold"
          >
            Back to Dashboard
          </button>
        </div>
      )}
    </div>
  );
};

const FileUploadField = ({ label, onChange, hasFile }: any) => (
  <label
    className={`block p-4 border-2 border-dashed rounded-xl cursor-pointer transition ${hasFile ? "border-green-500 bg-green-50" : "border-gray-200 hover:border-indigo-400"}`}
  >
    <div className="flex flex-col items-center gap-1">
      <Upload
        size={20}
        className={hasFile ? "text-green-500" : "text-gray-400"}
      />
      <span className="text-[10px] font-bold text-gray-500 uppercase">
        {label}
      </span>
      {hasFile && (
        <span className="text-[10px] text-green-600 font-bold italic">
          Attached
        </span>
      )}
    </div>
    <input
      type="file"
      className="hidden"
      onChange={onChange}
      accept="image/*,.pdf"
    />
  </label>
);

export default VendorKYC;
