const io = require('socket.io-client');
const socket = io('http://localhost:3000');

// Subscribes a component to the socket events listed in its `sockets` option
// for as long as the component exists.
module.exports = {
  created() {
    this.socketHandlers = Object.entries(this.$options.sockets || {})
      .map(([event, handler]) => [event, handler.bind(this)]);
    this.socketHandlers.forEach(([event, handler]) => socket.on(event, handler));
  },
  beforeUnmount() {
    this.socketHandlers.forEach(([event, handler]) => socket.off(event, handler));
  }
};
