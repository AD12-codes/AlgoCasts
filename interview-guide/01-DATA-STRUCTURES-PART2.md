# JavaScript Data Structures Guide - Part 2

## Table of Contents

1. [Stacks](#stacks)
2. [Queues](#queues)
3. [Linked Lists](#linked-lists)
4. [Trees](#trees)
5. [Heaps (Priority Queues)](#heaps-priority-queues)
6. [Graphs](#graphs)
7. [Tries](#tries)

---

## Stacks

### Description

Stacks are Last-In-First-Out (LIFO) data structures. Think of a stack of plates - you add and remove from the top.

### When to Use

- Function call stack (recursion)
- Undo/redo operations
- Backtracking algorithms
- Parentheses matching
- Expression evaluation
- DFS (Depth-First Search)
- Browser history (back button)

### Benefits

- **O(1)** push and pop operations
- Simple to implement
- Memory efficient
- Natural for recursive problems

### Using Array as Stack

```javascript
const stack = [];

// Push - O(1)
stack.push(1);
stack.push(2);
stack.push(3);

// Pop - O(1)
const top = stack.pop(); // 3

// Peek - O(1)
const current = stack[stack.length - 1]; // 2

// Check empty
const isEmpty = stack.length === 0;
```

### Common Patterns

#### Valid Parentheses

```javascript
function isValid(s) {
  const stack = [];
  const pairs = { "(": ")", "{": "}", "[": "]" };

  for (const char of s) {
    if (char in pairs) {
      stack.push(char);
    } else {
      const top = stack.pop();
      if (pairs[top] !== char) return false;
    }
  }

  return stack.length === 0;
}
```

#### DFS with Stack (Iterative)

```javascript
function dfsIterative(root) {
  if (!root) return;
  const stack = [root];

  while (stack.length > 0) {
    const node = stack.pop();
    console.log(node.val);

    // Push right first so left is processed first
    if (node.right) stack.push(node.right);
    if (node.left) stack.push(node.left);
  }
}
```

### Pro Tips

- Arrays are perfect for stacks in JavaScript
- Use `push()` and `pop()` for stack operations
- Stack overflow can occur with deep recursion - use iterative approach
- Consider stack for any problem involving "most recent" or "reverse order"

---

## Queues

### Description

Queues are First-In-First-Out (FIFO) data structures. Think of a line at a store - first person in line is served first.

### When to Use

- BFS (Breadth-First Search)
- Level-order tree traversal
- Task scheduling
- Buffer for streams
- Cache implementation
- Print queue
- Message queues

### Benefits

- **O(1)** enqueue and dequeue operations (with proper implementation)
- Fair ordering (FIFO)
- Natural for level-by-level processing

### Simple Queue (Array-based)

```javascript
const queue = [];

// Enqueue - O(1)
queue.push(1);
queue.push(2);
queue.push(3);

// Dequeue - O(n) with shift()
const first = queue.shift(); // 1

// Peek - O(1)
const front = queue[0]; // 2
```

### Optimized Queue (Object-based, all O(1))

```javascript
class Queue {
  constructor() {
    this.items = {};
    this.frontIndex = 0;
    this.rearIndex = 0;
  }

  enqueue(element) {
    this.items[this.rearIndex] = element;
    this.rearIndex++;
  }

  dequeue() {
    if (this.isEmpty()) return null;
    const item = this.items[this.frontIndex];
    delete this.items[this.frontIndex];
    this.frontIndex++;
    return item;
  }

  front() {
    return this.items[this.frontIndex];
  }

  isEmpty() {
    return this.frontIndex === this.rearIndex;
  }

  size() {
    return this.rearIndex - this.frontIndex;
  }
}
```

### Common Patterns

#### BFS with Queue

```javascript
function bfs(root) {
  if (!root) return;
  const queue = [root];

  while (queue.length > 0) {
    const node = queue.shift();
    console.log(node.val);

    if (node.left) queue.push(node.left);
    if (node.right) queue.push(node.right);
  }
}
```

#### Level Order Traversal

```javascript
function levelOrder(root) {
  if (!root) return [];
  const result = [];
  const queue = [root];

  while (queue.length > 0) {
    const levelSize = queue.length;
    const currentLevel = [];

    for (let i = 0; i < levelSize; i++) {
      const node = queue.shift();
      currentLevel.push(node.val);

      if (node.left) queue.push(node.left);
      if (node.right) queue.push(node.right);
    }

    result.push(currentLevel);
  }

  return result;
}
```

### Pro Tips

- For performance-critical code, use object-based queue (all O(1) operations)
- For simple cases, array with `push()`/`shift()` is fine
- Use queue for BFS, use stack for DFS
- Consider circular buffer for fixed-size queues

---

## Linked Lists

### Description

Linked Lists are linear collections of nodes where each node contains data and a reference (link) to the next node.

### When to Use

- When you need frequent insertions/deletions at beginning or middle
- When size is unknown and changes frequently
- For implementing other data structures (stacks, queues)
- When you don't need random access
- LRU cache implementation

### Benefits

- **O(1)** insertion/deletion at known position
- Dynamic size (no reallocation needed)
- Efficient memory usage for sparse data

### Implementation

```javascript
class Node {
  constructor(data) {
    this.data = data;
    this.next = null;
  }
}

class LinkedList {
  constructor() {
    this.head = null;
    this.size = 0;
  }

  // O(1) - Add at beginning
  prepend(data) {
    const newNode = new Node(data);
    newNode.next = this.head;
    this.head = newNode;
    this.size++;
  }

  // O(n) - Add at end
  append(data) {
    const newNode = new Node(data);
    if (!this.head) {
      this.head = newNode;
    } else {
      let current = this.head;
      while (current.next) {
        current = current.next;
      }
      current.next = newNode;
    }
    this.size++;
  }

  // O(n) - Remove at position
  removeAt(index) {
    if (index < 0 || index >= this.size) return null;

    let current = this.head;

    if (index === 0) {
      this.head = current.next;
    } else {
      let prev = null;
      let count = 0;

      while (count < index) {
        prev = current;
        current = current.next;
        count++;
      }

      prev.next = current.next;
    }

    this.size--;
    return current.data;
  }
}
```

### Common Patterns

#### Two Pointers (Fast & Slow)

```javascript
// Detect cycle
function hasCycle(head) {
  let slow = head;
  let fast = head;

  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
    if (slow === fast) return true;
  }
  return false;
}

// Find middle
function findMiddle(head) {
  let slow = head;
  let fast = head;

  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
  }
  return slow;
}
```

#### Reverse Linked List

```javascript
function reverse(head) {
  let prev = null;
  let current = head;

  while (current) {
    const next = current.next;
    current.next = prev;
    prev = current;
    current = next;
  }

  return prev; // New head
}
```

### Pro Tips

- Use two-pointer technique for many linked list problems
- Draw diagrams to visualize pointer manipulation
- Consider dummy head node to simplify edge cases
- Linked lists are great for LeetCode but rarely used directly in modern JS

---

## Trees

### Description

Trees are hierarchical data structures with a root node and child nodes forming parent-child relationships.

### When to Use

- Hierarchical data (file systems, DOM, org charts)
- Binary Search Trees for sorted data with fast lookup
- Expression parsing
- Decision trees
- Range queries

### Types

1. **Binary Tree** - Each node has at most 2 children
2. **Binary Search Tree (BST)** - Left < Parent < Right
3. **Balanced Trees** - AVL, Red-Black (keep height balanced)
4. **N-ary Tree** - Each node can have N children

### Binary Tree Node

```javascript
class TreeNode {
  constructor(val) {
    this.val = val;
    this.left = null;
    this.right = null;
  }
}
```

### Tree Traversal Methods

#### DFS Traversals

```javascript
// Inorder: Left -> Root -> Right (gives sorted order for BST)
function inorder(root, result = []) {
  if (!root) return result;
  inorder(root.left, result);
  result.push(root.val);
  inorder(root.right, result);
  return result;
}

// Preorder: Root -> Left -> Right
function preorder(root, result = []) {
  if (!root) return result;
  result.push(root.val);
  preorder(root.left, result);
  preorder(root.right, result);
  return result;
}

// Postorder: Left -> Right -> Root
function postorder(root, result = []) {
  if (!root) return result;
  postorder(root.left, result);
  postorder(root.right, result);
  result.push(root.val);
  return result;
}
```

#### BFS Traversal (Level Order)

```javascript
function levelOrder(root) {
  if (!root) return [];
  const result = [];
  const queue = [root];

  while (queue.length > 0) {
    const levelSize = queue.length;
    const level = [];

    for (let i = 0; i < levelSize; i++) {
      const node = queue.shift();
      level.push(node.val);
      if (node.left) queue.push(node.left);
      if (node.right) queue.push(node.right);
    }

    result.push(level);
  }

  return result;
}
```

### BST Operations

```javascript
// Search in BST - O(log n) average, O(n) worst
function search(root, val) {
  if (!root) return false;
  if (root.val === val) return true;
  if (val < root.val) return search(root.left, val);
  return search(root.right, val);
}

// Insert in BST
function insert(root, val) {
  if (!root) return new TreeNode(val);

  if (val < root.val) {
    root.left = insert(root.left, val);
  } else {
    root.right = insert(root.right, val);
  }

  return root;
}

// Common tree operations
function maxDepth(root) {
  if (!root) return 0;
  return 1 + Math.max(maxDepth(root.left), maxDepth(root.right));
}

function isValidBST(root, min = -Infinity, max = Infinity) {
  if (!root) return true;
  if (root.val <= min || root.val >= max) return false;
  return (
    isValidBST(root.left, min, root.val) &&
    isValidBST(root.right, root.val, max)
  );
}
```

### Pro Tips

- Use recursion for tree traversals (clean and intuitive)
- For BST problems, remember inorder gives sorted array
- Use DFS for path problems, BFS for level problems
- Always check for null nodes before accessing properties

---

## Heaps (Priority Queues)

### Description

Heaps are complete binary trees where each parent is greater (max heap) or smaller (min heap) than its children. Perfect for priority queues.

### When to Use

- Finding kth largest/smallest element
- Priority queue implementation
- Continuous median calculation
- Merge k sorted lists
- Dijkstra's algorithm
- Job scheduling

### Benefits

- **O(log n)** insert and delete
- **O(1)** access to min/max element
- Efficient for finding extremes

### JavaScript doesn't have built-in heap, here's a MinHeap implementation:

```javascript
class MinHeap {
  constructor() {
    this.heap = [];
  }

  // Get parent, left child, right child indices
  parent(i) {
    return Math.floor((i - 1) / 2);
  }
  left(i) {
    return 2 * i + 1;
  }
  right(i) {
    return 2 * i + 2;
  }

  // Swap elements
  swap(i, j) {
    [this.heap[i], this.heap[j]] = [this.heap[j], this.heap[i]];
  }

  // Insert - O(log n)
  insert(val) {
    this.heap.push(val);
    this.bubbleUp(this.heap.length - 1);
  }

  bubbleUp(index) {
    while (index > 0) {
      const parentIndex = this.parent(index);
      if (this.heap[parentIndex] <= this.heap[index]) break;
      this.swap(parentIndex, index);
      index = parentIndex;
    }
  }

  // Extract min - O(log n)
  extractMin() {
    if (this.heap.length === 0) return null;
    if (this.heap.length === 1) return this.heap.pop();

    const min = this.heap[0];
    this.heap[0] = this.heap.pop();
    this.bubbleDown(0);
    return min;
  }

  bubbleDown(index) {
    while (true) {
      let minIndex = index;
      const leftIndex = this.left(index);
      const rightIndex = this.right(index);

      if (
        leftIndex < this.heap.length &&
        this.heap[leftIndex] < this.heap[minIndex]
      ) {
        minIndex = leftIndex;
      }

      if (
        rightIndex < this.heap.length &&
        this.heap[rightIndex] < this.heap[minIndex]
      ) {
        minIndex = rightIndex;
      }

      if (minIndex === index) break;

      this.swap(index, minIndex);
      index = minIndex;
    }
  }

  // Peek min - O(1)
  peek() {
    return this.heap[0];
  }

  size() {
    return this.heap.length;
  }
}
```

### Common Pattern: Kth Largest Element

```javascript
function findKthLargest(nums, k) {
  const minHeap = new MinHeap();

  for (const num of nums) {
    minHeap.insert(num);
    if (minHeap.size() > k) {
      minHeap.extractMin();
    }
  }

  return minHeap.peek();
}
```

### Pro Tips

- No built-in heap in JS - implement or use library
- Use max heap for kth smallest, min heap for kth largest
- Heapify operation is O(n), more efficient than n insertions
- For simple cases, can use sorted array as poor man's priority queue

---

## Graphs

### Description

Graphs are collections of nodes (vertices) connected by edges. Can be directed or undirected, weighted or unweighted.

### When to Use

- Social networks (friends, followers)
- Maps and navigation (roads, cities)
- Network topology
- Dependency resolution
- Game boards and puzzles
- Recommendation systems

### Representations

#### Adjacency List (most common)

```javascript
// Using Map
const graph = new Map();
graph.set("A", ["B", "C"]);
graph.set("B", ["A", "D"]);
graph.set("C", ["A", "D"]);
graph.set("D", ["B", "C"]);

// Using Object
const graph = {
  A: ["B", "C"],
  B: ["A", "D"],
  C: ["A", "D"],
  D: ["B", "C"],
};

// Using Array (if nodes are numbered 0 to n-1)
const graph = [
  [1, 2], // Node 0 connects to 1, 2
  [0, 3], // Node 1 connects to 0, 3
  [0, 3], // Node 2 connects to 0, 3
  [1, 2], // Node 3 connects to 1, 2
];
```

#### Adjacency Matrix

```javascript
// For weighted graphs
const graph = [
  [0, 4, 0, 0],
  [4, 0, 8, 0],
  [0, 8, 0, 9],
  [0, 0, 9, 0],
];
// graph[i][j] = weight of edge from i to j (0 if no edge)
```

### Graph Traversal

#### DFS (Depth-First Search)

```javascript
function dfs(graph, start, visited = new Set()) {
  visited.add(start);
  console.log(start);

  for (const neighbor of graph[start] || []) {
    if (!visited.has(neighbor)) {
      dfs(graph, neighbor, visited);
    }
  }
}
```

#### BFS (Breadth-First Search)

```javascript
function bfs(graph, start) {
  const visited = new Set([start]);
  const queue = [start];

  while (queue.length > 0) {
    const node = queue.shift();
    console.log(node);

    for (const neighbor of graph[node] || []) {
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push(neighbor);
      }
    }
  }
}
```

### Common Patterns

#### Detect Cycle (Undirected Graph)

```javascript
function hasCycle(graph, node, visited = new Set(), parent = null) {
  visited.add(node);

  for (const neighbor of graph[node] || []) {
    if (!visited.has(neighbor)) {
      if (hasCycle(graph, neighbor, visited, node)) return true;
    } else if (neighbor !== parent) {
      return true; // Back edge found
    }
  }

  return false;
}
```

#### Shortest Path (BFS for unweighted)

```javascript
function shortestPath(graph, start, end) {
  const queue = [[start, 0]]; // [node, distance]
  const visited = new Set([start]);

  while (queue.length > 0) {
    const [node, dist] = queue.shift();

    if (node === end) return dist;

    for (const neighbor of graph[node] || []) {
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push([neighbor, dist + 1]);
      }
    }
  }

  return -1; // No path found
}
```

### Pro Tips

- Use adjacency list for sparse graphs (most real-world graphs)
- Use adjacency matrix for dense graphs or quick edge lookup
- DFS uses less memory, BFS finds shortest path
- Always track visited nodes to avoid infinite loops
- For directed graphs, check both incoming and outgoing edges

---

## Tries

### Description

Tries (prefix trees) are tree-like data structures for storing strings. Each path from root to node represents a prefix.

### When to Use

- Autocomplete functionality
- Spell checkers
- IP routing tables
- Dictionary implementation
- Finding words with common prefix

### Benefits

- **O(m)** insert, search, delete (m = word length)
- Space-efficient for large datasets with common prefixes
- Faster than hash table for prefix operations

### Implementation

```javascript
class TrieNode {
  constructor() {
    this.children = {}; // or new Map()
    this.isEndOfWord = false;
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode();
  }

  // Insert word - O(m)
  insert(word) {
    let node = this.root;

    for (const char of word) {
      if (!node.children[char]) {
        node.children[char] = new TrieNode();
      }
      node = node.children[char];
    }

    node.isEndOfWord = true;
  }

  // Search word - O(m)
  search(word) {
    let node = this.root;

    for (const char of word) {
      if (!node.children[char]) return false;
      node = node.children[char];
    }

    return node.isEndOfWord;
  }

  // Check if any word starts with prefix - O(m)
  startsWith(prefix) {
    let node = this.root;

    for (const char of prefix) {
      if (!node.children[char]) return false;
      node = node.children[char];
    }

    return true;
  }

  // Get all words with prefix
  wordsWithPrefix(prefix) {
    let node = this.root;

    // Navigate to prefix node
    for (const char of prefix) {
      if (!node.children[char]) return [];
      node = node.children[char];
    }

    // DFS to find all words from this node
    const words = [];
    this._dfs(node, prefix, words);
    return words;
  }

  _dfs(node, currentWord, words) {
    if (node.isEndOfWord) {
      words.push(currentWord);
    }

    for (const [char, childNode] of Object.entries(node.children)) {
      this._dfs(childNode, currentWord + char, words);
    }
  }
}
```

### Usage Example

```javascript
const trie = new Trie();
trie.insert("apple");
trie.insert("app");
trie.insert("application");

console.log(trie.search("app")); // true
console.log(trie.search("appl")); // false
console.log(trie.startsWith("app")); // true
console.log(trie.wordsWithPrefix("app")); // ["app", "apple", "application"]
```

### Pro Tips

- Use Map instead of object for non-ASCII characters
- Great for problems involving "prefix", "words", "dictionary"
- Space-time tradeoff: uses more space but very fast for lookups
- Can store additional data in nodes (frequency, suggestions, etc.)
