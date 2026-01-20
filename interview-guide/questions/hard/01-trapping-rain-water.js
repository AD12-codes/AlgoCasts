/**
 * PROBLEM: Trapping Rain Water
 * DIFFICULTY: Hard
 * 
 * DESCRIPTION:
 * Given n non-negative integers representing an elevation map where the width 
 * of each bar is 1, compute how much water it can trap after raining.
 * 
 * EXAMPLES:
 * Input: height = [0,1,0,2,1,0,1,3,2,1,2,1]
 * Output: 6
 * Explanation: The elevation map (black section) is represented by array [0,1,0,2,1,0,1,3,2,1,2,1]. 
 * In this case, 6 units of rain water (blue section) are being trapped.
 * 
 * Input: height = [4,2,0,3,2,5]
 * Output: 9
 * 
 * CONSTRAINTS:
 * - n == height.length
 * - 1 <= n <= 2 * 10^4
 * - 0 <= height[i] <= 10^5
 * 
 * CONCEPTS BEING TESTED:
 * - Two Pointers technique
 * - Dynamic Programming
 * - Array manipulation
 * - Math and logic
 * 
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Water at position i = min(maxLeft, maxRight) - height[i]
 * - Method 1: Precompute max heights to left and right (DP)
 * - Method 2: Two pointers (optimal O(1) space)
 * - Use two pointers from both ends
 * - Track maxLeft and maxRight
 * - Time Complexity: O(n)
 * - Space Complexity: O(1) with two pointers, O(n) with DP arrays
 * 
 * HINTS:
 * - Water trapped depends on the shorter of the tallest bars on left and right
 * - Use two pointers starting from both ends
 * - Move the pointer with smaller max height
 * - Calculate water only when current height < max height
 */

function trap(height) {
  // Your code here
}

// Test cases
console.log(trap([0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1])); // 6
console.log(trap([4, 2, 0, 3, 2, 5])); // 9
console.log(trap([4, 2, 3])); // 1
console.log(trap([5, 4, 1, 2])); // 1
console.log(trap([3, 0, 2, 0, 4])); // 7
