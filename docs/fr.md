# Genie Aladdin Connect

Ouvrez, fermez et surveillez vos portes de garage Genie Aladdin Connect depuis Gladys.

## Installation

Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes, cherchez **Genie Aladdin Connect** et cliquez sur **Installer**. Attendez le démarrage du conteneur.

## Configuration

Ouvrez l'onglet **Configuration** et saisissez l'e-mail et le mot de passe de votre compte Aladdin Connect. Le bouton **Tester la connexion** les vérifie. L'intervalle de rafraîchissement est d'une minute minimum. Seules les portes de votre compte sont gérées (pas les portes partagées) et tout passe par le cloud : sans internet, les portes ne sont plus visibles ni commandables. Le champ _Adresse de l'API_ contient le point d'accès du cloud ; gardez sa valeur par défaut.

## Utilisation

Ouvrez l'onglet **Découverte** : chaque porte du compte est proposée comme appareil avec trois fonctions : la porte (ouvrir/fermer), un capteur _ouverte_ (actif dès que la porte n'est pas totalement fermée) et, si l'ouvreur la remonte, le niveau de la batterie de secours. Ajoutez-les à vos tableaux de bord et scènes. L'état est lu une fois par minute au plus (Gladys interroge chaque minute) ; une commande affiche aussitôt _ouverture_ ou _fermeture_ et la lecture suivante la confirme.

## Scènes et tableaux de bord

**Déclencheur** _Porte de garage ouverte ou fermée_ : émis quand une porte a fini de s'ouvrir ou de se fermer (pas au redémarrage, ni pendant le mouvement). Filtrez par porte et par nouvel état ; la scène reçoit les variables `door` et `state`.

**Actions** _Ouvrir une porte de garage_ et _Fermer une porte de garage_ : envoient la commande à la porte choisie et renvoient son nom et son état.

**Widget** _Portes de garage_ : état de chaque porte (quatre au plus) avec un bouton ouvrir ou fermer. L'ouverture demande une confirmation.

Ouvrir une porte de garage depuis une scène est un acte physique : vérifiez qui peut lancer vos scènes.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-genie-aladdin-connect/issues). Ne publiez jamais votre mot de passe ou un jeton dans une issue.
