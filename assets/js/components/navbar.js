const session = require('../session');

module.exports = {
  template: '#navbar',
  data: function() {
    return {
      loginDropdown: false
    };
  },
  methods: {
    openLogin: function() {
      this.$root.showLoginModule = true;
    },
    logout: function () {
      this.$root.loggedIn.active = false;
      // axios.defaults.headers.common['Authorization'] = '';
      session.clear();
      document.location.href = '/';
    },
  }
};
