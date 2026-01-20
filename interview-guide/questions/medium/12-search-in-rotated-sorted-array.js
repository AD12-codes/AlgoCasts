/**
 * PROBLEM: Search in Rotated Sorted Array
 * DIFFICULTY: Medium
 * 
 * DESCRIPTION:
 * There is an integer array nums sorted in ascending order (with distinct values).
 * Prior to being passed to your function, nums is possibly rotated at an unknown 
 * pivot index k (0 <= k < nums.length) such that the resulting array is 
 * [nums[k], nums[k+1], ..., nums[n-1], nums[0], nums[1], ..., nums[k-1]].
 * For example, [0,1,2,4,5,6,7] might be rotated at pivot index 3 and become [4,5,6,7,0,1,2].
 * Given the array nums after the possible rotation and an integer target, return 
 * the index of target if it is in nums, or -1 if it is not in nums.
 * You must write an algorithm with O(log n) runtime complexity.
 * 
 * EXAMPLES:
 * Input: nums = [4,5,6,7,0,1,2], target = 0
 * Output: 4
 * 
 * Input: nums = [4,5,6,7,0,1,2], target = 3
 * Output: -1
 * 
 * Input: nums = [1], target = 0
 * Output: -1
 * 
 * CONSTRAINTS:
 * - 1 <= nums.length <= 5000
 * - -10^4 <= nums[i] <= 10^4
 * - All values of nums are unique
 * - nums is an ascending array that is possibly rotated
 * - -10^4 <= target <= 10^4
 * 
 * CONCEPTS BEING TESTED:
 * - Binary Search modification
 * - Rotated array properties
 * - Conditional logic
 * 
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Modified binary search
 * - One half of array is always sorted
 * - Determine which half is sorted
 * - Check if target is in sorted half
 * - Time Complexity: O(log n)
 * - Space Complexity: O(1)
 * 
 * HINTS:
 * - Use binary search but determine which half is sorted
 * - If left half is sorted (nums[left] <= nums[mid]), check if target is in range
 * - If right half is sorted, check if target is in that range
 * - Adjust left or right pointer based on where target could be
 */

function search(nums, target) {
  // Modified binary search
  let left = 0;
  let right = nums.length - 1;
  
  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    
    if (nums[mid] === target) {
      return mid;
    }
    
    // Determine which half is sorted
    if (nums[left] <= nums[mid]) {
      // Left half is sorted
      if (target >= nums[left] && target < nums[mid]) {
        // Target is in sorted left half
        right = mid - 1;
      } else {
        // Target is in right half
        left = mid + 1;
      }
    } else {
      // Right half is sorted
      if (target > nums[mid] && target <= nums[right]) {
        // Target is in sorted right half
        left = mid + 1;
      } else {
        // Target is in left half
        right = mid - 1;
      }
    }
  }
  
  return -1; // Target not found
}

// Test cases
console.log(search([4, 5, 6, 7, 0, 1, 2], 0)); // 4
console.log(search([4, 5, 6, 7, 0, 1, 2], 3)); // -1
console.log(search([1], 0)); // -1
console.log(search([1], 1)); // 0
console.log(search([3, 1], 1)); // 1
console.log(search([5, 1, 3], 5)); // 0
