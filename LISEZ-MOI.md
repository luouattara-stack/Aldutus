# ADULTUS : application Android (Samsung) et Windows

Projet **React + TypeScript + Vite + Capacitor 6**, avec un projet Android complet (Gradle, manifeste, permissions, icône, nom, écran de démarrage) et une version Windows (Electron).

> **État actuel.** L'APK n'a pas encore été compilé : l'environnement où ce projet a été préparé n'a ni SDK Android ni accès à Internet pour télécharger les dépendances. Le code TypeScript a été vérifié avec `tsc`, et l'application web a été assemblée puis testée dans un navigateur, sur ordinateur et en format téléphone. La compilation Android se fait sur ton ordinateur, en suivant les étapes ci-dessous (environ 30 minutes la première fois, surtout du téléchargement).

---

## 1. Installer les outils (une seule fois)

1. **Node.js LTS** (version 20 ou 22) : https://nodejs.org → installe avec les options par défaut.
2. **Android Studio** : https://developer.android.com/studio → au premier lancement, laisse l'assistant installer le **SDK Android 34** et les outils de compilation.
3. Android Studio fournit le **JDK 17** nécessaire à Gradle : rien d'autre à installer.

Vérifie dans un terminal (PowerShell sous Windows) :

```
node -v      (doit afficher v20 ou plus)
npm -v
```

## 2. Préparer le projet

Décompresse le dossier `adultus-app`, ouvre un terminal **dans ce dossier**, puis :

```
npm install
npm run android:sync
```

- `npm install` télécharge React, Capacitor et ses plugins (dossier `node_modules`).
- `npm run android:sync` vérifie le TypeScript, construit l'application web dans `dist/`, puis la copie dans le projet Android (`android/app/src/main/assets/public`) et met à jour la liste des plugins natifs.

Facultatif : `npm run android:assets` régénère toutes les icônes et écrans de démarrage à partir de `resources/` si tu changes le logo.

## 3. Compiler l'APK dans Android Studio

1. Android Studio → **Open** → choisis le dossier `adultus-app/android` (pas le dossier parent).
2. Attends la fin de la **synchronisation Gradle** (barre en bas ; la première fois, plusieurs minutes). Si Android Studio propose de mettre à jour le plugin Gradle (AGP Upgrade Assistant), tu peux refuser : le projet est réglé pour AGP 8.2.1 et Gradle 8.2.1.
3. Menu **Build → Build App Bundle(s) / APK(s) → Build APK(s)**.
4. Quand c'est fini, clique **locate** : le fichier est `android/app/build/outputs/apk/debug/app-debug.apk`.

En ligne de commande, à la place des étapes 1 à 4 : `npm run android:apk` (Windows) ou `npm run android:apk:mac` (macOS, Linux).

## 4. Installer sur ton Samsung

**Méthode simple (sans câble)**
1. Copie `app-debug.apk` sur le téléphone (Google Drive, câble USB, Quick Share…).
2. Ouvre-le depuis l'application **Mes fichiers**.
3. Si Samsung bloque : **Paramètres → Applications → Accès spécial → Installer des applis inconnues** → autorise Mes fichiers (ou Drive).
4. Si **Auto Blocker** est activé (Paramètres → Sécurité et confidentialité → Auto Blocker), désactive-le le temps de l'installation.

**Méthode directe (câble USB)**
1. Sur le téléphone : **Paramètres → À propos du téléphone → Informations sur le logiciel**, touche 7 fois **Numéro de version** pour activer le mode développeur.
2. **Paramètres → Options de développement → Débogage USB** : active.
3. Branche le téléphone, accepte l'autorisation, puis dans Android Studio choisis ton Samsung en haut et clique ▶ **Run**.

Au premier lancement, ADULTUS demande l'autorisation d'envoyer des **notifications** : accepte pour recevoir les rappels.

## 5. Version Windows

```
npm install
npm run win:build
```

L'installateur se trouve dans `release/` (`Adultus Setup 2.0.0.exe`). Pour tester sans installer : `npm run win:dev`. Windows SmartScreen peut avertir au premier lancement (application non signée) : **Informations complémentaires → Exécuter quand même**.

## 6. Mettre à jour l'application sur le téléphone

Après une modification : `npm run android:sync`, puis rebuild dans Android Studio. Pour installer une nouvelle version par-dessus l'ancienne sans perdre les données, augmente `versionCode` dans `android/app/build.gradle` et garde la même clé de signature (la clé de débogage est la même sur un même ordinateur). Exporte une sauvegarde avant, par sécurité.

---

## Ce que fait la version Android

Toutes les fonctionnalités d'ADULTUS sont présentes (les 38 sections : finances, travail, calendrier, repas, administratif, projets, objectifs, défis, progression, bibliothèque, savoir, sport, Home Workout, style, habitat, Explore, contacts, journal, habitudes, bilans, assistant, Centre IA, paramètres). En plus, sur Android :

