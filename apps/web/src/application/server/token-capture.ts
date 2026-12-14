/** Synchronous initial/hash-navigation capture; the notification carries no proof data. */
export const tokenCaptureScript = [
  `(()=>{let token=null,purpose=null;const capture=()=>{token=null;purpose=null;`,
  `if(location.pathname!=='/verify-email'&&location.pathname!=='/recover-password'&&location.pathname!=='/cancel-account-deletion')return false;`,
  `purpose=location.pathname;const fragment=location.hash;history.replaceState(history.state,'',location.pathname+location.search);`,
  `const fields=new URLSearchParams(fragment.slice(1));const candidate=fields.get('token');`,
  `if(fields.size===1&&candidate&&/^[A-Za-z0-9_-]{43}$/.test(candidate))token=candidate;return true;};`,
  `window.__foxmindTakeToken=()=>{const value=purpose===location.pathname?token:null;token=null;return value;};capture();`,
  `window.addEventListener('hashchange',()=>{if(capture())window.dispatchEvent(new Event('foxmind:account-proof'));});})();`,
].join('');
