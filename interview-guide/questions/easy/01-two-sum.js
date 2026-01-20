/**
 * PROBLEM: Two Sum
 * DIFFICULTY: Easy
 *
 * DESCRIPTION:
 * Given an array of integers nums and an integer target, return indices of the
 * two numbers such that they add up to target. You may assume that each input
 * would have exactly one solution, and you may not use the same element twice.
 * You can return the answer in any order.
 *
 * EXAMPLES:
 * Input: nums = [2,7,11,15], target = 9
 * Output: [0,1]
 * Explanation: Because nums[0] + nums[1] == 9, we return [0, 1].
 *
 * Input: nums = [3,2,4], target = 6
 * Output: [1,2]
 *
 * Input: nums = [3,3], target = 6
 * Output: [0,1]
 *
 * CONSTRAINTS:
 * - 2 <= nums.length <= 10^4
 * - -10^9 <= nums[i] <= 10^9
 * - -10^9 <= target <= 10^9
 * - Only one valid answer exists
 *
 * CONCEPTS BEING TESTED:
 * - Hash Maps / Objects for O(1) lookup
 * - Array iteration
 * - Complement pattern (target - current)
 *
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Object or Map for storing value-to-index mapping
 * - Single pass through array
 * - Time Complexity: O(n)
 * - Space Complexity: O(n)
 *
 * HINTS:
 * - For each number, check if (target - number) exists in your hash map
 * - Store numbers you've seen along with their indices
 * - This is a classic "complement" pattern problem
 */

function twoSum(nums, target) {
  // Hash map to store value -> index mapping
  const map = {};

  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i];

    // If complement exists in map, we found our pair
    if (complement in map) {
      return [map[complement], i];
    }

    // Store current number with its index
    map[nums[i]] = i;
  }
}

// Test cases
console.log(twoSum([2, 7, 11, 15], 9)); // [0, 1]
console.log(twoSum([3, 2, 4], 6)); // [1, 2]
console.log(twoSum([3, 3], 6)); // [0, 1]
console.log(twoSum([-1, -2, -3, -4, -5], -8)); // [2, 4]
console.log(twoSum([1, 5, 3, 7, 9], 10)); // [1, 3] or other valid pairs
