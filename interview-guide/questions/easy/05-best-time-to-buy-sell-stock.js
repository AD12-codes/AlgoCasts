/**
 * PROBLEM: Best Time to Buy and Sell Stock
 * DIFFICULTY: Easy
 *
 * DESCRIPTION:
 * You are given an array prices where prices[i] is the price of a given stock
 * on the ith day. You want to maximize your profit by choosing a single day to
 * buy one stock and choosing a different day in the future to sell that stock.
 * Return the maximum profit you can achieve from this transaction. If you cannot
 * achieve any profit, return 0.
 *
 * EXAMPLES:
 * Input: prices = [7,1,5,3,6,4]
 * Output: 5
 * Explanation: Buy on day 2 (price = 1) and sell on day 5 (price = 6), profit = 6-1 = 5.
 *
 * Input: prices = [7,6,4,3,1]
 * Output: 0
 * Explanation: No profit possible, prices only decrease.
 *
 * Input: prices = [2,4,1]
 * Output: 2
 * Explanation: Buy on day 1 (price = 2) and sell on day 2 (price = 4), profit = 2.
 *
 * CONSTRAINTS:
 * - 1 <= prices.length <= 10^5
 * - 0 <= prices[i] <= 10^4
 *
 * CONCEPTS BEING TESTED:
 * - Single pass algorithm
 * - Tracking minimum and maximum
 * - Greedy approach
 *
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Track minimum price seen so far
 * - Calculate profit at each step (current price - min price)
 * - Update maximum profit
 * - Time Complexity: O(n)
 * - Space Complexity: O(1)
 *
 * HINTS:
 * - Keep track of the minimum price seen so far
 * - For each price, calculate profit if we sell today
 * - Update maximum profit if current profit is higher
 * - You must buy before you sell (can't sell before buying)
 */

function maxProfit(prices) {
  // Greedy approach: track minimum price and maximum profit
  let minPrice = Infinity;
  let maxProfit = 0;

  for (let price of prices) {
    // Update minimum price if we found a lower price
    if (price < minPrice) {
      minPrice = price;
    }
    // Calculate profit if we sell today
    else if (price - minPrice > maxProfit) {
      maxProfit = price - minPrice;
    }
  }

  return maxProfit;
}

// Test cases
console.log(maxProfit([7, 1, 5, 3, 6, 4])); // 5
console.log(maxProfit([7, 6, 4, 3, 1])); // 0
console.log(maxProfit([2, 4, 1])); // 2
console.log(maxProfit([1, 2])); // 1
console.log(maxProfit([3, 3, 5, 0, 0, 3, 1, 4])); // 4
console.log(maxProfit([1])); // 0
