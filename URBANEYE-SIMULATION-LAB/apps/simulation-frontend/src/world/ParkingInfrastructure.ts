import type { AssetStatus } from "../assets/asset.types";

export type ParkingCategory =
  | "car"
  | "motorcycle"
  | "bicycle"
  | "scooter"
  | "delivery"
  | "pmr";

export interface ParkingZone {
  parking_id: string;
  name: string;
  type: ParkingCategory;
  position: [number, number, number];
  dimensions: [number, number, number];
  baseCapacity: number;
  capacity: number;
  occupied: number;
  available: number;
  illegalCount: number;
  status: AssetStatus;
  zone: string;
  recommendation?: string;
}

const BASE_PARKING_ZONES: Omit<
  ParkingZone,
  "capacity" | "available" | "status" | "illegalCount"
>[] = [
  // 4 Car Parking Zones
  {
    parking_id: "PARK-CAR-001",
    name: "Parking Central Nord-Ouest",
    type: "car",
    position: [-26, 0, -13],
    dimensions: [14, 0.16, 6],
    baseCapacity: 8,
    occupied: 5,
    zone: "Îlot Nord-Ouest Central",
  },
  {
    parking_id: "PARK-CAR-002",
    name: "Parking Pôle Tertiaire NE",
    type: "car",
    position: [56, 0, -13],
    dimensions: [14, 0.16, 6],
    baseCapacity: 8,
    occupied: 3,
    zone: "Îlot Nord-Est Central",
  },
  {
    parking_id: "PARK-CAR-003",
    name: "Parking Galerie Commerciale SE",
    type: "car",
    position: [35, 0, 13],
    dimensions: [16, 0.16, 6],
    baseCapacity: 10,
    occupied: 6,
    zone: "Îlot Sud-Est Central",
  },
  {
    parking_id: "PARK-CAR-004",
    name: "Parking Résidence Atlas SW",
    position: [-126, 0, 13],
    type: "car",
    dimensions: [16, 0.16, 6],
    baseCapacity: 10,
    occupied: 4,
    zone: "Quartier Atlas Ouest",
  },

  // 3 Motorcycle Parking Zones
  {
    parking_id: "PARK-MOTO-001",
    name: "Zone Moto Carrefour Central",
    type: "motorcycle",
    position: [-14, 0, 13],
    dimensions: [8, 0.16, 4.5],
    baseCapacity: 6,
    occupied: 4,
    zone: "Îlot Sud-Ouest Central",
  },
  {
    parking_id: "PARK-MOTO-002",
    name: "Zone Moto Boulevard Est",
    type: "motorcycle",
    position: [108, 0, -13],
    dimensions: [8, 0.16, 4.5],
    baseCapacity: 6,
    occupied: 2,
    zone: "Pôle Technologique Est",
  },
  {
    parking_id: "PARK-MOTO-003",
    name: "Zone Moto Campus Nord",
    type: "motorcycle",
    position: [-56, 0, -72],
    dimensions: [8, 0.16, 4.5],
    baseCapacity: 6,
    occupied: 2,
    zone: "Îlot Nord-Ouest Central",
  },

  // 3 Bicycle Stations
  {
    parking_id: "PARK-BIKE-001",
    name: "Station Vélo Université",
    type: "bicycle",
    position: [-16, 0, -40],
    dimensions: [7, 0.18, 4],
    baseCapacity: 10,
    occupied: 4,
    zone: "Îlot Nord-Ouest Central",
  },
  {
    parking_id: "PARK-BIKE-002",
    name: "Station Vélo Promenade Est",
    type: "bicycle",
    position: [15, 0, 56],
    dimensions: [7, 0.18, 4],
    baseCapacity: 10,
    occupied: 3,
    zone: "Promenade Centrale Est",
  },
  {
    parking_id: "PARK-BIKE-003",
    name: "Station Vélo Parc Nord",
    type: "bicycle",
    position: [15, 0, -98],
    dimensions: [7, 0.18, 4],
    baseCapacity: 10,
    occupied: 2,
    zone: "Grand Parc Nord",
  },

  // 3 E-Scooter Zones
  {
    parking_id: "PARK-SCOOT-001",
    name: "Hub Trottinettes Central",
    type: "scooter",
    position: [15, 0, -13],
    dimensions: [6, 0.16, 3.5],
    baseCapacity: 8,
    occupied: 3,
    zone: "Îlot Nord-Est Central",
  },
  {
    parking_id: "PARK-SCOOT-002",
    name: "Hub Trottinettes Parvis SW",
    type: "scooter",
    position: [-14, 0, 56],
    dimensions: [6, 0.16, 3.5],
    baseCapacity: 8,
    occupied: 2,
    zone: "Parvis Civique Sud-Ouest",
  },
  {
    parking_id: "PARK-SCOOT-003",
    name: "Hub Trottinettes Pôle Est",
    type: "scooter",
    position: [108, 0, 58],
    dimensions: [6, 0.16, 3.5],
    baseCapacity: 8,
    occupied: 2,
    zone: "Place Pôle Technologique",
  },

  // 2 Delivery Zones
  {
    parking_id: "PARK-DLV-001",
    name: "Aire Livraison Galerie",
    type: "delivery",
    position: [56, 0, 25],
    dimensions: [10, 0.16, 5],
    baseCapacity: 3,
    occupied: 1,
    zone: "Îlot Sud-Est Central",
  },
  {
    parking_id: "PARK-DLV-002",
    name: "Aire Livraison Campus",
    type: "delivery",
    position: [-110, 0, -13],
    dimensions: [10, 0.16, 5],
    baseCapacity: 3,
    occupied: 1,
    zone: "Quartier El Djorf Ouest",
  },

  // 1 Accessible PMR Zone
  {
    parking_id: "PARK-PMR-001",
    name: "Stationnement PMR Santé",
    type: "pmr",
    position: [16, 0, -56],
    dimensions: [9, 0.16, 5],
    baseCapacity: 4,
    occupied: 1,
    zone: "Centre de Santé H",
  },
];

export function createParkingZones(
  parkingCapacityLevel: number,
  additionalSpacesPerZone: number
): ParkingZone[] {
  const bonus = parkingCapacityLevel * additionalSpacesPerZone;
  return BASE_PARKING_ZONES.map((z) => {
    const capacity = z.baseCapacity + bonus;
    const occupied = Math.min(z.occupied, capacity);
    const available = Math.max(0, capacity - occupied);
    const ratio = occupied / capacity;
    const status: AssetStatus =
      ratio >= 0.95 ? "critical" : ratio >= 0.75 ? "warning" : "operational";
    return {
      ...z,
      capacity,
      occupied,
      available,
      illegalCount: 0,
      status,
    };
  });
}
