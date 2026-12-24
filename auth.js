const crypto = require('crypto');
const { posix } = require('path');
const jwt = require('jsonwebtoken');
const authConstants = require('json-server-auth/dist/constants');

// json-server-auth signs tokens with a key that is published in its source, so
// anyone could sign their own. Use a private key instead. Unless JWT_SECRET is
// set, the key changes on every start, which logs everyone out.
authConstants.JWT_SECRET_KEY = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');

// Returns the token's claims, or null if it is missing, fake or expired
function verifyToken(authorization = '') {
  const [scheme, token] = authorization.split(' ');
  if (scheme !== 'Bearer') return null;

  try {
    return jwt.verify(token, authConstants.JWT_SECRET_KEY, { algorithms: ['HS256'] });
  } catch (error) {
    return null;
  }
}

// Decodes a path like the static file server and json-server do, so that
// /public/dat%61/data.json is recognized as the data file. Returns null if the
// path is malformed.
function decodePath(path) {
  try {
    return decodeURIComponent(path).replace(/\\/g, '/').toLowerCase();
  } catch (error) {
    return null;
  }
}

// Keeps the static file server from handing out the data file
function blockDataFile(req, res, next) {
  const path = decodePath(req.path);
  if (path === null) return res.sendStatus(400);
  if (/^(\/public)?\/data(\/|$)/.test(posix.normalize(path))) return res.sendStatus(404);
  next();
}

// Only lets users reach their own record. This has to run right before the
// json-server router: by then every rewrite has happened, so it doesn't matter
// which URL or method the request came in with.
function protectUsers(req, res, next) {
  const path = decodePath(req.path);
  if (path === null) return res.sendStatus(400);

  const segments = path.split(/[/?#]+/).filter(Boolean);
  const related = [].concat(req.query._expand || [], req.query._embed || []);

  // json-server's dump of the whole database
  if (segments.includes('db')) return res.sendStatus(404);

  // users attached to other records
  if (related.some(name => /^users?$/i.test(name))) return res.sendStatus(403);

  if (segments.includes('users')) {
    const claims = verifyToken(req.headers.authorization);
    if (!claims) return res.sendStatus(401);
    if (segments.length !== 2 || segments[0] !== 'users' || segments[1] !== claims.sub) {
      return res.sendStatus(403);
    }
  }
  next();
}

module.exports = { verifyToken, blockDataFile, protectUsers };
