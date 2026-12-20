# FSWD Lab 12 (Axios) - Kettle & Kiln

Node.js 20+ and PostgreSQL. The server serves the website from `public/` and the REST API from `/api`.
Open the pages through `http://localhost:3000`, not by double-clicking the HTML files (the frontend
uses ES modules and calls the API).

## Database setup

1. Install the npm dependencies:

       npm install

2. Create `.env` from the example if needed:

       npm run setup:env

   This command never overwrites an existing `.env`. Set `DB_PASSWORD` to the password for your PostgreSQL user.
   The app requires `DB_HOST`, `DB_USERNAME`, `DB_PASSWORD`, and `DB_DATABASE`; `DB_PORT` defaults
   to `5432`.
3. Create an empty PostgreSQL database named `ecommerce_db` (or update `DB_DATABASE`).
4. Verify the configured connection, apply migrations, then start the server:

       npm run db:check
       npm run db:migrate
       npm run db:seed
       npm start

The initial migration creates the schema and imports the current `data/db.json` records when that
file exists. If it does not exist, the catalogue and starter reviews from `src/db/seed.js` are
inserted. The JSON file is not modified; PostgreSQL becomes the live application database.
`db:seed` can also be run after migration; it inserts missing starter products/reviews without
overwriting existing rows. Migrations are tracked by TypeORM, and `synchronize` is disabled.

### Migration commands

    npm run migration:show
    npm run migration:run
    npm run migration:revert

`migration:revert` runs the latest migration's `down` method. The initial migration refuses to drop
its tables while any store rows exist, so back up and deliberately clear/archive data before
reverting a populated database.

## pgAdmin 4

1. In pgAdmin, register/connect to a server with host `localhost`, port `5432`, maintenance database
   `postgres`, and the PostgreSQL username/password configured in `.env`.
2. In the server tree, right-click **Databases** → **Create** → **Database...**, enter
   `ecommerce_db`, then save.
3. Set the same host, port, username, password, and database name in `.env`, then run the migration
   command above.
4. Refresh the database tree and inspect **Schemas → public → Tables**. The migration creates
   `users`, `sessions`, `products`, `reviews`, `cart_items`, `orders`, `order_items`, and
   `typeorm_migrations`.

## Backend structure

route → controller → validator → service → TypeORM repository
(controllers call `requireUser()` for protected endpoints; CORS and static files live in `app.js`)

    src/
      config/        environment loading, port, shipping rules
      core/          router, HttpError, JSON body reader
      db/            TypeORM entities, data source, migrations, starter data
      utils/         money, validators
      modules/       auth | products | reviews | cart | orders
                     each has: *.routes.js, *.controller.js, *.validator.js, *.service.js

The schema reflects the existing application: users and sessions, products (category is currently a
product field), reviews, cart lines, orders, and order-item snapshots. Checkout contact and delivery
details are stored on each order; there is no separate address book or payment processing module.

## Frontend build

The home-page product catalogue is rendered with React. `npm start`, `npm run dev`, and
`npm run start:dev` build the shared browser bundle automatically. To build it manually, run
`npm run build:frontend`.

All pages use Axios through public/js/services/http.js. Set VITE_API_URL in .env
to override /api (for example http://localhost:3000/api for Live Server).
The esbuild script embeds only this public setting. Rebuild after changes.
Node serves React and the API together at http://localhost:3000.

## Frontend

    public/js/
      app.js           entry: navbar + the controller for the current page
      controllers/     home, auth (signup/login), cart, checkout
      services/        http (Axios + Bearer token), session, auth, product, cart, review, order
      views/           navbar, product card, cart rows, reviews, toast, product art
      utils/           dom, format, form, nav, errors

Product pictures are in `public/img/products/*.svg`. To use real photos, drop .jpg/.png/.webp
files in that folder and update each product's image path in `src/db/seed.js` (and in the database
for an already-migrated installation).

## Behaviour and API test

- Cart, orders, reviews, and accounts are stored in PostgreSQL.
- Cart and checkout need a login; guests are sent to the login page and back.
- Prices, shipping ($5, free over $50), and totals come from the API.
- With the server running, run `npm test` to exercise the sample API workflow.
- For watch mode during development, run `npm run start:dev` (or `npm run dev`).
