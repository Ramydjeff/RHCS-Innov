# Madina Twin — Pitch Deck (14 Slides) & Script Démo 3 Minutes

**Projet :** Madina Twin (`visionUrban`) — Pilote Bab Ezzouar, Alger
**Événement :** IDEATHON OMC 2026 — *Smart City: Building the City of Tomorrow*

---

## Partie A — Structure du Pitch Deck (14 Slides)

1. **Slide 1 — Titre & Accroche** : *Madina Twin* — Le jumeau numérique de Bab Ezzouar, construit par l'IA et les citoyens, qui montre l'impact de chaque décision **avant** de dépenser l'argent public.
2. **Slide 2 — Le Problème terrain** : Routes dégradées, trottoirs inaccessibles PMR, bacs mal placés devant la Bibliothèque/Daïra, absence de visibilité temps réel pour la commune et zéro retour pour le citoyen.
3. **Slide 3 — Pourquoi la 2D et les tableurs ne suffisent pas** : Les photos satellites sous-estiment la densité réelle des tours et ne montrent pas le ressenti rue par rue.
4. **Slide 4 — La Solution : 1 flux de connaissance complet** : Capture terrain/citoyenne → Floutage vie privée (Loi 18-07) → Vision par ordinateur → Jumeau 3D → Moteur d'Optimisation → Comparatif Avant/Après → Impact Score.
5. **Slide 5 — Architecture Technique (Déjà fonctionnelle)** : Three.js GPU-instancié à 60 FPS, graphe routier A* multimodal (182 agents), découpe WebGL temps réel *Réalité vs Optimisé* sur caméra unique.
6. **Slide 6 — Computer Vision & Confidentialité (Loi 18-07)** : Détection de nids-de-poule, trottoirs cassés et encombrements à partir de smartphones/dashcams avec anonymisation des visages et plaques avant stockage.
7. **Slide 7 — Estimation IA avec correction hauteur 3D** : Estimation de population par empreinte × étages (`EstimationEngine`) avec intervalles min/max explicitement étiquetés `estimated`.
8. **Slide 8 — Moteur d'Optimisation & Relocalisation** : Priorisation par score $(\text{sévérité} \times \text{citoyens} \times \text{accessibilité}) / \text{coût}$ et vecteurs de relocalisation optimale des bacs.
9. **Slide 9 — Impact Score avant d'agir** : Tableau comparatif Avant/Après (mobilité, propreté, CO₂ estimé, citoyens touchés, budget estimé en M DZD).
10. **Slide 10 — Boucle Citoyenne** : Application mobile prototype en 4 états (*Detected → Planned → Repaired → Confirmed by neighbors*).
11. **Slide 11 — Modèle Économique B2B (Business City Bab Ezzouar)** : Dashboard ESG, flux employés, taux de parking et gestion des déchets pour les sièges d'entreprises du quartier d'affaires.
12. **Slide 12 — Déploiement & Faisabilité financière** : Commence à bas coût avec des téléphones existants ; intégration progressive de capteurs IoT (simulés en prototype). *Note équipe : vérifier les seuils et textes des marchés publics (ex. Loi 23-12, Décret 15-247) dans le Journal Officiel avant dépôt institutionnel.*
13. **Slide 13 — Feuille de route (J0 → Mois 12)** : Pilote 1 rue à Bab Ezzouar (équipe de 4 : leader 3D/IA, Hamza, Oussama, Chakib) → Validation APC → Extension Business City → API Open Data municipale.
14. **Slide 14 — Conclusion & Call to Action** : Voir la ville de demain avant de payer pour elle — démonstration en direct sur Bab Ezzouar.

---

## Partie B — Script de Démonstration en Direct (3 minutes / 9 étapes offline)

> Cliquez sur **`Démo 3 min`** dans l'en-tête et suivez les 9 étapes intégrées dans l'application.

| Temps | Étape UI | Ce qu'on montre à l'écran | Message clé au jury |
| :--- | :--- | :--- | :--- |
| `0:00 – 0:20` | **1/9 · Réalité** | Vue Réalité de Bab Ezzouar avec marqueurs rouges/oranges | « Voici notre quartier pilote aujourd'hui : nids-de-poule, trottoirs cassés et bacs bloquants. » |
| `0:20 – 0:45` | **2/9 · Détections CV** | Onglet **CV**, clic sur `DET-003` + fiche inspecteur anonymisée | « Des photos simples suffisent. Les visages et plaques sont floutés automatiquement selon la Loi 18-07. » |
| `0:45 – 1:05` | **3/9 · Estimation IA** | Carte **Estimation IA Quartier** (intervalles min–max) | « Nous corrigeons la sous-estimation satellite en intégrant la hauteur 3D des immeubles, toujours avec bornes d'incertitude. » |
| `1:05 – 1:25` | **4/9 · Optimiseur** | Plan d'action classé #1..#4 + vecteurs de relocalisation | « L'optimiseur classe les chantiers par impact citoyen par dinar investi et propose où déplacer les bacs. » |
| `1:25 – 1:50` | **5/9 · Slider Avant/Après** | Glisser le slider central **Réalité ↔ Optimisé** en direct | « Sous la même caméra 3D, le décideur voit immédiatement l'enrobé neuf, l'accessibilité PMR et la bande verte. » |
| `1:50 – 2:10` | **6/9 · Impact Score** | Carte **Impact Score (Avant / Après)** | « Avant de signer un budget, le décideur obtient un comparatif chiffré : temps de trajet, propreté, CO₂ et coût estimé. » |
| `2:10 – 2:30` | **7/9 · What-if Mobilité** | Onglet **Mobilité** — fermeture de route / piste cyclable | « Fermer une rue recalcule en direct le routage A* et l'impact sur les 182 agents de trafic. » |
| `2:30 – 2:45` | **8/9 · Business City B2B** | Onglet **Business City** | « Côté revenu durable : les entreprises de Business City suivent flux, parking et score ESG. » |
| `2:45 – 3:00` | **9/9 · Capteurs & Citoyens** | Bascule `FR \| AR \| EN` + prototype **App Citoyenne** | « Trilingue FR/AR/EN, prêt pour le citoyen et les futurs capteurs IoT — 100 % offline et reproductible. » |
