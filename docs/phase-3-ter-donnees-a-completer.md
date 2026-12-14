# Phase 3 TER — Données à compléter et validation

**Périmètre :** calendrier de collecte des déchets, numéros d’urgence et de contact, FAQ trilingue, recherche globale du portail de la Commune de Tataouine Sud.

**Date de référence :** 14 décembre 2026.

**Principe directeur :** aucune donnée locale (jours de collecte, horaires, numéros STEG/SONEDE/ONAS, extensions téléphoniques) n’a été inventée. Toute valeur non confirmée porte le marqueur `[À_COMPLÉTER_TATAOUINE_SUD]` (`PLACEHOLDER_TATAOUINE`). Les interfaces publiques signalent visuellement ces valeurs en attente et n’affichent un bouton `tel:` que pour les numéros réellement utilisables.

---

## 1. Ce qui est livré et vérifié

| Élément | État | Remarque |
| --- | --- | --- |
| Modèles Prisma `Quartier`, `CreneauCollecte`, `CollecteAlerte`, `NumeroUrgence`, `FaqCategorie`, `FaqItem` | Livré | `packages/db/prisma/schema.prisma` |
| API publique et admin collecte | Livré | `/collecte/calendrier`, `/collecte/quartiers`, `/collecte/creneaux`, `/collecte/alertes` |
| API publique et admin urgences | Livré | `/urgences` |
| API publique et admin FAQ | Livré | `/faq`, `/faq/categories`, `/faq/items` |
| Pages publiques | Livré | `/[locale]/services/waste-calendar`, `/[locale]/services/emergency-numbers`, `/[locale]/faq` |
| Recherche globale groupée + suggestions | Livré | `/api/v1/search`, `/api/v1/search/suggest` |
| Écrans d’administration | Livré | Onglets `Collecte des déchets`, `Numéros d’urgence`, `FAQ` |
| Import idempotent depuis `doc pnud` | Livré | `npm.cmd run db:import-pnud` |
| Tests d’intégration API | Livré | 13 tests, dont TER, recherche et RBAC |
| Validation métier des données locales | **Partielle** | Voir sections 2 à 6 |

---

## 2. Calendrier de collecte des déchets

### 2.1 Quartiers et territoires importés (8)

| Code | Nom français | Nom arabe | Source |
| --- | --- | --- | --- |
| `MASREB` | El Masreb | المسرب | `pnud.docx` (découpage administratif) |
| `DOUIRET` | Douiret | الدويرات | `pnud.docx` |
| `BIR_THLATHINE` | Bir Thlathine | بئر ثلاثين | `pnud.docx` |
| `RAS_EL_OUED` | Ras El Oued | رأس الوادي | `pnud.docx` |
| `CHENINI_ANCIENNE` | Chenini Ancienne | شنني القديمة | `pnud.docx` |
| `CHENINI_NOUVELLE` | Chenini Nouvelle | شنني الجديدة | `pnud.docx` |
| `TONKET_BENI_BARKA` | Tonket - Beni Barka | تونكت-بني بركة | `pnud.docx` |
| `KSAR_OULED_DEBBAB` | Ksar Ouled Debbab | قصر أولاد دباب | Décision marché hebdomadaire 2025 + consultation stade |

### 2.2 Champs encore à compléter

Les **8 créneaux** importés sont tous dans l’état suivant :

| Champ | Valeur actuelle | À fournir / valider |
| --- | --- | --- |
| `dayOfWeek` | `null` (jour à compléter) | Jour(s) réel(s) de collecte par quartier, de 1 (lundi) à 7 (dimanche) |
| `timeLabel` | `[À_COMPLÉTER_TATAOUINE_SUD]` | Plage horaire réelle (ex. `06:00–10:00`) ou heure de passage |
| `wasteType` | `NON_RENSEIGNE` | `MENAGER`, `RECYCLABLE`, `ENCOMBRANTS`, `VERTS` ou `AUTRE` |
| `remarkJson` | Texte « données absentes des sources » | Contraintes réelles : accès, points de regroupement, fréquence, consignes |
| `translationStatus` | `TO_VALIDATE` | Validation AR/FR/EN après saisie |
| `source` | `PLAN_COLLECTE_A_COMPLETER:<CODE>` | Référence de la note de service ou du planning validé |

