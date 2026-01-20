/**
 * PROBLEM: Permutations
 * DIFFICULTY: Medium
 * 
 * DESCRIPTION:
 * Given an array nums of distinct integers, return all the possible permutations.
 * You can return the answer in any order.
 * 
 * EXAMPLES:
 * Input: nums = [1,2,3]
 * Output: [[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]]
 * 
 * Input: nums = [0,1]
 * Output: [[0,1],[1,0]]
 * 
 * Input: nums = [1]
 * Output: [[1]]
 * 
 * CONSTRAINTS:
 * - 1 <= nums.length <= 6
 * - -10 <= nums[i] <= 10
 * - All the integers of nums are unique
 * 
 * CONCEPTS BEING TESTED:
 * - Backtracking
 * - Recursion
 * - Array manipulation
 * 
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Use backtracking to generate all permutations
 * - At each step, try each unused number
 * - Track which numbers are used
 * - When current permutation reaches length n, add to result
 * - Backtrack by removing last added number
 * - Time Complexity: O(n! × n)
 * - Space Complexity: O(n) for recursion depth
 * 
 * HINTS:
 * - Use backtracking pattern
 * - Build permutation one element at a time
 * - Try each remaining element at current position
 * - When permutation is complete, add copy to result
 * - Don't forget to backtrack (remove last element)
 */

function permute(nums) {
  // Backtracking approach
  const result = [];
  
  function backtrack(current, remaining) {
    // Base case: no more numbers to add
    if (remaining.length === 0) {
      result.push([...current]); // Add copy of current permutation
      return;
    }
    
    // Try each remaining number
    for (let i = 0; i < remaining.length; i++) {
      // Choose
      current.push(remaining[i]);
      
      // Explore with remaining numbers (excluding current choice)
      const newRemaining = [...remaining.slice(0, i), ...remaining.slice(i + 1)];
      backtrack(current, newRemaining);
      
      // Unchoose (backtrack)
      current.pop();
    }
  }
  
  backtrack([], nums);
  return result;
}

// Test cases
console.log(permute([1, 2, 3]));
// [[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]]

console.log(permute([0, 1]));
// [[0,1],[1,0]]

console.log(permute([1]));
// [[1]]

console.log(permute([1, 2]));
// [[1,2],[2,1]]
