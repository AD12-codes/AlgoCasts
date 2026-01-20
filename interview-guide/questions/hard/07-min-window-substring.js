/**
 * PROBLEM: Minimum Window Substring
 * DIFFICULTY: Hard
 * 
 * DESCRIPTION:
 * Given two strings s and t of lengths m and n respectively, return the minimum 
 * window substring of s such that every character in t (including duplicates) 
 * is included in the window. If there is no such substring, return the empty string "".
 * The testcases will be generated such that the answer is unique.
 * 
 * EXAMPLES:
 * Input: s = "ADOBECODEBANC", t = "ABC"
 * Output: "BANC"
 * Explanation: The minimum window substring "BANC" includes 'A', 'B', and 'C' from string t.
 * 
 * Input: s = "a", t = "a"
 * Output: "a"
 * 
 * Input: s = "a", t = "aa"
 * Output: ""
 * Explanation: Both 'a's from t must be included in the window.
 * 
 * CONSTRAINTS:
 * - m == s.length
 * - n == t.length
 * - 1 <= m, n <= 10^5
 * - s and t consist of uppercase and lowercase English letters
 * 
 * FOLLOW-UP:
 * Could you find an algorithm that runs in O(m + n) time?
 * 
 * CONCEPTS BEING TESTED:
 * - Sliding Window technique
 * - Hash Maps for character counting
 * - Two pointers
 * - String manipulation
 * 
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Use Map/Object to count characters in t
 * - Use sliding window with left and right pointers
 * - Expand window by moving right pointer
 * - Contract window by moving left pointer when valid
 * - Track minimum window size and position
 * - Time Complexity: O(m + n)
 * - Space Complexity: O(k) where k is unique characters
 * 
 * HINTS:
 * - Create frequency map of characters in t
 * - Use sliding window to find valid windows
 * - Expand right pointer to include characters
 * - When window is valid, try shrinking from left
 * - Track the smallest valid window found
 */

function minWindow(s, t) {
  // Your code here
}

// Test cases
console.log(minWindow("ADOBECODEBANC", "ABC")); // "BANC"
console.log(minWindow("a", "a")); // "a"
console.log(minWindow("a", "aa")); // ""
console.log(minWindow("ab", "b")); // "b"
console.log(minWindow("abc", "cba")); // "abc"
console.log(minWindow("cabwefgewcwaefgcf", "cae")); // "cwae"
