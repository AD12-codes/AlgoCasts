/**
 * PROBLEM: Validate Binary Search Tree
 * DIFFICULTY: Medium
 * 
 * DESCRIPTION:
 * Given the root of a binary tree, determine if it is a valid binary search tree (BST).
 * A valid BST is defined as follows:
 * - The left subtree of a node contains only nodes with keys less than the node's key.
 * - The right subtree of a node contains only nodes with keys greater than the node's key.
 * - Both the left and right subtrees must also be binary search trees.
 * 
 * EXAMPLES:
 * Input: root = [2,1,3]
 * Tree:   2
 *        / \
 *       1   3
 * Output: true
 * 
 * Input: root = [5,1,4,null,null,3,6]
 * Tree:     5
 *          / \
 *         1   4
 *            / \
 *           3   6
 * Output: false
 * Explanation: The root node's value is 5 but its right child's value is 4.
 * 
 * Input: root = [2,2,2]
 * Output: false
 * 
 * CONSTRAINTS:
 * - The number of nodes in the tree is in the range [1, 10^4]
 * - -2^31 <= Node.val <= 2^31 - 1
 * 
 * CONCEPTS BEING TESTED:
 * - Binary Tree traversal
 * - Recursion with range validation
 * - BST properties
 * 
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Pass valid range [min, max] for each node
 * - Root can be any value: (-Infinity, Infinity)
 * - Left child must be in (min, node.val)
 * - Right child must be in (node.val, max)
 * - Alternative: inorder traversal should give sorted array
 * - Time Complexity: O(n)
 * - Space Complexity: O(h) where h is height
 * 
 * HINTS:
 * - Don't just check if left < node < right
 * - Need to ensure all nodes in left subtree < node
 * - Use recursion with min/max boundaries
 * - Each node must be within a valid range
 */

class TreeNode {
  constructor(val = 0, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

function createTree(arr, index = 0) {
  if (index >= arr.length || arr[index] === null) return null;
  const root = new TreeNode(arr[index]);
  root.left = createTree(arr, 2 * index + 1);
  root.right = createTree(arr, 2 * index + 2);
  return root;
}

function isValidBST(root) {
  // Recursive approach with min/max range validation
  
  function validate(node, min, max) {
    // Base case: null nodes are valid
    if (!node) return true;
    
    // Current node must be within valid range
    if (node.val <= min || node.val >= max) {
      return false;
    }
    
    // Recursively validate left and right subtrees
    // Left subtree: all values must be < node.val
    // Right subtree: all values must be > node.val
    return validate(node.left, min, node.val) && 
           validate(node.right, node.val, max);
  }
  
  // Start with infinite range
  return validate(root, -Infinity, Infinity);
}

// Test cases
console.log(isValidBST(createTree([2, 1, 3]))); // true
console.log(isValidBST(createTree([5, 1, 4, null, null, 3, 6]))); // false
console.log(isValidBST(createTree([2, 2, 2]))); // false
console.log(isValidBST(createTree([1]))); // true

// Manual tree construction for edge cases
const tree1 = new TreeNode(5);
tree1.left = new TreeNode(4);
tree1.right = new TreeNode(6);
tree1.right.left = new TreeNode(3);
tree1.right.right = new TreeNode(7);
console.log(isValidBST(tree1)); // false (3 is less than 5)
