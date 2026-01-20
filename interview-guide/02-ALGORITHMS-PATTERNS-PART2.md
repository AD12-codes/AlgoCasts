# Algorithms & Patterns Guide - Part 2

## Table of Contents

1. [Backtracking](#backtracking)
2. [Divide and Conquer](#divide-and-conquer)
3. [Bit Manipulation](#bit-manipulation)
4. [String Algorithms](#string-algorithms)
5. [Sorting Quick Reference](#sorting-quick-reference)

---

## Backtracking

### Description

Backtracking builds solutions incrementally and abandons candidates when they cannot lead to a valid solution.

### When to Use

- Generate all permutations/combinations
- N-Queens, Sudoku solver
- Generate parentheses
- Word search in grid
- Subset sum

### Time Complexity

Usually **O(2^n)** or **O(n!)** - exponential

### Template

```javascript
function backtrack(result, current, choices) {
  if (isComplete(current)) {
    result.push([...current]);
    return;
  }

  for (const choice of choices) {
    if (isValid(choice)) {
      makeChoice(current, choice);
      backtrack(result, current, newChoices);
      undoChoice(current, choice); // Backtrack
    }
  }
}
```

### Common Problems

#### Permutations

```javascript
function permute(nums) {
  const result = [];

  function backtrack(current, remaining) {
    if (remaining.length === 0) {
      result.push([...current]);
      return;
    }

    for (let i = 0; i < remaining.length; i++) {
      current.push(remaining[i]);
      const newRemaining = remaining.filter((_, idx) => idx !== i);
      backtrack(current, newRemaining);
      current.pop();
    }
  }

  backtrack([], nums);
  return result;
}
```

#### Combinations

```javascript
function combine(n, k) {
  const result = [];

  function backtrack(start, current) {
    if (current.length === k) {
      result.push([...current]);
      return;
    }

    for (let i = start; i <= n; i++) {
      current.push(i);
      backtrack(i + 1, current);
      current.pop();
    }
  }

  backtrack(1, []);
  return result;
}
```

#### Subsets

```javascript
function subsets(nums) {
  const result = [];

  function backtrack(start, current) {
    result.push([...current]);

    for (let i = start; i < nums.length; i++) {
      current.push(nums[i]);
      backtrack(i + 1, current);
      current.pop();
    }
  }

  backtrack(0, []);
  return result;
}
```

#### Generate Parentheses

```javascript
function generateParenthesis(n) {
  const result = [];

  function backtrack(current, open, close) {
    if (current.length === 2 * n) {
      result.push(current);
      return;
    }

    if (open < n) {
      backtrack(current + "(", open + 1, close);
    }

    if (close < open) {
      backtrack(current + ")", open, close + 1);
    }
  }

  backtrack("", 0, 0);
  return result;
}
```

#### N-Queens

```javascript
function solveNQueens(n) {
  const result = [];
  const board = Array.from({ length: n }, () => Array(n).fill("."));

  function isValid(row, col) {
    // Check column
    for (let i = 0; i < row; i++) {
      if (board[i][col] === "Q") return false;
    }

    // Check diagonal top-left
    for (let i = row - 1, j = col - 1; i >= 0 && j >= 0; i--, j--) {
      if (board[i][j] === "Q") return false;
    }

    // Check diagonal top-right
    for (let i = row - 1, j = col + 1; i >= 0 && j < n; i--, j++) {
      if (board[i][j] === "Q") return false;
    }

    return true;
  }

  function backtrack(row) {
    if (row === n) {
      result.push(board.map((r) => r.join("")));
      return;
    }

    for (let col = 0; col < n; col++) {
      if (isValid(row, col)) {
        board[row][col] = "Q";
        backtrack(row + 1);
        board[row][col] = ".";
      }
    }
  }

  backtrack(0);
  return result;
}
```

### Pro Tips

- Always make a copy when adding to result
- Remember to undo choices (backtrack)
- Use pruning to skip invalid branches early
- Consider using visited set for graph problems

---

## Divide and Conquer

### Description

Divide and Conquer breaks problem into smaller subproblems, solves them recursively, and combines results.

### Steps

1. **Divide**: Break into smaller subproblems
2. **Conquer**: Solve subproblems recursively
3. **Combine**: Merge solutions

### Common Examples

#### Merge Sort

```javascript
function mergeSort(arr) {
  if (arr.length <= 1) return arr;

  const mid = Math.floor(arr.length / 2);
  const left = mergeSort(arr.slice(0, mid));
  const right = mergeSort(arr.slice(mid));

  return merge(left, right);
}

function merge(left, right) {
  const result = [];
  let i = 0,
    j = 0;

  while (i < left.length && j < right.length) {
    if (left[i] <= right[j]) {
      result.push(left[i++]);
    } else {
      result.push(right[j++]);
    }
  }

  return result.concat(left.slice(i)).concat(right.slice(j));
}
```

#### Quick Sort

```javascript
function quickSort(arr, left = 0, right = arr.length - 1) {
  if (left < right) {
    const pivotIndex = partition(arr, left, right);
    quickSort(arr, left, pivotIndex - 1);
    quickSort(arr, pivotIndex + 1, right);
  }
  return arr;
}

function partition(arr, left, right) {
  const pivot = arr[right];
  let i = left - 1;

  for (let j = left; j < right; j++) {
    if (arr[j] <= pivot) {
      i++;
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  }

  [arr[i + 1], arr[right]] = [arr[right], arr[i + 1]];
  return i + 1;
}
```

#### Maximum Subarray

```javascript
function maxSubarray(nums) {
  // Kadane's Algorithm (simpler approach)
  let maxSum = nums[0];
  let currentSum = nums[0];

  for (let i = 1; i < nums.length; i++) {
    currentSum = Math.max(nums[i], currentSum + nums[i]);
    maxSum = Math.max(maxSum, currentSum);
  }

  return maxSum;
}
```

#### Power Function

```javascript
function power(x, n) {
  if (n === 0) return 1;
  if (n < 0) return 1 / power(x, -n);

  if (n % 2 === 0) {
    const half = power(x, n / 2);
    return half * half;
  } else {
    return x * power(x, n - 1);
  }
}
```

### Pro Tips

- Recurrence relation: T(n) = aT(n/b) + f(n)
- Use Master Theorem to analyze time complexity
- Watch for stack overflow with deep recursion

---

## Bit Manipulation

### Description

Bit manipulation uses bitwise operators to manipulate individual bits.

### Common Operators

- `&` (AND), `|` (OR), `^` (XOR), `~` (NOT)
- `<<` (left shift), `>>` (right shift)

### When to Use

- Checking if power of 2
- Counting set bits
- Single number in array
- Subsets generation
- Space/time optimization

### Common Tricks

```javascript
// Check if even
(((n & 1) ===
  0(
    // Check if odd
    n & 1
  )) ===
  1(
    // Check if power of 2
    n & (n - 1)
  )) ===
  0 &&
  (n !==
    0(
      // Get ith bit (0-indexed from right)
      n >> i
    )) &
    1;

// Set ith bit
n | (1 << i);

// Clear ith bit
n & ~(1 << i);

// Toggle ith bit
n ^ (1 << i);

// Turn off rightmost set bit
n & (n - 1);

// Isolate rightmost set bit
n & -n;
```

### Common Problems

#### Count Set Bits

```javascript
// Brian Kernighan's algorithm
function countSetBits(n) {
  let count = 0;
  while (n > 0) {
    n &= n - 1;
    count++;
  }
  return count;
}
```

#### Single Number (all others appear twice)

```javascript
function singleNumber(nums) {
  let result = 0;
  for (const num of nums) {
    result ^= num; // XOR cancels duplicates
  }
  return result;
}
```

#### Generate All Subsets

```javascript
function subsets(nums) {
  const result = [];
  const n = nums.length;

  for (let mask = 0; mask < 1 << n; mask++) {
    const subset = [];
    for (let i = 0; i < n; i++) {
      if ((mask >> i) & 1) {
        subset.push(nums[i]);
      }
    }
    result.push(subset);
  }

  return result;
}
```

#### Swap Without Temp Variable

```javascript
function swap(a, b) {
  a ^= b;
  b ^= a;
  a ^= b;
  return [a, b];
}
```

#### Missing Number (0 to n)

```javascript
function missingNumber(nums) {
  let result = nums.length;
  for (let i = 0; i < nums.length; i++) {
    result ^= i ^ nums[i];
  }
  return result;
}
```

### Pro Tips

- XOR properties: a ^ a = 0, a ^ 0 = a
- Left shift by n: multiply by 2^n
- Right shift by n: divide by 2^n
- Use for flags and compact storage

---

## String Algorithms

### Common String Operations

#### Reverse String

```javascript
// Method 1: Built-in
function reverse(s) {
  return s.split("").reverse().join("");
}

// Method 2: Two pointers (in-place for array)
function reverseArray(arr) {
  let left = 0;
  let right = arr.length - 1;

  while (left < right) {
    [arr[left], arr[right]] = [arr[right], arr[left]];
    left++;
    right--;
  }
}
```

#### Palindrome Check

```javascript
function isPalindrome(s) {
  // Remove non-alphanumeric and convert to lowercase
  s = s.replace(/[^a-z0-9]/gi, "").toLowerCase();

  let left = 0;
  let right = s.length - 1;

  while (left < right) {
    if (s[left] !== s[right]) return false;
    left++;
    right--;
  }

  return true;
}
```

#### Anagram Check

```javascript
function isAnagram(s, t) {
  if (s.length !== t.length) return false;

  const count = {};

  for (const char of s) {
    count[char] = (count[char] || 0) + 1;
  }

  for (const char of t) {
    if (!count[char]) return false;
    count[char]--;
  }

  return true;
}
```

#### Find All Anagrams

```javascript
function findAnagrams(s, p) {
  const result = [];
  const need = {};
  const window = {};

  for (const char of p) {
    need[char] = (need[char] || 0) + 1;
  }

  let left = 0;
  let right = 0;
  let valid = 0;

  while (right < s.length) {
    const c = s[right];
    right++;

    if (need[c]) {
      window[c] = (window[c] || 0) + 1;
      if (window[c] === need[c]) {
        valid++;
      }
    }

    while (right - left >= p.length) {
      if (valid === Object.keys(need).length) {
        result.push(left);
      }

      const d = s[left];
      left++;

      if (need[d]) {
        if (window[d] === need[d]) {
          valid--;
        }
        window[d]--;
      }
    }
  }

  return result;
}
```

#### Longest Palindromic Substring

```javascript
function longestPalindrome(s) {
  if (s.length < 2) return s;

  let start = 0;
  let maxLen = 0;

  function expandAroundCenter(left, right) {
    while (left >= 0 && right < s.length && s[left] === s[right]) {
      const len = right - left + 1;
      if (len > maxLen) {
        start = left;
        maxLen = len;
      }
      left--;
      right++;
    }
  }

  for (let i = 0; i < s.length; i++) {
    expandAroundCenter(i, i); // Odd length
    expandAroundCenter(i, i + 1); // Even length
  }

  return s.substring(start, start + maxLen);
}
```

#### String Matching (KMP Algorithm)

```javascript
function kmpSearch(text, pattern) {
  const lps = computeLPS(pattern);
  const result = [];
  let i = 0; // text index
  let j = 0; // pattern index

  while (i < text.length) {
    if (text[i] === pattern[j]) {
      i++;
      j++;
    }

    if (j === pattern.length) {
      result.push(i - j);
      j = lps[j - 1];
    } else if (i < text.length && text[i] !== pattern[j]) {
      if (j !== 0) {
        j = lps[j - 1];
      } else {
        i++;
      }
    }
  }

  return result;
}

function computeLPS(pattern) {
  const lps = Array(pattern.length).fill(0);
  let len = 0;
  let i = 1;

  while (i < pattern.length) {
    if (pattern[i] === pattern[len]) {
      len++;
      lps[i] = len;
      i++;
    } else {
      if (len !== 0) {
        len = lps[len - 1];
      } else {
        lps[i] = 0;
        i++;
      }
    }
  }

  return lps;
}
```

#### Longest Common Prefix

```javascript
function longestCommonPrefix(strs) {
  if (strs.length === 0) return "";

  let prefix = strs[0];

  for (let i = 1; i < strs.length; i++) {
    while (strs[i].indexOf(prefix) !== 0) {
      prefix = prefix.substring(0, prefix.length - 1);
      if (prefix === "") return "";
    }
  }

  return prefix;
}
```

### String Methods Quick Reference

```javascript
// Length
str.length

// Access character
str[i] or str.charAt(i)

// Substring
str.substring(start, end) // end exclusive
str.slice(start, end)     // can use negative indices
str.substr(start, length) // deprecated

// Search
str.indexOf(substr)       // first occurrence
str.lastIndexOf(substr)   // last occurrence
str.includes(substr)      // boolean
str.startsWith(prefix)    // boolean
str.endsWith(suffix)      // boolean

// Case conversion
str.toLowerCase()
str.toUpperCase()

// Split and Join
str.split(delimiter)      // string to array
arr.join(delimiter)       // array to string

// Trim
str.trim()                // remove whitespace from both ends
str.trimStart()
str.trimEnd()

// Replace
str.replace(search, replace)     // first occurrence
str.replaceAll(search, replace)  // all occurrences

// Repeat
str.repeat(count)

// Pad
str.padStart(length, char)
str.padEnd(length, char)

// Character codes
char.charCodeAt(0)        // get ASCII/Unicode code
String.fromCharCode(code) // code to character
```

### Pro Tips

- Strings are immutable in JavaScript
- Use array for in-place string manipulation
- For character counting, use object or Map
- Sliding window great for substring problems
- Two pointers work well for palindromes

---

## Sorting Quick Reference

### Built-in Sort

```javascript
// Numbers (ascending)
arr.sort((a, b) => a - b);

// Numbers (descending)
arr.sort((a, b) => b - a);

// Strings (alphabetical)
arr.sort();

// Objects by property
arr.sort((a, b) => a.property - b.property);

// Stable sort (maintains relative order of equal elements)
// Array.prototype.sort() is guaranteed stable since ES2019
```

### Time Complexities

| Algorithm      | Best       | Average    | Worst      | Space    | Stable |
| -------------- | ---------- | ---------- | ---------- | -------- | ------ |
| Bubble Sort    | O(n)       | O(n²)      | O(n²)      | O(1)     | Yes    |
| Selection Sort | O(n²)      | O(n²)      | O(n²)      | O(1)     | No     |
| Insertion Sort | O(n)       | O(n²)      | O(n²)      | O(1)     | Yes    |
| Merge Sort     | O(n log n) | O(n log n) | O(n log n) | O(n)     | Yes    |
| Quick Sort     | O(n log n) | O(n log n) | O(n²)      | O(log n) | No     |
| Heap Sort      | O(n log n) | O(n log n) | O(n log n) | O(1)     | No     |

### When to Use Which Sort

- **Merge Sort**: Need stable sort, O(n log n) guarantee
- **Quick Sort**: Average case performance, in-place sorting
- **Insertion Sort**: Small arrays or nearly sorted data
- **Heap Sort**: Need O(n log n) with O(1) space
- **Counting Sort**: Limited range of integers
- **Radix Sort**: Fixed-length strings or integers

### Custom Sorting Patterns

#### Sort by Multiple Criteria

```javascript
arr.sort((a, b) => {
  if (a.priority !== b.priority) {
    return b.priority - a.priority; // Higher priority first
  }
  return a.name.localeCompare(b.name); // Then alphabetically
});
```

#### Sort with Custom Order

```javascript
const order = { high: 1, medium: 2, low: 3 };
arr.sort((a, b) => order[a.level] - order[b.level]);
```

### Pro Tips

- JavaScript's `sort()` is usually Timsort (hybrid merge/insertion)
- Time complexity is O(n log n)
- For primitives, sort creates new array internally
- For sorting large datasets, consider external libraries
- Always specify comparator for numbers!
