import type { Discovery } from '../types';

/**
 * Bibliothèque locale « Découvre quelque chose de nouveau ».
 * Disponible hors connexion. Les références indiquent où vérifier ou approfondir.
 */
type Row = [string, string, string, string, string, Discovery['difficulty'], string?];
const C = {
  phy: 'Activités physiques', cul: 'Culture', lec: 'Lecture', cui: 'Cuisine', cre: 'Créativité', nat: 'Nature',
  app: 'Apprentissage', soc: 'Socialisation', int: 'Découvertes intellectuelles', dev: 'Développement personnel'
};
const rows: [string, Row[]][] = [
  [C.phy, [
    ['Essayer le yoga pendant 20 minutes', 'Suis une séance débutant (salutation au soleil) et note comment ton corps se sent après.', '20 min', 'Gratuit', 'Un tapis ou une serviette', 'facile', 'Wikipédia : Surya namaskar'],
    ['Découvrir la corde à sauter', 'Alterne 30 s de sauts et 30 s de repos pendant 10 minutes.', '10 min', '0–15 $', 'Corde à sauter (ou à vide)', 'moyen'],
    ['Faire une marche rapide de 5 km', 'Choisis un parcours nouveau et note ton temps.', '50 min', 'Gratuit', 'Bonnes chaussures', 'facile'],
    ['Tester un cours d’escalade en salle', 'Beaucoup de salles proposent une initiation avec location du matériel.', '1 h 30', '20–35 $', 'Fourni sur place', 'moyen', 'Wikipédia : Escalade en salle'],
    ['Essayer la danse afro ou le coupé-décalé', 'Apprends 4 pas de base avec un tutoriel et enchaîne-les sur une chanson.', '30 min', 'Gratuit', 'Aucun', 'facile', 'Wikipédia : Coupé-décalé'],
    ['Faire un circuit de 7 minutes', 'Douze exercices de 30 secondes au poids du corps, 10 secondes de repos.', '7 min', 'Gratuit', 'Une chaise, un mur', 'moyen', 'Wikipédia : Seven-minute workout'],
    ['Essayer la natation libre', 'Les piscines municipales ont des plages de bain libre à petit prix.', '1 h', '0–6 $', 'Maillot, serviette', 'moyen']
  ]],
  [C.cul, [
    ['Visiter un musée que tu ne connais pas', 'Regarde s’il y a des soirs gratuits ou à prix réduit.', '2 h', '0–25 $', 'Aucun', 'facile'],
    ['Écouter un album entier d’un genre inconnu', 'Jazz, highlife, musique classique… écoute sans rien faire d’autre.', '45 min', 'Gratuit', 'Écouteurs', 'facile', 'Wikipédia : Highlife'],
    ['Regarder un film d’un pays jamais exploré', 'Choisis un film primé d’un pays dont tu n’as jamais vu de film.', '2 h', '0–10 $', 'Aucun', 'facile'],
    ['Découvrir l’histoire des masques baoulé et dan', 'Lis sur leur fonction et leur symbolique dans les sociétés ivoiriennes.', '30 min', 'Gratuit', 'Aucun', 'facile', 'Wikipédia : Art baoulé'],
    ['Assister à un concert local', 'Bars, salles communautaires, festivals : souvent gratuit ou peu cher.', '2 h', '0–20 $', 'Aucun', 'facile'],
    ['Visiter une galerie d’art', 'Les galeries sont généralement gratuites ; demande au personnel de te présenter une œuvre.', '1 h', 'Gratuit', 'Aucun', 'facile']
  ]],
  [C.lec, [
    ['Lire un recueil de poésie africaine', 'Par exemple Bernard Dadié ou Léopold Sédar Senghor.', '30 min', '0–15 $', 'Bibliothèque', 'facile', 'Wikipédia : Bernard Binlin Dadié'],
    ['Lire un essai court sur un sujet inconnu', 'Choisis un « Que sais-je ? » ou un livre de moins de 150 pages.', '2 h', '0–15 $', 'Bibliothèque', 'moyen'],
    ['S’inscrire à la bibliothèque publique', 'Carte gratuite : livres, livres audio, cours en ligne, activités.', '30 min', 'Gratuit', 'Pièce d’identité, preuve d’adresse', 'facile'],
    ['Lire une biographie', 'Choisis une personne dont tu connais le nom mais pas l’histoire.', '3 h', '0–20 $', 'Bibliothèque', 'moyen'],
    ['Lire un roman ivoirien', 'Ahmadou Kourouma, « Les Soleils des indépendances ».', '5 h', '0–20 $', 'Bibliothèque', 'moyen', 'Wikipédia : Ahmadou Kourouma'],
    ['Lire un livre audio en marchant', 'Associe lecture et marche pendant 30 minutes.', '30 min', 'Gratuit', 'Écouteurs, application de la bibliothèque', 'facile']
  ]],
  [C.cui, [
    ['Apprendre le garba', 'Attiéké, thon frit, piment, oignon : le classique d’Abidjan.', '30 min', '8–12 $', 'Poêle', 'facile', 'Wikipédia : Garba (plat)'],
    ['Cuisiner le kédjénou', 'Poulet cuit à l’étouffée dans une cocotte fermée, sans ajout d’eau.', '1 h', '10–15 $', 'Cocotte', 'moyen', 'Wikipédia : Kédjénou'],
    ['Faire son pain maison', 'Farine, eau, sel, levure : un pain simple sans machine.', '3 h (repos compris)', '2–4 $', 'Four, saladier', 'moyen'],
    ['Préparer le foutou banane', 'Plantain cuit et pilé, servi avec une sauce graine ou arachide.', '1 h', '5–8 $', 'Pilon ou presse-purée', 'difficile', 'Wikipédia : Foutou'],
    ['Cuisiner une recette d’un pays inconnu', 'Choisis un plat simple (dal indien, shakshuka, pho…).', '1 h', '5–15 $', 'Cuisine de base', 'moyen'],
    ['Faire des gnomis', 'Petites galettes de riz sucrées, cuites en moule.', '45 min', '3–5 $', 'Moule ou poêle', 'moyen'],
    ['Préparer une semaine de repas en 2 heures', 'Cuisine 3 plats le dimanche et répartis-les en portions.', '2 h', 'Budget de la semaine', 'Boîtes', 'moyen']
  ]],
  [C.cre, [
    ['Dessiner pendant 15 minutes', 'Dessine un objet de ta pièce, sans gomme, sans juger le résultat.', '15 min', 'Gratuit', 'Papier, crayon', 'facile'],
    ['Écrire une courte nouvelle', '300 mots à partir d’un souvenir d’enfance.', '30 min', 'Gratuit', 'Aucun', 'moyen'],
    ['Faire une photo par jour pendant une semaine', 'Un thème différent chaque jour : lumière, couleur, texture…', '10 min/jour', 'Gratuit', 'Téléphone', 'facile'],
    ['Apprendre 3 accords de guitare ou de piano', 'Avec un instrument emprunté ou une application de piano.', '30 min', 'Gratuit', 'Instrument', 'moyen'],
    ['Essayer le pagne tissé ou le batik', 'Renseigne-toi sur ces techniques et essaie un petit motif.', '1 h', '5–15 $', 'Tissu, teinture', 'difficile', 'Wikipédia : Batik'],
    ['Réaménager un coin de ta chambre', 'Déplace 3 objets pour créer un coin lecture.', '30 min', 'Gratuit', 'Aucun', 'facile']
  ]],
  [C.nat, [
    ['Se promener dans un nouveau parc', 'Choisis un parc où tu n’es jamais allé et marche 45 minutes.', '1 h', 'Gratuit', 'Bonnes chaussures', 'facile'],
    ['Observer le lever ou le coucher du soleil', 'Sans téléphone, au moins 15 minutes.', '30 min', 'Gratuit', 'Aucun', 'facile'],
    ['Faire une randonnée d’une demi-journée', 'Sentier balisé, eau, collation, vêtements adaptés à la météo.', '4 h', '0–10 $', 'Sac, eau, collation', 'moyen'],
    ['Faire pousser une plante', 'Basilic, menthe ou piment sur le rebord de la fenêtre.', '15 min', '3–8 $', 'Pot, terreau, graines', 'facile'],
    ['Identifier 5 arbres de ton quartier', 'Regarde feuilles et écorce et cherche leur nom.', '45 min', 'Gratuit', 'Téléphone', 'facile'],
    ['Pique-niquer au bord de l’eau', 'Prépare un repas simple et mange dehors.', '2 h', '5–10 $', 'Sac, nappe', 'facile']
  ]],
  [C.app, [
    ['Apprendre 10 mots de dioula', 'Salutations et remerciements, et pratique-les avec quelqu’un.', '20 min', 'Gratuit', 'Aucun', 'facile', 'Wikipédia : Dioula (langue)'],
    ['Apprendre 10 mots d’espagnol', 'Les mots du quotidien et une phrase de présentation.', '20 min', 'Gratuit', 'Aucun', 'facile'],
    ['Apprendre à faire un budget sur une feuille', 'Revenus, dépenses fixes, variables, épargne : une page.', '30 min', 'Gratuit', 'Papier', 'facile'],
    ['Suivre un cours gratuit en ligne', 'Bibliothèque publique, Khan Academy, université ouverte.', '1 h', 'Gratuit', 'Téléphone ou ordinateur', 'moyen', 'Wikipédia : Khan Academy'],
    ['Apprendre les premiers secours', 'Cours de base offerts par la Croix-Rouge ou l’Ambulance Saint-Jean.', '1 journée', '60–120 $', 'Aucun', 'moyen', 'Wikipédia : Premiers secours'],
    ['Apprendre à changer un pneu de vélo', 'Une compétence utile, avec un tutoriel et une rustine.', '30 min', '5 $', 'Démonte-pneus, rustines', 'moyen']
  ]],
  [C.soc, [
    ['Participer à une activité communautaire', 'Centre communautaire, bibliothèque, association de quartier.', '2 h', 'Gratuit', 'Aucun', 'facile'],
    ['Faire du bénévolat', 'Banque alimentaire, refuge, événement local : quelques heures suffisent.', '3 h', 'Gratuit', 'Aucun', 'facile'],
    ['Appeler quelqu’un que tu n’as pas eu depuis longtemps', 'Un appel de 15 minutes, sans raison particulière.', '15 min', 'Gratuit', 'Téléphone', 'facile'],
    ['Organiser un repas partagé', 'Chacun apporte un plat ; propose un plat ivoirien.', '3 h', '10–20 $', 'Aucun', 'moyen'],
    ['Rejoindre un club de course ou de lecture', 'Beaucoup sont gratuits ; essaie une seule séance.', '1 h 30', 'Gratuit', 'Aucun', 'facile'],
    ['Assister à une soirée jeux de société', 'Cafés ludiques et bibliothèques en organisent.', '2 h', '0–10 $', 'Aucun', 'facile']
  ]],
  [C.int, [
    ['Découvrir le stoïcisme en 30 minutes', 'Lis 10 pensées de Marc Aurèle et note celle qui te parle.', '30 min', 'Gratuit', 'Aucun', 'facile', 'Wikipédia : Stoïcisme'],
    ['Comprendre les intérêts composés', 'Calcule ce que deviennent 50 $ par mois à 5 % sur 20 ans.', '20 min', 'Gratuit', 'Calculatrice', 'facile', 'Wikipédia : Intérêts composés'],
    ['Apprendre l’histoire du royaume ashanti', 'Origines, organisation, lien avec les peuples akan de Côte d’Ivoire.', '45 min', 'Gratuit', 'Aucun', 'moyen', 'Wikipédia : Empire ashanti'],
    ['Observer la Lune ou une planète', 'Repère Vénus ou Jupiter à l’œil nu un soir clair.', '30 min', 'Gratuit', 'Aucun', 'facile', 'Wikipédia : Vénus (planète)'],
    ['Comprendre comment fonctionne le sommeil', 'Cycles, sommeil profond, paradoxal : lis et applique un conseil.', '30 min', 'Gratuit', 'Aucun', 'facile', 'Wikipédia : Sommeil'],
    ['Découvrir les biais cognitifs', 'Apprends 5 biais (confirmation, ancrage…) et repère-les dans ta semaine.', '30 min', 'Gratuit', 'Aucun', 'moyen', 'Wikipédia : Biais cognitif']
  ]],
  [C.dev, [
    ['Une journée sans réseaux sociaux', 'Note ce que tu fais du temps libéré.', '1 journée', 'Gratuit', 'Aucun', 'moyen'],
    ['Écrire 3 choses dont tu es reconnaissant', 'Chaque soir pendant 7 jours.', '5 min', 'Gratuit', 'Carnet', 'facile'],
    ['Se lever 30 minutes plus tôt', 'Utilise ce temps pour toi : lecture, marche, préparation.', '30 min', 'Gratuit', 'Réveil', 'moyen'],
    ['Faire le point sur tes objectifs de l’année', 'Trois objectifs, une première action concrète pour chacun.', '45 min', 'Gratuit', 'Papier', 'facile'],
    ['Essayer 10 minutes de méditation', 'Assis, concentre-toi sur ta respiration ; recommence quand ton esprit part.', '10 min', 'Gratuit', 'Aucun', 'facile', 'Wikipédia : Méditation de pleine conscience'],
    ['Désencombrer un tiroir ou une étagère', 'Garde, donne, jette : 20 minutes chrono.', '20 min', 'Gratuit', 'Sacs', 'facile']
  ]]
];

export const DISCOVERY_CATEGORIES = Object.values(C);
export const DISCOVERIES: Discovery[] = rows.flatMap(([category, list]) =>
  list.map(([title, description, duration, cost, gear, difficulty, source], k) => ({
    id: `${category.slice(0, 3)}-${k}`.toLowerCase(), title, description, category, duration, cost, gear, difficulty, source
  }))
);
