import { Compass, Eye, Footprints, GraduationCap, Layers, ScanLine } from "lucide-react";
import { UI_STRINGS } from "../madina/i18n";
import {
  useUrbanStore,
  type CameraPreset,
  type RenderMode,
} from "../store/useUrbanStore";

const PRESETS: { id: CameraPreset; icon: typeof Compass }[] = [
  { id: "perspective", icon: Compass },
  { id: "aerial", icon: Eye },
  { id: "street", icon: Footprints },
  { id: "usthb", icon: GraduationCap },
];

const RENDER_MODES: RenderMode[] = ["solid", "blueprint"];

export function CameraControlsBar() {
  const uiLang = useUrbanStore((state) => state.uiLang);
  const cameraPreset = useUrbanStore((state) => state.cameraPreset);
  const setCameraPreset = useUrbanStore((state) => state.setCameraPreset);
  const renderMode = useUrbanStore((state) => state.renderMode);
  const setRenderMode = useUrbanStore((state) => state.setRenderMode);
  const showTelemetryTags = useUrbanStore((state) => state.showTelemetryTags);
  const toggleTelemetryTags = useUrbanStore(
    (state) => state.toggleTelemetryTags
  );

  const strings = UI_STRINGS[uiLang];
  const presetLabel = (id: CameraPreset) =>
    id === "perspective"
      ? strings.presetPerspective
      : id === "aerial"
        ? strings.presetAerial
        : id === "usthb"
          ? strings.presetUsthb
          : strings.presetStreet;

  return (
    <div className="viewport-dock" aria-label="Contrôles de la scène 3D">
      <div className="dock-group">
        <span className="dock-label">{strings.viewLabel}</span>
        <div className="dock-tabs">
          {PRESETS.map(({ id, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`dock-tab ${cameraPreset === id ? "active" : ""}`}
              onClick={() => setCameraPreset(id)}
            >
              <Icon size={13} />
              <span>{presetLabel(id)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="dock-divider" />

      <div className="dock-group">
        <span className="dock-label">{strings.renderLabel}</span>
        <div className="dock-tabs">
          {RENDER_MODES.map((id) => (
            <button
              key={id}
              type="button"
              className={`dock-tab ${renderMode === id ? "active" : ""}`}
              onClick={() => setRenderMode(id)}
            >
              <Layers size={13} />
              <span>
                {id === "solid" ? strings.renderSolid : strings.renderBlueprint}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="dock-divider" />

      <button
        type="button"
        className={`dock-pill-toggle ${showTelemetryTags ? "active" : ""}`}
        onClick={toggleTelemetryTags}
      >
        <ScanLine size={13} />
        <span>{strings.overlaysCv}</span>
        <span className="pill-state">{showTelemetryTags ? "ON" : "OFF"}</span>
      </button>
    </div>
  );
}
