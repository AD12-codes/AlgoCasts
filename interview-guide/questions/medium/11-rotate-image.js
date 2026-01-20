/**
 * PROBLEM: Rotate Image
 * DIFFICULTY: Medium
 * 
 * DESCRIPTION:
 * You are given an n x n 2D matrix representing an image, rotate the image by 
 * 90 degrees (clockwise). You have to rotate the image in-place, which means 
 * you have to modify the input 2D matrix directly. DO NOT allocate another 2D 
 * matrix and do the rotation.
 * 
 * EXAMPLES:
 * Input: matrix = [[1,2,3],[4,5,6],[7,8,9]]
 * Output: [[7,4,1],[8,5,2],[9,6,3]]
 * 
 * Input: matrix = [[5,1,9,11],[2,4,8,10],[13,3,6,7],[15,14,12,16]]
 * Output: [[15,13,2,5],[14,3,4,1],[12,6,8,9],[16,7,10,11]]
 * 
 * CONSTRAINTS:
 * - n == matrix.length == matrix[i].length
 * - 1 <= n <= 20
 * - -1000 <= matrix[i][j] <= 1000
 * 
 * CONCEPTS BEING TESTED:
 * - 2D array manipulation
 * - Matrix operations
 * - In-place algorithm
 * 
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Two steps: 1) Transpose matrix, 2) Reverse each row
 * - Transpose: swap matrix[i][j] with matrix[j][i]
 * - Then reverse each row
 * - Alternative: rotate layer by layer
 * - Time Complexity: O(n²)
 * - Space Complexity: O(1)
 * 
 * HINTS:
 * - Rotating 90° clockwise = Transpose + Reverse each row
 * - Transpose: convert rows to columns
 * - Then reverse each row to complete the rotation
 * - Or rotate elements in layers from outside to inside
 */

function rotate(matrix) {
  // Two-step approach: Transpose + Reverse each row
  const n = matrix.length;
  
  // Step 1: Transpose the matrix (swap matrix[i][j] with matrix[j][i])
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      // Swap elements across diagonal
      [matrix[i][j], matrix[j][i]] = [matrix[j][i], matrix[i][j]];
    }
  }
  
  // Step 2: Reverse each row
  for (let i = 0; i < n; i++) {
    matrix[i].reverse();
  }
}

// Test cases
let matrix1 = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
rotate(matrix1);
console.log(matrix1); // [[7,4,1],[8,5,2],[9,6,3]]

let matrix2 = [[5, 1, 9, 11], [2, 4, 8, 10], [13, 3, 6, 7], [15, 14, 12, 16]];
rotate(matrix2);
console.log(matrix2); // [[15,13,2,5],[14,3,4,1],[12,6,8,9],[16,7,10,11]]

let matrix3 = [[1]];
rotate(matrix3);
console.log(matrix3); // [[1]]

let matrix4 = [[1, 2], [3, 4]];
rotate(matrix4);
console.log(matrix4); // [[3,1],[4,2]]
