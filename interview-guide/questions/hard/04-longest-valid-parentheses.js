/**
 * PROBLEM: Longest Valid Parentheses
 * DIFFICULTY: Hard
 * 
 * DESCRIPTION:
 * Given a string containing just the characters '(' and ')', return the length 
 * of the longest valid (well-formed) parentheses substring.
 * 
 * EXAMPLES:
 * Input: s = "(()"
 * Output: 2
 * Explanation: The longest valid parentheses substring is "()".
 * 
 * Input: s = ")()())"
 * Output: 4
 * Explanation: The longest valid parentheses substring is "()()".
 * 
 * Input: s = ""
 * Output: 0
 * 
 * CONSTRAINTS:
 * - 0 <= s.length <= 3 * 10^4
 * - s[i] is '(', or ')'
 * 
 * CONCEPTS BEING TESTED:
 * - Dynamic Programming
 * - Stack usage
 * - String manipulation
 * 
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Method 1: Stack to track indices of unmatched parentheses
 * - Push -1 initially, then push index of each '('
 * - On ')', pop and calculate length
 * - Method 2: DP where dp[i] = length of longest valid ending at i
 * - Method 3: Two passes (left-to-right, right-to-left)
 * - Time Complexity: O(n)
 * - Space Complexity: O(n) with stack/DP, O(1) with two-pass
 * 
 * HINTS:
 * - Use stack to track positions of unmatched parentheses
 * - Initialize stack with -1 as base
 * - For '(': push its index
 * - For ')': pop; if stack not empty, calculate length
 * - If stack empty after pop, push current index
 */

function longestValidParentheses(s) {
  // Your code here
}

// Test cases
console.log(longestValidParentheses("(()")); // 2
console.log(longestValidParentheses(")()())")); // 4
console.log(longestValidParentheses("")); // 0
console.log(longestValidParentheses("()(())")); // 6
console.log(longestValidParentheses("(()()")); // 4
console.log(longestValidParentheses("()(()")); // 2
