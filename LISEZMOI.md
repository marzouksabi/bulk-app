# Bulk : appli perso de prise de masse

Rappels de repas et de séances, cases à cocher, série de jours réussis et suivi du poids.
Ton suivi (cases cochées, pesées) reste sur le téléphone : il ne part jamais sur GitHub.

Deux façons de l'utiliser :

- **Version web sur iPhone** (conseillée) : le site est hébergé sur GitHub Pages et installé sur
  l'écran d'accueil. Un cron GitHub Actions envoie les notifications. Pas besoin du PC.
- **Expo Go** : l'appli tourne depuis le PC (`npx expo start`). Pratique pour développer.

## Version web sur iPhone

### 1. Mettre en ligne (une seule fois)

Le dépôt GitHub doit être **public** : GitHub Pages et les minutes d'Actions illimitées sont
gratuits seulement pour un dépôt public. Le code et les horaires des repas sont donc visibles,
mais pas ton poids ni ton suivi.

```powershell
cd C:\bulk-app; gh repo create bulk-app --public --source . --push
```
```powershell
gh api -X POST repos/{owner}/bulk-app/pages -f build_type=workflow
```
```powershell
Get-Content .secrets\vapid-private-key.txt | gh secret set VAPID_PRIVATE_KEY
```
```powershell
gh workflow run site.yml
```
(La dernière commande relance la mise en ligne : la première tentative, au moment du push, échoue
car GitHub Pages n'était pas encore activé.)

Le site se construit tout seul à chaque `git push` (workflow **Site**). Son adresse :
`https://<ton-pseudo>.github.io/bulk-app/`.

### 2. Installer sur l'iPhone

1. Ouvre l'adresse du site dans **Safari**.
2. Bouton **Partager** (carré avec une flèche) → **Sur l'écran d'accueil**.
3. Ouvre **Bulk** depuis sa nouvelle icône (les notifications ne marchent que comme ça).
4. **Réglages** → **Activer les notifications** → autorise.
5. **Copier le code**, puis sur GitHub : *Settings → Secrets and variables → Actions →
   New repository secret*. Nom : `PUSH_SUBSCRIPTION`, valeur : le code copié.
6. Test : *Actions → Rappels → Run workflow*. La notification arrive en moins d'une minute.

### 3. Changer les horaires

Modifie `config/rappels.json` sur GitHub (bouton crayon, ça marche aussi depuis l'iPhone).
Le site et les rappels prennent les nouveaux horaires en 2 ou 3 minutes.
Jours : `0` = dimanche, `1` = lundi … `6` = samedi. Heures au format `08:00`, heure de Paris.

### Ce qu'il faut savoir

- **Retard** : le cron de GitHub passe toutes les 10 minutes et prend souvent 5 à 15 minutes
  de retard. Un rappel en retard de plus de 75 minutes est abandonné.
- **Pas de doublon** : les rappels déjà envoyés dans la journée sont notés sur la branche `etat`.
- **60 jours** : GitHub peut couper un cron si le dépôt n'a eu aucune activité pendant 60 jours.
  Il prévient par e-mail ; il suffit alors de cliquer sur *Enable workflow* dans l'onglet Actions.
- **Abonnement expiré** (par exemple si tu supprimes l'icône et la remets) : le workflow échoue
  une fois et GitHub t'envoie un e-mail. Refais les étapes 4 et 5.
- **Supprimer l'icône efface ton suivi**, car il est stocké dans l'appli web sur l'iPhone.
- **Clés** : la clé publique est dans `config/push.json`. La clé privée est dans
  `.secrets/vapid-private-key.txt`, que git ignore. Pour en générer de nouvelles :
  `node scripts/generate-vapid.mjs`, puis remettre le secret `VAPID_PRIVATE_KEY` et refaire
  les étapes 4 et 5.

## Expo Go (avec le PC)

1. Installe **Expo Go** depuis l'App Store (gratuit, iOS 16.4 minimum).
2. Crée un compte gratuit sur https://expo.dev. Sur iPhone, Expo Go n'ouvre un projet que si
   le PC et l'appli sont connectés **au même compte Expo**.
3. Connecte le PC à ce compte (il demande ton e-mail et ton mot de passe) :
   ```powershell
   cd C:\bulk-app; npx expo login
   ```
4. Dans Expo Go sur l'iPhone, touche l'icône de compte et connecte-toi avec le même compte.
5. PC et iPhone sur le **même Wi-Fi**, puis sur le PC :
   ```powershell
   cd C:\bulk-app; npx expo start
   ```
6. Scanne le QR code avec l'appareil photo de l'iPhone.

Si le QR code ne marche pas (Wi-Fi d'école ou de résidence), lance `npx expo start --tunnel`.
Dans Expo Go, les rappels sont programmés dans le téléphone et sonnent même PC éteint, mais il faut
que `npx expo start` tourne pour **ouvrir** l'appli. Les horaires se règlent dans l'appli.

## Où modifier quoi

| Quoi | Fichier |
|---|---|
| Horaires, repas, jours de séance, pesée | `config/rappels.json` |
| Programme maison (2 haltères de 10 kg), phrases du jour | `src/data.js` |
| Texte des notifications (version web) | `scripts/send-reminders.mjs` |
| Texte des notifications (Expo Go) | `src/notifications.js` |
| Fréquence du cron | `.github/workflows/rappels.yml` |
| Couleurs (accent, verre) | `src/theme.js` |
| Fond d'ambiance | `scripts/make-background.py` → `assets/bg.jpg` |
| Graphiques | `src/charts.js` |
| Écrans | `src/screens/` |
