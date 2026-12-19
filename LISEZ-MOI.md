# ADULTUS — tableau de bord de vie personnel

Application **autonome** : elle fonctionne hors connexion, **sans intelligence artificielle, sans clé API, sans abonnement et sans compte**. Toutes les données restent sur ton appareil.

## Installer sur Android (Samsung)

1. Sur le téléphone, ouvre : https://github.com/luouattara-stack/Aldutus/releases/download/android-latest/Adultus.apk
2. Ouvre le fichier téléchargé. Si Android le demande, autorise « Installer des applications inconnues » pour ton navigateur ou « Mes fichiers ».
3. Touche **Installer**. Une mise à jour s’installe par-dessus : tes données sont conservées.
4. Au premier lancement, accepte les **notifications** pour recevoir tes rappels.
5. Conseil Samsung : Paramètres → Batterie → Limites d’utilisation en arrière-plan → vérifie qu’Adultus n’est pas dans « Applications en veille », sinon les rappels peuvent arriver en retard.

## Installer sur Windows

Télécharge `Adultus-Setup.exe` depuis « Dernière version Windows » dans les Releases du dépôt, puis ouvre-le. Windows SmartScreen peut afficher un avertissement (application non signée) : « Informations complémentaires » → « Exécuter quand même ». Les rappels s’affichent tant que l’application est ouverte.

## Modules

| Module | Contenu |
|---|---|
| Accueil | Heure (24 h) et date centrées en haut, grille asymétrique de cartes (petite, large, verticale, pleine largeur) à déplacer ou masquer |
| Finance | **Calcul de salaire** bidirectionnel (heure, jour, semaine, 2 semaines, mois, année), brut ou net, devise, heures supplémentaires, paramètres du contrat, configurations enregistrées ; emplois et revenus reçus |
| Dépenses | Montant, catégorie, date, récurrente ou ponctuelle ; totaux, reste du mois, répartition, historique mensuel |
| Achats et sorties | Liste de souhaits (image, prix, priorité, statut), épargne nécessaire par semaine et par mois, sorties avec budget prévu et coût réel |
| Objectifs et rappels | Objectifs quotidiens, hebdomadaires, mensuels et long terme ; rappels illimités avec répétition, jours, activation, report de 10 min |
| Fitness et Home Gym | 8 modes de matériel, 89 exercices en 14 groupes avec illustration et fiche complète, 13 programmes + programmes perso, mode séance (chrono, repos, séries), progression par règles (douleur, fatigue, technique), poids, mensurations, records, course |
| Alimentation | 24 recettes ivoiriennes et économiques, planning 7 jours × 4 repas, liste d’épicerie par catégorie avec prix, mode économie |
| Hydratation | Objectif personnalisé, +250, +500, quantité libre, anneau, historique, remise à zéro quotidienne, rappels facultatifs |
| Découvertes | 62 idées hors connexion en 10 catégories, découverte du jour et défi de la semaine, sans répétitions, historique |
| Lectures | Couverture, auteur, catégorie, date, résumé, idées, citations, leçons, réflexion, recherche |
| Paramètres | Apparence : 10 palettes (Émeraude, Bleu diamant, Bleu nuit, Rouge rubis, Rouge sang, Or royal, Argent, Rose lotus, Rose fraise, Orange flamme) + couleur personnalisée ; modes Clair, Sombre, Suivi des couleurs ; intensité lumineuse, opacité des cartes ; fond d’écran personnel (cadrage, zoom, luminosité, voile, flou, 4 modes) ; notifications, unités, sauvegarde |

Les montants nets, les coûts de recettes, les calories et les protéines sont des **estimations**, pas des mesures exactes.

## Synchronisation téléphone ↔ ordinateur (facultative)

Paramètres → **Synchronisation entre appareils**. Utilise ton propre projet Supabase gratuit (le guide et le script SQL sont dans l’app). Les données sont chiffrées sur l’appareil (AES-256, clé dérivée de ta phrase secrète) : le serveur ne voit qu’un bloc illisible. Les changements faits sur les deux appareils sont fusionnés. Sur le plan gratuit, Supabase met en pause un projet inutilisé pendant une semaine : il se réactive en un clic dans le tableau de bord Supabase.

## Sauvegarde

Paramètres → **Exporter une sauvegarde** : un fichier `.json` à garder dans Google Drive, tes courriels ou une carte SD. **Restaurer** le recharge sur n’importe quel appareil.

## Pour les développeurs

React 19 + TypeScript + Vite, Capacitor 6 (Android), Electron (Windows).

```
npm install
npm run dev            # aperçu dans le navigateur
npm run android:sync   # construit et copie dans android/
npm run win:build      # installateur Windows (sur Windows)
```

Chaque envoi sur `main` recompile l’APK et l’installateur Windows avec GitHub Actions (`.github/workflows/android.yml`).
