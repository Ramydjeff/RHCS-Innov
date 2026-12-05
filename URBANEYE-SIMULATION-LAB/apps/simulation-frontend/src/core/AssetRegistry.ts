import type { AssetType, CityLayerKey } from "../assets/asset.types";
import type { Asset, AssetTelemetry } from "../entities/Asset";
import {
  BAB_EZZOUAR_PERIMETER,
  computeFootprintM2,
  localToLatLng,
  toPersistentUid,
} from "../geospatial/GeoReference";
import { buildings } from "../scene/data/buildings";
import {
  greenSpaces,
  infrastructureItems,
  pedestrianZones,
  trees,
} from "../scene/data/environment";
import { intersections, roads } from "../scene/data/roads";

const CATEGORY_LABELS: Record<AssetType, string> = {
  building: "Bâtiment & Emprise Cadastrale",
  road_segment: "Axe de Voirie",
  intersection: "Intersection / Carrefour",
  street_light: "Éclairage Public",
  waste_bin: "Point de Propreté / Collecte",
  green_space: "Espace Vert Public",
  tree: "Patrimoine Arboré",
  pedestrian_zone: "Espace Public Piéton",
  camera: "Équipement Technique Fixe",
};

function makeAdmin(zone: string) {
  return {
    commune: BAB_EZZOUAR_PERIMETER.commune.name,
    daira: BAB_EZZOUAR_PERIMETER.daira.name,
    wilaya: BAB_EZZOUAR_PERIMETER.wilaya.name,
    sector: zone,
  };
}

function defaultTelemetry(
  type: AssetType,
  status: Asset["status"],
  metadata?: Record<string, string | number>,
  id?: string
): AssetTelemetry {
  if (type === "street_light") {
    const energyPct =
      id === "LAMP-0018"
        ? 42
        : status === "critical"
          ? 0
          : status === "warning"
            ? 45
            : 96;
    return {
      metricLabel: "Alimentation",
      metricValue: `${energyPct}%`,
      energyPct,
    };
  }
  if (type === "waste_bin") {
    const fill = metadata?.fill_pct ?? (status === "critical" ? 96 : 40);
    return { metricLabel: "Remplissage", metricValue: `${fill}%` };
  }
  if (type === "building") {
    const floors = metadata?.floors;
    return {
      metricLabel: "Étages",
      metricValue: typeof floors === "number" ? `${floors} niveaux` : "Non renseigné",
    };
  }
  if (type === "camera") {
    return {
      metricLabel: "Champ / État",
      metricValue: `${metadata?.fov_deg ?? 90}° · Actif`,
    };
  }
  if (type === "road_segment" || type === "intersection") {
    return {
      metricLabel: "État chaussée",
      metricValue: status === "warning" ? "Dégradé" : "Nominal",
    };
  }
  return { metricLabel: "État", metricValue: "Nominal" };
}

