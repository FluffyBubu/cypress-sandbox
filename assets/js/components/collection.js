const axios = require('axios');
const sockets = require('../mixins/sockets');

module.exports = {
  template: '#trello-board-collection',
  mixins: [sockets],
  sockets: {
    boardCreated(message) {
      this.boards.push(message);
    },
    boardsState(message) {
      this.boards = message;
    },
    boardDeleted(id) {
      let deleted = this.boards.findIndex( board => board.id === id);
      this.boards.splice(deleted, 1);
    },
    boardUpdate(id, message) {
      let updated = this.boards.findIndex( board => board.id === id);
      let board = this.boards[updated];
      this.boards[updated] = { ...board, ...message };
    }
  },
  data: function() {
    return {
      showByIndex: null,
      loading: true,
      boards: [],
      newBoardTitle: '',
      newBoardInputActive: false
    };},
  created () {
    axios
      .get('/api/boards')
      .then(r => r.data)
      .then(boards => {
        this.loading = false;
        this.boards = boards;
      });
  },
  methods: {
    createNewBoard () {
      if (!this.newBoardTitle) {
        return;
      }
      // send api request to create a board
      axios.post('/api/boards', { name: this.newBoardTitle }).then((r) => {
        this.boards.push(r.data);
        this.$router.push(`/board/${r.data.id}`);
      }).catch( () => { // handle error, show error message
        this.$root.errorMessage.show = true;
        this.$root.errorMessage.text = 'There was an error creating board';
        setTimeout(() => { // hide error message after 4 seconds
          this.$root.errorMessage.show = false;
        }, 4000);
      });
      this.newBoardTitle = '';
    },
    toggleNewBoardInput: function(flag) {
      this.newBoardInputActive = flag;
    },
    updateBoardStarred: function(board) {
      let flag = !board.starred;
      axios.patch(`/api/boards/${board.id}`, {starred: flag});
      this.boards.find(b => b.id === board.id).starred = flag;
    },
    starred: function(boards) {
      let starredBoards = boards.filter(b => b.starred === true);
      return starredBoards;
    }
  }
};
