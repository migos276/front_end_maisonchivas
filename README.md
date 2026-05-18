<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Frontend Maison Chivas

Ce projet est un frontend Vite/React configure pour fonctionner avec le backend Maison Chivas.

## Lancer en local

Prerequis: Node.js

1. Installer les dependances:
   `npm install`
2. Copier `.env.example` si besoin et ajuster les variables
3. Lancer le front:
   `npm run dev`

En local, le backend par defaut est `http://localhost:8000`.

## Deploiement production

Le script [`install.sh`](/home/ghost/Bureau/chivas/app/front_end/install.sh) deploie ce frontend sur `maisonchivas.com`, configure Nginx, active HTTPS via Certbot, et ecrase le site actuellement servi sur ce domaine.

Valeurs par defaut du script:

- Frontend public: `https://maisonchivas.com`
- Backend proxy: `https://backend.maisonchivas.com`
- Proxy Nginx sur `/api`, `/media` et `/static`

Execution:

```bash
sudo bash install.sh
```

Variables optionnelles:

```bash
sudo DOMAIN=maisonchivas.com \
WWW_DOMAIN=www.maisonchivas.com \
BACKEND_ORIGIN=https://backend.maisonchivas.com \
EMAIL=admin@maisonchivas.com \
bash install.sh
```
