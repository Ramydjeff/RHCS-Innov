import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import { useUrbanStore } from "../store/useUrbanStore";
import { CityCamera } from "./CityCamera";
import { CityEnvironment } from "./CityEnvironment";
import AiBinPlacementLayer from "./layers/AiBinPlacementLayer";
import BuildingLayer from "./layers/BuildingLayer";
import CompareStatesLayer from "./layers/CompareStatesLayer";
import EnvironmentAuditLayer from "./layers/EnvironmentAuditLayer";
import GreenSpaceLayer from "./layers/GreenSpaceLayer";
import InfrastructureLayer from "./layers/InfrastructureLayer";
import RoadLayer from "./layers/RoadLayer";
import SidewalkLayer from "./layers/SidewalkLayer";
import TerritorialBoundaryLayer from "./layers/TerritorialBoundaryLayer";
import UsthbCampusLayer from "./layers/UsthbCampusLayer";

interface CitySceneProps {
  onSelectId: (assetId: string | null) => void;
}

export default function CityScene({ onSelectId }: CitySceneProps) {
  const layers = useUrbanStore((state) => state.layers);
  const selectProblem = useUrbanStore((state) => state.selectProblem);

  const handleClearSelection = () => {
    onSelectId(null);
    selectProblem(null);
  };

  return (
    <Canvas
      dpr={[1, 1.5]}
      gl={{ localClippingEnabled: true, antialias: true, powerPreference: "low-power" }}
      camera={{ position: [225, 150, 225], fov: 45, near: 1, far: 5000 }}
      onPointerMissed={handleClearSelection}
    >
      <Suspense fallback={null}>
        <CityEnvironment />
        <CityCamera />

        {layers.boundaries && <TerritorialBoundaryLayer />}

        {layers.roads && <RoadLayer onSelectId={onSelectId} />}

        <SidewalkLayer
          showSidewalks={layers.roads}
          showPedestrianZones={layers.equipment}
          onBackgroundClick={handleClearSelection}
          onSelectId={onSelectId}
        />

        {layers.buildings && <BuildingLayer onSelectId={onSelectId} />}

        {(layers.buildings || layers.equipment) && <UsthbCampusLayer />}

        {layers.equipment && <GreenSpaceLayer onSelectId={onSelectId} />}

        <InfrastructureLayer onSelectId={onSelectId} />

        <AiBinPlacementLayer />

        <EnvironmentAuditLayer />

        {layers.problems && <CompareStatesLayer />}
      </Suspense>
    </Canvas>
  );
}
