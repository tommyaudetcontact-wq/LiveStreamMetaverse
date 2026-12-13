# Vérifications du 13 décembre 2026

Configuration : GTA IV Complete Edition 1.2.0.59, ScriptHookDotNet 1.7.1.8 BETA et chargeur Complete Edition déjà présents.

- Compilation C# x86 réussie contre le chargeur existant.
- Chargement simultané avec DiscreetRouteIV confirmé dans le jeu et son journal.
- Empreintes SHA-256 identiques pour les deux DLL de navigation et son fichier INI.
- F10 active/désactive; ivresse et chute avec récupération observées.
- Voiture avec conducteur créée et dirigée vers le joueur. Les obstacles peuvent détourner sa trajectoire.
- HUD des dons, quantité, valeur et effet affiché dans GTA. Derniers dons et top 3 reconstruits depuis la file locale; tests exclus du classement.
- Six étoiles visibles; leur retrait lors de la désactivation est vérifié. Le délai complet de cinq minutes et une arrestation réelle restent à vérifier.
- L'ancien appel `Ped.ShootAt` provoquait une erreur mémoire dans cette installation. Il est retiré. La tâche `TASK_SHOOT_AT_COORD` avec mode 3 déclenche de vraies explosions sans cette erreur.
- Les tirs sont confirmés par consommation de munition; une animation/ragdoll peut retarder le tir. Le mod réessaie plutôt que de compter une roquette non tirée. La durée nominale est cinq secondes; elle peut augmenter si le moteur interrompt l'animation. Sécurité à vingt secondes.
- Essai extérieur final : cinq consommations de roquette confirmées en environ neuf secondes, sans erreur mémoire. Cette cadence ne garantit donc pas cinq secondes pile.
- HUD final observé dans le jeu : indication de repère absent, ivresse active et décompte de la voiture. La poursuite passe ensuite à trente secondes à la demande du joueur. Un trajet avec repère actif reste à vérifier.
- Aucune animation personnalisée à une main n'est fournie. L'ivresse native reste active pendant le lance-roquettes. La pose et les réactions Euphoria restent celles du moteur.
- Détection par numéro de téléphone indisponible dans ce chargeur Complete Edition. Téléphone + L est prévu; F10 reste le raccourci de secours vérifié.
- Les dons réels TikTok/Facebook n'ont pas encore été reçus pendant cette validation. TikFinity et la session Streamlabs doivent être connectés dans la régie.

Les essais n'enregistrent pas de sauvegarde de jeu. Aucun chargeur ni fichier GPS n'est remplacé.
