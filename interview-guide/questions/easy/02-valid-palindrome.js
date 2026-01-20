/**
 * PROBLEM: Valid Palindrome
 * DIFFICULTY: Easy
 *
 * DESCRIPTION:
 * A phrase is a palindrome if, after converting all uppercase letters into
 * lowercase letters and removing all non-alphanumeric characters, it reads
 * the same forward and backward. Alphanumeric characters include letters and numbers.
 * Given a string s, return true if it is a palindrome, or false otherwise.
 *
 * EXAMPLES:
 * Input: s = "A man, a plan, a canal: Panama"
 * Output: true
 * Explanation: "amanaplanacanalpanama" is a palindrome.
 *
 * Input: s = "race a car"
 * Output: false
 * Explanation: "raceacar" is not a palindrome.
 *
 * Input: s = " "
 * Output: true
 * Explanation: Empty string is considered palindrome.
 *
 * CONSTRAINTS:
 * - 1 <= s.length <= 2 * 10^5
 * - s consists only of printable ASCII characters
 *
 * CONCEPTS BEING TESTED:
 * - Two Pointers technique
 * - String manipulation
 * - Character validation
 *
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Two pointers (left and right)
 * - String methods: toLowerCase(), replace() with regex
 * - Regular expressions: /[^a-z0-9]/gi
 * - charCodeAt() for checking alphanumeric
 * - Time Complexity: O(n)
 * - Space Complexity: O(1) with two pointers, O(n) if creating cleaned string
 *
 * HINTS:
 * - Use two pointers from start and end
 * - Skip non-alphanumeric characters
 * - Compare characters after converting to same case
 */

function isPalindrome(s) {
  // Two pointers approach - O(1) space
  let left = 0;
  let right = s.length - 1;

  while (left < right) {
    // Skip non-alphanumeric characters from left
    while (left < right && !isAlphanumeric(s[left])) {
      left++;
    }

    // Skip non-alphanumeric characters from right
    while (left < right && !isAlphanumeric(s[right])) {
      right--;
    }

    // Compare characters (case-insensitive)
    if (s[left].toLowerCase() !== s[right].toLowerCase()) {
      return false;
    }

    left++;
    right--;
  }

  return true;
}

// Helper function to check if character is alphanumeric
function isAlphanumeric(char) {
  const code = char.charCodeAt(0);
  return (
    (code >= 48 && code <= 57) || // 0-9
    (code >= 65 && code <= 90) || // A-Z
    (code >= 97 && code <= 122)
  ); // a-z
}

// Test cases
console.log(isPalindrome("A man, a plan, a canal: Panama")); // true
console.log(isPalindrome("race a car")); // false
console.log(isPalindrome(" ")); // true
console.log(isPalindrome("ab_a")); // true
console.log(isPalindrome("0P")); // false
console.log(isPalindrome("a.")); // true
