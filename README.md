# Échelle du stress · Repère bien-être au travail

Un outil web de **prévention et de dialogue** autour de la santé mentale au travail.
Il présente une échelle en **5 niveaux** (de la sérénité à l'urgence) avec, pour
chacun, les signes observables, l'impact sur le travail et des **actions concrètes**
côté individuel et côté manager.

> ⚠️ **Cet outil est une aide à l'évaluation et au dialogue. Il ne remplace pas un
> diagnostic médical professionnel.**

Le site est **100 % statique** (aucun serveur, aucune base de données) et
**respectueux de la vie privée** : les éventuels repères enregistrés restent
uniquement dans le navigateur de l'utilisateur, rien n'est envoyé.

---

## ✨ Fonctionnalités

- **Échelle interactive** en 5 niveaux avec accordéon détaillé.
- **Auto-évaluation guidée** (« Me situer en 1 minute ») : 5 questions douces qui
  suggèrent un niveau, avec un repère de sécurité prioritaire.
- **Repère du jour** mémorisé localement + **fil des 7 derniers jours**.
- **Copier / partager** son repère (presse-papiers ou partage natif mobile).
- **Liens profonds** : `#niveau-3` ouvre directement le niveau 3.
- **Accessibilité** : navigation clavier, lecteurs d'écran, `prefers-reduced-motion`,
  fonctionne même **sans JavaScript** (contenu déplié).
- **Application installable (PWA)** et **disponible hors-ligne**.
- **Impression** propre (mise en page adaptée).

---

## 📁 Structure du projet

```
.
├── index.html              # Page et contenu
├── assets/
│   ├── styles.css          # Styles (design premium)
│   └── app.js              # Logique (échelle, questionnaire, mémoire locale…)
├── favicon.svg             # Icône
├── manifest.webmanifest    # Métadonnées de l'application installable
├── sw.js                   # Service worker (mode hors-ligne)
├── robots.txt
└── .nojekyll               # Sert les fichiers tels quels sur GitHub Pages
```

---

## 🔍 Aperçu en local

Le site fonctionne en **ouvrant simplement `index.html`** dans un navigateur.

Pour tester le mode hors-ligne / l'installation (PWA), un petit serveur local est
nécessaire (le service worker exige `http(s)`) :

```bash
# Python 3
python3 -m http.server 8080
# puis ouvrez http://localhost:8080
```

---

## 🚀 Mettre en ligne gratuitement (domaine permanent)

Trois options gratuites et fiables. **La plus simple ici est GitHub Pages**,
puisque le code est déjà sur GitHub.

### Option A — GitHub Pages (recommandé)

1. Fusionnez ce travail dans la branche `main` (via la Pull Request).
2. Sur GitHub : **Settings → Pages**.
3. Sous **Build and deployment → Source**, choisissez **Deploy from a branch**.
4. Sélectionnez la branche **`main`** et le dossier **`/ (root)`**, puis **Save**.
5. Après une minute, le site est en ligne à l'adresse :
   `https://<votre-utilisateur>.github.io/<nom-du-depot>/`

C'est une **adresse permanente et gratuite**. Pour brancher un nom de domaine
personnalisé, voir **Settings → Pages → Custom domain**.

### Option B — Netlify Drop (sans compte technique)

1. Allez sur <https://app.netlify.com/drop>.
2. Glissez-déposez le dossier du projet.
3. Le site est publié immédiatement sur une adresse `*.netlify.app` (gratuite et
   permanente). Vous pouvez la renommer dans les réglages du site.

### Option C — Cloudflare Pages

1. <https://pages.cloudflare.com> → **Create a project**.
2. Connectez le dépôt GitHub.
3. Build command : *(laisser vide)* — Output directory : `/`.
4. Déploiement automatique à chaque `push`, sur une adresse `*.pages.dev`.

### Un nom de domaine plus court ?

Les adresses ci-dessus sont déjà permanentes. Pour un nom plus court / gratuit,
vous pouvez aussi rattacher un domaine offert par des services comme
[js.org](https://js.org) (pour les projets open-source) ou un sous-domaine
[is-a.dev](https://is-a.dev), puis le configurer dans les réglages « domaine
personnalisé » de l'hébergeur choisi.

---

## ✏️ Modifier le contenu

- Le texte des 5 niveaux se trouve dans `index.html` (sections `<article class="lvl …">`).
- Les questions de l'auto-évaluation sont dans `assets/app.js` (tableau `QUESTIONS`).
- Les numéros d'urgence sont dans `index.html` (bloc `.sos`).

> 🔁 **Important après une mise à jour :** si le mode hors-ligne est actif,
> incrémentez la constante `VERSION` en haut de `sw.js` (`"v1"` → `"v2"`, …)
> pour que les visiteurs reçoivent bien la nouvelle version.

---

## 🔒 Vie privée & RGPD

- Aucun cookie, aucun traceur, aucune donnée envoyée à un serveur.
- Le « repère du jour » et le fil des derniers jours sont stockés **localement**
  (localStorage) et effaçables d'un bouton.
- Les polices sont chargées depuis Google Fonts. Pour un site public soumis au
  RGPD, vous pouvez **héberger les polices vous-même** afin d'éviter tout appel
  externe (amélioration optionnelle).

---

## 📞 Numéros utiles (France)

- **15** — SAMU (urgence médicale, 24h/24)
- **3114** — Numéro national de prévention du suicide (gratuit, 24h/24, 7j/7)
