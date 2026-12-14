@echo off
set "DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/postgres?schema=public&sslmode=disable&pgbouncer=true&connection_limit=1"
set "NODE_ENV=production"
npm.cmd --workspace=@tataouine/api run start
