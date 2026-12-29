const fs = require('fs');
const n = process.argv[2] || '1';
const app = JSON.parse(fs.readFileSync('app.json', 'utf8'));
app.expo.icon = `./assets/${n}/icon.png`;
app.expo.android.adaptiveIcon = { foregroundImage: `./assets/${n}/adaptive-icon.png`, backgroundImage: `./assets/${n}/adaptive-bg.png` };
app.expo.version = '1.0.1';
app.expo.android.versionCode = 2;
fs.writeFileSync('app.json', JSON.stringify(app, null, 2));
console.log('Icon ' + n + ' set');
