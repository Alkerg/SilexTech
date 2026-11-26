import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import '../config/env.js';

const SALT_ROUNDS = 10;
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

if (!JWT_SECRET) {
  throw new Error('Falta definir JWT_SECRET en las variables de entorno (.env)');
}


export async function hashPassword(plainPassword) {
  return await bcrypt.hash(plainPassword, SALT_ROUNDS);
}


export async function comparePassword(plainPassword, hashedPassword) {
  if (!hashedPassword) return false; 
  return await bcrypt.compare(plainPassword, hashedPassword);
}


export function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}