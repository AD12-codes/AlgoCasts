/**
 * PROBLEM: Valid Anagram
 * DIFFICULTY: Easy
 *
 * DESCRIPTION:
 * Given two strings s and t, return true if t is an anagram of s, and false otherwise.
 * An Anagram is a word or phrase formed by rearranging the letters of a different
 * word or phrase, typically using all the original letters exactly once.
 *
 * EXAMPLES:
 * Input: s = "anagram", t = "nagaram"
 * Output: true
 *
 * Input: s = "rat", t = "car"
 * Output: false
 *
 * Input: s = "listen", t = "silent"
 * Output: true
 *
 * CONSTRAINTS:
 * - 1 <= s.length, t.length <= 5 * 10^4
 * - s and t consist of lowercase English letters
 *
 * CONCEPTS BEING TESTED:
 * - Hash Maps / Objects for frequency counting
 * - String iteration
 * - Character counting pattern
 *
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Object or Map for character frequency counting
 * - String iteration with for...of loop
 * - Alternative: sort both strings and compare
 * - Time Complexity: O(n) with hash map, O(n log n) with sorting
 * - Space Complexity: O(1) since only 26 lowercase letters (constant space)
 *
 * HINTS:
 * - If lengths differ, they can't be anagrams
 * - Count frequency of each character in both strings
 * - Compare the frequency maps
 * - Alternative: sort both strings and check if they're equal
 */

function isAnagram(s, t) {
  // Your code here
  if (s.length !== t.length) return false;

  const obj = {};
  for (const char of s) {
    obj[char] = (obj[char] || 0) + 1;
  }

  for (const char of t) {
    if (!obj[char]) return false;
    obj[char]--;
  }

  return true;
}

// Test cases
console.log(isAnagram("anagram", "nagaram")); // true
console.log(isAnagram("rat", "car")); // false
console.log(isAnagram("listen", "silent")); // true
console.log(isAnagram("hello", "world")); // false
console.log(isAnagram("a", "a")); // true
console.log(isAnagram("ab", "ba")); // true
