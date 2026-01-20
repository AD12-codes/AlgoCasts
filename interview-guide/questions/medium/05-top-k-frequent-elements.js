/**
 * PROBLEM: Top K Frequent Elements
 * DIFFICULTY: Medium
 * 
 * DESCRIPTION:
 * Given an integer array nums and an integer k, return the k most frequent elements.
 * You may return the answer in any order.
 * 
 * EXAMPLES:
 * Input: nums = [1,1,1,2,2,3], k = 2
 * Output: [1,2]
 * 
 * Input: nums = [1], k = 1
 * Output: [1]
 * 
 * Input: nums = [4,1,-1,2,-1,2,3], k = 2
 * Output: [-1,2]
 * 
 * CONSTRAINTS:
 * - 1 <= nums.length <= 10^5
 * - -10^4 <= nums[i] <= 10^4
 * - k is in the range [1, the number of unique elements in the array]
 * - It is guaranteed that the answer is unique
 * 
 * FOLLOW-UP:
 * Your algorithm's time complexity must be better than O(n log n), where n is the array's size.
 * 
 * CONCEPTS BEING TESTED:
 * - Hash Maps for frequency counting
 * - Sorting or Heap data structure
 * - Bucket sort technique
 * 
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Use Map/Object to count frequencies
 * - Sort by frequency (O(n log n)) or use bucket sort (O(n))
 * - Alternative: use min heap of size k
 * - Bucket sort: create buckets indexed by frequency
 * - Time Complexity: O(n) with bucket sort
 * - Space Complexity: O(n)
 * 
 * HINTS:
 * - First count frequency of each element using Map
 * - Method 1: Sort entries by frequency and take top k
 * - Method 2: Use bucket sort - create array of buckets by frequency
 * - Bucket sort is optimal for this problem
 */

function topKFrequent(nums, k) {
  // Bucket sort approach - O(n) time complexity
  
  // Step 1: Count frequencies
  const freqMap = new Map();
  for (let num of nums) {
    freqMap.set(num, (freqMap.get(num) || 0) + 1);
  }
  
  // Step 2: Create buckets indexed by frequency
  const buckets = Array(nums.length + 1).fill(null).map(() => []);
  for (let [num, freq] of freqMap) {
    buckets[freq].push(num);
  }
  
  // Step 3: Collect top k elements from highest frequency
  const result = [];
  for (let i = buckets.length - 1; i >= 0 && result.length < k; i--) {
    if (buckets[i].length > 0) {
      result.push(...buckets[i]);
    }
  }
  
  return result.slice(0, k);
}

// Test cases
console.log(topKFrequent([1, 1, 1, 2, 2, 3], 2)); // [1, 2]
console.log(topKFrequent([1], 1)); // [1]
console.log(topKFrequent([4, 1, -1, 2, -1, 2, 3], 2)); // [-1, 2] or [2, -1]
console.log(topKFrequent([1, 2, 2, 3, 3, 3], 2)); // [3, 2]
console.log(topKFrequent([5, 5, 5, 5, 6, 6, 7], 1)); // [5]
