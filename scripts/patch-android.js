// Keeps the screen awake while the app is open (extra safety on top of the Wake Lock API).
const fs = require('fs');
const path = require('path');
function find(dir) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) { const r = find(p); if (r) return r; }
    else if (f.name === 'MainActivity.java') return p;
  }
}
const file = find('android/app/src/main/java');
if (!file) { console.log('MainActivity.java not found - skipping keep-awake patch'); process.exit(0); }
let s = fs.readFileSync(file, 'utf8');
if (s.includes('FLAG_KEEP_SCREEN_ON')) process.exit(0);
s = s.replace(/public class MainActivity extends BridgeActivity\s*\{\s*\}/,
`public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }
}`);
fs.writeFileSync(file, s);
console.log('Patched', file, s.includes('FLAG_KEEP_SCREEN_ON') ? '(ok)' : '(no match, skipped)');
