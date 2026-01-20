/**
 * PROBLEM: Word Ladder
 * DIFFICULTY: Hard
 * 
 * DESCRIPTION:
 * A transformation sequence from word beginWord to word endWord using a dictionary 
 * wordList is a sequence of words beginWord -> s1 -> s2 -> ... -> sk such that:
 * - Every adjacent pair of words differs by a single letter.
 * - Every si for 1 <= i <= k is in wordList. Note that beginWord does not need to be in wordList.
 * - sk == endWord
 * Given two words, beginWord and endWord, and a dictionary wordList, return the 
 * number of words in the shortest transformation sequence from beginWord to endWord, 
 * or 0 if no such sequence exists.
 * 
 * EXAMPLES:
 * Input: beginWord = "hit", endWord = "cog", wordList = ["hot","dot","dog","lot","log","cog"]
 * Output: 5
 * Explanation: One shortest transformation sequence is "hit" -> "hot" -> "dot" -> "dog" -> "cog", which is 5 words long.
 * 
 * Input: beginWord = "hit", endWord = "cog", wordList = ["hot","dot","dog","lot","log"]
 * Output: 0
 * Explanation: The endWord "cog" is not in wordList, therefore there is no valid transformation sequence.
 * 
 * CONSTRAINTS:
 * - 1 <= beginWord.length <= 10
 * - endWord.length == beginWord.length
 * - 1 <= wordList.length <= 5000
 * - wordList[i].length == beginWord.length
 * - beginWord, endWord, and wordList[i] consist of lowercase English letters
 * - beginWord != endWord
 * - All the words in wordList are unique
 * 
 * CONCEPTS BEING TESTED:
 * - BFS (shortest path in unweighted graph)
 * - Graph construction
 * - Set for O(1) lookups
 * 
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Model as graph: words are nodes, edge if they differ by 1 letter
 * - Use BFS to find shortest path
 * - Use Set for wordList for O(1) lookup
 * - For each word, try changing each letter to find neighbors
 * - Track visited words to avoid cycles
 * - Time Complexity: O(M² × N) where M is word length, N is wordList size
 * - Space Complexity: O(M × N)
 * 
 * HINTS:
 * - This is a shortest path problem - use BFS
 * - Convert wordList to Set for fast lookups
 * - For each word in queue, generate all possible one-letter changes
 * - If a change exists in wordList, add to queue
 * - Count levels in BFS for path length
 */

function ladderLength(beginWord, endWord, wordList) {
  // Your code here
}

// Test cases
console.log(ladderLength("hit", "cog", ["hot", "dot", "dog", "lot", "log", "cog"])); // 5
console.log(ladderLength("hit", "cog", ["hot", "dot", "dog", "lot", "log"])); // 0
console.log(ladderLength("hot", "dog", ["hot", "dog"])); // 0
console.log(ladderLength("a", "c", ["a", "b", "c"])); // 2
console.log(ladderLength("hit", "hot", ["hot"])); // 2
