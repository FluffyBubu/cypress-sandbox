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

const blockedPaths = [
  /^(\/public)?\/data(\/|$)/i, // the data file
  /^(\/api)?\/db\/?$/i, // json-server's dump of the whole database
  /^(\/api)?\/[640]{3}(\/|$)/ // json-server-auth's internal routes, some skip the login check
];

// Blocks ways around the login. The path is decoded and normalized first,
// because the static file server does the same: /public/dat%61/data.json is
// still the data file.
function blockBypasses(req, res, next) {
  let path;
  try {
    path = posix.normalize(decodeURIComponent(req.path).replace(/\\/g, '/'));
  } catch (error) {
    return res.sendStatus(400);
  }
  if (blockedPaths.some(blocked => blocked.test(path))) return res.sendStatus(404);

  // json-server would act on this after the login check has seen another method
  delete req.headers['x-http-method-override'];
  next();
}

module.exports = { verifyToken, blockBypasses };
