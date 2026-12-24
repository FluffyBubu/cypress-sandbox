const { nextTick } = require('vue');

module.exports = {
  mounted(el) {
    el.focus();
  },
  updated(el) {
    nextTick(() => el.focus());
  }
};
