# Tableau de bord de vie — cahier des charges

_Rédigé le 2026-11-28 à partir d'un entretien avec l'utilisateur. Construit par Claude._


## Ce que la page fait

Une application web d'**une seule page**, en français, pensée d'abord pour un **téléphone Android** (Chrome).
Elle s'installe sur l'écran d'accueil comme une appli et fonctionne **hors ligne**.
Toutes les données restent **dans le téléphone**. Aucun compte, aucun serveur, aucune synchronisation.

L'utilisatrice ou l'utilisateur ne code pas. Tout réglage se fait dans la page, jamais dans un fichier.

### Principes de conception (non négociables)

1. **Peu d'éléments visibles à la fois.** Les listes longues sont repliées par défaut.
2. **Une action principale par carte**, avec un bouton bien visible.
3. **Enregistrement automatique** à chaque changement. Aucun bouton « Enregistrer ».
4. **Annuler plutôt que confirmer** : après une suppression, un bandeau « Supprimé — Annuler » reste 6 secondes. Seul « Tout effacer » demande une confirmation.
5. **Saisie en 2 secondes** : ajouter une idée = taper + Entrée.
6. **Langage simple**, phrases courtes, pas de jargon.
7. **Zones tactiles d'au moins 48 × 48 px**, texte de base 17 px minimum.
8. **Couleurs d'alerte douces** : pas de rouge vif plein écran, pas de clignotement. Respecter `prefers-reduced-motion`.
9. Ne jamais culpabiliser : pas de message du type « tu as raté ». Une habitude non cochée reste simplement vide.

### Hors périmètre (ne pas construire)

- Budget, dépenses, factures.
- Sous-étapes de tâches.
- Notifications système, alarmes, serveur d'envoi.
- Connexion à Google Agenda, Outlook ou tout autre service.
- Compte, connexion, synchronisation entre appareils.
- Géolocalisation (la ville est tapée à la main).

---

### 1. Les parties de la page et ce que chacune affiche

Ordre de haut en bas, en une seule colonne sur téléphone. Sur écran large (≥ 900 px), deux colonnes : parties 1 à 5 à gauche, 6 à 8 à droite. La partie 9 (Réglages) est un panneau, pas une section de la page.

Une **barre fixe en bas** permet de sauter à : Aujourd'hui · Tâches · Habitudes · Objectifs. Elle contient aussi le bouton rond **« + »** (ajout rapide d'une idée).

#### Partie 1 — Bandeau repères
- Date en toutes lettres (« samedi 28 novembre »), heure (mise à jour chaque minute).
- Météo de la ville choisie : icône, température actuelle, min/max du jour, risque de pluie.
- Sans réseau ou sans ville : afficher « Météo indisponible » en discret, sans erreur.
- Icône engrenage à droite : ouvre les Réglages (partie 9).

#### Partie 2 — Tâche n°1 du jour (grande carte)
- C'est **la première des 3 priorités**, affichée en grand. Pas une liste séparée.
- Texte de la tâche en gros, son échéance si elle existe.
- Deux boutons : **« Je m'y mets »** (lance le minuteur sur cette tâche) et **« Fait »**.
- Après « Fait » : courte animation discrète, puis la priorité suivante monte en n°1.
- Si vide : « Quelle est la chose la plus importante aujourd'hui ? » + bouton « Choisir dans mes tâches ».

#### Partie 3 — Priorités 2 et 3
- Les deux autres priorités, avec case à cocher.
- Bouton « Passer en n°1 » sur chacune.
- **Maximum 3 priorités au total.** Si on tente d'en ajouter une 4e, message : « 3 priorités maximum. Laquelle remplacer ? ».

#### Partie 4 — Rendez-vous du jour
- Liste dans l'ordre des heures : heure, titre, lieu (facultatif).
- Rendez-vous passés : grisés.
- Le prochain rendez-vous à **moins d'une heure** : surligné avec « Dans 40 min ».
- Ligne repliée en bas : « Demain : 2 rendez-vous » (s'ouvre au toucher).
- Bouton « Ajouter un rendez-vous ».

#### Partie 5 — Minuteur de concentration
- Durées au choix : 10, 15, 25 (par défaut), 45 minutes.
- Affiche la tâche en cours et le temps restant en gros chiffres.
- Boutons : Pause / Reprendre / Arrêter.
- Garde l'écran allumé pendant la séance (Wake Lock API si disponible).
- À la fin : vibration courte (`navigator.vibrate`) + son doux, puis « Bravo. Pause de 5 min ? ».
- Le temps reste juste si l'écran s'éteint ou si l'appli passe en arrière-plan (stocker l'heure de fin, pas un compteur). Écran éteint, la page est en pause : la fin est signalée au retour, sans vibration.

