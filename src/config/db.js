// const { Pool } = require('pg');
// const config = require('./index');

// const pool = new Pool({
//   host: config.database.host,
//   port: config.database.port,
//   database: config.database.database,
//   user: config.database.user,
//   password: config.database.password,
//   ssl: {
//     rejectUnauthorized: false,
//   },

//   max: 20,
//   idleTimeoutMillis: 30000,
//   connectionTimeoutMillis: 2000,
// });

const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  getClient: () => pool.connect(),
  pool,
};