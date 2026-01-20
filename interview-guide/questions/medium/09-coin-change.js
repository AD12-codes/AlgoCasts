/**
 * PROBLEM: Coin Change
 * DIFFICULTY: Medium
 * 
 * DESCRIPTION:
 * You are given an integer array coins representing coins of different denominations 
 * and an integer amount representing a total amount of money. Return the fewest 
 * number of coins that you need to make up that amount. If that amount of money 
 * cannot be made up by any combination of the coins, return -1.
 * You may assume that you have an infinite number of each kind of coin.
 * 
 * EXAMPLES:
 * Input: coins = [1,2,5], amount = 11
 * Output: 3
 * Explanation: 11 = 5 + 5 + 1
 * 
 * Input: coins = [2], amount = 3
 * Output: -1
 * 
 * Input: coins = [1], amount = 0
 * Output: 0
 * 
 * CONSTRAINTS:
 * - 1 <= coins.length <= 12
 * - 1 <= coins[i] <= 2^31 - 1
 * - 0 <= amount <= 10^4
 * 
 * CONCEPTS BEING TESTED:
 * - Dynamic Programming
 * - Bottom-up approach
 * - Unbounded knapsack variation
 * 
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Create DP array where dp[i] = minimum coins for amount i
 * - Initialize dp[0] = 0, rest to Infinity
 * - For each amount, try each coin: dp[i] = min(dp[i], dp[i-coin] + 1)
 * - Return dp[amount] if not Infinity, else -1
 * - Time Complexity: O(amount × coins.length)
 * - Space Complexity: O(amount)
 * 
 * HINTS:
 * - Use DP array where dp[i] represents min coins needed for amount i
 * - Base case: dp[0] = 0 (0 coins needed for amount 0)
 * - For each amount, try using each coin denomination
 * - Build solution bottom-up from amount 0 to target
 */

function coinChange(coins, amount) {
  // Dynamic Programming - bottom-up approach
  // dp[i] = minimum coins needed for amount i
  const dp = new Array(amount + 1).fill(Infinity);
  dp[0] = 0; // Base case: 0 coins for amount 0
  
  // Build up solutions for amounts 1 to target
  for (let i = 1; i <= amount; i++) {
    // Try each coin denomination
    for (let coin of coins) {
      if (i >= coin) {
        // Can use this coin: take min of current or using this coin
        dp[i] = Math.min(dp[i], dp[i - coin] + 1);
      }
    }
  }
  
  // Return result or -1 if impossible
  return dp[amount] === Infinity ? -1 : dp[amount];
}

// Test cases
console.log(coinChange([1, 2, 5], 11)); // 3
console.log(coinChange([2], 3)); // -1
console.log(coinChange([1], 0)); // 0
console.log(coinChange([1, 3, 4, 5], 7)); // 2 (3 + 4)
console.log(coinChange([2, 5, 10, 1], 27)); // 4
console.log(coinChange([186, 419, 83, 408], 6249)); // 20
