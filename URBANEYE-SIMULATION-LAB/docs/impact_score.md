# Madina Twin — Formules Impact Score, Estimation & Incertitudes

> **Clause de transparence scientifique (Protocole Prototypage)**
> Tous les indicateurs ci-dessous sont marqués `estimated` (calculés par modèle géométrique/trafic) ou `simulated` (issus de capteurs simulés `seed=42` / données Business City `mock`). Ils servent à comparer des scénarios **Réalité vs Optimisé** avant dépense publique et devront être calibrés par des relevés terrain de l'APC de Bab Ezzouar avant utilisation contractuelle.

---

## 1. Moteur d'Estimation IA (`EstimationEngine.ts`)

Pour corriger la sous-estimation classique des vues satellites 2D sur les immeubles multi-étages (tours de Bab Ezzouar), l'estimation utilise le volume 3D (`empreinte × hauteur estimée`) :

1. **Surface de plancher brute estimée (`totalFloorAreaM2`)** :
   Pour chaque actif de type `building` de dimensions `[w, h, d]` :
   $$\text{étages\_est} = \max\left(1,\ \text{round}\left(\frac{h}{3.4}\right)\right)$$
   $$\text{totalFloorAreaM2} = \sum (w \cdot d \cdot \text{étages\_est})$$

2. **Population du quartier (`estimated`)** :
   Hypothèse d'occupation brute : $28\ \text{m}^2/\text{occupant}$ (intervalle d'incertitude $[22,\ 36]\ \text{m}^2/\text{occupant}$) :
   $$\text{pop}_{\text{mid}} = \frac{\text{totalFloorAreaM2}}{28}, \quad \text{pop}_{\text{min}} = \frac{\text{totalFloorAreaM2}}{36}, \quad \text{pop}_{\text{max}} = \frac{\text{totalFloorAreaM2}}{22}$$

3. **Flux véhicules/heure (`estimated`)** :
   Basé sur les véhicules actifs dans la simulation (`activeVehicles`) :
   $$\text{flow}_{\text{mid}} = \max(180,\ \text{activeVehicles} \times 14)$$
   Fourchette : $[0.80 \cdot \text{flow}_{\text{mid}},\ 1.25 \cdot \text{flow}_{\text{mid}}]$.

4. **Visiteurs quotidiens (`simulated`)** :
   $$\text{visitors}_{\text{mid}} = 0.48 \cdot \text{pop}_{\text{mid}}, \quad [0.35 \cdot \text{pop}_{\text{mid}},\ 0.65 \cdot \text{pop}_{\text{mid}}]$$

5. **Citoyens affectés par problème (`estimateAffectedPeopleForProblem`)** :
   $$\text{share} = \begin{cases} 0.24 & \text{si } \text{missing\_green\_buffer} \lor \text{pothole} \\ 0.19 & \text{si } \text{badly\_placed\_bin} \lor \text{broken\_sidewalk} \\ 0.14 & \text{sinon} \end{cases}$$
   $$\text{affected}_{\text{mid}} = \max(45,\ \text{round}(\text{pop}_{\text{mid}} \cdot \text{share} \cdot \text{severity})), \quad [0.75\times,\ 1.30\times]$$

---

## 2. Moteur d'Optimisation (`OptimizationEngine.ts`)

Chaque problème urbain détecté (`UrbanProblem`) reçoit un score de priorité coût-efficacité :

$$\text{priorityScore} = \frac{\text{severity} \times \text{affectedPeople}_{\text{mid}} \times \text{accessibilityWeight}}{\max(0.5,\ \text{estimatedCostDzd} / 100\,000)}$$

Les problèmes possédant un attribut `relocateTo` (bacs encombrants devant la Bibliothèque ou la Daïra) génèrent un vecteur de relocalisation 3D visualisé dans la scène Optimisée.

---

## 3. Impact Score Réalité vs Optimisé (`ImpactScoreEngine.ts`)

Soit $\bar{s}$ la sévérité moyenne des problèmes ouverts et `appliedRoadClosure` un booléen indiquant si un axe est fermé :

- **Score global Réalité** :
  $$\text{realityScore} = \text{clamp}_{[18, 72]}\left(\text{round}\left(100 - 52\,\bar{s} - \begin{cases}8 & \text{si fermeture} \\ 0 & \text{sinon}\end{cases}\right)\right)$$
- **Score global Optimisé** :
  $$\text{optimizedScore} = \min\left(94,\ \max\left(\text{realityScore} + 18,\ \text{round}\left(\text{realityScore} + 34 - \begin{cases}4 & \text{si fermeture} \\ 0 & \text{sinon}\end{cases}\right)\right)\right)$$
- **Temps de trajet estimé** : $\text{baseTravel} \times 1.24 \times \text{closurePenalty}$ (Réalité) vs $\text{baseTravel} \times 0.92 \times \text{closurePenalty}$ (Optimisé), avec fourchette $[-12\%,\ +14\%]$ / $[-12\%,\ +12\%]$.
- **Indice de propreté** : $\max(25,\ 100 - 68\,\bar{s})$ (Réalité) $\rightarrow \min(96,\ \text{Réalité} + 38)$ (Optimisé).
- **CO₂ estimé** : $1.18 \times \text{baseCo2}$ (Réalité) $\rightarrow 0.88 \times \text{baseCo2}$ (Optimisé).
- **Coût estimé du plan** : somme des `estimatedCostDzd` convertie en M DZD, assortie des marges d'incertitude de marché public.

---

## 4. Conformité & Confidentialité (Prototype Offline)

- **Loi 18-07 (Protection des données personnelles)** : les captures visuelles représentées dans `detections.json` portent le drapeau `anonymized: true` (visages et plaques d'immatriculation floutés avant stockage ; aucun flux caméra brut conservé dans le navigateur).
- **Réglementation marchés publics / APC (points à vérifier par l'équipe)** : toute référence éventuelle aux textes (ex. Loi 23-12, Décret 15-247, Décret 20-254) est fournie à titre indicatif pour le dossier Ideathon et doit être vérifiée dans le *Journal Officiel* avant dépôt officiel.
