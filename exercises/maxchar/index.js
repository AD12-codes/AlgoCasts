// --- Directions
// Given a string, return the character that is most
// commonly used in the string.
// --- Examples
// maxChar("abcccccccd") === "c"
// maxChar("apple 1231111") === "1"

function maxChar(str) {
  const charObj = {};
  for (let char of str) {
    charObj[char] = charObj[char] ? charObj[char]++ : 1;
  }
  // console.log(charObj);
  let max = 0;
  let maxChar = '';
  for (let item in charObj) {
    if (charObj[item] > max) {
      max = charObj[item];
      maxChar = item;
    }
  }
  return maxChar;
}

module.exports = maxChar;
