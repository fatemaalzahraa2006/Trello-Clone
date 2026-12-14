import { useState } from "react";
import "./Summarize.css";

export default function Summarize({ cardId }) {
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [summary, setSummary] = useState("");

  const handleSummarize = async () => {
    setStatus("loading");
    try {
      const token = localStorage.getItem("token"); // match how your app stores it
      const res = await fetch(`http://localhost:5000/cards/${cardId}/summarize`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      const data = await res.json();
      setSummary(data.summary);
      setStatus("success");
    } catch (err) {
      console.error(err);
      setStatus("error");
    }
  };

  return (
    <div className="summarize-section">
      {status === "idle" && (
        <button onClick={handleSummarize}>✨ Summarize comments</button>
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
          <p>Couldn't generate a summary.</p>
          <button onClick={handleSummarize}>Try again</button>
        </div>
      )}
    </div>
  );
}