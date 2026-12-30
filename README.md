# Dulora

Online fashion shop. `frontend` (React, Vite, Tailwind CSS) and `backend` (Node.js, Express, MongoDB) are two separate apps.

## Run it on your computer

You need Node.js 22 or newer and MongoDB running locally (or an Atlas address in `backend/.env`).

```powershell
npm --prefix backend install
npm --prefix frontend install
npm --prefix backend run seed      # first admin + sample products, safe to run again
npm --prefix backend run dev       # http://localhost:5000
npm --prefix frontend run dev      # http://localhost:5173 (in a second terminal)
```

On a new computer, first copy `backend/.env.example` to `backend/.env` and fill it in.
The first admin login is `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`. Change both under Admin > Login details; editing the file does not change an existing account. Log in on the normal login page; admins go straight to `/admin`.

Tests: `npm --prefix backend test` (needs local MongoDB; uses a temporary database).

## Settings (backend/.env)

| Name | What it is |
| --- | --- |
| `MONGODB_URI` | Local or Atlas address |
| `JWT_SECRET` | Long random text that signs logins |
| `CLIENT_URL` | Frontend address, needed for CORS |
| `DELIVERY_FEE` | Delivery charge in rupees |
| `PORT` | Only for local use, 5000 |

Never commit `.env`. It is already in `.gitignore`.

## Put it online (Vercel)

Make two Vercel projects from the same repository:

1. **Backend**: root directory `backend`. Add every setting above, with the Atlas address, a new `JWT_SECRET` and `CLIENT_URL` set to the frontend address. In Atlas, allow network access from Vercel.
2. **Frontend**: root directory `frontend`. Set `VITE_API_URL` to the backend address.

To move the local shop (products, photos, accounts, orders) to Atlas, put the Atlas address with `/dulora` at the end in `backend/.env` and run `npm --prefix backend run copy-to-atlas`.

To start with an empty shop instead and create the admin in Atlas, put the Atlas address and a strong `ADMIN_PASSWORD` in your local `backend/.env` and run the seed once.

## Where things are

- Colours and fonts: `frontend/src/index.css`
- Categories: `backend/src/models/Product.js` and `frontend/src/lib/format.js` (keep both the same)
- Sample pictures: `frontend/scripts/make-art.mjs`
- PayHere, later: add it to `paymentMethod` in `backend/src/models/Order.js` and to the checkout page
