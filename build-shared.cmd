set DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/postgres?schema=public&sslmode=disable&pgbouncer=true&connection_limit=1
npm.cmd --workspace=@tataouine/shared run build