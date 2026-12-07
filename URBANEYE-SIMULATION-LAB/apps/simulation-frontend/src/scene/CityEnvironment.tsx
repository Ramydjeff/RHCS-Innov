export function CityEnvironment() {
  return (
    <>
      <color attach="background" args={["#181b21"]} />
      <fog attach="fog" args={["#181b21", 1550, 4600]} />

      <ambientLight intensity={0.65} color="#ecf4f7" />
      <hemisphereLight args={["#ecf4f7", "#232832", 0.58]} />

      <directionalLight
        position={[190, 240, 170]}
        intensity={1.45}
        color="#ecf4f7"
      />

      <directionalLight
        position={[-200, 85, -150]}
        intensity={0.48}
        color="#910029"
      />
    </>
  );
}
