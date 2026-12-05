import { Camera, Eye, Radio, ShieldCheck } from "lucide-react";
import { UI_STRINGS } from "../madina/i18n";
import { useUrbanStore } from "../store/useUrbanStore";

export function DetectionsSensorsPanel() {
  const uiLang = useUrbanStore((state) => state.uiLang);
  const detections = useUrbanStore((state) => state.detections);
  const sensors = useUrbanStore((state) => state.sensors);
  const selectedDetectionId = useUrbanStore((state) => state.selectedDetectionId);
  const showDetectionsLayer = useUrbanStore((state) => state.showDetectionsLayer);
  const showSensorsLayer = useUrbanStore((state) => state.showSensorsLayer);
  const selectDetection = useUrbanStore((state) => state.selectDetection);
  const setFocusedProblemId = useUrbanStore(
    (state) => state.setFocusedProblemId
  );
  const toggleDetectionsLayer = useUrbanStore(
    (state) => state.toggleDetectionsLayer
  );
  const toggleSensorsLayer = useUrbanStore((state) => state.toggleSensorsLayer);
  const setDemoCameraTarget = useUrbanStore(
    (state) => state.setDemoCameraTarget
  );

  const strings = UI_STRINGS[uiLang];

  return (
    <div className="tab-pane">
      {/* Layer Toggles */}
      <div className="whatif-row">
        <button
          type="button"
          className={`btn-charcoal-sm ${showDetectionsLayer ? "active-outline" : ""}`}
          onClick={toggleDetectionsLayer}
        >
          <Eye size={12} />
          <span>
            {strings.cvToggle} : {showDetectionsLayer ? "ON" : "OFF"}
          </span>
        </button>
        <button
          type="button"
          className={`btn-charcoal-sm ${showSensorsLayer ? "active-outline" : ""}`}
          onClick={toggleSensorsLayer}
        >
          <Radio size={12} />
          <span>
            {strings.sensorsToggle} : {showSensorsLayer ? "ON" : "OFF"}
          </span>
        </button>
      </div>

      {/* CV Detections List */}
      <div className="intel-card">
        <div className="intel-head">
          <Camera size={12} />
          <span>{strings.detectionsHeader}</span>
        </div>
        <div className="micro-note">
          <ShieldCheck
            size={11}
            style={{ verticalAlign: -2, marginInlineEnd: 4 }}
          />
          {strings.privacyNote}
        </div>
        <div className="plan-list">
          {detections.map((det) => (
            <button
              key={det.id}
              type="button"
              className={`plan-row ${selectedDetectionId === det.id ? "selected" : ""}`}
              onClick={() => {
                selectDetection(det.id);
                setFocusedProblemId(det.problemId ?? null);
                setDemoCameraTarget({
                  position: [det.x + 26, 20, det.z + 26],
                  target: [det.x, 1, det.z],
                });
              }}
            >
              <span className="rec-badge">
                {Math.round(det.confidence * 100)}%
              </span>
              <div className="plan-main">
                <strong>
                  {det.id} · {det.type}
                </strong>
                <span>{det.caption}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Simulated IoT Sensors List */}
      <div className="intel-card">
        <div className="intel-head">
          <Radio size={12} />
          <span>{strings.sensorsHeader}</span>
          <span className="est-pill">{strings.simulatedBadge}</span>
        </div>
        <div className="plan-list">
          {sensors.map((s) => (
            <div key={s.id} className="sensor-row">
              <div>
                <strong>{s.name}</strong>
                <span>{s.valueLabel}</span>
              </div>
              <span className={`status-pill status-${s.status}`}>{s.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
