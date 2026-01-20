/**
 * PROBLEM: Course Schedule
 * DIFFICULTY: Medium
 * 
 * DESCRIPTION:
 * There are a total of numCourses courses you have to take, labeled from 0 to numCourses - 1.
 * You are given an array prerequisites where prerequisites[i] = [ai, bi] indicates that 
 * you must take course bi first if you want to take course ai.
 * For example, the pair [0, 1], indicates that to take course 0 you have to first take course 1.
 * Return true if you can finish all courses. Otherwise, return false.
 * 
 * EXAMPLES:
 * Input: numCourses = 2, prerequisites = [[1,0]]
 * Output: true
 * Explanation: Take course 0, then course 1.
 * 
 * Input: numCourses = 2, prerequisites = [[1,0],[0,1]]
 * Output: false
 * Explanation: To take course 1 you need course 0, and vice versa. Impossible.
 * 
 * Input: numCourses = 3, prerequisites = [[1,0],[2,1]]
 * Output: true
 * 
 * CONSTRAINTS:
 * - 1 <= numCourses <= 2000
 * - 0 <= prerequisites.length <= 5000
 * - prerequisites[i].length == 2
 * - 0 <= ai, bi < numCourses
 * - All the pairs prerequisites[i] are unique
 * 
 * CONCEPTS BEING TESTED:
 * - Graph cycle detection
 * - DFS or BFS
 * - Topological sort
 * 
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Build adjacency list from prerequisites
 * - Detect cycle in directed graph
 * - Use DFS with three states: unvisited, visiting, visited
 * - If we revisit a 'visiting' node, there's a cycle
 * - Alternative: use topological sort (Kahn's algorithm)
 * - Time Complexity: O(V + E) where V = courses, E = prerequisites
 * - Space Complexity: O(V + E)
 * 
 * HINTS:
 * - This is a cycle detection problem in a directed graph
 * - Build an adjacency list from prerequisites
 * - Use DFS to detect cycles
 * - Track visiting state to detect back edges
 */

function canFinish(numCourses, prerequisites) {
  // Cycle detection using DFS with three states
  // Build adjacency list
  const graph = Array(numCourses).fill(null).map(() => []);
  for (let [course, prereq] of prerequisites) {
    graph[course].push(prereq);
  }
  
  // 0 = unvisited, 1 = visiting (in current path), 2 = visited
  const state = new Array(numCourses).fill(0);
  
  function hasCycle(course) {
    if (state[course] === 1) return true;  // Cycle detected
    if (state[course] === 2) return false; // Already checked, no cycle
    
    // Mark as visiting
    state[course] = 1;
    
    // Check all prerequisites
    for (let prereq of graph[course]) {
      if (hasCycle(prereq)) return true;
    }
    
    // Mark as visited
    state[course] = 2;
    return false;
  }
  
  // Check each course for cycles
  for (let i = 0; i < numCourses; i++) {
    if (hasCycle(i)) return false;
  }
  
  return true;
}

// Test cases
console.log(canFinish(2, [[1, 0]])); // true
console.log(canFinish(2, [[1, 0], [0, 1]])); // false
console.log(canFinish(3, [[1, 0], [2, 1]])); // true
console.log(canFinish(4, [[1, 0], [2, 0], [3, 1], [3, 2]])); // true
console.log(canFinish(5, [[1, 4], [2, 4], [3, 1], [3, 2]])); // true
console.log(canFinish(3, [[0, 1], [1, 2], [2, 0]])); // false (cycle)
