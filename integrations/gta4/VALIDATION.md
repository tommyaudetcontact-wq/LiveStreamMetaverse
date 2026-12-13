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