export function createInitialAssets(): Asset[] {
  const buildingAssets: Asset[] = buildings.map((b) => {
    const floors = typeof b.metadata?.floors === "number" ? b.metadata.floors : null;
    return {
      asset_id: b.id,
      uid: toPersistentUid(b.id),
      asset_type: "building",
      name: b.name,
      categoryLabel: CATEGORY_LABELS.building,
      position: b.position,
      dimensions: b.dimensions,
      rotationY: b.rotationY,
      status: b.status,
      zone: b.zone,
      geo: localToLatLng(b.position[0], b.position[2]),
      administrative: makeAdmin(b.zone),
      footprint_m2: computeFootprintM2(b.dimensions),
      floors,
      data_source: floors !== null ? "Cadastre APC + Relevé terrain" : "Emprise cadastrale (étages à relever)",
      arch_style: b.style,
      data_origin: "real",
      model_slot: b.modelSlot,
      telemetry: defaultTelemetry("building", b.status, b.metadata, b.id),
      last_inspection: b.status === "operational" ? "28/11/2026" : "02/12/2026",
      metadata: b.metadata,
      history: [
        {
          id: `HIS-${b.id}-1`,
          date: b.status === "operational" ? "28/11/2026" : "02/12/2026",
          action: "Géoréférencement cadastral",
          detail:
            floors !== null
              ? `Emprise ${computeFootprintM2(b.dimensions)} m² · ${floors} étages vérifiés.`
              : `Emprise ${computeFootprintM2(b.dimensions)} m² enregistrée (étages non renseignés).`,
          actor: "Cadastre APC Bab Ezzouar",
        },
      ],
    };
  });

  const roadAssets: Asset[] = roads.map((r) => {
    const dx = r.end[0] - r.start[0];
    const dz = r.end[1] - r.start[1];
    const length = Math.round(Math.sqrt(dx * dx + dz * dz));
    const cx = (r.start[0] + r.end[0]) / 2;
    const cz = (r.start[1] + r.end[1]) / 2;
    const isHorizontal = Math.abs(dx) >= Math.abs(dz);
    const dims: [number, number, number] = isHorizontal
      ? [length, 0.08, r.width]
      : [r.width, 0.08, length];
    return {
      asset_id: r.id,
      uid: toPersistentUid(r.id),
      asset_type: "road_segment",
      name: r.name,
      categoryLabel: CATEGORY_LABELS.road_segment,
      position: [cx, 0, cz],
      dimensions: dims,
      status: r.status,
      zone: r.zone,
      geo: localToLatLng(cx, cz),
      administrative: makeAdmin(r.zone),
      footprint_m2: computeFootprintM2(dims),
      data_source: "Référentiel Voirie Wilaya 16",
      data_origin: "real",
      telemetry: defaultTelemetry("road_segment", r.status),
      last_inspection: "01/12/2026",
      metadata: {
        type: r.type,
        length_m: length,
        width_m: r.width,
        ...(r.note ? { note: r.note } : {}),
      },
      history: [
        {
          id: `HIS-${r.id}-1`,
          date: "01/12/2026",
          action: "Relevé géométrique voirie",
          detail: r.note ?? "Tracé et largeur conformes au référentiel.",
          actor: "Direction Voirie Bab Ezzouar",
        },
      ],
    };
  });

  const intersectionAssets: Asset[] = intersections.map((inter) => {
    const dims: [number, number, number] = [inter.width, 0.08, inter.depth];
    return {
      asset_id: inter.id,
      uid: toPersistentUid(inter.id),
      asset_type: "intersection",
      name: inter.name,
      categoryLabel: CATEGORY_LABELS.intersection,
      position: [inter.position[0], 0, inter.position[1]],
      dimensions: dims,
      status: "operational",
      zone: inter.zone,
      geo: localToLatLng(inter.position[0], inter.position[1]),
      administrative: makeAdmin(inter.zone),
      footprint_m2: computeFootprintM2(dims),
      data_source: "Topographie Voirie APC 1623",
      data_origin: "real",
      telemetry: defaultTelemetry("intersection", "operational"),
      last_inspection: "01/12/2026",
      metadata: {
        axe_1: inter.roads[0],
        axe_2: inter.roads[1],
      },
      history: [
        {
          id: `HIS-${inter.id}-1`,
          date: "01/12/2026",
          action: "Calage topographique nœud voirie",
          detail: `Jonction ${inter.roads[0]} × ${inter.roads[1]} géolocalisée.`,
          actor: "Topographie APC",
        },
      ],
    };
  });

  const infraAssets: Asset[] = infrastructureItems.map((item) => {
    const isCamera = item.type === "camera";
    return {
      asset_id: item.id,
      uid: toPersistentUid(item.id),
      asset_type: item.type,
      name: item.name,
      categoryLabel: CATEGORY_LABELS[item.type],
      position: item.position,
      dimensions: item.dimensions,
      rotationY: item.rotationY,
      status: item.status,
      zone: item.zone,
      geo: localToLatLng(item.position[0], item.position[2]),
      administrative: makeAdmin(item.zone),
      footprint_m2: Math.max(1, computeFootprintM2(item.dimensions)),
      data_source:
        item.type === "street_light"
          ? "Inventaire Éclairage ERMA"
          : item.type === "waste_bin"
            ? "Inventaire Propreté Netcom"
            : "Inventaire Équipements APC",
      data_origin: "real",
      model_slot: item.modelSlot,
      telemetry: defaultTelemetry(item.type, item.status, item.metadata, item.id),
      last_inspection: "02/12/2026",
      ...(isCamera
        ? {
            observed_radius_m: 45,
            observed_zone_desc: `Rayon 45 m autour de ${item.zone}`,
          }
        : {}),
      metadata: item.metadata,
      history: [
        {
          id: `HIS-${item.id}-1`,
          date: "02/12/2026",
          action: "Contrôle terrain périodique",
          detail:
            item.status === "operational"
              ? "Équipement fonctionnel et géolocalisé."
              : String(item.metadata?.fault ?? item.metadata?.alert ?? "Anomalie relevée sur site."),
          actor: "Service Technique Communal",
        },
      ],
    };
  });

  const greenAssets: Asset[] = greenSpaces.map((g) => ({
    asset_id: g.id,
    uid: toPersistentUid(g.id),
    asset_type: "green_space",
    name: g.name,
    categoryLabel: CATEGORY_LABELS.green_space,
    position: g.position,
    dimensions: g.dimensions,
    status: g.status,
    zone: g.zone,
    geo: localToLatLng(g.position[0], g.position[2]),
    administrative: makeAdmin(g.zone),
    footprint_m2: g.area_m2,
    data_source: "Cadastre Espaces Verts Wilaya 16",
    data_origin: "real",
    telemetry: defaultTelemetry("green_space", g.status),
    last_inspection: "30/11/2026",
    metadata: { area_m2: g.area_m2 },
    history: [
      {
        id: `HIS-${g.id}-1`,
        date: "30/11/2026",
        action: "Relevé parcellaire espace vert",
        detail: `Surface ${g.area_m2} m² enregistrée.`,
        actor: "Service Environnement",
      },
    ],
  }));

  const treeAssets: Asset[] = trees.map((t) => ({
    asset_id: t.id,
    uid: toPersistentUid(t.id),
    asset_type: "tree",
    name: t.name,
    categoryLabel: CATEGORY_LABELS.tree,
    position: t.position,
    dimensions: t.dimensions,
    status: "operational",
    zone: t.zone,
    geo: localToLatLng(t.position[0], t.position[2]),
    administrative: makeAdmin(t.zone),
    footprint_m2: Math.max(1, computeFootprintM2(t.dimensions)),
    data_source: "Patrimoine Arboré APC",
    data_origin: "real",
    model_slot: "environment/tree_01.glb",
    telemetry: defaultTelemetry("tree", "operational"),
    last_inspection: "29/11/2026",
    history: [
      {
        id: `HIS-${t.id}-1`,
        date: "29/11/2026",
        action: "Recensement arboré",
        detail: "Positionnement GPS validé.",
        actor: "Service Environnement",
      },
    ],
  }));

  const plazaAssets: Asset[] = pedestrianZones.map((p) => ({
    asset_id: p.id,
    uid: toPersistentUid(p.id),
    asset_type: "pedestrian_zone",
    name: p.name,
    categoryLabel: CATEGORY_LABELS.pedestrian_zone,
    position: p.position,
    dimensions: p.dimensions,
    status: p.status,
    zone: p.zone,
    geo: localToLatLng(p.position[0], p.position[2]),
    administrative: makeAdmin(p.zone),
    footprint_m2: p.area_m2,
    data_source: "Cadastre Espaces Publics APC",
    data_origin: "real",
    telemetry: defaultTelemetry("pedestrian_zone", p.status),
    last_inspection: "01/12/2026",
    metadata: { surface_m2: p.area_m2 },
    history: [
      {
        id: `HIS-${p.id}-1`,
        date: "01/12/2026",
        action: "Inspection espace public",
        detail: `Parvis ${p.area_m2} m² géoréférencé.`,
        actor: "Voirie Municipale",
      },
    ],
  }));

  return [
    ...buildingAssets,
    ...roadAssets,
    ...intersectionAssets,
    ...infraAssets,
    ...greenAssets,
    ...treeAssets,
    ...plazaAssets,
  ];
}

export function assetTypeToLayer(type: Asset["asset_type"]): CityLayerKey {
  switch (type) {
    case "building":
      return "buildings";
    case "road_segment":
    case "intersection":
      return "roads";
    case "street_light":
      return "street_lights";
    case "waste_bin":
      return "waste_bins";
    case "green_space":
    case "tree":
    case "pedestrian_zone":
    case "camera":
      return "equipment";
  }
}