### 2.3 Informations de collecte manquantes

- Jours et horaires de collecte pour les 7 imadats et pour Ksar Ouled Debbab.
- Fréquence exacte (quotidienne, hebdomadaire, plusieurs passages par semaine).
- Type de collecte par jour (ménagers, recyclables, encombrants, déchets verts).
- Points de regroupement / emplacements des conteneurs par secteur.
- Organisation des tournées pendant les jours fériés, Aïd, Ramadan et périodes de forte chaleur.
- Confirmation que Ksar Ouled Debbab relève bien du circuit municipal de collecte (le marché hebdomadaire, lui, est documenté : déplacé du samedi au lundi en 2025).
- Procédure d’alerte exceptionnelle : qui déclenche l’alerte, quels motifs (intempéries, panne de camion, grève), quels canaux de diffusion.
- Aucune alerte n’est préchargée : le bandeau public affiche « aucune alerte en cours » tant que la commune n’en publie pas.

### 2.4 Où compléter dans le CMS

`/[locale]/admin` → onglet **Collecte des déchets** :

1. **Quartiers** : créer/modifier un quartier, son ordre et son état actif.
2. **Créneaux** : sélectionner le quartier, le jour, l’horaire, le type et la remarque trilingue.
3. **Alertes exceptionnelles** : créer une alerte, choisir le niveau (`INFO`, `WARNING`, `URGENT`), les dates de début/fin et publier.

> La publication d’une alerte exige les versions AR, FR et EN. Un brouillon peut ne contenir qu’une langue.

---

## 3. Numéros d’urgence et de contact

### 3.1 Données vérifiées

| Service | Numéro principal | Numéro secondaire | Source |
| --- | --- | --- | --- |
| Propreté et environnement (municipalité) | `75.862.634` | `75.862.638` | `ميزانية 2026/مؤيدات الميزانية.docx` |
| Service technique municipal | `75.862.638` | `75.862.634` | `ميزانية 2026/مؤيدات الميزانية.docx` |
| Fax municipal | `75.862.637` | — | `ميزانية 2026/مؤيدات الميزانية.docx` |

### 3.2 Champs en attente

| Service | Champ | Valeur actuelle | À fournir |
| --- | --- | --- | --- |
| STEG | `phone` | `[À_COMPLÉTER_TATAOUINE_SUD]` | Numéro de l’agence locale / service dépannage |
| STEG | `secondaryPhone` | `null` | Numéro alternatif éventuel |
| STEG | `hoursJson` | placeholder | Horaires du guichet et du dépannage |
| SONEDE | `phone` | placeholder | Numéro de l’agence locale / fuites |
| SONEDE | `secondaryPhone` | `null` | Numéro alternatif éventuel |
| SONEDE | `hoursJson` | placeholder | Horaires du guichet et du dépannage |
| ONAS | `phone` | placeholder | Numéro de l’antenne locale / interventions |
| ONAS | `secondaryPhone` | `null` | Numéro alternatif éventuel |
| ONAS | `hoursJson` | placeholder | Horaires du guichet et des interventions |
| Propreté municipale | `hoursJson` | placeholder | Horaires d’accueil et de permanence |
| Service technique | `hoursJson` | placeholder | Horaires d’accueil et de permanence |
| Tous les services | adresse / extension / astreinte | absente | Adresse locale, poste téléphonique, numéro d’astreinte hors horaires |

### 3.3 À ne pas publier sans vérification

- Numéros d’urgence nationaux (police, protection civile, garde nationale) : non intégrés, car non confirmés par les documents municipaux fournis.
- Numéros mobiles personnels d’agents : à proscrire.
- Horaires déduits par analogie avec d’autres administrations : à proscrire.

### 3.4 Où compléter dans le CMS

`/[locale]/admin` → onglet **Numéros d’urgence** : modifier le numéro, les horaires trilingues, la mention « quand appeler », l’icône, la couleur et l’ordre. La publication exige AR + FR + EN.

Le fax `75.862.637` peut être ajouté aux paramètres de contact généraux (`SiteSetting.contact`) en complément de la page.

---

## 4. FAQ

### 4.1 Contenu importé (13 questions, 6 catégories)

