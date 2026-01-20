/**
 * PROBLEM: Longest Substring Without Repeating Characters
 * DIFFICULTY: Medium
 *
 * DESCRIPTION:
 * Given a string s, find the length of the longest substring without repeating characters.
 *
 * EXAMPLES:
 * Input: s = "abcabcbb"
 * Output: 3
 * Explanation: The answer is "abc", with the length of 3.
 *
 * Input: s = "bbbbb"
 * Output: 1
 * Explanation: The answer is "b", with the length of 1.
 *
 * Input: s = "pwwkew"
 * Output: 3
 * Explanation: The answer is "wke", with the length of 3.
 *
 * Input: s = ""
 * Output: 0
 *
 * CONSTRAINTS:
 * - 0 <= s.length <= 5 * 10^4
 * - s consists of English letters, digits, symbols and spaces
 *
 * CONCEPTS BEING TESTED:
 * - Sliding Window technique
 * - Hash Map / Set for tracking characters
 * - Two pointers
 *
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Use Map to store character and its index
 * - Use two pointers: left (window start) and right (window end)
 * - When duplicate found, move left pointer past the duplicate
 * - Track maximum window size seen
 * - Time Complexity: O(n)
 * - Space Complexity: O(min(m, n)) where m is charset size
 *
 * HINTS:
 * - Use sliding window with left and right pointers
 * - Store character positions in a Map
 * - When you find a repeat, update left pointer
 * - Keep track of the maximum length seen
 */

function lengthOfLongestSubstring(s) {
  // Sliding window with Set for tracking unique characters
  let maxLength = 0;
  let left = 0;
  const charSet = new Set();

  for (let right = 0; right < s.length; right++) {
    // If duplicate found, shrink window from left
    while (charSet.has(s[right])) {
      charSet.delete(s[left]);
      left++;
    }

    // Add current character and update max length
    charSet.add(s[right]);
    maxLength = Math.max(maxLength, right - left + 1);
  }

  return maxLength;
}

// Test cases
console.log(lengthOfLongestSubstring("abcabcbb")); // 3
console.log(lengthOfLongestSubstring("bbbbb")); // 1
console.log(lengthOfLongestSubstring("pwwkew")); // 3
console.log(lengthOfLongestSubstring("")); // 0
console.log(lengthOfLongestSubstring("au")); // 2
console.log(lengthOfLongestSubstring("dvdf")); // 3
console.log(lengthOfLongestSubstring("abba")); // 2
