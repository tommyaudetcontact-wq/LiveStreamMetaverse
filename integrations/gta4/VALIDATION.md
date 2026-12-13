# Vérifications du 13 décembre 2026

Configuration : GTA IV Complete Edition 1.2.0.59, ScriptHookDotNet 1.7.1.8 BETA et chargeur Complete Edition existants.

- Compilation C# x86 réussie; DLL installée et chargée avec les deux scripts GPS.
- Démarche saoule Euphoria contrôlable confirmée par le joueur. Caméra saoule désactivée et accroupissement bloqué tant que le mode est actif.
- F10 et raccourcis Ctrl testés. Projection arrière et chute avec récupération observées.
- Adversaire de test : journal des trois coups 1/3, 2/3, 3/3 confirmé. Détection par dégâts attribués ou mouvement de main au contact pendant un combat; cette approximation reste à surveiller pour les coups bloqués par le décor.
- Chauffeurs cumulables : contact réel enregistré à 22:26:13, puis posture au sol confirmée à 22:26:14 dans le journal. Une chute indépendante ne suffit plus. Le critère repose sur le contact de leur propre voiture en mouvement suivi de la posture au sol.
- Cinq projectiles physiques à une seconde d'intervalle et explosions enregistrés. Leur axe 3D provient du bazooka attaché à la main, avec directions vers le haut et vers le bas observées; aucune pose de tir normale imposée.
- KO : affichage initial 2:00, cinq chauffeurs et six étoiles observés. Les premières roquettes sont espacées de quinze secondes dans le journal. Configuration : huit tirs et fin à 120 secondes de jeu.
- HUD : dons, points, annonce supérieure, classement, progression vers un repère et compteurs observés. Tests exclus du classement.
- Route verte visible à pied pendant le mode et retirée à sa désactivation. Extension indépendante; les fichiers de DiscreetRouteIV sont inchangés.
- Une arrestation réelle n'a pas été provoquée pour valider la protection anti-arrestation.
- TikFinity connecté à la passerelle locale; aucun don réel TikTok/Facebook reçu pendant ces essais. Facebook exige une clé Socket Streamlabs saisie par l'utilisateur.
- Les anciens appels de tir et de projection écran natifs qui provoquaient des erreurs mémoire ont été retirés. Les étiquettes utilisent une projection calculée et mise en cache.

Les essais ne créent aucune sauvegarde GTA. Le paquet contient uniquement les deux DLL du projet, leurs sources et leurs scripts de compilation/installation; aucun chargeur ni modèle GTA.

## Correctifs de poursuite et d'impacts

- Le panneau supérieur gauche est réduit de 14 % en largeur/hauteur, avec une police plus compacte.
- Ctrl+8 remet la police à zéro, y compris pendant un KO; cela annule son compteur de poursuite sans annuler les autres effets.
- Les étiquettes suivent le toit des voitures et la tête des personnages avec une projection corrigée pour le format de l'écran.
- Vérification en jeu : Ctrl+8 a supprimé les étoiles; nouveau panneau observé; météo ExtraSunny confirmée en journée et cycle horaire non modifié par le code.
- Réserve du joueur confirmée à 10 000 points dans le diagnostic local sous les tirs. Les impacts de balles attribués à un tireur ont déclenché des poussées enregistrées dans le journal.
- Frappeur : animation Jab de la banque native MELEE_UNARMED_BASE déclenchée à 1,41 m; contact 1/3 suivi d'une chute confirmé dans le journal à 22:49:13 UTC. Le combat civil natif a été remplacé par approche navmesh et coups scriptés, sans riposte contre la police.
- Chauffeurs : nouvelle consigne de collision (flag 6), apparition sur route, marche arrière en cas de blocage ou de cible derrière; virage supplémentaire après blocages répétés. Un contact de voiture suivi d'une chute a été confirmé avant le dernier changement de protections. Les manœuvres de dégagement restent dépendantes du décor et du trafic.
- Chauffeurs et frappeurs : invincibilité, protection contre les balles, exclusion des cibles de la police et maintien des tâches configurés. Voitures protégées contre les balles. Cela ne garantit pas que tous les obstacles physiques de la carte soient franchissables.
- Validation finale : trois contacts 1/3, 2/3, 3/3, chacun suivi de « Limp knockdown applied », à 22:49:13, 22:49:18 et 22:49:26 UTC. Le compteur ne progresse pas pour les animations qui ratent le corps.
- Version finale chargée à 22:48:50 UTC; Ctrl+8 et panneau compact vérifiés ensuite dans cette version.

## 2026-12-13 — caméra et file de chutes
- Compilation x86 réussie, DLL installée et rechargée dans GTA IV.
- Ctrl+0 : vue éloignée observée; second appui : message caméra normale et retour au cadrage GTA, sans erreur. La caméra est réutilisée pour contourner un défaut de Camera.Delete dans ScriptHookDotNet.
- Deux chutes de test conservées lors du rechargement, appliquées séparément après confirmation de la posture saoule debout : 23:51:34 et 23:51:37 UTC; réserve finale zéro.
- Collision caméra avec le décor non implémentée; tester les rues étroites avant usage prolongé.
