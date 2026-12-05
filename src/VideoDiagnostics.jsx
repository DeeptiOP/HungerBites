import { useState } from "react";
import { inspectAllVideoAssets } from "./videoDiagnostics.js";
import { videoScenes } from "./videoAssets.js";

function describe(report) {
  if (report.error) return report.error;
  const duration = report.duration === null ? "unknown" : `${report.duration.toFixed(2)}s`;
  const seek = report.seekSuccess
    ? "seekable"
    : `not seekable${report.seekError ? ` (${report.seekError})` : ""}`;
  return `${report.httpStatus} · ${report.mimeType} · ${report.width}×${report.height} · ${duration} · decoded ${report.decoded ? "yes" : "no"} · texture ${report.videoTextureInitialized ? "yes" : "no"} · ${seek}`;
}

export default function VideoDiagnostics() {
  const [open, setOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [reports, setReports] = useState([]);
  const [error, setError] = useState("");

  const runDiagnostics = async () => {
    setRunning(true);
    setError("");
    setReports([]);
    try {
      const results = await inspectAllVideoAssets(videoScenes);
      setReports(results);
      console.group("HungerBites video diagnostics");
      results.forEach((result) => console.info(result.filename, result));
      console.groupEnd();
    } catch (diagnosticError) {
      setError(diagnosticError.message);
      console.error("HungerBites video diagnostics failed.", diagnosticError);
    } finally {
      setRunning(false);
    }
  };

  return (
    <aside className="video-diagnostics" aria-label="Development video diagnostics">
      <button
        className="video-diagnostics-toggle"
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        Video diagnostics
      </button>
      {open && (
        <div className="video-diagnostics-panel">
          <div className="video-diagnostics-heading">
            <strong>Local MP4 checks</strong>
            <button type="button" onClick={runDiagnostics} disabled={running}>
              {running ? "Checking…" : "Run checks"}
            </button>
          </div>
          <p>
            Each expected asset is checked sequentially. Frame seeking is
            tested only after you start this check.
          </p>
          {error && <p className="video-diagnostics-error">{error}</p>}
          <ol>
            {videoScenes.map((scene, index) => {
              const report = reports[index];
              return (
                <li key={scene.id}>
                  <strong>{scene.filename}</strong>
                  <span>{report ? describe(report) : "Not checked"}</span>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </aside>
  );
}
