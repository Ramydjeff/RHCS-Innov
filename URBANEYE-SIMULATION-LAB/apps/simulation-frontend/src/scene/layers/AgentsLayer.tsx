import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { DetectionBoundingBox } from "../../assets/DetectionBoundingBox";
import { useUrbanStore } from "../../store/useUrbanStore";

const COLOR_ALICE = new THREE.Color("#ECF4F7");
const COLOR_CHARCOAL = new THREE.Color("#393f4b");
const COLOR_BURGUNDY = new THREE.Color("#910029");
const COLOR_MOTO = new THREE.Color("#f59e0b");
const COLOR_BIKE = new THREE.Color("#10b981");
const COLOR_SCOOTER = new THREE.Color("#38bdf8");
const COLOR_DELIVERY = new THREE.Color("#cbd5e1");

export default function AgentsLayer() {
  const agents = useUrbanStore((state) => state.agents);
  const selectedAgentId = useUrbanStore((state) => state.selectedAgentId);
  const showTelemetryTags = useUrbanStore((state) => state.showTelemetryTags);
  const selectAgent = useUrbanStore((state) => state.selectAgent);

  const cars = useMemo(() => agents.filter((a) => a.type === "car"), [agents]);
  const micros = useMemo(
    () =>
      agents.filter(
        (a) =>
          a.type === "motorcycle" ||
          a.type === "bicycle" ||
          a.type === "scooter"
      ),
    [agents]
  );
  const heavies = useMemo(
    () =>
      agents.filter(
        (a) =>
          a.type === "bus" || a.type === "delivery" || a.type === "emergency"
      ),
    [agents]
  );
  const pedestrians = useMemo(
    () => agents.filter((a) => a.type === "pedestrian"),
    [agents]
  );

  const carBodyRef = useRef<THREE.InstancedMesh>(null);
  const carCabinRef = useRef<THREE.InstancedMesh>(null);
  const microRef = useRef<THREE.InstancedMesh>(null);
  const heavyRef = useRef<THREE.InstancedMesh>(null);
  const pedRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();

    if (carBodyRef.current && carCabinRef.current) {
      cars.forEach((a, i) => {
        const isInc = a.state === "INCIDENT" || a.illegalParkFlag;
        const isSel = selectedAgentId === a.id;
        dummy.position.set(a.position[0], a.position[1] + 0.65, a.position[2]);
        dummy.rotation.set(0, a.headingRad, 0);
        dummy.scale.set(1.9, 0.85, 4.2);
        dummy.updateMatrix();
        carBodyRef.current!.setMatrixAt(i, dummy.matrix);
        carBodyRef.current!.setColorAt(
          i,
          isInc || isSel ? COLOR_BURGUNDY : COLOR_ALICE
        );

        dummy.position.set(a.position[0], a.position[1] + 1.25, a.position[2]);
        dummy.scale.set(1.55, 0.65, 2.1);
        dummy.updateMatrix();
        carCabinRef.current!.setMatrixAt(i, dummy.matrix);
        carCabinRef.current!.setColorAt(i, COLOR_CHARCOAL);
      });
      carBodyRef.current.instanceMatrix.needsUpdate = true;
      if (carBodyRef.current.instanceColor)
        carBodyRef.current.instanceColor.needsUpdate = true;
      carCabinRef.current.instanceMatrix.needsUpdate = true;
      if (carCabinRef.current.instanceColor)
        carCabinRef.current.instanceColor.needsUpdate = true;
    }

    if (microRef.current) {
      micros.forEach((a, i) => {
        const isInc = a.state === "INCIDENT" || a.illegalParkFlag;
        const isSel = selectedAgentId === a.id;
        dummy.position.set(a.position[0], a.position[1] + 0.55, a.position[2]);
        dummy.rotation.set(0, a.headingRad, 0);
        if (a.type === "motorcycle") dummy.scale.set(0.85, 1.1, 2.1);
        else if (a.type === "bicycle") dummy.scale.set(0.65, 1.0, 1.8);
        else dummy.scale.set(0.55, 0.95, 1.25);
        dummy.updateMatrix();
        microRef.current!.setMatrixAt(i, dummy.matrix);

        const col =
          isInc || isSel
            ? COLOR_BURGUNDY
            : a.type === "motorcycle"
              ? COLOR_MOTO
              : a.type === "bicycle"
                ? COLOR_BIKE
                : COLOR_SCOOTER;
        microRef.current!.setColorAt(i, col);
      });
      microRef.current.instanceMatrix.needsUpdate = true;
      if (microRef.current.instanceColor)
        microRef.current.instanceColor.needsUpdate = true;
    }

    if (heavyRef.current) {
      heavies.forEach((a, i) => {
        const isSel = selectedAgentId === a.id;
        dummy.rotation.set(0, a.headingRad, 0);
        if (a.type === "bus") {
          dummy.position.set(a.position[0], a.position[1] + 1.45, a.position[2]);
          dummy.scale.set(2.5, 2.6, 8.8);
        } else if (a.type === "emergency") {
          dummy.position.set(a.position[0], a.position[1] + 1.15, a.position[2]);
          dummy.scale.set(2.1, 2.0, 5.2);
        } else {
          dummy.position.set(a.position[0], a.position[1] + 1.15, a.position[2]);
          dummy.scale.set(2.1, 2.0, 5.2);
        }
        dummy.updateMatrix();
        heavyRef.current!.setMatrixAt(i, dummy.matrix);
        const col =
          isSel || a.type === "bus" || a.type === "emergency"
            ? COLOR_BURGUNDY
            : COLOR_DELIVERY;
        heavyRef.current!.setColorAt(i, col);
      });
      heavyRef.current.instanceMatrix.needsUpdate = true;
      if (heavyRef.current.instanceColor)
        heavyRef.current.instanceColor.needsUpdate = true;
    }

    if (pedRef.current) {
      pedestrians.forEach((a, i) => {
        const isSel = selectedAgentId === a.id;
        dummy.position.set(a.position[0], a.position[1] + 0.85, a.position[2]);
        dummy.rotation.set(0, a.headingRad, 0);
        dummy.scale.set(0.55, 1.5, 0.55);
        dummy.updateMatrix();
        pedRef.current!.setMatrixAt(i, dummy.matrix);
        pedRef.current!.setColorAt(i, isSel ? COLOR_BURGUNDY : COLOR_ALICE);
      });
      pedRef.current.instanceMatrix.needsUpdate = true;
      if (pedRef.current.instanceColor)
        pedRef.current.instanceColor.needsUpdate = true;
    }
  }, [cars, micros, heavies, pedestrians, selectedAgentId]);

  const highlightedAgents = useMemo(() => {
    const selected = selectedAgentId
      ? agents.filter((a) => a.id === selectedAgentId)
      : [];
    const incidents = showTelemetryTags
      ? agents
          .filter(
            (a) =>
              a.id !== selectedAgentId &&
              (a.state === "INCIDENT" || a.illegalParkFlag)
          )
          .slice(0, 3)
      : [];
    return [...selected, ...incidents];
  }, [agents, selectedAgentId, showTelemetryTags]);

  return (
    <group>
      {/* 60 Cars (body + cabin = 2 draw calls) */}
      {cars.length > 0 && (
        <>
          <instancedMesh
            ref={carBodyRef}
            args={[undefined, undefined, cars.length]}
            onClick={(e) => {
              e.stopPropagation();
              if (e.instanceId !== undefined && cars[e.instanceId]) {
                selectAgent(cars[e.instanceId].id);
              }
            }}
          >
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial roughness={0.45} />
          </instancedMesh>
          <instancedMesh
            ref={carCabinRef}
            args={[undefined, undefined, cars.length]}
          >
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial roughness={0.35} />
          </instancedMesh>
        </>
      )}

      {/* 35 Motorcycles, Bicycles & Scooters (1 draw call) */}
      {micros.length > 0 && (
        <instancedMesh
          ref={microRef}
          args={[undefined, undefined, micros.length]}
          onClick={(e) => {
            e.stopPropagation();
            if (e.instanceId !== undefined && micros[e.instanceId]) {
              selectAgent(micros[e.instanceId].id);
            }
          }}
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial roughness={0.45} />
        </instancedMesh>
      )}

      {/* Buses, Delivery & Emergency (1 draw call) */}
      {heavies.length > 0 && (
        <instancedMesh
          ref={heavyRef}
          args={[undefined, undefined, heavies.length]}
          onClick={(e) => {
            e.stopPropagation();
            if (e.instanceId !== undefined && heavies[e.instanceId]) {
              selectAgent(heavies[e.instanceId].id);
            }
          }}
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial roughness={0.45} />
        </instancedMesh>
      )}

      {/* 80 Pedestrians (1 draw call) */}
      {pedestrians.length > 0 && (
        <instancedMesh
          ref={pedRef}
          args={[undefined, undefined, pedestrians.length]}
          onClick={(e) => {
            e.stopPropagation();
            if (e.instanceId !== undefined && pedestrians[e.instanceId]) {
              selectAgent(pedestrians[e.instanceId].id);
            }
          }}
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial roughness={0.65} />
        </instancedMesh>
      )}

      {/* Bounding box only for selected agent + up to 3 incident highlights */}
      {highlightedAgents.map((agent) => (
        <group
          key={agent.id}
          position={agent.position}
          rotation={[0, agent.headingRad, 0]}
        >
          <DetectionBoundingBox
            width={agent.type === "bus" ? 3 : 2.2}
            height={agent.type === "bus" ? 3 : 1.8}
            depth={agent.type === "bus" ? 9 : 4.2}
            color="#910029"
            label={`${agent.id} · ${agent.state}`}
            isSelected={selectedAgentId === agent.id}
          />
        </group>
      ))}
    </group>
  );
}
