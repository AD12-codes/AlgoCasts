/**
 * @param {string} s
 * @return {number}
 */
var lengthOfLongestSubstring = function (s) {
  const charSet = new Set();
  let j = 0;
  let res = 0;
  for (let i = 0; i < s.length; i++) {
    while (charSet.has(s[i])) {
      charSet.delete(s[j]);
      j += 1;
    }
    charSet.add(s[i]);
    res = Math.max(res, i - j + 1);
  }
  return res;
};

console.log(lengthOfLongestSubstring("bbbbb"));
