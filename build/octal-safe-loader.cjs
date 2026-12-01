// Webpack loader for @scure/sr25519 (bundled into the browser live read through
// @polkadot/util-crypto). Its VRF code builds a label as `proving${'\0'}0`. Next's SWC
// minifier folds that template into `proving\00`, an octal escape that is illegal in a
// template literal, so the whole polkadot chunk throws a SyntaxError on parse and the
// browser read of finney can never start. Building the same string from char codes at
// runtime gives the identical bytes ("proving", NUL, "0") with nothing left to fold.

const PATTERN = /`proving\$\{\s*(['"])\\0\1\s*\}0`/g;
const SAFE = '("proving" + String.fromCharCode(0) + String.fromCharCode(48))';

module.exports = function octalSafeLoader(source) {
  return source.replace(PATTERN, SAFE);
};
