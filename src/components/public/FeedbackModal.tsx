"use client";

import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useLanguage } from "@/context/LanguageContext";
import { getClientAppCheckHeaders } from "@/lib/firebase/app-check-client";
import { Star, CheckCircle2, AlertCircle } from "lucide-react";

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({ isOpen, onClose }) => {
  const { language } = useLanguage();
  const [rating, setRating] = useState(5);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [topic, setTopic] = useState("General Feedback");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClose = () => {
    setErrorMsg(null);
    setSubmitted(false);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim()) {
      setErrorMsg(
        language === "ta" ? "தயவுசெய்து உங்கள் பெயரை உள்ளிடவும்." : "Please enter your name."
      );
      return;
    }

    if (!contact.trim()) {
      setErrorMsg(
        language === "ta"
          ? "தயவுசெய்து மின்னஞ்சல் அல்லது தொலைபேசி எண்ணை உள்ளிடவும்."
          : "Please enter your email or phone number."
      );
      return;
    }

    if (!message.trim()) {
      setErrorMsg(
        language === "ta"
          ? "தயவுசெய்து உங்கள் கருத்து அல்லது பரிந்துரையை உள்ளிடவும்."
          : "Please enter your feedback or suggestion."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const appCheckHeaders = await getClientAppCheckHeaders();
      const res = await fetch("/api/public/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...appCheckHeaders },
        body: JSON.stringify({
          citizen_name: name.trim(),
          contact: contact.trim(),
          service_topic: topic,
          feedback_text: message.trim(),
          rating,
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        const fieldErrs = json?.details?.fieldErrors as Record<string, string[]> | undefined;
        const firstFieldMsg = fieldErrs
          ? Object.values(fieldErrs).flat().find(Boolean)
          : undefined;
        throw new Error(
          firstFieldMsg ||
            json.message ||
            (language === "ta"
              ? "கருத்தை பதிவு செய்ய முடியவில்லை. விவரங்களைச் சரிபார்க்கவும்."
              : "Could not submit feedback. Please check your entries.")
        );
      }

      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        setName("");
        setContact("");
        setTopic("General Feedback");
        setMessage("");
        setRating(5);
        onClose();
      }, 2000);
    } catch (err: any) {
      setErrorMsg(err?.message || "Submission failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      maxWidth="lg"
      title={language === "ta" ? "பொதுமக்கள் கருத்துப் படிவம்" : "Citizen Feedback"}
      description={
        language === "ta"
          ? "MAKKAL AI (SAISNOVA Technologies) தளத்தை மேம்படுத்த உங்கள் கருத்துக்களைப் பகிரவும் (அரசு குறைதீர் தளம் அல்ல)"
          : "Share feedback with the MAKKAL AI (SAISNOVA Technologies) team (not an official government grievance portal)"
      }
    >
      {submitted ? (
        <div className="py-10 text-center flex flex-col items-center">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
            <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
          </div>
          <h4 className="text-xl font-extrabold text-[#172B4D]">
            {language === "ta" ? "நன்றி! உங்கள் கருத்து பதிவு செய்யப்பட்டது." : "Thank you for your feedback!"}
          </h4>
          <p className="text-sm text-slate-600 mt-1.5 max-w-md">
            {language === "ta"
              ? "எங்கள் குழுவினர் இதனைப் பரிசீலித்து தகவல்களை மேலும் மேம்படுத்துவர்."
              : "Our team will review your submission to enhance our public guidance."}
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs">
          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700 font-semibold flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <span id="fb-rating-label" className="block text-sm font-bold text-[#172B4D] mb-2">
              {language === "ta" ? "உங்கள் மதிப்பீடு (Rating)" : "Overall Experience"}
            </span>
            <div role="radiogroup" aria-labelledby="fb-rating-label" className="flex items-center space-x-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  role="radio"
                  aria-checked={rating === star}
                  aria-label={`Rate ${star} out of 5 stars`}
                  onClick={() => setRating(star)}
                  className="p-2 rounded-xl border border-slate-200/80 bg-slate-50/70 hover:bg-amber-50 transition-all hover:scale-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0066CC]/15"
                >
                  <Star
                    className={`w-7 h-7 ${
                      star <= rating ? "fill-amber-400 text-amber-500" : "text-slate-300"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="fb-name" className="block text-sm font-bold text-[#172B4D] mb-1.5">
                {language === "ta" ? "உங்கள் பெயர் *" : "Your Name *"}
              </label>
              <Input
                id="fb-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={language === "ta" ? "பெயர் உள்ளிடவும்" : "Enter your name"}
                required
              />
            </div>
            <div>
              <label htmlFor="fb-contact" className="block text-sm font-bold text-[#172B4D] mb-1.5">
                {language === "ta" ? "மின்னஞ்சல் அல்லது தொலைபேசி *" : "Email or Phone *"}
              </label>
              <Input
                id="fb-contact"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder={language === "ta" ? "மின்னஞ்சல் அல்லது தொலைபேசி எண்" : "Enter email or phone"}
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="fb-topic" className="block text-sm font-bold text-[#172B4D] mb-1.5">
              {language === "ta" ? "கருத்து தெரிவிக்கும் தலைப்பு" : "Service / Topic"}
            </label>
            <select
              id="fb-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full min-h-[48px] sm:min-h-[52px] rounded-xl border border-slate-300 bg-white px-4 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
            >
              <option value="General Feedback">{language === "ta" ? "பொதுவான கருத்து" : "General Feedback"}</option>
              <option value="Income Certificate">{language === "ta" ? "வருமானச் சான்றிதழ்" : "Income Certificate"}</option>
              <option value="Community Certificate">{language === "ta" ? "சாதிச் சான்றிதழ்" : "Community Certificate"}</option>
              <option value="Aadhaar Guidance">{language === "ta" ? "ஆதார் சேவைகள்" : "Aadhaar Services"}</option>
              <option value="Women Welfare">{language === "ta" ? "கலைஞர் மகளிர் உரிமைத் திட்டம்" : "Women Welfare Schemes"}</option>
              <option value="AI Chat Accuracy">{language === "ta" ? "AI பதில்களின் தரம்" : "AI Assistant Accuracy"}</option>
            </select>
          </div>

          <div>
            <label htmlFor="fb-message" className="block text-sm font-bold text-[#172B4D] mb-1.5">
              {language === "ta" ? "உங்கள் கருத்து / பரிந்துரை *" : "Feedback & Suggestions *"}
            </label>
            <textarea
              id="fb-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={4}
              placeholder={
                language === "ta"
                  ? "எந்த தகவல் உங்களுக்கு பயனுள்ளதாக இருந்தது? உங்கள் கருத்துக்களைப் பகிரவும்."
                  : "How was your experience finding information?"
              }
              className="w-full min-h-[112px] rounded-xl border border-slate-300 p-4 text-base text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
              required
            />
          </div>

          <div className="pt-2 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3">
            <Button type="button" variant="outline" onClick={handleClose} disabled={isSubmitting}>
              {language === "ta" ? "ரத்து" : "Cancel"}
            </Button>
            <Button
              type="submit"
              variant="default"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? language === "ta"
                  ? "சமர்ப்பிக்கிறது..."
                  : "Submitting..."
                : language === "ta"
                ? "கருத்தை சமர்ப்பிக்கவும்"
                : "Submit Feedback"}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
};