| Slug | Catégorie | Validation contenu | Source |
| --- | --- | --- | --- |
| `mariage-documents` | `ETAT_CIVIL` | `VALIDATED` | `عقود زواج.pdf` |
| `acces-information-demande` | `ACCES_INFO` | `VALIDATED` | `تفاذ للمعلومة.pdf` |
| `permis-batir-documents` | `URBANISME` | `VALIDATED` | `رخصة بناء.pdf` |
| `raccordement-reseaux-documents` | `RESEAUX` | `VALIDATED` | `مطلب ترخيص ماء و ضو.pdf` |
| `dechets-hors-conteneurs` | `PROPRETE` | `VALIDATED` | Décision 2026 sur les amendes de propreté |
| `marche-ksar-ouled-debbab-jour` | `MARCHES_ADMIN` | `VALIDATED` | Décision 2025 + PV réunion marchés |
| `contacts-services-municipaux` | `MARCHES_ADMIN` | `VALIDATED` | Budget 2026 + `pnud.docx` |
| `etat-civil-permanence-samedi` | `ETAT_CIVIL` | `VALIDATED` | Affiche permanence état civil |
| `commerces-conteneurs` | `PROPRETE` | `VALIDATED` | Décision 2026 sur les amendes de propreté |
| `missions-services-techniques` | `MARCHES_ADMIN` | `VALIDATED` | Décision organisationnelle n° 07/2024 + budget 2026 |
| `vente-hors-marche` | `MARCHES_ADMIN` | `VALIDATED` | Décision 2026 sur les amendes de propreté |
| `raccordement-batiment-non-conforme` | `RESEAUX` | `VALIDATED` | Décision commission technique 2024 |
| `collecte-jour-horaire` | `PROPRETE` | `TO_VALIDATE` | Aucune source : planning de collecte à compléter |

### 4.2 Ce qui reste à valider

- **Traductions AR/FR/EN** : tous les contenus TER importés ont `translationStatus = TO_VALIDATE`. La validation FAQ (`VALIDATED`) certifie la source du contenu, pas la qualité des trois traductions.
- **Question `collecte-jour-horaire`** : à compléter avec les jours/horaires réels, puis à passer en `VALIDATED`.
- **Révision annuelle** : la décision tarifaire 2026 et les amendes de propreté doivent être recontrôlées à chaque nouveau budget/décision.
- **Montants** : les montants présents dans les réponses (300, 500 et 1 000 dinars) proviennent de la décision municipale n° 02 du 22 janvier 2026 ; ne pas ajouter de montants absents des décisions sources et reporter toute nouvelle décision tarifaire.
- **Liens contextuels** : les pages bâtiment, électricité, eau, état civil, urbanisme, activités commerciales, affaires économiques, accès à l’information et plaintes pointent vers les FAQ correspondantes. Vérifier ces ancres après toute modification de slug.

### 4.3 Où compléter dans le CMS

`/[locale]/admin` → onglet **FAQ** :

1. **Catégories** : code, nom et description trilingues, ordre, activation.
2. **Questions** : slug, catégorie, question/réponse/mots-clés trilingues, statut de validation, mise en avant, ordre.
3. Publier une question exige AR + FR + EN ; un brouillon peut être monolingue.

---

## 5. Recherche globale du portail

### 5.1 Comportement livré

- Groupes de résultats : services, FAQ, actualités, documents PDF, agenda, pages CMS, portfolios d’artisans.
- Normalisation arabe : diacritiques, tatweel, variantes `أ/إ/آ/ٱ → ا`, `ى → ي`, `ة → ه`.
- Normalisation latine : accents supprimés, casse ignorée.
- Tolérance de frappe : distance de Levenshtein bornée, uniquement sur les mots suffisamment longs.
- Pondération : titres > mots-clés > descriptions/contenus.
- Suggestions instantanées dans l’en-tête (`/search/suggest`), navigation directe vers la page ou le PDF.
- État sans requête : accès rapide aux pages TER ; état sans résultat : suggestions de repli.

### 5.2 Limites connues / champs à décider

