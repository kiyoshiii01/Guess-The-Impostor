// Original SVG mascot: a sneaky trench-coat impostor with a fedora and a "shhh" finger.
var Mascot = (function () {
  function svg(o) {
    o = o || {};
    var body = o.body || '#ff3d81', hat = o.hat || '#2a2250', size = o.size || 160;
    return '<svg class="mascot ' + (o.cls || '') + '" width="' + size + '" height="' + size + '" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sneaky impostor">' +
      '<ellipse cx="100" cy="186" rx="52" ry="8" fill="#000" opacity=".25"/>' +
      // coat body
      '<path d="M44 176 C38 120 52 84 100 78 C148 84 162 120 156 176 Z" fill="' + body + '"/>' +
      '<path d="M44 176 C38 120 52 84 100 78 C100 110 100 150 100 176 Z" fill="#000" opacity=".12"/>' +
      // collar
      '<path d="M70 92 L100 128 L88 84 Z" fill="#fff" opacity=".9"/><path d="M130 92 L100 128 L112 84 Z" fill="#fff" opacity=".75"/>' +
      '<circle cx="100" cy="140" r="4" fill="#2a2250"/><circle cx="100" cy="158" r="4" fill="#2a2250"/>' +
      // face
      '<ellipse cx="100" cy="64" rx="34" ry="32" fill="#ffd9b8"/>' +
      // fedora
      '<ellipse cx="100" cy="42" rx="58" ry="13" fill="' + hat + '"/>' +
      '<path d="M68 42 C68 14 76 8 100 8 C124 8 132 14 132 42 Z" fill="' + hat + '"/>' +
      '<rect x="68" y="30" width="64" height="9" fill="' + body + '"/>' +
      // eyes: half-closed, looking sideways
      '<g class="eyes"><ellipse cx="85" cy="62" rx="9" ry="7" fill="#fff"/><ellipse cx="116" cy="62" rx="9" ry="7" fill="#fff"/>' +
      '<circle cx="89" cy="63" r="4" fill="#1b1448"/><circle cx="120" cy="63" r="4" fill="#1b1448"/>' +
      '<path d="M74 60 Q85 51 96 58 L96 55 Q85 48 74 55 Z" fill="#ffd9b8" stroke="#2a2250" stroke-width="2"/>' +
      '<path d="M105 58 Q116 51 127 60 L127 55 Q116 48 105 55 Z" fill="#ffd9b8" stroke="#2a2250" stroke-width="2"/></g>' +
      '<path d="M76 50 L96 54" stroke="#2a2250" stroke-width="3" stroke-linecap="round"/><path d="M126 50 L106 54" stroke="#2a2250" stroke-width="3" stroke-linecap="round"/>' +
      // smirk + shh finger
      '<path d="M88 79 Q104 88 118 76" stroke="#2a2250" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
      '<rect x="104" y="80" width="9" height="26" rx="4.5" fill="#ffd9b8" stroke="#2a2250" stroke-width="2" transform="rotate(8 108 90)"/>' +
      '</svg>';
  }
  // Launcher icon (no text): mascot head peeking over a gradient tile. Used by the build script for PNG export.
  function icon() {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><radialGradient id="g" cx="50%" cy="35%" r="80%"><stop offset="0" stop-color="#5a2bd6"/><stop offset="1" stop-color="#150f3d"/></radialGradient></defs>' +
      '<rect width="512" height="512" rx="110" fill="url(#g)"/><g fill="#fff"><circle cx="70" cy="80" r="5"/><circle cx="440" cy="130" r="4"/><circle cx="400" cy="420" r="5"/><circle cx="90" cy="400" r="3"/><circle cx="250" cy="45" r="3"/></g>' +
      '<g transform="translate(46 40) scale(2.1)">' + svg({ size: 200 }).replace(/^<svg[^>]*>/, '').replace('</svg>', '') + '</g></svg>';
  }
  return { svg: svg, icon: icon };
})();
if (typeof module !== 'undefined') module.exports = Mascot;
