/**
 * PROBLEM: Merge Sorted Array
 * DIFFICULTY: Easy
 *
 * DESCRIPTION:
 * You are given two integer arrays nums1 and nums2, sorted in non-decreasing order,
 * and two integers m and n, representing the number of elements in nums1 and nums2
 * respectively. Merge nums2 into nums1 as one sorted array.
 *
 * The final sorted array should be stored inside the array nums1. To accommodate
 * this, nums1 has a length of m + n, where the first m elements denote the elements
 * that should be merged, and the last n elements are set to 0 and should be ignored.
 * nums2 has a length of n.
 *
 * EXAMPLES:
 * Input: nums1 = [1,2,3,0,0,0], m = 3, nums2 = [2,5,6], n = 3
 * Output: [1,2,2,3,5,6]
 * Explanation: Merge [1,2,3] and [2,5,6] into nums1
 *
 * Input: nums1 = [1], m = 1, nums2 = [], n = 0
 * Output: [1]
 *
 * Input: nums1 = [0], m = 0, nums2 = [1], n = 1
 * Output: [1]
 *
 * CONSTRAINTS:
 * - nums1.length == m + n
 * - nums2.length == n
 * - 0 <= m, n <= 200
 * - 1 <= m + n <= 200
 * - -10^9 <= nums1[i], nums2[j] <= 10^9
 *
 * CONCEPTS BEING TESTED:
 * - Two Pointers technique
 * - Array manipulation (in-place)
 * - Working backwards to avoid overwriting
 *
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Three pointers: one for each array, one for merged position
 * - Work from end to beginning to avoid overwriting
 * - Array indexing and modification
 * - Time Complexity: O(m + n)
 * - Space Complexity: O(1)
 *
 * HINTS:
 * - Start from the end of both arrays
 * - Place larger element at the end of nums1
 * - This avoids the need to shift elements
 */

function merge(nums1, m, nums2, n) {
  let p1 = m - 1;
  let p2 = n - 1;
  let p3 = m + n - 1;

  while (p1 >= 0 && p2 >= 0) {
    if (nums1[p1] > nums2[p2]) {
      nums1[p3] = nums1[p1];
      p1--;
    } else {
      nums1[p3] = nums2[p2];
      p2--;
    }
    p3--;
  }

  while (p2 >= 0) {
    nums1[p3] = nums2[p2];
    p2--;
    p3--;
  }
}

// Test cases
let arr1 = [1, 2, 3, 0, 0, 0];
merge(arr1, 3, [2, 5, 6], 3);
console.log(arr1); // [1, 2, 2, 3, 5, 6]

let arr2 = [1];
merge(arr2, 1, [], 0);
console.log(arr2); // [1]

let arr3 = [0];
merge(arr3, 0, [1], 1);
console.log(arr3); // [1]

let arr4 = [4, 5, 6, 0, 0, 0];
merge(arr4, 3, [1, 2, 3], 3);
console.log(arr4); // [1, 2, 3, 4, 5, 6]

let arr5 = [1, 2, 4, 5, 6, 0];
merge(arr5, 5, [3], 1);
console.log(arr5); // [1, 2, 3, 4, 5, 6]
