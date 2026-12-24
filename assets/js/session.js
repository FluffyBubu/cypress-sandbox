// Valid on every page, not just the one the user logged in on
const attributes = 'path=/; SameSite=Strict';

module.exports = {
  save(token) {
    document.cookie = `trello_token=${token}; ${attributes}`;
  },
  clear() {
    document.cookie = `trello_token=; expires=Thu, 01 Jan 1970 00:00:00 GMT; ${attributes}`;
  }
};
