/**
 * PROBLEM: Number of Islands
 * DIFFICULTY: Medium
 * 
 * DESCRIPTION:
 * Given an m x n 2D binary grid which represents a map of '1's (land) and '0's (water), 
 * return the number of islands. An island is surrounded by water and is formed by 
 * connecting adjacent lands horizontally or vertically. You may assume all four edges 
 * of the grid are all surrounded by water.
 * 
 * EXAMPLES:
 * Input: grid = [
 *   ["1","1","1","1","0"],
 *   ["1","1","0","1","0"],
 *   ["1","1","0","0","0"],
 *   ["0","0","0","0","0"]
 * ]
 * Output: 1
 * 
 * Input: grid = [
 *   ["1","1","0","0","0"],
 *   ["1","1","0","0","0"],
 *   ["0","0","1","0","0"],
 *   ["0","0","0","1","1"]
 * ]
 * Output: 3
 * 
 * CONSTRAINTS:
 * - m == grid.length
 * - n == grid[i].length
 * - 1 <= m, n <= 300
 * - grid[i][j] is '0' or '1'
 * 
 * CONCEPTS BEING TESTED:
 * - Graph traversal (DFS or BFS)
 * - 2D array manipulation
 * - Visited tracking or grid modification
 * 
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Use DFS or BFS to explore each island
 * - Mark visited cells (change '1' to '0' or use visited set)
 * - For each unvisited '1', increment island count and explore entire island
 * - Explore 4 directions: up, down, left, right
 * - Time Complexity: O(m × n)
 * - Space Complexity: O(m × n) for recursion stack in worst case
 * 
 * HINTS:
 * - Iterate through each cell in the grid
 * - When you find a '1', it's a new island - increment counter
 * - Use DFS/BFS to mark all connected '1's as visited
 * - Continue until all cells are processed
 */

function numIslands(grid) {
  // DFS approach to explore and mark islands
  if (!grid || grid.length === 0) return 0;
  
  const rows = grid.length;
  const cols = grid[0].length;
  let count = 0;
  
  // DFS to mark all connected land cells
  function dfs(row, col) {
    // Base cases: out of bounds or water
    if (row < 0 || row >= rows || col < 0 || col >= cols || grid[row][col] === '0') {
      return;
    }
    
    // Mark current cell as visited by changing to '0'
    grid[row][col] = '0';
    
    // Explore all 4 directions
    dfs(row + 1, col); // down
    dfs(row - 1, col); // up
    dfs(row, col + 1); // right
    dfs(row, col - 1); // left
  }
  
  // Iterate through each cell
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (grid[row][col] === '1') {
        count++; // Found new island
        dfs(row, col); // Mark entire island
      }
    }
  }
  
  return count;
}

// Test cases
console.log(numIslands([
  ["1", "1", "1", "1", "0"],
  ["1", "1", "0", "1", "0"],
  ["1", "1", "0", "0", "0"],
  ["0", "0", "0", "0", "0"]
])); // 1

console.log(numIslands([
  ["1", "1", "0", "0", "0"],
  ["1", "1", "0", "0", "0"],
  ["0", "0", "1", "0", "0"],
  ["0", "0", "0", "1", "1"]
])); // 3

console.log(numIslands([
  ["1", "0", "1", "0", "1"],
  ["0", "1", "0", "1", "0"],
  ["1", "0", "1", "0", "1"]
])); // 9

console.log(numIslands([["1"]])); // 1
console.log(numIslands([["0"]])); // 0
