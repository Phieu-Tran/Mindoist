import postgres from 'npm:postgres@3.4.7';

const connectionString = Deno.env.get('SUPABASE_DB_URL') ?? Deno.env.get('DATABASE_URL');

if (!connectionString) {
  throw new Error('SUPABASE_DB_URL is required for the Edge database adapter');
}

// Supabase Edge Functions must use a small pool and disable prepared
// statements when connecting through the transaction pooler (port 6543 in
// hosted projects). This also keeps the SF0 local runtime representative.
//
// idle_timeout was 5 seconds, so nearly every request after a pause of a few
// seconds (which is most of them in a to-do app) opened a new connection
// first. Measured in production from a request that runs one query, on a
// connection to the API that was itself kept warm: about 150 ms with the
// database connection open, 270-830 ms when it had to be opened. Two minutes
// keeps it open across a working session; a worker holds one connection at
// most and gives it back when it is retired.
export const sql = postgres(connectionString, {
  max: 1,
  prepare: false,
  idle_timeout: 120,
  connect_timeout: 5,
});
