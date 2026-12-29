# Site web de JCI Maamoura

Site en français, arabe et anglais, en HTML, CSS et un peu de JavaScript. Il n'y a rien à installer sauf [Node.js](https://nodejs.org) (version 18 ou plus), utile seulement pour modifier le contenu.

Pour voir le site : ouvrez `docs/index.html` dans un navigateur.

## Où se trouve quoi

| Dossier | Contenu |
|---|---|
| `content/settings.json` | Téléphone, e-mail, réseaux sociaux, chiffres clés, équipe, partenaires, formulaire |
| `content/texts.json` | Textes des pages et des boutons |
| `content/featured.json` | Les actions mises en avant (les 4 premières sont sur l'accueil) |
| `content/years/` | Un fichier par année |
| `src/images/` | Photos et logos |
| `src/style.css`, `src/script.js` | Apparence et comportement |
| `docs/` | Le site fini, à mettre en ligne |

**Ne modifiez rien dans `docs/`** : ce dossier est effacé et recréé à chaque construction.

## Modifier le site

1. Modifiez un fichier dans `content/` (chaque texte existe en `fr`, `ar` et `en`).
2. Dans le dossier du projet, lancez `node build.js`.
3. Ouvrez `docs/index.html` pour vérifier, puis remettez `docs/` en ligne.

Si une photo manque, la commande affiche son nom.

### Ajouter une action

Ouvrez le fichier de l'année et ajoutez un bloc dans `actions` :

```json
{
  "date": { "fr": "12 mars 2026", "ar": "12 مارس 2026", "en": "12 March 2026" },
  "title": { "fr": "Titre", "ar": "العنوان", "en": "Title" },
  "text": { "fr": "Une ou deux phrases.", "ar": "جملة أو جملتان.", "en": "One or two sentences." },
  "photos": [
    { "file": "ma-photo.jpg", "alt": { "fr": "Ce que montre la photo", "ar": "وصف الصورة", "en": "What the photo shows" } }
  ],
  "facts": [
    { "label": { "fr": "Avec", "ar": "مع", "en": "With" }, "value": { "fr": "La municipalité", "ar": "البلدية", "en": "The municipality" } }
  ]
}
```

- Mettez la photo dans `src/images/` : 1 à 6 photos par action, environ 1200 pixels de large, sans espace ni accent dans le nom du fichier.
- Pour une action importante, ajoutez `"important": true` : elle s'affiche en grand sur la page de l'année.
- Sans photo, laissez `"photos": []` : l'action s'affiche en simple ligne de texte.

Le fichier d'une année peut aussi contenir `members` (vie des membres), `trainings` (formations), `meetings` (rencontres JCI) et `board` (le bureau). `2026.json` les utilise toutes : prenez-le comme exemple.

Le dossier `media/` (rapports, budgets) reste sur votre ordinateur : il n'est jamais envoyé sur GitHub.

### Ajouter une année

Copiez un fichier de `content/years/`, par exemple `2024.json` en `2022.json`, puis changez `year` et le contenu. Une année apparaît sur le site dès qu'elle contient au moins une action. `2023.json` existe déjà et attend ses actions.

`"planned": true` signale un programme à venir. Retirez cette ligne de `2027.json` quand les actions auront eu lieu.

### Afficher l'équipe

Dans `content/settings.json`, remplissez `team` (nom, rôle, nom du fichier photo). La section apparaît sur la page « À propos » dès qu'un nom est rempli.

## Formulaire de recrutement

Les boutons « Devenir membre » ouvrent le formulaire Google indiqué dans `memberForm` (`content/settings.json`). Chaque année, remplacez ce lien par le nouveau. Si les inscriptions sont fermées, mettez `""` : les boutons mènent alors à la page Contact.

## Activer le formulaire

Pour l'instant, le bouton du formulaire ouvre WhatsApp avec le message déjà écrit. Pour recevoir les messages par e-mail :

1. Créez un compte gratuit sur [formspree.io](https://formspree.io), puis un formulaire avec l'adresse de JCI Maamoura.
2. Formspree donne une adresse comme `https://formspree.io/f/abcdwxyz`. Copiez la fin (`abcdwxyz`) dans `formspreeId`, dans `content/settings.json`.
3. Lancez `node build.js`, remettez le site en ligne et envoyez un message de test.

## Mettre en ligne gratuitement

Le site est prévu pour GitHub Pages : gratuit, sans nom de domaine, à l'adresse `https://issaam11.github.io/jci-maamoura-web-site/`.

**Première fois**

1. Le dépôt doit être public (*Settings > General > Change repository visibility*).
2. Dans *Settings > Pages*, choisissez *Deploy from a branch*, la branche `main` et le dossier `/docs`, puis *Save*.

**Mettre à jour le site**

Lancez `node build.js`, puis enregistrez et envoyez les changements :

```
git add -A
git commit -m "Mise à jour du site"
git push
```

Si l'adresse change, écrivez la nouvelle dans `siteUrl` (`content/settings.json`) et relancez `node build.js`. Elle sert à l'image d'aperçu sur Facebook et WhatsApp, et aide Google à trouver les trois langues.

## Licence

- **Code** (`build.js`, `src/style.css`, `src/script.js` et la structure des pages) : open source, sous [licence MIT](LICENSE). Vous pouvez le réutiliser et le modifier.
- **Photos, textes et logos** (`content`, `src/images` et leurs copies dans `docs`) : non couverts par la licence MIT. Ils appartiennent à JCI Maamoura, à la JCI, à ses partenaires ou à leurs auteurs. Ne les réutilisez pas sans autorisation.
- **Police Readex Pro** (`src/fonts`) : SIL Open Font License 1.1.
