// Bundle only the synthetic demo. W1 owns the site build.
const fs = require('node:fs');
const path = require('node:path');
const repo = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.resolve(repo, file), 'utf8');
const demo = read('docs/model/demo.html')
  .replace(/<link rel="stylesheet" href="([^"]+)">/, (_, src) => '<style>' + read('docs/model/' + src) + '</style>')
  .replace(/<script src="([^"]+)"><\/script>/g, (_, src) => '<script>' + read('docs/model/' + src) + '</script>');

if (require.main === module) process.stdout.write(demo);
module.exports = demo;
