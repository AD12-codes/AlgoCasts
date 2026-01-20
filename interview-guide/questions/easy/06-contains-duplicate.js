/**
 * PROBLEM: Contains Duplicate
 * DIFFICULTY: Easy
 *
 * DESCRIPTION:
 * Given an integer array nums, return true if any value appears at least twice
 * in the array, and return false if every element is distinct.
 *
 * EXAMPLES:
 * Input: nums = [1,2,3,1]
 * Output: true
 *
 * Input: nums = [1,2,3,4]
 * Output: false
 *
 * Input: nums = [1,1,1,3,3,4,3,2,4,2]
 * Output: true
 *
 * CONSTRAINTS:
 * - 1 <= nums.length <= 10^5
 * - -10^9 <= nums[i] <= 10^9
 *
 * CONCEPTS BEING TESTED:
 * - Set for tracking unique values
 * - Hash table usage
 * - Duplicate detection
 *
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Set for O(1) lookup and automatic uniqueness
 * - Set.has() method for checking existence
 * - Set.add() method for adding elements
 * - Alternative: use Object as hash map
 * - Time Complexity: O(n)
 * - Space Complexity: O(n)
 *
 * HINTS:
 * - Use a Set to track numbers you've seen
 * - If a number is already in the Set, return true
 * - If you finish the loop without finding duplicates, return false
 * - This is a classic "have we seen this before?" problem
 */

function containsDuplicate(nums) {
  // Use Set for O(1) lookup
  const seen = new Set();

  for (let num of nums) {
    // If number already exists in set, we found a duplicate
    if (seen.has(num)) {
      return true;
    }
    seen.add(num);
  }

  return false;
}

// Test cases
console.log(containsDuplicate([1, 2, 3, 1])); // true
console.log(containsDuplicate([1, 2, 3, 4])); // false
console.log(containsDuplicate([1, 1, 1, 3, 3, 4, 3, 2, 4, 2])); // true
console.log(containsDuplicate([1])); // false
console.log(containsDuplicate([1, 5, -2, -4, 0])); // false
console.log(containsDuplicate([0, 0])); // true
