# Madina Twin (`visionUrban`) — Jumeau Numérique de Bab Ezzouar

> **IDEATHON OMC 2026 · Thème : Smart City — Building the City of Tomorrow**
> Prototype offline-first développé avec React, TypeScript, Three.js (`@react-three/fiber`) et Zustand, prêt pour une démonstration fluide en 3 minutes à 60 FPS.

---

## Démarrage rapide (Offline)

Toutes les données, rendus 3D et miniatures CV fonctionnent **100 % hors ligne** sans appel API externe.

```bash
cd URBANEYE-SIMULATION-LAB/apps/simulation-frontend
npm install
npm run dev -- --port 5173
```

Ouvrez ensuite `http://localhost:5173/` dans votre navigateur.

---

## Tests, Lint & Build de production

```bash
cd URBANEYE-SIMULATION-LAB/apps/simulation-frontend
npm test       # Suite Vitest (moteur mobilité + moteurs Madina Twin)
npm run lint   # Oxlint
npm run build  # Vérification TypeScript strict (tsc -b) + bundle Vite
```

---

## Architecture clé (`apps/simulation-frontend/src/`)

- `src/data/` : Jeux de données locaux JSON faciles à remplacer par vos captures réelles :
  - `problems.json` — Problèmes urbains géolocalisés à Bab Ezzouar (`PROB-001`..`PROB-008`)
  - `detections.json` — Sorties Computer Vision anonymisées (`DET-001`..`DET-006`)
  - `businesses.json` — Données de démonstration B2B Business City (`mock`)
  - `sensors.json` — Capteurs IoT & caméras (`simulated`)
- `src/madina/` : Moteurs purs & déterministes :
  - `EstimationEngine.ts` — Population par volume 3D (`empreinte × étages`) + incertitudes
  - `OptimizationEngine.ts` — Classement priorité impact/coût + vecteurs de relocalisation des bacs
  - `ImpactScoreEngine.ts` — Calcul Réalité vs Optimisé (voir [`docs/impact_score.md`](docs/impact_score.md))
  - `i18n.ts` — Switcher trilingue `FR | AR | EN` (avec bascule automatique RTL en arabe)
- `src/scene/layers/` :
  - `CompareStatesLayer.tsx` — Comparaison écran partagé **Réalité vs Optimisé** via plans de découpe WebGL sous une caméra unique
  - `DetectionsSensorsLayer.tsx` — Marqueurs CV cliquables et cônes FOV des capteurs simulés
- `src/ui/` :
  - `CompareOverlay.tsx` — Slider interactif + visite guidée offline en 9 étapes
  - `MadinaTwinPanel.tsx`, `DetectionsSensorsPanel.tsx`, `BusinessCityPanel.tsx`, `CitizenAppPanel.tsx`, `AssetInspector.tsx`

---

## Remplacer `/src/data/*.json` avec vos propres données terrain

1. Exécutez votre pipeline de détection local (ex. YOLO / OpenCV avec floutage automatique des visages et plaques selon la **Loi 18-07**).
2. Exportez vos détections au format de `src/data/detections.json` (`id`, `type`, `problemId`, `x`, `z`, `confidence`, `severity`, `photoId`, `anonymized: true`, `modelTag`, `caption`).
3. Liez chaque `problemId` dans `src/data/problems.json` avec sa position `[x, y, z]`, sa sévérité, son poids d'accessibilité et son coût estimé en DZD.
4. Rechargez le serveur Vite (`npm run dev`) : la scène 3D, le classement d'optimisation et l'Impact Score se mettent à jour automatiquement.

---

## Lancer la démo guidée 3 minutes

1. Cliquez sur le bouton **`Démo 3 min`** dans la barre supérieure.
2. Utilisez **`Suivant`** / **`Précédent`** (ou les points de progression) pour parcourir les 9 étapes : Réalité à Bab Ezzouar → Détections CV → Estimation IA → Optimiseur → Slider Réalité/Optimisé → Impact Score → What-if Mobilité → Business City B2B → Capteurs simulés.
3. Consultez le script complet et la structure des 14 slides dans [`docs/pitch_deck_and_demo_script.md`](docs/pitch_deck_and_demo_script.md).
