/* Run once after `npx cap add android`:  npm run setup
   Adds notification permissions, locks portrait mode, sets dark system bars
   and copies the notification icon into the Android project. */
const fs = require('fs');
const path = require('path');

const root = __dirname;
const res = path.join(root, 'android', 'app', 'src', 'main', 'res');
const manifestPath = path.join(root, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');

if (!fs.existsSync(manifestPath)) {
  console.error('\nCould not find the android folder. Run this first:  npx cap add android\n');
  process.exit(1);
}

/* 1. Manifest: permissions + portrait */
let m = fs.readFileSync(manifestPath, 'utf8');
const perms = [
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.RECEIVE_BOOT_COMPLETED',
  'android.permission.VIBRATE'
];
let added = [];
perms.forEach((p) => {
  if (!m.includes(p)) {
    m = m.replace('</manifest>', '    <uses-permission android:name="' + p + '" />\n</manifest>');
    added.push(p.split('.').pop());
  }
});
if (!/screenOrientation/.test(m)) {
  const before = m;
  m = m.replace(/(<activity[^>]*?android:name="[^"]*MainActivity")/, '$1\n            android:screenOrientation="portrait"');
  if (m === before) console.warn('Note: could not lock portrait mode (optional).');
}
fs.writeFileSync(manifestPath, m);
console.log('Manifest updated. Added: ' + (added.join(', ') || 'nothing new'));

/* 2. Dark status bar and navigation bar */
const stylesPath = path.join(res, 'values', 'styles.xml');
if (fs.existsSync(stylesPath)) {
  let s = fs.readFileSync(stylesPath, 'utf8');
  if (!s.includes('statusBarColor')) {
    const before = s;
    s = s.replace(/(<style name="AppTheme\.NoActionBar"[^>]*>)/,
      '$1\n        <item name="android:statusBarColor">#0B0C10</item>\n        <item name="android:navigationBarColor">#0B0C10</item>\n        <item name="android:windowBackground">#0B0C10</item>');
    if (s === before) console.warn('Note: could not set dark system bars (optional).');
    else fs.writeFileSync(stylesPath, s);
  }
  console.log('System bars set to dark.');
}

/* 3. Notification icon */
const src = path.join(root, 'native-assets', 'ic_stat_icon.png');
const dstDir = path.join(res, 'drawable');
if (fs.existsSync(src)) {
  fs.mkdirSync(dstDir, { recursive: true });
  fs.copyFileSync(src, path.join(dstDir, 'ic_stat_icon.png'));
  console.log('Notification icon copied.');
}

console.log('\nSetup done. Next:  npm run assets   then   npx cap sync android\n');
