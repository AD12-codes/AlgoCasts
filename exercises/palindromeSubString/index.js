/**
 * @param {string} s
 * @return {string}
 */
var longestPalindrome = function (s) {
  let res = "";
  let resLen = 0;
  for (let i = 0; i < s.length; i++) {
    let l = i,
      r = i;
    // console.log("s", s, "l", l, "r", r);
    while (l >= 0 && r < s.length && s[l] === s[r]) {
      // console.log("in odd while");
      if (r - l + 1 > resLen) {
        res = s.slice(l, r + 1);
        console.log("res odd", res);
        resLen = r - l + 1;
      }
      l -= 1;
      r += 1;
    }

    l = i;
    r = i + 1;
    while (l >= 0 && r < s.length && s[l] === s[r]) {
      if (r - l + 1 > resLen) {
        res = s.slice(l, r + 1);
        // console.log("res even", res);
        resLen = r - l + 1;
      }
      l -= 1;
      r += 1;
    }
  }
  console.log("final res", res);
  return res;
};

console.log(longestPalindrome("babad"));
console.log(longestPalindrome("adbbac"));
