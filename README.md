# bonnes-affaires

Page « Trouvailles » d'Adil et Zoé : gratuit et bonnes affaires du Grand Vancouver.

- Cinq pages, même menu et même allure (`commun.css`, clair et sombre, sans police ni bibliothèque extérieure) :
  `carte.html` (La carte au trésor : une croix par trouvaille, et la tournée), `pile.html` (La cueillette : les trouvailles du moment, une fiche à la fois, triées au pouce),
  `liste.html` (Notre liste : alertes des deux derniers jours, ce qu'on veut, veille de prix), `index.html` (Trouvailles : le fil
  refait trois fois par jour, rabais, liquidations, recherches) et `reglages.html` (Réglages).
- Accès sans code à retenir (`acces.js`) : le lien d'une notification connecte l'appareil ; sinon la page envoie un lien et un
  code à 6 chiffres sur le cell. Sur l'iPhone, Safari et l'app installée sont deux appareils.
- « J'en parle à Zoé / à Adil » (seul message entre les deux) passe par la fonction `trouvailles-rapide`, qui envoie la notification par la base
  (les sujets ntfy ne sont pas dans ce dépôt public).
- `sw.js` : à chaque changement de `commun.css` ou d'`acces.js`, monter le numéro `?v=` dans les cinq pages, dans `BASE` et dans `CACHE`.
- `icons/notif-192.png` : icône des notifications (la feuille seule, lisible en petit) ; `icon-192.png` reste l'icône de l'app.

## Installer sur le cell

- iPhone : ouvrir la page dans Safari, bouton Partager, « Sur l'écran d'accueil ».
- Android : ouvrir la page dans Chrome, menu ⋮, « Installer l'application ».

L'app s'ouvre alors plein écran, avec son icône, reste lisible hors ligne (dernière version vue) et se met à jour toute seule quand on y revient.
