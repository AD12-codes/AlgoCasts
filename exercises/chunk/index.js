// --- Directions
// Given an array and chunk size, divide the array into many subarrays
// where each subarray is of length size
// --- Examples
// chunk([1, 2, 3, 4], 2) --> [[ 1, 2], [3, 4]]
// chunk([1, 2, 3, 4, 5], 2) --> [[ 1, 2], [3, 4], [5]]
// chunk([1, 2, 3, 4, 5, 6, 7, 8], 3) --> [[ 1, 2, 3], [4, 5, 6], [7, 8]]
// chunk([1, 2, 3, 4, 5], 4) --> [[ 1, 2, 3, 4], [5]]
// chunk([1, 2, 3, 4, 5], 10) --> [[ 1, 2, 3, 4, 5]]

function chunk(array, size) {
  const res = [];
  let nestRes = [];
  let j = 0;
  const loopSize = Math.ceil(array.length / size); // 3
  for (let i = 0; i < loopSize; i++) {
    // 0
    while (nestRes.length < size && j < array.length) {
      // true // true // false

      // true j=0 // true j=1
      nestRes.push(array[j]);
      j++;
    }
    res.push(nestRes);
    nestRes = [];
  }
  return res;
}

module.exports = chunk;
