# Nos Communs : l'interface

Code source de l'interface du site [partage.commun.win](https://partage.commun.win), où des
voisins se prêtent, se donnent et se vendent des objets. Projet bénévole et sans but commercial.

**Ceci est une version modifiée de [Communo](https://gitlab.com/communo)**, un logiciel libre
créé par Leny Bernard et ses contributeurs. Nos Communs est un projet distinct : ses erreurs ne
sont pas celles de Communo.

- Code d'origine : [gitlab.com/communo/front](https://gitlab.com/communo/front),
  version du 7 décembre 2026 (`b2737eaa`).
- Modifié depuis le 8 décembre 2026. Liste datée des changements :
  [MODIFICATIONS.md](MODIFICATIONS.md).
- Version publiée ici : celle mise en ligne le 21 décembre 2026.
- Présentation d'origine, en anglais : [README-communo.md](README-communo.md).

## Licence

[GNU GPL version 3](LICENSE.md), comme Communo. Vous pouvez utiliser, étudier, modifier et
redistribuer ce code dans les conditions de cette licence. Il est fourni **sans aucune garantie**.

## Construire l'interface

Il faut Docker et environ 4 Go de mémoire. Depuis ce dossier :

```
docker build -f nos-communs/Dockerfile \
  --build-context marque=nos-communs/marque \
  --build-arg NEXT_PUBLIC_API_URL=https://api.exemple.test \
  --build-arg NEXT_PUBLIC_SITE_URL=https://exemple.test \
  -t nos-communs-interface .
```

Cette commande suffit pour construire. Pour que la connexion fonctionne, ajoutez aussi les
réglages `NEXT_PUBLIC_KEYCLOAK_…` de votre propre service de connexion Keycloak.

- `nos-communs/Dockerfile` : les étapes de construction, et la liste de tous les réglages
  (`NEXT_PUBLIC_…`). Aucun n'est secret : ils se retrouvent dans les pages envoyées au navigateur.
- `nos-communs/marque/` : le nom et le logo « Nos Communs », appliqués pendant la construction.

L'interface a besoin de la partie serveur de Communo pour fonctionner :
[gitlab.com/communo/api](https://gitlab.com/communo/api). Le site utilise une version adaptée de
cette partie serveur. Certains écrans ajoutés ici ne marcheront donc pas avec la version d'origine.

## Ce dépôt

Il reçoit une copie du code à chaque mise en ligne. Le travail quotidien se fait ailleurs.
Une question, une erreur, une faille de sécurité : écrivez à contact@commun.win (pour une
faille, merci de ne pas la décrire publiquement).
