import { useState, useEffect } from "react";
import { BsPersonCircle, BsChatQuote } from "react-icons/bs";
import { FaRegClock } from "react-icons/fa"; // larger, cleaner clock icon

interface WelcomeBannerProps {
  caregiverName?: string;
  statusMessage?: string;
}

export default function WelcomeBanner({ caregiverName, statusMessage }: WelcomeBannerProps) {
  const [currentDateTime, setCurrentDateTime] = useState(new Date());
  const [quote, setQuote] = useState<{ text: string; author: string } | null>(null);
  const [showMessage, setShowMessage] = useState(true);

  // Live clock
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch motivational quote
  useEffect(() => {
    const fetchQuote = async () => {
      try {
        const response = await fetch("https://zenquotes.io/api/random");
        const data = await response.json();
        setQuote({ text: data[0].q, author: data[0].a });
      } catch {
        const hour = currentDateTime.getHours();
        if (hour < 12) {
          setQuote({
            text: "With the new day comes new strength and new thoughts.",
            author: "Eleanor Roosevelt",
          });
        } else if (hour < 18) {
          setQuote({
            text: "The afternoon is the perfect time to pause, reflect, and recharge your spirit.",
            author: "Emily Clarke",
          });
        } else {
          setQuote({
            text: "Every sunset brings the promise of a new dawn.",
            author: "Ralph Waldo Emerson",
          });
        }
      }
    };
    fetchQuote();
  }, [currentDateTime]);

  const getGreeting = () => {
    const hour = currentDateTime.getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  // Force English locale
  const formattedDate = currentDateTime.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const formattedTime = currentDateTime.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  return (
    <div className="mb-4 animate__animated animate__fadeIn">
      {/* Greeting and Clock */}
      <div className="d-flex align-items-center justify-content-between mb-2">
        <div className="d-flex align-items-center">
          <BsPersonCircle size={32} className="icon-primary me-2" />
          <h2 className="mb-0 caregiver-heading fw-semibold">
            {getGreeting()}, {caregiverName ?? "Caregiver"}
          </h2>
        </div>
        <div className="d-flex align-items-center caregiver-heading">
          <FaRegClock size={28} className="me-2" />
          <span className="text-end">
            {formattedDate} — {formattedTime}
          </span>
        </div>
      </div>

      {/* Status Message */}
      {statusMessage && showMessage && (
        <div
          className="alert alert-caregiver d-flex justify-content-between align-items-center shadow-sm rounded"
          role="alert"
        >
          <span className="text-main">{statusMessage}</span>
          <button
            type="button"
            className="btn-close"
            aria-label="Close"
            onClick={() => setShowMessage(false)}
          ></button>
        </div>
      )}

      {/* Motivational Quote */}
      {quote && (
        <div className="alert alert-quote d-flex align-items-start shadow-sm rounded">
          <BsChatQuote className="me-2 mt-1 icon-primary" size={20} />
          <div>
            <em>{quote.text}</em>
            {/* Author name now uses caregiver-heading color */}
            <div className="caregiver-heading small mt-1">— {quote.author}</div>
          </div>
        </div>
      )}
    </div>
  );
}
