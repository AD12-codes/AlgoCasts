/**
 * PROBLEM: Container With Most Water
 * DIFFICULTY: Medium
 * 
 * DESCRIPTION:
 * You are given an integer array height of length n. There are n vertical lines 
 * drawn such that the two endpoints of the ith line are (i, 0) and (i, height[i]).
 * Find two lines that together with the x-axis form a container, such that the 
 * container contains the most water. Return the maximum amount of water a container can store.
 * Notice that you may not slant the container.
 * 
 * EXAMPLES:
 * Input: height = [1,8,6,2,5,4,8,3,7]
 * Output: 49
 * Explanation: Lines at index 1 (height 8) and index 8 (height 7) form container.
 * Area = min(8,7) * (8-1) = 7 * 7 = 49
 * 
 * Input: height = [1,1]
 * Output: 1
 * 
 * Input: height = [4,3,2,1,4]
 * Output: 16
 * 
 * CONSTRAINTS:
 * - n == height.length
 * - 2 <= n <= 10^5
 * - 0 <= height[i] <= 10^4
 * 
 * CONCEPTS BEING TESTED:
 * - Two Pointers technique
 * - Greedy approach
 * - Area calculation
 * 
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Use two pointers: left and right at ends
 * - Area = min(height[left], height[right]) * (right - left)
 * - Move the pointer with smaller height inward
 * - Why? Because moving the taller pointer can only decrease area
 * - Time Complexity: O(n)
 * - Space Complexity: O(1)
 * 
 * HINTS:
 * - Start with pointers at both ends (maximum width)
 * - Calculate current area
 * - Move the pointer pointing to the shorter line
 * - Keep track of maximum area seen
 */

function maxArea(height) {
  // Two pointers from both ends
  let left = 0;
  let right = height.length - 1;
  let maxArea = 0;
  
  while (left < right) {
    // Calculate current area
    const width = right - left;
    const currentHeight = Math.min(height[left], height[right]);
    const area = width * currentHeight;
    
    maxArea = Math.max(maxArea, area);
    
    // Move pointer with smaller height (greedy approach)
    if (height[left] < height[right]) {
      left++;
    } else {
      right--;
    }
  }
  
  return maxArea;
}

// Test cases
console.log(maxArea([1, 8, 6, 2, 5, 4, 8, 3, 7])); // 49
console.log(maxArea([1, 1])); // 1
console.log(maxArea([4, 3, 2, 1, 4])); // 16
console.log(maxArea([1, 2, 1])); // 2
console.log(maxArea([2, 3, 4, 5, 18, 17, 6])); // 17
