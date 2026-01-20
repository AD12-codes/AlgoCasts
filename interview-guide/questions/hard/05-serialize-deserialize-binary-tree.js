/**
 * PROBLEM: Serialize and Deserialize Binary Tree
 * DIFFICULTY: Hard
 * 
 * DESCRIPTION:
 * Serialization is the process of converting a data structure or object into a 
 * sequence of bits so that it can be stored in a file or memory buffer, or 
 * transmitted across a network connection link to be reconstructed later in the 
 * same or another computer environment.
 * 
 * Design an algorithm to serialize and deserialize a binary tree. There is no 
 * restriction on how your serialization/deserialization algorithm should work. 
 * You just need to ensure that a binary tree can be serialized to a string and 
 * this string can be deserialized to the original tree structure.
 * 
 * EXAMPLES:
 * Input: root = [1,2,3,null,null,4,5]
 * Output: [1,2,3,null,null,4,5]
 * 
 * Input: root = []
 * Output: []
 * 
 * CONSTRAINTS:
 * - The number of nodes in the tree is in the range [0, 10^4]
 * - -1000 <= Node.val <= 1000
 * 
 * CONCEPTS BEING TESTED:
 * - Tree traversal (preorder, level-order)
 * - String manipulation
 * - Recursion
 * - Tree construction
 * 
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Method 1: Preorder traversal (root, left, right) with null markers
 * - Use delimiter like ',' to separate values
 * - Use 'null' or 'N' for null nodes
 * - Deserialize by consuming tokens in preorder
 * - Method 2: Level-order with queue (BFS)
 * - Time Complexity: O(n) for both operations
 * - Space Complexity: O(n)
 * 
 * HINTS:
 * - Preorder traversal is natural for serialization
 * - Include null markers so you know when subtrees end
 * - For deserialize, use recursion matching the serialize pattern
 * - Split serialized string and consume tokens in order
 */

class TreeNode {
  constructor(val = 0, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/**
 * Encodes a tree to a single string.
 */
function serialize(root) {
  // Your code here
}

/**
 * Decodes your encoded data to tree.
 */
function deserialize(data) {
  // Your code here
}

// Test cases
const tree1 = new TreeNode(1);
tree1.left = new TreeNode(2);
tree1.right = new TreeNode(3);
tree1.right.left = new TreeNode(4);
tree1.right.right = new TreeNode(5);

const serialized = serialize(tree1);
console.log("Serialized:", serialized);
const deserialized = deserialize(serialized);
console.log("Deserialized matches original:", serialize(deserialized) === serialized);

const tree2 = null;
console.log("Empty tree:", serialize(deserialize(serialize(tree2))) === serialize(tree2));

const tree3 = new TreeNode(1);
console.log("Single node:", serialize(deserialize(serialize(tree3))) === serialize(tree3));
