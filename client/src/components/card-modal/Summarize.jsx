import { useState } from "react";
import api from "../../services/api";
import "./Summarize.css";

export default function Summarize({ cardId }) {
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [summary, setSummary] = useState("");
  const [message, setMessage] = useState("");

  const handleSummarize = async () => {
    setStatus("loading");
    try {
      const { data } = await api.post("/cards/" + cardId + "/summarize");
      setSummary(data.summary);
      setStatus("success");
    } catch (err) {
      setMessage(err.response?.data?.message || "Couldn't generate a summary.");
      setStatus("error");
    }
  };

  return (
    <div className="summarize-section">
      {status === "idle" && (
        <button onClick={handleSummarize} disabled={!cardId}>✨ Summarize comments</button>
      )}

      {status === "loading" && <p className="summary-loading">Summarizing...</p>}

      {status === "success" && (
        <div className="summary-panel">
          <h4>AI summary</h4>
          <p>{summary}</p>
          <button onClick={handleSummarize}>Regenerate</button>
        </div>
      )}

      {status === "error" && (
        <div className="summary-error">
          <p>{message}</p>
          <button onClick={handleSummarize}>Try again</button>
        </div>
      )}
    </div>
  );
}