const crypto = require('node:crypto');
const { dataSource } = require('../../db/database');
const { User, Session } = require('../../db/entities');
const HttpError = require('../../core/http-error');
const { emailOk } = require('../../utils/validators');

const hashPassword = (pw, salt = crypto.randomBytes(16).toString('hex')) =>
  ({ salt, hash: crypto.scryptSync(pw, salt, 32).toString('hex') });

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email });

function extractToken(req) {
  return (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
}

async function createSession(user) {
  const token = crypto.randomBytes(24).toString('hex');
  await dataSource.getRepository(Session).save({ token, userId: user.id });
  return token;
}

async function userFromRequest(req) {
  const token = extractToken(req);
  if (!token) return null;
  const session = await dataSource.getRepository(Session).findOne({
    where: { token },
    relations: { user: true },
  });
  return session ? session.user : null;
}

// Used by controllers of protected endpoints: returns the user or throws 401.
function requireUser(user) {
  if (!user) throw new HttpError(401, 'Please log in first');
  return user;
}

async function signup({ name, email, password }) {
  const { salt, hash } = hashPassword(password);
  try {
    return await dataSource.transaction(async (manager) => {
      const user = await manager.getRepository(User).save({
        name: name.trim(),
        email: email.toLowerCase(),
        salt,
        hash,
      });
      const token = crypto.randomBytes(24).toString('hex');
      await manager.getRepository(Session).save({ token, userId: user.id });
      return { token, user: publicUser(user) };
    });
  } catch (error) {
    if (error.code === '23505') throw new HttpError(409, 'Email already registered');
    throw error;
  }
}

async function login({ email, password }) {
  const user = emailOk(email)
    ? await dataSource.getRepository(User).findOneBy({ email: email.toLowerCase() })
    : null;
  if (!user || typeof password !== 'string') throw new HttpError(401, 'Wrong email or password');
  const { hash } = hashPassword(password, user.salt);
  if (!crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(user.hash)))
    throw new HttpError(401, 'Wrong email or password');
  const token = await createSession(user);
  return { token, user: publicUser(user) };
}

async function logout(token) {
  if (token) await dataSource.getRepository(Session).delete({ token });
}

module.exports = { publicUser, extractToken, userFromRequest, requireUser, signup, login, logout };
