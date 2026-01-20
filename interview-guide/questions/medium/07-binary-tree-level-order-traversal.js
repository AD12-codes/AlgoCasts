/**
 * PROBLEM: Binary Tree Level Order Traversal
 * DIFFICULTY: Medium
 * 
 * DESCRIPTION:
 * Given the root of a binary tree, return the level order traversal of its nodes' 
 * values. (i.e., from left to right, level by level).
 * 
 * EXAMPLES:
 * Input: root = [3,9,20,null,null,15,7]
 * Tree:     3
 *          / \
 *         9  20
 *           /  \
 *          15   7
 * Output: [[3],[9,20],[15,7]]
 * 
 * Input: root = [1]
 * Output: [[1]]
 * 
 * Input: root = []
 * Output: []
 * 
 * CONSTRAINTS:
 * - The number of nodes in the tree is in the range [0, 2000]
 * - -1000 <= Node.val <= 1000
 * 
 * CONCEPTS BEING TESTED:
 * - Binary Tree traversal
 * - BFS (Breadth-First Search)
 * - Queue data structure
 * 
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Use Queue for BFS traversal
 * - Process nodes level by level
 * - Track level size before processing each level
 * - Array can be used as queue with push() and shift()
 * - Time Complexity: O(n)
 * - Space Complexity: O(n)
 * 
 * HINTS:
 * - Use BFS with a queue
 * - Before processing each level, record the queue size
 * - Process exactly that many nodes (one level)
 * - Add children of current level to queue for next level
 */

// TreeNode definition
class TreeNode {
  constructor(val = 0, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

// Helper to create tree from array
function createTree(arr, index = 0) {
  if (index >= arr.length || arr[index] === null) return null;
  const root = new TreeNode(arr[index]);
  root.left = createTree(arr, 2 * index + 1);
  root.right = createTree(arr, 2 * index + 2);
  return root;
}

function levelOrder(root) {
  // BFS using queue
  if (!root) return [];
  
  const result = [];
  const queue = [root];
  
  while (queue.length > 0) {
    const levelSize = queue.length;
    const currentLevel = [];
    
    // Process all nodes at current level
    for (let i = 0; i < levelSize; i++) {
      const node = queue.shift();
      currentLevel.push(node.val);
      
      // Add children for next level
      if (node.left) queue.push(node.left);
      if (node.right) queue.push(node.right);
    }
    
    result.push(currentLevel);
  }
  
  return result;
}

// Test cases
console.log(levelOrder(createTree([3, 9, 20, null, null, 15, 7]))); // [[3],[9,20],[15,7]]
console.log(levelOrder(createTree([1]))); // [[1]]
console.log(levelOrder(createTree([]))); // []
console.log(levelOrder(createTree([1, 2, 3, 4, 5]))); // [[1],[2,3],[4,5]]
