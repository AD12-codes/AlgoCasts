/**
 * PROBLEM: Group Anagrams
 * DIFFICULTY: Medium
 *
 * DESCRIPTION:
 * Given an array of strings strs, group the anagrams together. You can return
 * the answer in any order. An Anagram is a word or phrase formed by rearranging
 * the letters of a different word or phrase, typically using all the original
 * letters exactly once.
 *
 * EXAMPLES:
 * Input: strs = ["eat","tea","tan","ate","nat","bat"]
 * Output: [["bat"],["nat","tan"],["ate","eat","tea"]]
 *
 * Input: strs = [""]
 * Output: [[""]]
 *
 * Input: strs = ["a"]
 * Output: [["a"]]
 *
 * CONSTRAINTS:
 * - 1 <= strs.length <= 10^4
 * - 0 <= strs[i].length <= 100
 * - strs[i] consists of lowercase English letters
 *
 * CONCEPTS BEING TESTED:
 * - Hash Maps for grouping
 * - String sorting or character counting
 * - Array manipulation
 *
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Use Map or Object to group anagrams
 * - Key: sorted string or character count pattern
 * - Value: array of anagrams
 * - Sort each string to create unique key
 * - Alternative: use character count as key
 * - Time Complexity: O(n * k log k) where k is max string length
 * - Space Complexity: O(n * k)
 *
 * HINTS:
 * - Anagrams will have the same sorted string
 * - Use sorted string as key in a Map
 * - Group all strings with same key together
 * - Convert Map values to array at the end
 */

function groupAnagrams(strs) {
  // Use Map with sorted string as key
  const map = new Map();

  for (let str of strs) {
    // Sort the string to create unique key for anagrams
    const sorted = str.split("").sort().join("");

    if (!map.has(sorted)) {
      map.set(sorted, []);
    }
    map.get(sorted).push(str);
  }

  // Convert Map values to array
  return Array.from(map.values());
}

// Test cases
console.log(groupAnagrams(["eat", "tea", "tan", "ate", "nat", "bat"]));
// [["eat","tea","ate"],["tan","nat"],["bat"]] or any order

console.log(groupAnagrams([""])); // [[""]]
console.log(groupAnagrams(["a"])); // [["a"]]
console.log(
  groupAnagrams([
    "cab",
    "tin",
    "pew",
    "duh",
    "may",
    "ill",
    "buy",
    "bar",
    "max",
    "doc",
  ])
);
// Each word forms its own group or groups with anagrams
