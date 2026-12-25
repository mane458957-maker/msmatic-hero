# MS Matic : hero animé au scroll

Démo pour validation client. Film de 161 images piloté par le scroll, avec jauge d'essence.

- `index.html` : textes et bloc à copier dans Divi (entre les deux commentaires)
- `css/hero.css` : styles, tous préfixés `msh`. `--track` règle la longueur du scroll
- `js/hero.js` : scroll, textes, jauge d'essence, compteur. `STOPS` règle la durée de chaque étape, `FULL` le moment où la jauge est pleine
- `js/scene-images.js` : affiche les images selon le scroll : `img/film/` (1600 px) ou `img/film-m/` (1000 px, téléphones), puis `img/film-hd/` (2880 px) dès que le scroll s'arrête. `COUNT` = nombre d'images
- `img/masque/` : silhouette de la voiture, pour que les titres sortent de derrière elle (`MASKS` = images concernées, `FROM` et `RISE` dans `hero.js` = départ et durée)

## Crédit obligatoire
This work is based on "Mercedes-Benz s63 Coupe Brabus 800" (https://sketchfab.com/3d-models/mercedes-benz-s63-coupe-brabus-800-1b79ffa597de49d188537b3f40aa8b50) by Black Snow (https://sketchfab.com/BlackSnow02) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
