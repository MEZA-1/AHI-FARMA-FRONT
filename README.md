# AHI-FARMA — application mobile

Frontend mobile en HTML, CSS et JavaScript natifs, emballé pour Android avec Capacitor. L’interface démarre sur la connexion et ne présente ni URL, ni état technique, ni liste d’API.

## Fonctionnalités

- Connexion, création d’un compte client et inscription professionnelle avec justificatif.
- Espace professionnel bloqué jusqu’à la validation du compte par un administrateur.
- Notifications consultables, avec actions pour marquer un élément ou toute la liste comme lu.
- Accès aux fonctionnalités santé et aux espaces adaptés au rôle du compte.
- Interface responsive, navigation mobile et icônes SVG intégrées.

## Structure

```text
front-end/
├── .github/workflows/build-android.yml
├── mobile/
│   ├── www/                 # HTML, CSS et JavaScript
│   ├── capacitor.config.json
│   ├── package.json
│   └── package-lock.json
├── GUIDE.md                 # Prérequis et construction de l’APK
└── README.md
```

Le backend n’a pas été modifié. Les informations de contrat et les chemins techniques restent internes à l’application; ils ne sont pas affichés à l’utilisateur.

Consultez [GUIDE.md](./GUIDE.md) pour les prérequis, le build local et la génération de l’APK avec GitHub Actions.
