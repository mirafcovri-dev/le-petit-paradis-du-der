# Le petit Paradis du Der

Site de location et moteur de réservation directe pour un mobil-home situé au PRL de la Forêt, sur la presqu'île de Larzicourt, au bord du Lac du Der.

- **Site public** : présentation, galerie photo, disponibilités, prix détaillé, demande de réservation, page personnelle du voyageur.
- **Espace propriétaires** (`/admin`) : tableau de bord, planning, réservations, tarifs, synchronisation Airbnb, logistique, paramètres. Conçu pour le téléphone.
- **Calendriers** : lecture du calendrier Airbnb et export des dates réservées ici, au format iCal.

> Les tarifs et réservations installés au départ sont **fictifs** et signalés comme tels, sur le site et dans l'administration.

## Sommaire

1. [Technologies](#technologies)
2. [Prérequis](#prérequis)
3. [Installation](#installation)
4. [Premiers réglages](#premiers-réglages)
5. [Commandes](#commandes)
6. [Base de données](#base-de-données)
7. [Travailler sur plusieurs ordinateurs](#travailler-sur-plusieurs-ordinateurs)
8. [Sauvegarde et restauration](#sauvegarde-et-restauration)
9. [Mise en production](#mise-en-production)
10. [Synchronisation Airbnb](#synchronisation-airbnb)
11. [E-mails et paiement](#e-mails-et-paiement)
12. [Passer à PostgreSQL ou Supabase](#passer-à-postgresql-ou-supabase)
13. [Sécurité](#sécurité)
14. [Données personnelles (RGPD)](#données-personnelles-rgpd)
15. [Textes et apparence](#textes-et-apparence)
16. [Photos](#photos)
17. [Organisation du code](#organisation-du-code)

## Technologies

Next.js (App Router), React, TypeScript strict, Tailwind CSS, Prisma et SQLite, Zod, ical.js, Nodemailer, Stripe, Leaflet et OpenStreetMap, Vitest, ESLint.

## Prérequis

- [Node.js](https://nodejs.org) 22.12 ou plus récent (version LTS conseillée)
- [Git](https://git-scm.com)

## Installation

```bash
git clone https://github.com/mirafcovri-dev/le-petit-paradis-du-der.git
cd le-petit-paradis-du-der
npm install
npm run setup
npm run db:init
npm run admin:create
npm run dev
```

- `setup` crée le fichier `.env` et génère les secrets.
- `db:init` crée la base et y place des données de démonstration.
- `admin:create` crée un compte propriétaire. La commande demande la valeur `ADMIN_SETUP_SECRET` du fichier `.env`, puis un mot de passe qui ne s'affiche pas. Aucun compte n'existe par défaut. Relancez la commande pour un second compte.

Le site s'ouvre sur <http://localhost:3000>, l'administration sur <http://localhost:3000/admin>.

## Premiers réglages

À faire dans l'administration avant toute ouverture au public :

1. **Paramètres** : supprimer les données de démonstration.
2. **Tarifs** : saisir les vrais prix, le ménage, la taxe de séjour et l'acompte, puis choisir « Ce sont mes vrais tarifs ».
3. **Paramètres** : coordonnées, horaires d'arrivée et de départ, infos pratiques (commerces, stationnement), informations légales, conditions d'annulation, fiche d'accueil. Le site n'affiche les horaires qu'une fois les « Règles du séjour » enregistrées, et le stationnement que s'il est renseigné.
4. **Synchronisation Airbnb** : coller l'adresse du calendrier Airbnb, puis copier l'adresse d'export dans Airbnb.

Vérifiez aussi auprès de la mairie et du PRL les règles qui s'appliquent à la location (déclaration, enregistrement, taxe de séjour, règlement du parc). Les pages légales fournies sont une base de travail, pas un avis juridique.

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Démarre le site en développement |
| `npm run build` puis `npm run start` | Construit et démarre la version de production |
| `npm run check` | Types, ESLint et tests |
| `npm run db:migrate` | Applique les migrations, sans donnée de démonstration |
| `npm run db:migrate:dev` | Crée une migration après une modification du schéma |
| `npm run db:seed` | Ajoute les données de démonstration manquantes |
| `npm run db:reset-demo` | Recrée les données de démonstration |
| `npm run db:clear-demo` | Supprime les données de démonstration |
| `npm run db:backup` | Sauvegarde la base |
| `npm run db:restore -- backups/fichier.db` | Restaure une sauvegarde |
| `npm run admin:create` | Crée un compte propriétaire |
| `npm run images` | Régénère les photos du site à partir des originaux |

## Base de données

SQLite, dans le fichier indiqué par `DATABASE_URL` (par défaut `prisma/dev.db`). Le schéma se trouve dans `prisma/schema.prisma`.

- Les montants sont des entiers en centimes, jamais des nombres à virgule.
- Les dates de séjour sont des jours (`AAAA-MM-JJ`), et le jour de départ n'est pas une nuit occupée.
- Une nuit ne peut exister qu'une fois dans la table `OccupiedNight`. Deux demandes simultanées ne peuvent donc pas obtenir la même nuit : la base refuse la seconde.

## Travailler sur plusieurs ordinateurs

GitHub synchronise **le code et l'historique des migrations**. Il ne synchronise **pas** :

- la base SQLite, donc ni les réservations, ni les tarifs, ni les comptes ;
- le fichier `.env` et ses secrets ;
- les sauvegardes.

Sur un autre ordinateur :

```bash
git pull
npm install
npm run db:migrate
```

À la première installation, suivez la section [Installation](#installation) : chaque ordinateur a son propre `.env` et sa propre base.

**Ne versionnez jamais la base SQLite dans Git.** Un fichier de base actif ne se fusionne pas, peut s'abîmer et contient des données privées. Ne le placez pas non plus dans un dossier OneDrive, Dropbox ou Google Drive synchronisé.

Pour partager les mêmes réservations, il faut **une seule base centrale** : soit le site en ligne, que chacun utilise depuis `/admin`, soit PostgreSQL. Pour un simple transfert ponctuel, utilisez une sauvegarde et copiez aussi `AUTH_SECRET` et `ICAL_FEED_SECRET`, sinon les codes chiffrés et l'adresse d'export ne seront plus valables.

## Sauvegarde et restauration

```bash
npm run db:backup
```

La copie est vérifiée puis placée dans `backups/`. La commande fonctionne pendant que le site tourne. Gardez les copies hors du serveur, dans un endroit protégé, avec une copie séparée de `AUTH_SECRET` et `ICAL_FEED_SECRET`. Une sauvegarde par jour est un bon rythme.

Pour restaurer, **arrêtez le site**, puis :

```bash
npm run db:restore -- backups/petit-paradis-AAAA-MM-JJ-HH-MM-SS.db
npm run db:migrate
npm run start
```

La base remplacée est d'abord mise de côté dans `backups/`.

## Mise en production

Avec SQLite, il faut **un seul serveur Node.js toujours actif et un disque persistant** (VPS, ou hébergeur proposant un volume). Les plateformes serverless comme Vercel effacent le disque : elles demandent PostgreSQL.

1. Récupérez le code et lancez `npm ci`.
2. Lancez `npm run setup`, puis renseignez dans `.env` :
   - `APP_URL` avec l'adresse définitive en `https://` ;
   - `DATABASE_URL` vers un fichier du disque persistant.
3. `npm run db:migrate` (et non `db:init`, qui ajouterait des données fictives).
4. `npm run admin:create`, puis saisissez vos tarifs : sans tarif, aucune date n'est réservable.
5. `npm run build`, puis `npm run start` sous un gestionnaire de processus (systemd, PM2…).
6. Placez devant le site un proxy HTTPS (Caddy, Nginx…). Il doit transmettre l'en-tête `Host` d'origine et placer l'adresse réelle du visiteur à la fin de `X-Forwarded-For` : elle sert à limiter les essais de mot de passe.

HTTPS est indispensable : le cookie de connexion n'est transmis que sur une connexion sécurisée. `APP_URL` sert à composer les liens envoyés aux voyageurs, l'adresse d'export iCal et le plan du site : mettez l'adresse définitive.

Le serveur vérifie chaque minute s'il faut lire Airbnb, libérer une demande expirée ou effacer d'anciennes données. Pour confier cette tâche à un planificateur externe, mettez `DISABLE_INTERNAL_SCHEDULER="true"` et appelez régulièrement `/api/cron/sync` avec l'en-tête `Authorization: Bearer <CRON_SECRET>`.

## Synchronisation Airbnb

**Airbnb → site.** Dans `/admin/synchronisation`, collez l'adresse iCal privée fournie par Airbnb. Elle est chiffrée et n'est plus jamais affichée. La lecture se répète à la fréquence choisie (une heure par défaut), et le bouton « Synchroniser maintenant » la lance tout de suite. Chaque lecture est consignée, y compris les échecs.

**Site → Airbnb.** Copiez l'adresse d'export dans Airbnb. Elle ne contient que des dates. En cas de fuite, créez-en une nouvelle : l'ancienne cesse aussitôt de fonctionner.

**Limites à connaître :**

- iCal n'est pas instantané. Airbnb relit le calendrier à son propre rythme, parfois après plusieurs heures. Entre-temps, une double réservation entre les deux sites **reste possible**. Le site la détecte et la signale, il ne peut pas l'empêcher. Pour un séjour proche, fermez aussi les dates dans Airbnb.
- Airbnb ne transmet que des dates, sans nom ni montant. Ses revenus ne figurent donc pas dans le tableau de bord.
- Si la lecture échoue, les dernières dates connues restent bloquées. Si le calendrier revient vide, le site attend une seconde lecture avant de libérer les dates.
- Airbnb ne peut pas lire une adresse `localhost` : l'export ne fonctionne qu'une fois le site en ligne.

## E-mails et paiement

**E-mails.** Remplissez les variables `SMTP_*`. Sans elles, aucun message ne part : les textes sont enregistrés avec la mention « non envoyé » et restent lisibles sur la fiche de la réservation.

**Stripe, facultatif.** Sans clés, le site fonctionne en demande de réservation et l'acompte se règle hors ligne. Pour l'activer :

1. Commencez avec une clé de test, `STRIPE_SECRET_KEY="sk_test_…"`.
2. Créez dans Stripe un webhook vers `https://votre-domaine/api/stripe/webhook` pour les événements `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired` et `charge.refunded`.
3. Copiez le secret du webhook dans `STRIPE_WEBHOOK_SECRET`.

L'acompte n'est demandé qu'après l'accord des propriétaires. Un paiement n'est noté comme reçu qu'à la réception d'un message signé par Stripe. Faites un paiement et un remboursement de test avant de passer en clé réelle. Une réservation calculée avec des tarifs de démonstration ne peut pas être payée en mode réel.

## Passer à PostgreSQL ou Supabase

1. `npm install @prisma/adapter-pg`
2. Dans `prisma/schema.prisma`, remplacez `provider = "sqlite"` par `provider = "postgresql"`.
3. Dans `src/lib/prisma.ts`, remplacez l'adaptateur par `new PrismaPg({ connectionString: env.databaseUrl })`.
4. Dans `.env`, mettez l'adresse PostgreSQL dans `DATABASE_URL`. Avec Supabase, prenez la connexion directe ou le pooler en mode session pour les migrations.
5. Mettez de côté `prisma/migrations`, dont le SQL est propre à SQLite, puis lancez `npx prisma migrate dev --name init`.
6. Transférez les données, par exemple avec [pgloader](https://pgloader.io), après une sauvegarde. Contrôlez le nombre de lignes de chaque table.
7. Lancez `npm run check`. Les tests utilisent un fichier SQLite : adaptez `tests/global-setup.ts` et `vitest.config.mts` pour viser une base PostgreSQL de test.

Les règles métier ne changent pas : l'unicité des nuits est garantie par une clé primaire, dans les deux systèmes. `db:backup` et `db:restore` ne concernent que SQLite. Avec PostgreSQL, utilisez `pg_dump` et `pg_restore`. Avec Supabase, ne donnez pas accès à ces tables par l'API publique.

## Sécurité

- Mots de passe hachés avec scrypt, 12 caractères au minimum, essais limités par compte et par adresse IP.
- Sessions en base, cookie `HttpOnly`, `SameSite=Lax` et `Secure` en production.
- Session vérifiée dans chaque page et chaque action de l'administration. Un test automatique le contrôle.
- Prix et disponibilités recalculés sur le serveur. Un montant modifié dans le navigateur est refusé.
- Adresse Airbnb, code Wi-Fi et code de la boîte à clés chiffrés (AES-256-GCM).
- Lecture des calendriers protégée contre l'accès au réseau interne.
- Politique de sécurité du contenu (CSP) avec nonce, vérification de l'origine des formulaires, journal des actions sensibles.

Ne publiez jamais `.env`, la base ni les sauvegardes. Si un secret fuit, remplacez-le. Changer `AUTH_SECRET` oblige à ressaisir l'adresse Airbnb et les codes du logement, et invalide les liens envoyés aux voyageurs.

## Données personnelles (RGPD)

Les propriétaires sont responsables du traitement.

| Donnée | Conservation |
| --- | --- |
| Coordonnées d'un voyageur et e-mails liés | Anonymisées 36 mois après le départ (réglable de 1 à 60 mois) |
| Dates et montants d'un séjour | Conservés sans les coordonnées, pour la comptabilité |
| Messages du formulaire de contact | Effacés après un an |
| Empreintes d'adresses IP (anti-abus) | Effacées en quelques heures |
| Sessions des propriétaires | 14 jours |

À faire de votre côté :

- choisir une durée de conservation justifiée, et la vérifier avec votre comptable pour les pièces comptables ;
- compléter les mentions légales et tenir un registre des traitements simplifié ;
- répondre sous un mois aux demandes d'accès, de correction ou d'effacement ;
- supprimer aussi les anciennes sauvegardes, qui contiennent les mêmes données ;
- prévenir la CNIL sous 72 heures en cas de fuite présentant un risque pour les personnes.

Le site ne dépose aucun cookie publicitaire ou statistique. La carte OpenStreetMap ne se charge qu'après un clic. Voir les [ressources de la CNIL](https://www.cnil.fr/fr/rgpd-par-ou-commencer).

## Textes et apparence

- Chaque page publique a son dossier dans `src/app/(public)/` : accueil (`page.tsx`), `le-mobil-home`, `galerie`, `lac-du-der`, `infos-pratiques`, `a-propos`, `reservation`. Les équipements sont dans `src/content/home.ts` et les activités du lac dans `src/content/lake.ts`.
- Les couleurs et les polices se règlent à un seul endroit : le bloc `@theme` de `src/app/globals.css`. Juste en dessous, les « ambiances » donnent sa teinte à chaque page (`data-ambiance="bois"`, `"lac"`, `"terre"` ou `"foyer"`).
- Les dessins du lac sont des SVG écrits dans `src/components/illustrations/scenes.tsx`. Pour les remplacer par de vraies photos, ajoutez-les dans `src/config/photos.ts` puis utilisez `PhotoFigure` dans la page du lac.
- Les animations sont au nombre de deux : un fondu entre les pages (`src/app/(public)/template.tsx`) et l'apparition des blocs au défilement (`src/components/ui/reveal.tsx`). Elles sont désactivées si l'appareil demande moins de mouvements.

## Photos

Les originaux restent dans `public/images/`. Les versions du site, dans `public/images/site/`, sont produites par `npm run images` et décrites dans `src/config/photos.ts`.

La photo extérieure d'origine montre deux panneaux immobiliers, avec des numéros de téléphone et un portrait, ainsi qu'une plaque d'immatriculation. Elle n'est **pas** versionnée : seule sa version retouchée est publiée. Sans l'original, `npm run images` ne peut pas la recréer. Retirez aussi l'original du dossier `public/` avant une mise en ligne par copie de fichiers.

## Organisation du code

```text
prisma/            schéma, migrations, données de démonstration
scripts/           installation, comptes, sauvegardes, photos
src/app/(public)   pages du site
src/app/admin      espace propriétaires et ses actions
src/app/api        disponibilités, devis, réservations, iCal, Stripe, tâches planifiées
src/components     interface
src/services       règles métier et accès aux données
src/lib            dates, prix, iCal, sécurité, validation
tests/             prix, réservations, iCal, paiement, sécurité, permissions
```
