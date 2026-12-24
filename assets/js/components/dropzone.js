const { Dropzone } = require('dropzone');

// Attach only to the element below, never to any .dropzone on the page
Dropzone.autoDiscover = false;

module.exports = {
  template: `
    <div class="vue-dropzone dropzone">
      <div class="dz-message"><slot></slot></div>
    </div>
  `,
  props: {
    options: { type: Object, required: true }
  },
  emits: ['sending', 'success'],
  mounted() {
    // Copy the options, so Dropzone gets a plain object instead of a Vue proxy
    this.dropzone = new Dropzone(this.$el, { ...this.options });
    this.dropzone.on('sending', (file, xhr) => this.$emit('sending', file, xhr));
    this.dropzone.on('success', file => this.$emit('success', file));
  },
  beforeUnmount() {
    this.dropzone.destroy();
  }
};
