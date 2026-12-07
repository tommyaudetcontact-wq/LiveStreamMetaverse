# LiveStream Metaverse

Régie commune des jeux du live, dont Nova Live Stream.

- Régie : https://tommyaudetcontact-wq.github.io/LiveStreamMetaverse/
- Nova et téléphones : https://tommyaudetcontact-wq.github.io/NovaLiveStream/

## Démarrer
1. Installer Node.js 24 LTS, puis ouvrir Lancer.bat sur l’ordinateur du stream. Garder sa fenêtre ouverte. Le serveur reste lié à 127.0.0.1 : aucun port à exposer à Internet.
2. Dans la régie publique, cliquer Relier la passerelle locale. Autoriser l’accès au réseau local si le navigateur le demande. La fenêtre locale remet une clé temporaire à cette régie uniquement.
3. TikTok : garder TikFinity Desktop ouvert sur @flamingo_jon, sélectionner TikFinity puis Connecter TikTok.
4. Facebook : coller manuellement la clé Socket API Streamlabs avant le show et cliquer Connecter Facebook. Elle reste en mémoire du processus, jamais publiée ni sauvegardée.
5. Activer la webcam si nécessaire, choisir un mode, puis Plein écran.

Alternative : http://localhost:8765/ fonctionne sans l’étape de liaison, avec la même régie. Si le port est occupé, fermer l’ancienne passerelle avant de démarrer celle-ci.

## Nova
Choisir Nova dans Mode de jeu, puis Créer / reprendre le salon. Le QR affiché pointe toujours vers NovaLiveStream en HTTPS. Les viewers et le streamer rejoignent avec leur téléphone, jusqu’à 32 joueurs au total. Les mains privées restent sur les téléphones. L’écran hôte reste ouvert et la régie n’envoie aucune commande de cartes à leur place.

Les dons reçus pendant Nova sont conservés en réserve, avec leur identité et leur valeur, et redeviennent disponibles dans les autres modes. Ils ne modifient pas les règles de Nova. Le classement reste commun. Ne pas faire fonctionner deux régies en parallèle : chaque régie recevrait les événements du live.

Le passage d’un mode à un autre conserve les cadeaux non joués; Nouveau stream remet les classements à zéro seulement sur demande. La réserve est enregistrée dans le navigateur.

## Hébergement et limites
GitHub Pages héberge public/; il ne peut pas exécuter le connecteur Node TikTok/Streamlabs. La passerelle locale reste nécessaire pour ces dons. La clé de liaison est temporaire, stockée uniquement pour l’onglet, et doit être renouvelée après un redémarrage du serveur.

Nova utilise WebRTC/PeerJS. Un réseau bloquant les connexions directes peut nécessiter un relais TURN. Les tests simulés à 32 joueurs ne garantissent pas la capacité de chaque réseau ou appareil.

Zombie Arcade est volontairement hors de cette version. Les dépôts originaux uno et ZombieArcade ne sont pas modifiés.

## Développement
Source canonique de la régie : public/. Backend local : server.cjs, live-events.cjs, bridge-auth.cjs. Tests : npm test. Chaque mise à jour est publiée par le workflow GitHub Pages après push sur main.

## BD participative
Ouvrir `?game=comic`. Quatre histoires originales de trois pages verticales (9:16), trois bulles par page et neuf numéros par histoire. Le cadre de diffusion reprend Tetris/Nova : BD à gauche, webcam et classement partagé à droite. Les illustrations proviennent de l’outil imagegen intégré et résident dans `public/assets/comics-v2/`.

Un événement de don reçu pendant ce mode devient un crédit BD unique. Dès 25 cents de jeu (conversion TikTok/Facebook existante), il est prioritaire; en dessous il reste une proposition. Le donateur TikTok écrit `1 son texte` (numéros 1 à 9, 180 caractères maximum). Le numéro désigne la bulle dans l’histoire sélectionnée à la réception de sa proposition. Les commentaires juste avant le don sont rapprochés pendant 60 secondes. Aucun texte ne s’affiche sans validation de la régie. Les commentaires Facebook ne sont pas fournis par Streamlabs : sélectionner le don et saisir son texte manuellement.

Refuser, demander une nouvelle proposition, modifier une bulle ou remplacer explicitement son contenu sont des actions réversibles. Annuler/rétablir applique des changements ciblés; les nouveaux dons ne disparaissent pas avec un ancien instantané. Sessions, propositions, textes, positions et historique restent en stockage local. L’export JSON sauvegarde la session. Les cadeaux réservés des autres modes et le top 3 restent indépendants. Un don déjà accepté ne peut pas remplir une seconde bulle.

Les bulles peuvent être déplacées à la souris; leur taille et police se règlent dans « Personnaliser la page ». La caméra garde les réglages partagés Tetris/Nova. Les textes sont insérés comme texte simple, jamais comme HTML.

Les histoires révisées suivent des situations cohérentes : souper raté, super-héros maladroit dans un parc, évier bouché et joueur absorbé par un stationnement virtuel. Les 36 zones de texte sont calibrées sur les blancs réels des illustrations, avec un rectangle entièrement contenu dans chaque bulle. Les éléments HTML sont transparents : aucun second ovale ne masque le dessin. Les anciennes positions personnalisées sont ignorées pour la nouvelle série, sans effacer les textes, dons ou historiques. Le bouton « Réaligner cette zone sur le dessin » rétablit la zone mesurée et reste annulable.
