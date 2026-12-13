# GTA Live Chaos · LiveStream Metaverse

Module de mode histoire pour GTA IV Complete Edition 1.2.0.59, avec le ScriptHookDotNet déjà installé. Les fichiers du GPS DiscreetRouteIV restent inchangés.

## Démarrer

1. Lancer `Lancer-GTA.bat` depuis la racine de LiveStreamMetaverse.
2. Connecter TikFinity à son LIVE puis connecter TikTok dans la régie. Pour Facebook, saisir sa clé Socket Streamlabs dans la régie.
3. Charger la sauvegarde GTA IV et placer son repère.
4. Appuyer sur **F10** pour activer/désactiver. Téléphone ouvert + L est un raccourci supplémentaire selon le chargeur; la numérotation téléphonique est indisponible sur le chargeur Complete Edition installé.

Actif : démarche saoule Euphoria contrôlable, caméra saoule désactivée, protection contre les dégâts, santé entretenue et interruption des tâches d’arrestation. L’accroupissement est bloqué pour éviter son conflit avec le ragdoll. La démarche est réengagée après récupération; elle ne remplace pas une chute en cours.

## Paliers exclusifs en points

Une pièce TikTok ou une étoile Facebook vaut **un point de jeu**, sans conversion en dollars.

| Points | Effet | Essai |
|---|---|---|
| 1–4 | Projection vers l’arrière et chute, en file séquentielle | Ctrl+1 |
| 5–9 | Un adversaire qui donne trois coups avant de disparaître | Ctrl+2 |
| 10–99 | Chauffeur qui poursuit le joueur jusqu’à une chute causée par sa propre voiture, sans limite de temps | Ctrl+3 |
| 100–499 | Cinq roquettes, une par seconde | Ctrl+4 |
| 500 et plus | **KO total de deux minutes** : six étoiles, cinq chauffeurs et une roquette toutes les quinze secondes | Ctrl+5 |

Le KO lance huit roquettes, au début puis toutes les quinze secondes jusqu’à 1 min 45 s. Police, chauffeurs KO et bazooka se terminent à deux minutes de temps de jeu. Les voitures ordinaires restent jusqu’à leur chute confirmée. Une voiture détruite avant de réussir est remise en attente. Les effets véhicule attendent si le joueur est déjà dans un véhicule.

Les raccourcis et les boutons de régie sont marqués TEST et exclus du classement. Ils ne modifient pas le curseur des dons réels. Chauffeurs et adversaires s’accumulent, y compris pendant un KO. Chaque chute est conservée sur disque dans une file. La suivante attend le retour debout à la démarche saoule stable. Les actions roquettes/KO supplémentaires sont conservées en réserve sur disque. Un événement envoyé à GTA ne déclenche pas aussi un jeu web.

Chaque adversaire porte le nom du donateur et son compteur de coups. Le compteur s’appuie sur les dégâts attribués à cet adversaire, ou le passage rapide de sa main contre le corps pendant un combat. Un chauffeur ne termine pas sa mission lorsque le joueur tombe pour une autre raison : il faut le contact de cette voiture en mouvement, puis une posture au sol confirmée.

Les adversaires à pied poursuivent en sprint par le navmesh puis lancent une animation de coup à portée. Le passage de la main contre le corps provoque une projection à l’opposé de l’attaquant et une chute; les coups pendant une chute ne consomment pas les coups suivants. Les missions sont scriptées pour éviter le recul et les hésitations du combat civil face au ragdoll.

Les chauffeurs utilisent la poursuite avec collision, avec navigation routière à distance et poursuite directe à proximité. Si la voiture reste bloquée, elle recule puis reprend sa cible; après plusieurs blocages elle essaie aussi de tourner. Une cible proche derrière la voiture déclenche une attaque en marche arrière. Ces manœuvres ne téléportent pas les voitures.

Chauffeurs et frappeurs sont protégés contre les balles, ignorés comme cibles par la police et gardent leur tâche. Les voitures de don sont également protégées contre les tirs.

