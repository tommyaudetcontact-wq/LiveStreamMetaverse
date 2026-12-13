# GTA Live Chaos

Module séparé pour GTA IV Complete Edition 1.2.0.59 avec le ScriptHookDotNet déjà installé. Aucun remplacement de ScriptHook, aucun changement au GPS ou aux repères.

## Démarrage

1. Démarrer la passerelle LiveStream Metaverse avec son `Lancer.bat` et connecter TikFinity à `flamingo_jon`. Pour Facebook, saisir la clé Socket Streamlabs dans la régie.
2. Lancer GTA IV en mode histoire, charger la sauvegarde et placer son repère normalement.
3. Ouvrir le téléphone et appuyer sur **L** pour activer/désactiver. **F10** sert de secours. Le numéro **548-555-0100** est aussi lié dans ScriptHookDotNet, mais sa détection est désactivée par le chargeur sur cette version Complete Edition.
4. Vérifier « GTA LIVE ACTIF » dans la section GTA de la régie. Les boutons de test sont distincts des dons réels.

## Paliers exclusifs

| Valeur de jeu | Effet |
|---|---|
| 1 à 9 ¢ | Chute pendant trois secondes, puis récupération |
| 10 à 24 ¢ | Voiture avec conducteur qui poursuit le personnage pendant 30 secondes |
| 25 à 999 ¢ | Cinq roquettes, cadence nominale d'une seconde; un trébuchement peut retarder un tir |
| 10 $ et plus | Six étoiles pendant cinq minutes; plusieurs dons prolongent cette durée |

Comme la régie, le module utilise par défaut **1 pièce TikTok ou 1 étoile Facebook = 1 cent de valeur de jeu**. Il ne s’agit pas du montant CAD exact facturé par les plateformes. Un don déclenche seulement le palier le plus élevé applicable. Les effets attendent dans une file persistante; un don GTA ne joue pas aussi dans les jeux web.

Actif : invincibilité, protection contre les dégâts et ivresse entretenue; interruption des tâches d’arrestation sans désactiver la police. Les effets roquettes/chute/voiture sont séquencés. Les voitures créées par ce mod sont nettoyées après 30 secondes; leur cible est actualisée toutes les deux secondes. Aucun véhicule ambiant n’est supprimé. Un effet voiture attend si le joueur est dans un véhicule.

## Fichiers et arrêt

Le seul fichier ajouté au jeu est `scripts/GtaLiveChaos.net.dll`. `Installer.ps1` sauvegarde une éventuelle ancienne version de ce fichier et vérifie les empreintes de navigation.

La file et le journal privés sont dans `%LOCALAPPDATA%/LiveStreamMetaverse/gta4/`. Ils ne sont pas publiés sur GitHub. La passerelle doit être active pour recevoir les dons; GitHub Pages seul ne les reçoit pas. Arrêter le mod par téléphone + L ou F10 restaure les protections et l’arme. Pour désinstaller, quitter GTA IV et retirer uniquement `GtaLiveChaos.net.dll`.

Le mod est réservé au mode histoire. Le code refuse le multijoueur.

## Affichage dans GTA

En haut à gauche : les trois derniers dons et le top 3 cumulatif des donateurs. Chaque ligne indique le pseudonyme, la quantité, le nom du cadeau et sa valeur de jeu. Une annonce précise aussi l'effet déclenché. Les essais sont identifiés TEST et exclus du classement. L'historique local permet de retrouver le classement après un redémarrage; aucun donateur ni historique privé n'est inclus dans le paquet publié.

L'ivresse native reste active pendant tous les effets. Le mod ne force pas une animation rigide à une main; les réactions physiques restent gérées par GTA IV. Les animations peuvent allonger les cinq secondes nominales de tirs. Consulter `VALIDATION.md` pour les limites réellement testées.

Le HUD affiche aussi la progression vers le repère et le décompte des effets. Le point A est la position à l'activation, ou au placement d'un nouveau repère. Le pourcentage compare la distance horizontale restante à la distance initiale; il peut baisser si tu t'éloignes et atteint 100 % à moins de huit mètres. Il ne représente pas la longueur routière du GPS. Le GPS existant est seulement accompagné de cet indicateur, sans modification. Les chronomètres utilisent le temps de jeu, donc respectent ses pauses.

`Build.ps1` recompile uniquement notre DLL avec le compilateur .NET de Windows et le ScriptHookDotNet déjà installé.

## Sources techniques

- API et signatures : https://github.com/HazardX/gta4_scripthookdotnet
- Natives GTA IV : https://wiki.gtaconnected.com/Client/Natives/IV

Les limitations ou résultats des essais sont consignés dans `VALIDATION.md`.
