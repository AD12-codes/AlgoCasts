/**
 * PROBLEM: Product of Array Except Self
 * DIFFICULTY: Medium
 * 
 * DESCRIPTION:
 * Given an integer array nums, return an array answer such that answer[i] is 
 * equal to the product of all the elements of nums except nums[i].
 * The product of any prefix or suffix of nums is guaranteed to fit in a 32-bit integer.
 * You must write an algorithm that runs in O(n) time and without using the division operation.
 * 
 * EXAMPLES:
 * Input: nums = [1,2,3,4]
 * Output: [24,12,8,6]
 * 
 * Input: nums = [-1,1,0,-3,3]
 * Output: [0,0,9,0,0]
 * 
 * CONSTRAINTS:
 * - 2 <= nums.length <= 10^5
 * - -30 <= nums[i] <= 30
 * - The product of any prefix or suffix is guaranteed to fit in a 32-bit integer
 * 
 * FOLLOW-UP:
 * Can you solve the problem in O(1) extra space complexity? 
 * (The output array does not count as extra space)
 * 
 * CONCEPTS BEING TESTED:
 * - Array manipulation
 * - Prefix and suffix products
 * - Two-pass algorithm
 * - Space optimization
 * 
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Calculate prefix products (product of all elements before i)
 * - Calculate suffix products (product of all elements after i)
 * - Result[i] = prefix[i] * suffix[i]
 * - Can optimize to O(1) space by using output array for prefix
 * - Time Complexity: O(n)
 * - Space Complexity: O(1) excluding output array
 * 
 * HINTS:
 * - For each position, you need product of left side × product of right side
 * - First pass: calculate prefix products
 * - Second pass: calculate suffix products and multiply with prefix
 * - No division needed!
 */

function productExceptSelf(nums) {
  // Two-pass algorithm: prefix products, then suffix products
  const n = nums.length;
  const result = new Array(n);
  
  // First pass: calculate prefix products
  // result[i] = product of all elements before i
  result[0] = 1;
  for (let i = 1; i < n; i++) {
    result[i] = result[i - 1] * nums[i - 1];
  }
  
  // Second pass: multiply by suffix products
  // Track running product of elements after current index
  let suffixProduct = 1;
  for (let i = n - 1; i >= 0; i--) {
    result[i] = result[i] * suffixProduct;
    suffixProduct *= nums[i];
  }
  
  return result;
}

// Test cases
console.log(productExceptSelf([1, 2, 3, 4])); // [24, 12, 8, 6]
console.log(productExceptSelf([-1, 1, 0, -3, 3])); // [0, 0, 9, 0, 0]
console.log(productExceptSelf([2, 3, 4, 5])); // [60, 40, 30, 24]
console.log(productExceptSelf([1, 1])); // [1, 1]
console.log(productExceptSelf([5, 9, 2, 6])); // [108, 60, 270, 90]
