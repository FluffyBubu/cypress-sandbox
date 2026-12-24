const axios = require('axios');

const { createApp } = require('vue');
const { createRouter, createWebHistory } = require('vue-router');

const focus = require('./../directives/vue-focus.js');
const BoardCollection = require('./../components/collection.js');
const Board = require('./../components/board.js');
const Navbar = require('./../components/navbar.js');
const Login = require('./../components/login.js');

const router = createRouter({
  history: createWebHistory('/'),
  routes: [
    { path: '/', name: 'board-collection', component: BoardCollection },
    { path: '/board/:id', name: 'board', component: Board },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ]
});

const app = createApp({
  components: { Navbar, Login },
  data: function() {
    return {
      errorMessage: {
        show: false,
        text: 'Oops, there was an error'
      },
      loggedIn: {
        active: false,
        email: '',
      },
      showLoginModule: false,
      tools: false
    };
  },
  mounted() {
    window.addEventListener('keydown', this.onKeydown);
  },
  beforeUnmount() {
    window.removeEventListener('keydown', this.onKeydown);
  },
  methods: {
    onKeydown: function(event) {
      if (event.key === 'F2' && !event.repeat) {
        event.preventDefault();
        this.toggleTools();
      }
    },
    resetAll: function() {
      axios
        .post('/api/reset');
    },
    resetBoards: function() {
      axios
        .delete('/api/boards');
    },
    resetLists: function() {
      axios
        .delete('/api/lists');
    },
    resetTasks: function() {
      axios
        .delete('/api/tasks');
    },
    resetUsers: function() {
      axios
        .delete('/api/users');
    },
    toggleTools: function() {
      this.tools = !this.tools;
    },
  }
});

app.directive('focus', focus);
app.use(router);

window.app = app.mount('#trello-app');
