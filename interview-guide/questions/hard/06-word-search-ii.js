/**
 * PROBLEM: Word Search II
 * DIFFICULTY: Hard
 * 
 * DESCRIPTION:
 * Given an m x n board of characters and a list of strings words, return all 
 * words on the board. Each word must be constructed from letters of sequentially 
 * adjacent cells, where adjacent cells are horizontally or vertically neighboring. 
 * The same letter cell may not be used more than once in a word.
 * 
 * EXAMPLES:
 * Input: board = [["o","a","a","n"],["e","t","a","e"],["i","h","k","r"],["i","f","l","v"]], 
 *        words = ["oath","pea","eat","rain"]
 * Output: ["eat","oath"]
 * 
 * Input: board = [["a","b"],["c","d"]], words = ["abcb"]
 * Output: []
 * 
 * CONSTRAINTS:
 * - m == board.length
 * - n == board[i].length
 * - 1 <= m, n <= 12
 * - board[i][j] is a lowercase English letter
 * - 1 <= words.length <= 3 * 10^4
 * - 1 <= words[i].length <= 10
 * - words[i] consists of lowercase English letters
 * - All the strings of words are unique
 * 
 * CONCEPTS BEING TESTED:
 * - Trie data structure
 * - Backtracking
 * - DFS on 2D grid
 * - Optimization techniques
 * 
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Build a Trie from words list
 * - DFS from each cell, following Trie paths
 * - Mark cells as visited during DFS
 * - When we reach end of word in Trie, add to results
 * - Optimize: remove found words from Trie to avoid duplicates
 * - Time Complexity: O(m × n × 4^L) where L is max word length
 * - Space Complexity: O(k) where k is total characters in words
 * 
 * HINTS:
 * - Building Trie first makes search efficient
 * - DFS from each cell, but only follow paths that exist in Trie
 * - Mark cells visited to avoid reusing in same word
 * - Backtrack by unmarking cells
 * - Remove found words from Trie to prevent duplicates
 */

class TrieNode {
  constructor() {
    this.children = {};
    this.word = null;
  }
}

function findWords(board, words) {
  // Your code here
}

// Test cases
console.log(findWords(
  [["o", "a", "a", "n"], ["e", "t", "a", "e"], ["i", "h", "k", "r"], ["i", "f", "l", "v"]],
  ["oath", "pea", "eat", "rain"]
)); // ["eat", "oath"]

console.log(findWords(
  [["a", "b"], ["c", "d"]],
  ["abcb"]
)); // []

console.log(findWords(
  [["a", "a"]],
  ["aaa"]
)); // []

console.log(findWords(
  [["a"]],
  ["a"]
)); // ["a"]

console.log(findWords(
  [["a", "b", "c"], ["a", "e", "d"], ["a", "f", "g"]],
  ["abcdefg", "gfedcbaaa", "eaabcdgfa", "befa", "dgc", "ade"]
)); // ["abcdefg", "befa", "eaabcdgfa", "gfedcbaaa"]
