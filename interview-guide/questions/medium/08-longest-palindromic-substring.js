/**
 * PROBLEM: Longest Palindromic Substring
 * DIFFICULTY: Medium
 *
 * DESCRIPTION:
 * Given a string s, return the longest palindromic substring in s.
 * A palindromic string is a string that reads the same backward as forward.
 *
 * EXAMPLES:
 * Input: s = "babad"
 * Output: "bab" or "aba"
 * Explanation: Both are valid answers.
 *
 * Input: s = "cbbd"
 * Output: "bb"
 *
 * Input: s = "a"
 * Output: "a"
 *
 * Input: s = "ac"
 * Output: "a" or "c"
 *
 * CONSTRAINTS:
 * - 1 <= s.length <= 1000
 * - s consist of only digits and English letters
 *
 * CONCEPTS BEING TESTED:
 * - String manipulation
 * - Expand around center technique
 * - Dynamic Programming (alternative approach)
 *
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Expand around center: for each position, expand outwards
 * - Consider both odd-length (single center) and even-length (two centers)
 * - Track the longest palindrome found
 * - Alternative: DP with 2D array
 * - Time Complexity: O(n²) with expand around center
 * - Space Complexity: O(1) with expand around center
 *
 * HINTS:
 * - For each index, try expanding around it as center
 * - Handle both odd-length palindromes (center at i) and even-length (center between i and i+1)
 * - Expand while characters match and boundaries are valid
 * - Keep track of the longest palindrome found
 */

function longestPalindrome(s) {
  // Expand around center technique
  if (s.length < 2) return s;

  let longest = "";

  // Helper function to expand around center
  function expandAroundCenter(left, right) {
    while (left >= 0 && right < s.length && s[left] === s[right]) {
      left--;
      right++;
    }
    // Return the palindrome (left and right are one step beyond)
    return s.slice(left + 1, right);
  }

  for (let i = 0; i < s.length; i++) {
    // Check odd-length palindromes (single center)
    const odd = expandAroundCenter(i, i);
    // Check even-length palindromes (two centers)
    const even = expandAroundCenter(i, i + 1);

    // Update longest if we found a longer palindrome
    const current = odd.length > even.length ? odd : even;
    if (current.length > longest.length) {
      longest = current;
    }
  }

  return longest;
}

// Test cases
console.log(longestPalindrome("babad")); // "bab" or "aba"
console.log(longestPalindrome("cbbd")); // "bb"
console.log(longestPalindrome("a")); // "a"
console.log(longestPalindrome("ac")); // "a" or "c"
console.log(longestPalindrome("racecar")); // "racecar"
console.log(longestPalindrome("noon")); // "noon"
console.log(longestPalindrome("abcdef")); // any single character
