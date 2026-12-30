# Recipe Hub
React + GraphQL (Apollo) + Node/Express + MongoDB, run with Docker.

## Run with Docker
    docker compose up --build
Open http://localhost:5173 (API: http://localhost:4000/graphql)

## Run without Docker
    cd server && npm install && npm run dev      # needs MongoDB on localhost:27017
    cd client && npm install && npm run dev

## Admin
Set `ADMIN_EMAIL` (e.g. `$env:ADMIN_EMAIL="you@mail.com"`) before starting the server; that account becomes admin at login.
Without Docker use a MongoDB Atlas string: `$env:MONGO_URI="mongodb+srv://USER:PASS@cluster.mongodb.net/recipehub"`.