| Fonction | Comment |
|---|---|
| Données | Enregistrées dans le stockage du WebView **et** recopiées dans le stockage natif de l'application (`@capacitor/preferences`), restaurées au démarrage. Écriture immédiate quand l'application passe en arrière-plan. |
| Rappels | Notifications Android à 9 h pour les échéances, factures, anniversaires, rendez-vous et tâches (`@capacitor/local-notifications`). Toucher une notification ouvre le bon module. |
| Sauvegarde | « Exporter (.json) » ouvre le menu Partager d'Android (Drive, Gmail, Mes fichiers…). La restauration passe par le sélecteur de fichiers. |
| Bouton Retour | Ferme d'abord la fenêtre ou le menu ouvert, puis revient à l'écran précédent ; quitte seulement depuis le tableau de bord. |
| Barre d'état | Noir profond, icônes claires, assortie au thème. |
| Écran de démarrage | Logo ADULTUS sur fond noir profond. |
| Vibrations | Légère vibration en validant une série, une habitude ou un jour de défi. |
| Hors connexion | Tout fonctionne sans Internet sauf l'IA, la météo, Explore et les polices web (remplacées par les polices du téléphone). |

**Permissions déclarées** (`android/app/src/main/AndroidManifest.xml`) : Internet, notifications (Android 13+), redémarrage (pour garder les rappels), vibration, maintien en éveil pour les rappels. Aucune permission de localisation, caméra, micro ou contacts.

**IA** : comme dans la version autonome, l'IA utilise **ta propre clé API Anthropic** (Paramètres & IA → Centre IA). Chaque requête est facturée sur ton compte Anthropic ; fixe aussi un plafond de dépense dans ta console Anthropic.

## Architecture du code

```
adultus-app/
├─ src/                       React + TypeScript
│  ├─ main.tsx                point d'entrée React
│  ├─ App.tsx                 démarrage unique, écran de chargement, branchement natif
│  ├─ shell/Shell.tsx         coque : menu latéral, barre du haut, navigation du bas, dialogue
│  ├─ native/                 couche Android (TypeScript)
│  │  ├─ storage.ts           copie native des données
│  │  ├─ notifications.ts     rappels Android
│  │  ├─ files.ts             export de sauvegarde + partage
│  │  ├─ lifecycle.ts         bouton Retour, barre d'état, écran de démarrage, vibrations
│  │  ├─ engine.ts            chargement et pont vers le moteur des modules
│  │  └─ platform.ts          détection Android / Windows / navigateur
│  ├─ types/engine.d.ts       types du pont
│  ├─ styles.css, boot.css    thème émeraude, ivoire, anthracite, noir, or
├─ public/engine/adultus-engine.js   moteur des 38 modules (JavaScript)
├─ android/                   projet Android Studio complet
├─ electron/main.cjs          version Windows
├─ resources/                 icône et écran de démarrage sources
├─ capacitor.config.json, vite.config.ts, tsconfig.json, package.json
```

**À savoir, honnêtement :** la coque de l'application, le démarrage et toute la couche Android sont écrits en React et TypeScript. Les écrans des 38 modules viennent encore du moteur ADULTUS en JavaScript (`public/engine/adultus-engine.js`), le même qui a été testé dans les versions précédentes. Ils ne sont pas encore réécrits en composants React. Ce choix permet de n'enlever aucune fonctionnalité. Les modules peuvent ensuite être convertis un par un en composants React typés, sans casser le reste.

## En cas de problème

| Symptôme | Solution |
|---|---|
| `npm install` échoue | Vérifie la version de Node (`node -v`), supprime `node_modules` et relance. |
| Gradle : « SDK location not found » | Ouvre le dossier `android` dans Android Studio : il crée `local.properties` tout seul. |
| Gradle : « Unsupported class file major version » | Android Studio → Settings → Build Tools → Gradle → Gradle JDK : choisis **jbr-17** (JDK 17). |
| Gradle : un module `capacitor-…` introuvable | Tu n'as pas lancé `npm install` puis `npm run android:sync` depuis le dossier `adultus-app`. |
| Écran noir au lancement | Lance `npm run android:sync` avant de recompiler (le dossier `assets/public` doit contenir l'application). |
| Couleurs absentes ou écran mal affiché | Mets à jour **Android System WebView** et **Chrome** dans le Play Store (ADULTUS a besoin d’un WebView récent, version 123 ou plus). |
| Pas de notifications | Paramètres Android → Applications → Adultus → Notifications : active-les. |

Dernier recours, pour repartir du modèle officiel Capacitor : renomme le dossier `android`, lance `npx cap add android`, puis `npm run android:assets`, et recopie depuis l'ancien dossier `app/src/main/AndroidManifest.xml` (permissions) et `app/src/main/res/values/` (nom, couleurs, thème).
