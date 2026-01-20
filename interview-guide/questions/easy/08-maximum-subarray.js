/**
 * PROBLEM: Maximum Subarray
 * DIFFICULTY: Easy
 *
 * DESCRIPTION:
 * Given an integer array nums, find the subarray with the largest sum, and return its sum.
 * A subarray is a contiguous non-empty sequence of elements within an array.
 *
 * EXAMPLES:
 * Input: nums = [-2,1,-3,4,-1,2,1,-5,4]
 * Output: 6
 * Explanation: The subarray [4,-1,2,1] has the largest sum 6.
 *
 * Input: nums = [1]
 * Output: 1
 * Explanation: The subarray [1] has the largest sum 1.
 *
 * Input: nums = [5,4,-1,7,8]
 * Output: 23
 * Explanation: The subarray [5,4,-1,7,8] has the largest sum 23.
 *
 * CONSTRAINTS:
 * - 1 <= nums.length <= 10^5
 * - -10^4 <= nums[i] <= 10^4
 *
 * CONCEPTS BEING TESTED:
 * - Dynamic Programming (Kadane's Algorithm)
 * - Greedy approach
 * - Array traversal
 *
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Kadane's Algorithm: keep track of current sum and max sum
 * - At each position, decide: extend current subarray or start new one
 * - currentSum = Math.max(num, currentSum + num)
 * - Update maxSum if currentSum is larger
 * - Time Complexity: O(n)
 * - Space Complexity: O(1)
 *
 * HINTS:
 * - This is Kadane's Algorithm - a classic DP problem
 * - Keep track of current subarray sum and maximum sum seen
 * - If current sum becomes negative, it's better to start fresh
 * - At each element, decide: add to existing subarray or start new one
 */

function maxSubArray(nums) {
  // Kadane's Algorithm - Dynamic Programming approach
  let currentSum = nums[0];
  let maxSum = nums[0];

  // Track indices for the subarray
  let start = 0; // Start of current subarray
  let end = 0; // End of current subarray
  let maxStart = 0; // Start of max subarray
  let maxEnd = 0; // End of max subarray

  for (let i = 1; i < nums.length; i++) {
    // If starting fresh is better, update start index
    if (nums[i] > currentSum + nums[i]) {
      currentSum = nums[i];
      start = i;
      end = i;
    } else {
      currentSum = currentSum + nums[i];
      end = i;
    }

    // Update maximum sum and save indices
    if (currentSum > maxSum) {
      maxSum = currentSum;
      maxStart = start;
      maxEnd = end;
    }
  }

  // Return both sum and subarray
  return {
    sum: maxSum,
    subarray: nums.slice(maxStart, maxEnd + 1),
  };
}

// Test cases
console.log(maxSubArray([-2, 1, -3, 4, -1, 2, 1, -5, 4]));
// { sum: 6, subarray: [4, -1, 2, 1] }

console.log(maxSubArray([1]));
// { sum: 1, subarray: [1] }

console.log(maxSubArray([5, 4, -1, 7, 8]));
// { sum: 23, subarray: [5, 4, -1, 7, 8] }

console.log(maxSubArray([-1]));
// { sum: -1, subarray: [-1] }

console.log(maxSubArray([-2, -1]));
// { sum: -1, subarray: [-1] }

console.log(maxSubArray([1, 2, 3, 4, 5]));
// { sum: 15, subarray: [1, 2, 3, 4, 5] }

// function maxSubArray(nums) {
//   // Kadane's Algorithm - Dynamic Programming approach
//   let currentSum = nums[0];
//   let maxSum = nums[0];

//   for (let i = 1; i < nums.length; i++) {
//     // At each position, decide: extend current subarray or start new one
//     currentSum = Math.max(nums[i], currentSum + nums[i]);

//     // Update maximum sum if current sum is larger
//     maxSum = Math.max(maxSum, currentSum);
//   }

//   return maxSum;
// }
