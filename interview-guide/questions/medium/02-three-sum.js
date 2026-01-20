/**
 * PROBLEM: 3Sum
 * DIFFICULTY: Medium
 *
 * DESCRIPTION:
 * Given an integer array nums, return all the triplets [nums[i], nums[j], nums[k]]
 * such that i != j, i != k, and j != k, and nums[i] + nums[j] + nums[k] == 0.
 * Notice that the solution set must not contain duplicate triplets.
 *
 * EXAMPLES:
 * Input: nums = [-1,0,1,2,-1,-4]
 * Output: [[-1,-1,2],[-1,0,1]]
 * Explanation:
 * nums[0] + nums[1] + nums[2] = (-1) + 0 + 1 = 0.
 * nums[1] + nums[2] + nums[4] = 0 + 1 + (-1) = 0.
 * nums[0] + nums[3] + nums[4] = (-1) + 2 + (-1) = 0.
 *
 * Input: nums = [0,1,1]
 * Output: []
 *
 * Input: nums = [0,0,0]
 * Output: [[0,0,0]]
 *
 * CONSTRAINTS:
 * - 3 <= nums.length <= 3000
 * - -10^5 <= nums[i] <= 10^5
 *
 * CONCEPTS BEING TESTED:
 * - Two Pointers technique
 * - Sorting
 * - Duplicate handling
 * - Array manipulation
 *
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Sort the array first
 * - Fix one number, use two pointers for remaining two
 * - Skip duplicates to avoid duplicate triplets
 * - For each number, find pairs that sum to its negative
 * - Time Complexity: O(n²)
 * - Space Complexity: O(1) or O(n) depending on sort
 *
 * HINTS:
 * - Sort the array first
 * - For each element, use two-pointer technique to find pairs
 * - Skip duplicate values to avoid duplicate triplets
 * - If nums[i] > 0, no need to continue (sorted array)
 */

function threeSum(nums) {
  // Sort array for two-pointer approach and duplicate handling
  nums.sort((a, b) => a - b);
  const result = [];

  for (let i = 0; i < nums.length - 2; i++) {
    // Skip duplicates for first number
    if (i > 0 && nums[i] === nums[i - 1]) continue;

    // Optimization: if first number is positive, no solution possible
    if (nums[i] > 0) break;

    // Two pointers for remaining two numbers
    let left = i + 1;
    let right = nums.length - 1;

    while (left < right) {
      const sum = nums[i] + nums[left] + nums[right];

      if (sum === 0) {
        result.push([nums[i], nums[left], nums[right]]);

        // Skip duplicates for second number
        while (left < right && nums[left] === nums[left + 1]) left++;
        // Skip duplicates for third number
        while (left < right && nums[right] === nums[right - 1]) right--;

        left++;
        right--;
      } else if (sum < 0) {
        left++;
      } else {
        right--;
      }
    }
  }

  return result;
}

// Test cases
console.log(threeSum([-1, 0, 1, 2, -1, -4])); // [[-1,-1,2],[-1,0,1]]
console.log(threeSum([0, 1, 1])); // []
console.log(threeSum([0, 0, 0])); // [[0,0,0]]
console.log(threeSum([-2, 0, 1, 1, 2])); // [[-2,0,2],[-2,1,1]]
console.log(threeSum([1, 2, -2, -1])); // []
