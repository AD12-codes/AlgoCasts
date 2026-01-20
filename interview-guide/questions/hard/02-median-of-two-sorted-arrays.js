/**
 * PROBLEM: Median of Two Sorted Arrays
 * DIFFICULTY: Hard
 * 
 * DESCRIPTION:
 * Given two sorted arrays nums1 and nums2 of size m and n respectively, return 
 * the median of the two sorted arrays. The overall run time complexity should be O(log (m+n)).
 * 
 * EXAMPLES:
 * Input: nums1 = [1,3], nums2 = [2]
 * Output: 2.00000
 * Explanation: merged array = [1,2,3] and median is 2.
 * 
 * Input: nums1 = [1,2], nums2 = [3,4]
 * Output: 2.50000
 * Explanation: merged array = [1,2,3,4] and median is (2 + 3) / 2 = 2.5.
 * 
 * CONSTRAINTS:
 * - nums1.length == m
 * - nums2.length == n
 * - 0 <= m <= 1000
 * - 0 <= n <= 1000
 * - 1 <= m + n <= 2000
 * - -10^6 <= nums1[i], nums2[i] <= 10^6
 * 
 * CONCEPTS BEING TESTED:
 * - Binary Search on smaller array
 * - Partition concept
 * - Edge case handling
 * 
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Binary search on the smaller array
 * - Partition both arrays such that left half = right half (or left = right + 1)
 * - All elements in left half <= all elements in right half
 * - Check: maxLeft1 <= minRight2 && maxLeft2 <= minRight1
 * - Median is based on max of left halves and min of right halves
 * - Time Complexity: O(log(min(m,n)))
 * - Space Complexity: O(1)
 * 
 * HINTS:
 * - Don't merge arrays - would be O(m+n)
 * - Use binary search to partition arrays
 * - Find partition where left elements <= right elements
 * - Handle edge cases: one array empty, partition at ends
 */

function findMedianSortedArrays(nums1, nums2) {
  // Your code here
}

// Test cases
console.log(findMedianSortedArrays([1, 3], [2])); // 2.0
console.log(findMedianSortedArrays([1, 2], [3, 4])); // 2.5
console.log(findMedianSortedArrays([0, 0], [0, 0])); // 0.0
console.log(findMedianSortedArrays([], [1])); // 1.0
console.log(findMedianSortedArrays([2], [])); // 2.0
console.log(findMedianSortedArrays([1, 3, 5, 7], [2, 4, 6, 8])); // 4.5