#### Partie 6 — Toutes mes tâches
- **Champ d'ajout rapide** toujours visible en haut : taper + Entrée → la tâche va dans « À trier ».
- Groupes, dans cet ordre, chacun replié s'il dépasse 5 éléments :
  1. **En retard** — couleur d'alerte du thème.
  2. **Aujourd'hui** — couleur d'attention du thème.
  3. **Bientôt** (3 prochains jours).
  4. **À trier** (sans date, ajoutées vite).
  5. **Plus tard**.
- Chaque tâche : case à cocher, texte, échéance. Menu « ⋯ » : Modifier, Mettre une échéance, Mettre en priorité, Supprimer.
- Tâches faites : masquées, consultables via « Voir les tâches faites (7 derniers jours) ».

#### Partie 7 — Habitudes
- Liste des habitudes avec une case pour aujourd'hui.
- À côté de chaque habitude : grille des **7 derniers jours** (case pleine = fait). Bouton pour basculer sur **30 jours**.
- « Série en cours : 4 jours », sans message négatif si la série casse.
- On peut cocher hier en touchant sa case dans la grille (oubli fréquent).
- Bouton « Gérer mes habitudes » : ajouter, renommer, archiver (l'historique est gardé).

#### Partie 8 — Objectifs
- Nombre illimité, **classés par domaine**. Domaines par défaut : Perso, Pro, Santé (modifiables).
- Chaque domaine est **replié par défaut** et affiche son résumé : « Pro — 3 objectifs, 45 % en moyenne ».
- Un objectif : titre, échéance facultative, progression 0–100 % réglée par un curseur (pas de 10 %), note facultative.
- Barre de progression simple. Objectif à 100 % : rangé dans « Atteints ».

#### Partie 9 — Réglages (panneau qui s'ouvre par l'engrenage)
- **Thème** : Calme, Sombre, Énergique, Auto.
- **Ville météo** : champ texte avec suggestions.
- **Durée par défaut du minuteur**.
- **Domaines d'objectifs** : ajouter, renommer, supprimer (si vide).
- **Sauvegarde** : « Télécharger une sauvegarde » et « Restaurer une sauvegarde ».
- **Tout effacer** : double confirmation.

#### Changement de jour (minuit)
Vérifié à l'ouverture de l'appli et à chaque retour au premier plan (`visibilitychange`).
- Les priorités non faites **restent** priorités, avec un petit bandeau : « Tes priorités d'hier sont toujours là. Les garder ? » (Garder / Vider).
- Les tâches dont l'échéance est passée passent dans « En retard ».
- Les habitudes repartent vides pour le nouveau jour ; l'historique est conservé.
- Les rendez-vous des jours passés disparaissent de l'affichage et sont supprimés après 30 jours.

---

### 2. Comment on ajoute ou modifie ses informations

Règle générale : **toucher un élément ouvre une fiche de modification** qui monte du bas de l'écran (bottom sheet), avec les champs, un bouton « Fermer » et un bouton « Supprimer ». Chaque modification est enregistrée immédiatement.

| Je veux… | Je fais… |
|---|---|
| Noter une idée vite | Bouton rond « + » ou champ en haut des tâches, je tape, Entrée. |
| Donner une échéance | Je touche la tâche → champ date (sélecteur natif Android). |
| Choisir ma tâche n°1 | « Mettre en priorité » sur une tâche, puis « Passer en n°1 ». |
| Ajouter un rendez-vous | « Ajouter un rendez-vous » → date (aujourd'hui par défaut), heure, titre, lieu. |
| Cocher une habitude | Je touche sa case. Pour hier : sa case dans la grille. |
| Créer un objectif | Dans un domaine ouvert : « Nouvel objectif ». |
| Faire avancer un objectif | Je touche l'objectif → curseur de progression. |
| Changer le thème ou la ville | Engrenage → Réglages. |
| Sauvegarder mes données | Réglages → « Télécharger une sauvegarde » (fichier dans Téléchargements). |

**Rappel de sauvegarde** : si la dernière sauvegarde date de plus de 7 jours, un bandeau discret en bas propose « Faire une sauvegarde » (fermable, réapparaît 7 jours plus tard).

Aucune saisie au premier lancement, sauf une courte fiche d'accueil : « Ta ville pour la météo ? » (facultatif) et le choix du thème.

---

### 3. Style visuel

Quatre thèmes, sélectionnables dans Réglages, **choix mémorisé**. Tous construits avec les mêmes variables CSS (`--fond`, `--carte`, `--texte`, `--texte-doux`, `--accent`, `--attention`, `--alerte`, `--bordure`).

| Thème | Fond | Texte | Accent | Attention | Alerte |
|---|---|---|---|---|---|
| **Calme** | crème `#F7F4EE` | `#2E3A3A` | sauge `#7A9E8A` | ocre `#C9A227` | terre `#C47A5A` |
| **Sombre** | nuit `#141A24` | `#E6E9EF` | ambre `#E0A458` | `#E8C468` | corail `#E07A6A` |
| **Énergique** | blanc `#FFFFFF` | `#1F2430` | violet `#7C5CFF` | `#F2994A` | `#EB5757` |
| **Auto** | suit le réglage clair/sombre du téléphone : Calme le jour, Sombre la nuit (`prefers-color-scheme`). |

Ces couleurs sont un point de départ : **ajuster si un contraste échoue**.

Dans le thème Énergique, chaque domaine d'objectifs a sa pastille : Perso violet `#7C5CFF`, Pro bleu `#2F80ED`, Santé vert `#27AE60`.

Règles communes :
- Cartes à coins arrondis (14 px), ombre très légère, espacement généreux (16 px entre cartes).
- Police système (`system-ui`), pas de police externe.
- Contraste texte/fond **WCAG AA** (4,5:1) vérifié dans **chacun** des 4 thèmes, y compris texte sur accent.
- L'alerte ne repose jamais sur la couleur seule : ajouter une étiquette texte (« En retard »).
- Icônes simples en SVG intégré, pas d'emoji décoratif.

---

### 4. Annexe technique

**Technologie.** HTML, CSS et JavaScript (modules ES) **sans outil de build, sans framework, sans dépendance**. Raison : aucune maintenance pour une personne qui ne code pas, publication directe des fichiers.

**Structure des fichiers** (un fichier = une responsabilité, < 300 lignes) :
```
index.html
manifest.webmanifest
sw.js                    service worker (hors ligne)
icons/                   icônes 192 et 512 px + maskable
css/base.css             mise en page, composants
css/themes.css           les 4 thèmes (variables CSS)
js/theme-boot.js         applique le thème avant l'affichage
js/app.js                démarrage, assemblage des parties
js/store.js              lecture/écriture des données, export/import, validation
js/model.js              opérations sur les données (tâches, priorités, habitudes…)
js/dates.js              calculs de dates (jour, retard, série, changement de jour)
js/weather.js            météo + cache
js/ui/sheet.js           fiche de modification (bottom sheet)
js/ui/toast.js           messages courts et bouton Annuler
js/ui/dom.js             création d'éléments sans innerHTML, icônes
js/sections/*.js         un fichier par partie (header, priorities, agenda, timer, tasks, habits, goals, settings)
tests/tests.html         auto-tests dans le navigateur
DEPLOIEMENT.md           guide de publication pas à pas
README.md
.gitignore
```

**Données.**
- Un seul objet JSON dans `localStorage`, clé `tdbv`, avec un champ `version: 1` pour les migrations futures.
- Contenu : `tasks`, `priorities` (liste ordonnée de 3 identifiants max), `events`, `habits` (+ `log` par date `AAAA-MM-JJ`), `goals`, `domains`, `settings`, `lastBackupAt`, `lastOpenedDay`.
- Dates de jour en heure locale du téléphone, format `AAAA-MM-JJ`. Ne pas utiliser `toISOString()` pour le jour (décalage UTC).
- Appeler `navigator.storage.persist()` au premier lancement pour limiter l'effacement par le navigateur.

**Export / import.**
- Export : fichier `sauvegarde-tableau-de-bord-AAAA-MM-JJ.json`.
- Import : vérifier taille (< 2 Mo), JSON valide, `version` connue, types de chaque champ. Refuser tout fichier invalide avec un message clair, **sans rien écraser**. Garder une copie de l'état précédent jusqu'à la fin de l'import.

**Sécurité.**
- Afficher tout texte saisi avec `textContent`, **jamais `innerHTML`** avec des données utilisateur.
- Balise CSP dans `index.html` : `default-src 'self'`, `connect-src 'self'` + les domaines de l'API météo, pas de script en ligne.
- Aucune clé d'API dans le code. Aucune donnée personnelle dans les URL sauf le nom de ville envoyé à l'API météo.

**Météo.**
- API **Open-Meteo** (gratuite, sans clé) : géocodage de la ville, puis prévisions du jour.
- **Vérifier les paramètres exacts dans la documentation officielle actuelle** d'Open-Meteo avant d'écrire les appels.
- Cache 1 heure dans `localStorage`. Hors ligne : dernière valeur connue avec « il y a 3 h », sinon « Météo indisponible ».

**Hors ligne et installation.**
- Service worker : cache des fichiers de l'appli (cache d'abord), réseau pour la météo.
- `manifest.webmanifest` : nom « Tableau de bord », `display: standalone`, couleurs du thème Calme, icônes.
- L'appli doit être reconnue comme installable par Chrome Android.

**Tests.**
- `tests/tests.html` lance des vérifications (`console.assert` + résumé affiché vert/rouge) sur `dates.js` et `store.js` :
  changement de jour, classement des échéances (retard / aujourd'hui / bientôt / plus tard), calcul de série d'habitude, export puis import identique, rejet d'un fichier d'import invalide, limite de 3 priorités.
- Tous les tests doivent passer avant livraison.

**Publication (GitHub Pages).**
- Dépôt GitHub dédié. Avec un compte gratuit, le dépôt doit être **public** : seul le code est public, **les données restent dans le téléphone**.
- `.gitignore` doit exclure `sauvegarde-*.json` pour qu'aucune sauvegarde personnelle ne soit publiée.
- Rédiger `DEPLOIEMENT.md` pour une personne qui ne code pas : étapes numérotées, une action par étape, captures décrites en mots. Les commandes pour l'ordinateur restent dans les notes locales, hors dépôt.
- Inclure l'installation sur Android : ouvrir l'adresse dans Chrome → menu ⋮ → « Installer l'application » / « Ajouter à l'écran d'accueil ».

---

### 5. Critères de réception (vérifiables sur le téléphone, sans code)

1. L'appli s'installe depuis Chrome Android et s'ouvre en plein écran.
2. En mode avion, elle s'ouvre et toutes les parties fonctionnent (sauf la météo, qui affiche son état hors ligne).
3. J'ajoute une idée avec « + » en moins de 3 secondes ; elle apparaît dans « À trier ».
4. Je mets une tâche en priorité, puis en n°1 ; elle s'affiche en grand en haut.
5. Une 4e priorité est refusée avec le message prévu.
6. Une tâche à échéance d'hier apparaît dans « En retard », avec l'étiquette texte.
7. Un rendez-vous dans 30 min est surligné avec « Dans 30 min ».
8. Le minuteur de 10 min, écran allumé et appli ouverte, se termine juste et le téléphone vibre. Si j'éteins l'écran entre-temps, le temps reste juste : à mon retour, le minuteur est terminé et le message s'affiche (pas de vibration écran éteint : Android met la page en pause, une alarme exigerait des notifications, hors périmètre).
9. Je coche une habitude aujourd'hui, puis hier depuis la grille ; la série se met à jour.
10. Un domaine d'objectifs replié affiche son résumé ; un objectif à 100 % passe dans « Atteints ».
11. Je change de thème ; le choix est conservé après fermeture de l'appli.
12. Je télécharge une sauvegarde, j'efface tout, je restaure : tout revient à l'identique.
13. Un fichier texte quelconque importé comme sauvegarde est refusé, sans perte de données.
14. Après une suppression, « Annuler » restaure l'élément.
15. Le lendemain, les habitudes sont vides, l'historique est là, et le bandeau des priorités d'hier apparaît.
16. `tests/tests.html` affiche tous les tests en vert.

