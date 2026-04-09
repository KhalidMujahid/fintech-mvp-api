const db = require('../config/db');

class User {
  static async create({ fullName, email, phone, passwordHash }) {
    const result = await db.query(
      `INSERT INTO users (full_name, email, phone, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id, full_name, email, phone, is_verified, role, created_at`,
      [fullName, email, phone, passwordHash]
    );
    return result.rows[0];
  }

  static async findByEmail(email) {
    const result = await db.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    return result.rows[0];
  }

  static async findById(id) {
    const result = await db.query(
      'SELECT id, full_name, email, phone, is_verified, role, created_at FROM users WHERE id = $1',
      [id]
    );
    return result.rows[0];
  }

  static async findByPhone(phone) {
    const result = await db.query(
      'SELECT * FROM users WHERE phone = $1',
      [phone]
    );
    return result.rows[0];
  }

  static async updateVerification(id, isVerified) {
    const result = await db.query(
      'UPDATE users SET is_verified = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
      [isVerified, id]
    );
    return result.rows[0];
  }

  static async updatePassword(id, passwordHash) {
    const result = await db.query(
      'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
      [passwordHash, id]
    );
    return result.rows[0];
  }
}

module.exports = User;
