# PaisaTrack — Requirements & Dependencies

PaisaTrack is a **Node.js (MERN)** full-stack app (React + Vite + Tailwind CSS v4 frontend, Express + Mongoose backend). It uses `package.json` instead of Python `requirements.txt`.

## Runtime Requirements
- **Node.js**: `>= 20.0.0`
- **npm**: `>= 10.0.0`
- **Database**: MongoDB 6+ (local or **MongoDB Atlas** free cluster for cloud hosting)

## Environment Variables (Backend)
| Variable | Required | Description |
| --- | --- | --- |
| `MONGO_URI` | Yes | MongoDB connection string (e.g. `mongodb+srv://...`) |
| `JWT_SECRET` | Yes | Random secret key (32+ characters) |
| `PORT` | No | Server port (default `4000`, auto-set by host) |
| `NODE_ENV` | Yes (prod) | Set to `production` |
| `CLIENT_ORIGIN` | Optional | Your Cloudflare Pages URL (e.g. `https://paisatrack.pages.dev`) for CORS when frontend & backend are on separate domains |

## Environment Variables (Frontend / Cloudflare Pages)
| Variable | Required | Description |
| --- | --- | --- |
| `NODE_VERSION` | Yes | `20` |
| `VITE_API_URL` | If split host | Backend API base URL without trailing slash (e.g. `https://paisatrack-api.onrender.com`) |

## Key npm Packages
- **Root**: `concurrently`
- **Client (`client/package.json`)**: `react`, `react-dom`, `vite`, `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite`
- **Server (`server/package.json`)**: `express`, `mongoose`, `bcryptjs`, `jsonwebtoken`, `zod`, `helmet`, `express-rate-limit`, `cookie-parser`, `dotenv`
