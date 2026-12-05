import { Html } from "@react-three/drei";
import { useMemo } from "react";
import { computeEnvironmentalAudit } from "../../madina/EnvironmentAuditEngine";
import { useUrbanStore } from "../../store/useUrbanStore";

const HOTSPOT_COLOR: Record<string, string> = {
  waste_accumulation: "#ea580c",
  air_quality: "#0ea5e9",
  noise_peak: "#eab308",
  green_deficit: "#16a34a",
};

export default function EnvironmentAuditLayer() {
  const showEnvAuditLayer = useUrbanStore((state) => state.showEnvAuditLayer);
  const problems = useUrbanStore((state) => state.problems);
  const sensors = useUrbanStore((state) => state.sensors);
  const assets = useUrbanStore((state) => state.assets);
  const goToGpsDirect = useUrbanStore((state) => state.goToGpsDirect);

  const audit = useMemo(
    () => computeEnvironmentalAudit(problems, sensors, assets),
    [problems, sensors, assets]
  );

  if (!showEnvAuditLayer) return null;

  return (
    <group name="EnvironmentAuditLayer">
      {audit.hotspots.map((hs) => {
        const color = HOTSPOT_COLOR[hs.kind] ?? "#ea580c";
        const radius = 5 + (hs.severityScore / 100) * 6;
        return (
          <group
            key={hs.id}
            position={[hs.position[0], 0.25, hs.position[2]]}
            onClick={(e) => {
              e.stopPropagation();
              goToGpsDirect(hs.lat, hs.lng, hs.title);
            }}
          >
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[radius * 0.72, radius, 32]} />
              <meshBasicMaterial
                color={color}
                transparent
                opacity={0.75}
              />
            </mesh>
            <mesh position={[0, 3.2, 0]}>
              <cylinderGeometry args={[0.35, 0.35, 6.4, 10]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={0.45}
                transparent
                opacity={0.8}
              />
            </mesh>
            <Html position={[0, 7.6, 0]} center distanceFactor={140}>
              <div className="env-pin-tag">
                <span>{hs.dataOrigin === "verified_field" ? "VÉRIFIÉ" : "SIMULÉ"}</span>
                <strong>{hs.severityScore}/100</strong>
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}