| Sujet | État | Action |
| --- | --- | --- |
| Contenu interne des PDF | Non indexé (seules les métadonnées le sont) | Décider si une extraction plein texte des PDF est requise |
| Catalogue des services | Codé dans `apps/api/src/modules/search/catalog.ts` | Mettre à jour si une route de service change |
| Synonymes métier | Non gérés | Ajouter un dictionnaire de synonymes si nécessaire (ex. « ordures » / « déchets ») |
| Langue des résultats | Recherche sur les trois langues, boost sur la langue active | Valider le rendu AR/EN avec les agents |
| Fichiers non PDF | Non exposés dans le groupe documents | Étendre le filtrage si nécessaire |
| URLs de téléchargement | `/api/v1/documents/:id/download` via le proxy Next.js | Vérifier le proxy en production |

---

## 6. Traductions et cohérence éditoriale

| Élément | `translationStatus` | À faire |
| --- | --- | --- |
| 8 quartiers | `TO_VALIDATE` | Relire noms et descriptions AR/FR/EN |
| 8 créneaux | `TO_VALIDATE` | À revoir après saisie des horaires |
| 5 numéros d’urgence | `TO_VALIDATE` | Relire les mentions « quand appeler » et les remarques |
| 6 catégories FAQ | `TO_VALIDATE` | Relire les libellés |
| 13 questions FAQ | `TO_VALIDATE` | Relire les trois versions de chaque réponse |
| Alertes | — | Aucune alerte en base |

**Points d’attention :**

- Les noms de localités (`Douiret`, `Chenini`, `Ksar Ouled Debbab`, etc.) doivent être alignés sur l’orthographe officielle retenue par la commune.
- Les textes arabes importés contiennent parfois des tournures administratives ; faire relire par un agent arabophone avant publication.
- Les réponses FAQ marquées `VALIDATED` restent des reformulations fidèles des documents sources ; toute modification de fond doit être re-sourcée.
- Le vocabulaire « urgences » est utilisé pour les contacts de service : la page ne prétend pas remplacer les services d’urgence nationaux.

---

## 7. Procédure de complétion recommandée

1. **Collecte** : le service technique fournit un planning signé par quartier (jour, horaire, type, remarque).
2. **Saisie CMS** : onglet Collecte → Créneaux ; remplacer `[À_COMPLÉTER_TATAOUINE_SUD]`, choisir le jour et le type, renseigner la source.
3. **Urgences** : la commune contacte STEG, SONEDE et ONAS pour obtenir les numéros locaux, horaires et consignes ; saisie dans l’onglet Numéros d’urgence.
4. **FAQ** : le service compétent valide chaque réponse et ses traductions ; passer `translationStatus` et, si nécessaire, `validationStatus` à `VALIDATED`.
5. **Contrôle public** : vérifier le calendrier (vue semaine et vue complète), les boutons `tel:`, l’impression, la FAQ (recherche, accordéon, ancres) et la recherche globale dans les trois langues.
6. **Tests** : relancer `npm.cmd run test:api` et `npm.cmd run build:all`.

> **Attention :** `npm.cmd run db:import-pnud` est idempotent mais réécrit les contenus seedés (FAQ, quartiers, créneaux, urgences). Après une saisie manuelle définitive, ne pas relancer l’import sans avoir reporté les modifications dans `packages/db/prisma/import-doc-pnud.ts`, sous peine de réécraser les données validées par les placeholders.

---

## 8. Sources utilisées

Les sources sont les documents du dossier `doc pnud`, notamment :

- `عقود زواج.pdf` (documents de mariage) ;
- `رخصة بناء.pdf` (permis de bâtir) ;
- `مطلب ترخيص ماء و ضو.pdf` et décisions techniques (raccordements) ;
- `تفاذ للمعلومة.pdf` (accès à l’information) ;
- décisions 2026 sur les amendes de propreté ;
- décision 2025 sur le marché hebdomadaire de Ksar Ouled Debbab ;
- `ميزانية 2026/مؤيدات الميزانية.docx` (numéros municipaux, fax) ;
- `pnud.docx` (organisation, population, territoire) ;
- affiche de permanence de l’état civil (samedi 09:00–12:00 à partir du 3 janvier 2026).

Les extraits texte utilisés pour la vérification sont conservés dans `C:\Users\User1\AppData\Local\Temp\opencode\pnud-extract` (fichiers `001.txt` à `064.txt` selon les documents).