Les balles touchant le joueur restent détectables : la réserve de santé est élevée et rechargée à chaque tick, les coups critiques sont désactivés et les dégâts de feu/explosion/chute sont bloqués. Une balle attribuée à un tireur applique une poussée suivant l’axe tireur-joueur, sans modifier la caméra. Il ne s’agit pas d’une simulation de la normale exacte du projectile sur chaque os.

La météo reste ensoleillée pendant le mode, sans modifier l’heure ni la vitesse du cycle jour/nuit. La météo précédente revient à la désactivation.

## Roquettes et physique

Le bazooka est un objet du jeu attaché à la main. Son axe tridimensionnel détermine la direction des projectiles, y compris vers le sol; la caméra ne sert pas à viser. Le module crée les modèles de roquette du jeu, les propulse physiquement et déclenche une explosion Rocket à la collision ou à expiration. Il ne force aucune animation de tir et ne bloque pas les commandes du personnage pour tirer. Aucun modèle ni fichier de données GTA n’est inclus dans le paquet.

## Affichage et GPS

En haut à gauche : trois derniers dons, top 3 cumulatif, progression vers le repère et effets actifs. Une annonce au-dessus du centre indique le donateur, les points et l’action. Les voitures de don portent une étiquette rouge et le nom du donateur.

Le point A est enregistré à l’activation ou au changement de repère. La progression compare la distance horizontale restante à la distance initiale et atteint 100 % à moins de huit mètres; ce n’est pas la longueur routière du GPS.

Un moteur de rendu séparé affiche la route à pied uniquement pendant le mode live. Il lit les buffers GPS et les réglages existants sans les modifier. En véhicule, DiscreetRouteIV conserve son fonctionnement habituel. Désactiver le mode retire l’extension piétonne. Les chronomètres respectent les pauses du jeu.

## Installation, compilation et arrêt

Fermer GTA puis exécuter `Installer.ps1`. Seuls deux fichiers propres à ce projet sont installés : `scripts/GtaLiveChaos.net.dll` et `GtaLiveFootRoute.Native.dll` à la racine du jeu. Les éventuelles anciennes versions de ces deux fichiers sont sauvegardées. Les empreintes des fichiers GPS sont vérifiées.

`Build.ps1` compile la DLL C# x86 contre le ScriptHookDotNet existant. `BuildNative.cmd` compile le rendu piéton avec Visual Studio 2022 Build Tools et le SDK Windows. Les en-têtes du service D3D ScriptHook conservent leurs mentions d’origine.

La file, le classement reconstitué et les journaux privés sont dans `%LOCALAPPDATA%/LiveStreamMetaverse/gta4/`. Ils ne sont pas publiés. La passerelle Node locale reste nécessaire : GitHub Pages seul ne reçoit pas les dons. F10 désactive le mode et nettoie ses objets; ne pas enregistrer une sauvegarde avec les objets de test en cours.

Les résultats et limites des essais figurent dans `VALIDATION.md`.

## Références techniques

- API ScriptHookDotNet : https://github.com/HazardX/gta4_scripthookdotnet
- Natives GTA IV : https://wiki.gtaconnected.com/Client/Natives/IV
- Référence historique de ragdoll contrôlable : Drink Anywhere, Will_I_Beard, https://www.gtagaming.com/drink-anywhere-v1-3-f21992.html

**Ctrl+8** : remettre la police à zéro immédiatement, même pendant un KO. Les autres effets continuent. Le panneau supérieur gauche est compacté de 14 %.

**Ctrl+9** : remettre le matin à 09:00 et la météo ensoleillée, puis laisser le cycle jour/nuit continuer.

Bande des dons : en haut au centre, à l’intérieur du cadrage vertical 9:16. Les cinq paliers défilent toutes les quatre secondes, avec le détail de l’effet et une indication pièces/étoiles = points.

Relèvement rapide : chute déclenchée limitée à 1,7 seconde; une posture au sol persistante déclenche le retour aux animations après 1,5 seconde, avec un délai avant de reprendre la démarche Euphoria.

**Ctrl+0** : caméra de suivi éloignée à 11 mètres; appuyer à nouveau pour retrouver la caméra normale. Orientation à la souris, inclinaison limitée et suivi adouci. Le mode éloigné ne corrige pas encore les obstacles entre la caméra et le joueur.
