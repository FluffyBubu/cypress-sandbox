module.exports = function(grunt) {
  grunt.initConfig({
    pkg: grunt.file.readJSON('package.json'),
    sass: {
      dist: {
        files: {
          'public/css/trello.css': 'assets/scss/trello.scss'
        }
      }
    },
    browserify: {
      dist: {
        files: {
          'public/js/trello.js': 'assets/js/trello/main.js',
        },
      },
      options: {
        transform: [
          ['babelify'],
          // Browserify can't parse the modern syntax these packages ship with
          ['babelify', {
            global: true,
            only: ['node_modules/vue-router', 'node_modules/@vue/devtools-api'],
            sourceType: 'unambiguous'
          }]
        ],
        watch: true
      }
    },
    watch: {
      css: {
        files: '**/*.scss',
        tasks: ['sass'],
      },
      scripts: {
        files: './assets/**/*.js',
        tasks: ['browserify'],
      }
    }
  });
  grunt.loadNpmTasks('grunt-contrib-sass');
  grunt.loadNpmTasks('grunt-browserify');
  grunt.loadNpmTasks('grunt-contrib-watch');
  grunt.registerTask('s', ['sass']);
  grunt.registerTask('b', ['browserify']);
  grunt.registerTask('dev', ['sass', 'browserify']);

};