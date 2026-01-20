# 🚀 Ultimate JavaScript/TypeScript Coding Interview Guide

A comprehensive guide to ace JavaScript/TypeScript coding interviews with data structures, algorithms, patterns, and 30 curated coding questions.

## 📚 Table of Contents

- [Overview](#overview)
- [Documentation](#documentation)
- [Coding Questions](#coding-questions)
- [How to Use This Guide](#how-to-use-this-guide)
- [Study Plan](#study-plan)
- [Tips for Success](#tips-for-success)

---

## 🎯 Overview

This guide is specifically designed for **JavaScript/TypeScript developers** preparing for coding interviews at senior software engineer level. It includes:

- ✅ **Comprehensive Documentation** on JS data structures, algorithms, and patterns
- ✅ **30 Coding Questions** (8 Easy, 15 Medium, 7 Hard) with detailed explanations
- ✅ **Real-world patterns** used in LeetCode, HackerRank, and actual interviews
- ✅ **Performance tips** and JS-specific optimizations
- ✅ **Ready-to-run test cases** for immediate practice

---

## 📖 Documentation

### Part 1: Data Structures

**File:** `01-DATA-STRUCTURES-PART1.md`

Covers fundamental data structures with JS-specific methods and use cases:

- **Arrays** - Essential methods (map, filter, reduce, etc.), time complexities
- **Objects (Hash Maps)** - Frequency counting, grouping, memoization
- **Sets** - Uniqueness, deduplication, set operations
- **Maps** - Non-string keys, insertion order, LRU cache

**File:** `01-DATA-STRUCTURES-PART2.md`

Advanced data structures:

- **Stacks & Queues** - Implementation, use cases, optimizations
- **Linked Lists** - Two-pointer techniques, reversal
- **Trees** - Traversals (DFS, BFS), BST operations
- **Heaps** - Priority queues, kth largest/smallest
- **Graphs** - Adjacency lists, DFS/BFS, cycle detection
- **Tries** - Prefix trees, autocomplete, word search

### Part 2: Algorithms & Patterns

**File:** `02-ALGORITHMS-PATTERNS-PART1.md`

Core algorithmic patterns:

- **Two Pointers** - Sorted arrays, palindromes, cycle detection
- **Sliding Window** - Fixed/dynamic windows, substring problems
- **Binary Search** - Rotated arrays, first/last occurrence
- **Dynamic Programming** - Memoization, tabulation, classic problems
- **Greedy Algorithms** - Interval scheduling, jump game

**File:** `02-ALGORITHMS-PATTERNS-PART2.md`

Advanced techniques:

- **Backtracking** - Permutations, combinations, N-Queens
- **Divide and Conquer** - Merge sort, quick sort
- **Bit Manipulation** - XOR tricks, subset generation
- **String Algorithms** - KMP, palindromes, anagrams
- **Sorting Reference** - Time complexities, when to use each

---

## 💻 Coding Questions

All questions include:

1. ✅ **Problem statement** with examples
2. ✅ **Input/output examples** with explanations
3. ✅ **Constraints** to consider
4. ✅ **Concepts being tested**
5. ✅ **Helpful data structures & algorithms**
6. ✅ **Hints** without giving away the solution
7. ✅ **Test cases** with `console.log` calls

### Easy Questions (8)

Located in `questions/easy/`

1. **Two Sum** - Hash maps, complement pattern
2. **Valid Palindrome** - Two pointers, string manipulation
3. **Merge Sorted Arrays** - Two pointers, in-place modification
4. **Valid Anagram** - Hash maps, frequency counting
5. **Best Time to Buy and Sell Stock** - Single pass, tracking min/max
6. **Contains Duplicate** - Sets, uniqueness checking
7. **Reverse Linked List** - Linked list manipulation, three pointers
8. **Maximum Subarray** - Kadane's algorithm, dynamic programming

### Medium Questions (15)

Located in `questions/medium/`

1. **Longest Substring Without Repeating Characters** - Sliding window
2. **3Sum** - Two pointers, sorting
3. **Group Anagrams** - Hash maps, string sorting
4. **Product of Array Except Self** - Prefix/suffix products
5. **Top K Frequent Elements** - Hash maps, bucket sort
6. **Container With Most Water** - Two pointers, greedy
7. **Binary Tree Level Order Traversal** - BFS, queue
8. **Longest Palindromic Substring** - Expand around center
9. **Coin Change** - Dynamic programming, unbounded knapsack
10. **Number of Islands** - DFS/BFS, graph traversal
11. **Rotate Image** - 2D array, transpose + reverse
12. **Search in Rotated Sorted Array** - Modified binary search
13. **Validate Binary Search Tree** - Tree traversal, range validation
14. **Course Schedule** - Graph cycle detection, topological sort
15. **Permutations** - Backtracking, recursion

### Hard Questions (7)

Located in `questions/hard/`

1. **Trapping Rain Water** - Two pointers, dynamic programming
2. **Median of Two Sorted Arrays** - Binary search partition
3. **Word Ladder** - BFS, shortest path
4. **Longest Valid Parentheses** - Stack, dynamic programming
5. **Serialize and Deserialize Binary Tree** - Tree traversal, string manipulation
6. **Word Search II** - Trie, backtracking, DFS
7. **Minimum Window Substring** - Sliding window, hash maps

---

## 🎓 How to Use This Guide

### For Beginners

1. Start with **documentation** - read Part 1 of data structures
2. Practice **easy questions** - understand patterns
3. Review **algorithms documentation** - learn the techniques
4. Try **medium questions** - apply what you learned

### For Intermediate

1. Review **data structures** you're weak in
2. Focus on **algorithmic patterns** (sliding window, DP, etc.)
3. Practice **medium questions** first
4. Attempt **hard questions** for specific companies

### For Advanced

1. Use as a **quick reference** for patterns
2. Practice **hard questions** under time constraints
3. Optimize solutions for **time and space complexity**
4. Review **JS-specific optimizations**

---

## 📅 Study Plan

### Week 1-2: Foundations

- **Days 1-3:** Arrays, Objects, Sets, Maps
- **Days 4-7:** Stacks, Queues, Linked Lists
- **Days 8-14:** Trees, Graphs, Tries
- **Practice:** All 8 easy questions

### Week 3-4: Patterns

- **Days 15-17:** Two Pointers, Sliding Window
- **Days 18-21:** Binary Search, Greedy
- **Days 22-28:** Dynamic Programming, Backtracking
- **Practice:** 10 medium questions

### Week 5-6: Advanced & Practice

- **Days 29-35:** Advanced patterns, String algorithms
- **Days 36-42:** Hard questions + revisit mediums
- **Practice:** All 7 hard questions + timed practice

### Week 7-8: Mock Interviews

- **Daily:** Solve 2-3 random questions under time pressure
- **Weekly:** Take a full mock interview
- **Review:** Analyze mistakes and optimize solutions

---

## 💡 Tips for Success

### During Study

- ✅ **Understand, don't memorize** - Focus on patterns, not solutions
- ✅ **Write code by hand** - Practice without IDE autocomplete
- ✅ **Test your solutions** - Run all test cases provided
- ✅ **Time yourself** - Easy: 20min, Medium: 35min, Hard: 45min
- ✅ **Review multiple approaches** - Brute force → Optimal
- ✅ **Use debugger** - Step through code to understand flow

### During Interview

- ✅ **Clarify requirements** - Ask about constraints, edge cases
- ✅ **Think out loud** - Explain your thought process
- ✅ **Start with brute force** - Then optimize
- ✅ **Consider edge cases** - Empty input, single element, duplicates
- ✅ **Analyze complexity** - State time and space complexity
- ✅ **Test your code** - Walk through with an example

### JavaScript-Specific Tips

- ✅ Use **built-in methods** when appropriate (map, filter, reduce)
- ✅ Remember **array methods** mutate or return new array
- ✅ Use **Sets** for O(1) uniqueness checks
- ✅ Use **Maps** for non-string keys
- ✅ Know **sort()** default behavior (lexicographic)
- ✅ Use **destructuring** for clean code
- ✅ Remember **shift()** is O(n), use optimized queue if needed

### Common Pitfalls to Avoid

- ❌ Not handling **edge cases** (empty, null, single element)
- ❌ Using **wrong data structure** (array when Set is better)
- ❌ **Off-by-one errors** in loops and indices
- ❌ Forgetting to **initialize** variables correctly
- ❌ Not checking **array bounds** before accessing
- ❌ Using **== instead of ===** (type coercion issues)
- ❌ Modifying array while **iterating** over it

---

## 🎯 Key Takeaways

### Most Common Patterns

1. **Hash Maps** (Objects/Maps) - ~30% of problems
2. **Two Pointers** - ~20% of problems
3. **Sliding Window** - ~15% of problems
4. **DFS/BFS** - ~15% of problems
5. **Dynamic Programming** - ~10% of problems

### Most Used Data Structures

1. **Arrays** - Fundamental, know all methods
2. **Hash Maps** (Objects) - O(1) lookups
3. **Sets** - Uniqueness and deduplication
4. **Stacks/Queues** - DFS/BFS, parentheses
5. **Trees** - Hierarchical data

### Complexity to Aim For

- **Easy:** O(n) time, O(1) or O(n) space
- **Medium:** O(n log n) or O(n) time, O(n) space
- **Hard:** O(n) time often required, creative space optimization

---

## 🚀 Running the Code

Each question file is a standalone JavaScript file. To run:

```bash
# Navigate to question directory
cd questions/easy

# Run any question
node 01-two-sum.js

# Or run from root
node questions/easy/01-two-sum.js
```

All test cases are included at the bottom of each file with `console.log()` statements.

---

## 📝 Progress Tracking

Create a checklist to track your progress:

```markdown
### Easy (8)

- [ ] Two Sum
- [ ] Valid Palindrome
- [ ] Merge Sorted Arrays
- [ ] Valid Anagram
- [ ] Best Time to Buy and Sell Stock
- [ ] Contains Duplicate
- [ ] Reverse Linked List
- [ ] Maximum Subarray

### Medium (15)

- [ ] Longest Substring Without Repeating Characters
- [ ] 3Sum
- [ ] Group Anagrams
- [ ] Product of Array Except Self
- [ ] Top K Frequent Elements
- [ ] Container With Most Water
- [ ] Binary Tree Level Order Traversal
- [ ] Longest Palindromic Substring
- [ ] Coin Change
- [ ] Number of Islands
- [ ] Rotate Image
- [ ] Search in Rotated Sorted Array
- [ ] Validate Binary Search Tree
- [ ] Course Schedule
- [ ] Permutations

### Hard (7)

- [ ] Trapping Rain Water
- [ ] Median of Two Sorted Arrays
- [ ] Word Ladder
- [ ] Longest Valid Parentheses
- [ ] Serialize and Deserialize Binary Tree
- [ ] Word Search II
- [ ] Minimum Window Substring
```

---

## 🎉 Good Luck!

Remember: **Consistency beats intensity.** Practice a little every day, focus on understanding patterns, and you'll be ready to ace your coding interviews!

**"The expert in anything was once a beginner."** - Keep practicing! 💪

---

## 📞 Need Help?

- Review the **documentation** for concepts
- Check **hints** in question files
- Draw diagrams to visualize problems
- Practice explaining your solution out loud
- Join coding communities for discussions

Happy Coding! 🚀
