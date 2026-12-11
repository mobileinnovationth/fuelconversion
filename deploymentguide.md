# Deployment Guide (Frontend)

The full guide (server, API, database, first-run setup, troubleshooting) is in the API repo:
**`api-fuelconversion/deploymentguide.md`**. This page covers the frontend part.

## Server information

| Item | Value |
|------|------|
| Server | `gensv01` |
| SSH | `ssh -p 22 miadmin@192.168.10.7` |
| Frontend path | `/ITPv3AdditainalSystem/Fuelconversion/fuelconversion` |
| API path | `/ITPv3AdditainalSystem/Fuel_API/api-fuelconversion` |
| API URL | `https://api-fuelconversion.mobileinnovation.asia/api/v1` |

> ⚠️ **Always deploy the frontend and the API together.** The frontend signs in with a token from the API:
> - new frontend + old API → login fails with "เซิร์ฟเวอร์ไม่ได้ส่ง access token กลับมา"
> - old frontend + new API → every request except login returns 401
>
> Deploy the API first (see the API repo guide), then the frontend, in the same round.

---

## 1. `.env` (first deploy, or when the API URL changes)

`.env` is not in git. Create it in the frontend folder:

```bash
cd /ITPv3AdditainalSystem/Fuelconversion/fuelconversion
nano .env
```

```
VITE_API_URL=https://api-fuelconversion.mobileinnovation.asia/api/v1
```

`VITE_API_URL` is baked into the build, so rebuild after changing it.

## 2. Deploy

```bash
ssh -p 22 miadmin@192.168.10.7

cd /ITPv3AdditainalSystem/Fuelconversion/fuelconversion
git pull
npm install
npm run build
```

The build output is in `dist/`.

## 3. Check after deploy

| Check | Expected |
|------|------|
| Open the website | login page (or the setup page if there are no users yet) |
| Page footer | "เวอร์ชัน vX.Y.Z" = the version in `package.json` you just pulled |
| Sign in as `SUPER_ADMIN` | users and companies pages open |

If the database has no users yet, the site opens the **setup page** (`/auth/setup`). Do the setup right away: until the first user exists, anyone who can open the site can set the `SUPER_ADMIN` password.

## Version numbers

The patch version in `package.json` goes up automatically on **every commit** (`1.0.12 → 1.0.13`) via `.githooks/pre-commit`, so every deploy shows a new version in the footer.

- The hook is turned on by `npm install` (the `prepare` script). Run `npm install` once after cloning.
- Merge commits keep their version.
- To skip the bump once: `SKIP_VERSION_BUMP=1 git commit ...`

## Local development

```bash
npm install
npm run dev
```

`.env.development.local` overrides the API URL for development, e.g. `VITE_API_URL=http://localhost:5001/api/v1`.

---

## Other services on this server

```
/HeroAdditainalSystem/fleetviews
/ITPv3AdditainalSystem/Fuel_API/api-fuelconversion
/ITPv3AdditainalSystem/Fuelconversion/fuelconversion
```
