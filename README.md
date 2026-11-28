# Tableau de bord de vie

Une page personnelle, installable sur Android, qui rassemble sur un seul écran :
priorités du jour, rendez-vous, minuteur de concentration, tâches, habitudes et objectifs.

- Fonctionne **hors ligne**.
- Données **uniquement dans le navigateur du téléphone** (aucun compte, aucun serveur).
- Sauvegarde et restauration par fichier.
- 4 thèmes : Calme, Sombre, Énergique, Auto.

Installation : voir [DEPLOIEMENT.md](DEPLOIEMENT.md). Fonctionnement détaillé : [CAHIER-DES-CHARGES.md](CAHIER-DES-CHARGES.md).

## Technique

HTML, CSS et JavaScript (modules ES), sans outil de build ni dépendance.
Météo : [Open-Meteo](https://open-meteo.com/) (sans clé). Auto-tests : `tests/tests.html`.
