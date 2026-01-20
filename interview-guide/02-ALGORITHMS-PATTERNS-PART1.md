# Algorithms & Patterns Guide - Part 1

## Table of Contents

1. [Two Pointers](#two-pointers)
2. [Sliding Window](#sliding-window)
3. [Binary Search](#binary-search)
4. [Dynamic Programming](#dynamic-programming)
5. [Greedy Algorithms](#greedy-algorithms)

---

## Two Pointers

### Description

Two Pointers technique uses two pointers to iterate through a data structure in a coordinated way.

### When to Use

- Sorted arrays (finding pairs, triplets)
- Palindrome checking
- Removing duplicates
- Merging sorted arrays
- Linked list problems (cycle detection)

### Time Complexity

Usually **O(n)** - single pass

### Patterns

#### 1. Opposite Direction (Start & End)

```javascript
// Check if palindrome
function isPalindrome(s) {
  let left = 0;
  let right = s.length - 1;

  while (left < right) {
    if (s[left] !== s[right]) return false;
    left++;
    right--;
  }
  return true;
}

// Two Sum (sorted array)
function twoSum(nums, target) {
  let left = 0;
  let right = nums.length - 1;

  while (left < right) {
    const sum = nums[left] + nums[right];
    if (sum === target) return [left, right];
    if (sum < target) left++;
    else right--;
  }
  return [-1, -1];
}
```

#### 2. Same Direction (Fast & Slow)

```javascript
// Remove duplicates from sorted array
function removeDuplicates(nums) {
  if (nums.length === 0) return 0;

  let slow = 0;
  for (let fast = 1; fast < nums.length; fast++) {
    if (nums[fast] !== nums[slow]) {
      slow++;
      nums[slow] = nums[fast];
    }
  }
  return slow + 1;
}

// Move zeros to end
function moveZeros(nums) {
  let slow = 0;
  for (let fast = 0; fast < nums.length; fast++) {
    if (nums[fast] !== 0) {
      [nums[slow], nums[fast]] = [nums[fast], nums[slow]];
      slow++;
    }
  }
}
```

#### 3. Floyd's Cycle Detection

```javascript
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
```

### Pro Tips

- Sort array first if not already sorted
- Use when you need O(n) time and O(1) space
- Watch for edge cases: empty array, single element

---

## Sliding Window

### Description

Sliding Window maintains a window (subarray) that slides through the array.

### When to Use

- Finding max/min sum of k elements
- Longest substring with k unique characters
- Finding substring patterns
- Variable-size windows with conditions

### Time Complexity

**O(n)** - each element visited at most twice

### Patterns

#### 1. Fixed Size Window

```javascript
// Maximum sum of k consecutive elements
function maxSumK(arr, k) {
  if (arr.length < k) return null;

  let windowSum = 0;
  for (let i = 0; i < k; i++) {
    windowSum += arr[i];
  }

  let maxSum = windowSum;

  for (let i = k; i < arr.length; i++) {
    windowSum = windowSum - arr[i - k] + arr[i];
    maxSum = Math.max(maxSum, windowSum);
  }

  return maxSum;
}
```

#### 2. Dynamic Size Window

```javascript
// Longest substring with at most k distinct characters
function longestSubstringKDistinct(s, k) {
  const charCount = {};
  let left = 0;
  let maxLength = 0;

  for (let right = 0; right < s.length; right++) {
    const rightChar = s[right];
    charCount[rightChar] = (charCount[rightChar] || 0) + 1;

    while (Object.keys(charCount).length > k) {
      const leftChar = s[left];
      charCount[leftChar]--;
      if (charCount[leftChar] === 0) {
        delete charCount[leftChar];
      }
      left++;
    }

    maxLength = Math.max(maxLength, right - left + 1);
  }

  return maxLength;
}

// Longest substring without repeating characters
function lengthOfLongestSubstring(s) {
  const charIndex = {};
  let left = 0;
  let maxLength = 0;

  for (let right = 0; right < s.length; right++) {
    const char = s[right];

    if (char in charIndex && charIndex[char] >= left) {
      left = charIndex[char] + 1;
    }

    charIndex[char] = right;
    maxLength = Math.max(maxLength, right - left + 1);
  }

  return maxLength;
}
```

### Pro Tips

- Use Map/Object to track elements in window
- Expand right to add, shrink left to remove
- Look for keywords: "contiguous", "substring", "subarray"

---

## Binary Search

### Description

Binary Search efficiently finds a target in sorted array by halving search space.

### When to Use

- Searching in sorted array
- Finding first/last occurrence
- Search in rotated sorted array
- Finding square root, peak element

### Time Complexity

**O(log n)**

### Templates

#### 1. Basic Binary Search

```javascript
function binarySearch(arr, target) {
  let left = 0;
  let right = arr.length - 1;

  while (left <= right) {
    const mid = Math.floor(left + (right - left) / 2);

    if (arr[mid] === target) {
      return mid;
    } else if (arr[mid] < target) {
      left = mid + 1;
    } else {
      right = mid - 1;
    }
  }

  return -1;
}
```

#### 2. Find First Occurrence

```javascript
function findFirst(arr, target) {
  let left = 0;
  let right = arr.length - 1;
  let result = -1;

  while (left <= right) {
    const mid = Math.floor(left + (right - left) / 2);

    if (arr[mid] === target) {
      result = mid;
      right = mid - 1; // Continue searching left
    } else if (arr[mid] < target) {
      left = mid + 1;
    } else {
      right = mid - 1;
    }
  }

  return result;
}
```

#### 3. Search in Rotated Array

```javascript
function searchRotated(nums, target) {
  let left = 0;
  let right = nums.length - 1;

  while (left <= right) {
    const mid = Math.floor(left + (right - left) / 2);

    if (nums[mid] === target) return mid;

    if (nums[left] <= nums[mid]) {
      if (target >= nums[left] && target < nums[mid]) {
        right = mid - 1;
      } else {
        left = mid + 1;
      }
    } else {
      if (target > nums[mid] && target <= nums[right]) {
        left = mid + 1;
      } else {
        right = mid - 1;
      }
    }
  }

  return -1;
}
```

### Pro Tips

- Use `Math.floor(left + (right - left) / 2)` to avoid overflow
- Ensure pointers move to avoid infinite loops
- Think binary search when you see "sorted" or "O(log n)"

---

## Dynamic Programming

### Description

DP solves complex problems by breaking into simpler subproblems and storing results.

### When to Use

- Optimization problems (min/max)
- Counting problems
- Problems with overlapping subproblems
- Keywords: "maximum", "minimum", "longest", "count ways"

### Approaches

#### 1. Memoization (Top-Down)

```javascript
// Fibonacci
function fib(n, memo = {}) {
  if (n <= 1) return n;
  if (n in memo) return memo[n];

  memo[n] = fib(n - 1, memo) + fib(n - 2, memo);
  return memo[n];
}
```

#### 2. Tabulation (Bottom-Up)

```javascript
// Fibonacci
function fib(n) {
  if (n <= 1) return n;

  const dp = [0, 1];

  for (let i = 2; i <= n; i++) {
    dp[i] = dp[i - 1] + dp[i - 2];
  }

  return dp[n];
}

// Coin change (minimum coins)
function coinChange(coins, amount) {
  const dp = Array(amount + 1).fill(Infinity);
  dp[0] = 0;

  for (let i = 1; i <= amount; i++) {
    for (const coin of coins) {
      if (coin <= i) {
        dp[i] = Math.min(dp[i], dp[i - coin] + 1);
      }
    }
  }

  return dp[amount] === Infinity ? -1 : dp[amount];
}
```

### Common DP Problems

#### Longest Common Subsequence

```javascript
function lcs(text1, text2) {
  const m = text1.length;
  const n = text2.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (text1[i - 1] === text2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  return dp[m][n];
}
```

#### 0/1 Knapsack

```javascript
function knapsack(weights, values, capacity) {
  const n = weights.length;
  const dp = Array.from({ length: n + 1 }, () => Array(capacity + 1).fill(0));

  for (let i = 1; i <= n; i++) {
    for (let w = 0; w <= capacity; w++) {
      if (weights[i - 1] <= w) {
        dp[i][w] = Math.max(
          values[i - 1] + dp[i - 1][w - weights[i - 1]],
          dp[i - 1][w]
        );
      } else {
        dp[i][w] = dp[i - 1][w];
      }
    }
  }

  return dp[n][capacity];
}
```

#### Longest Increasing Subsequence

```javascript
function lengthOfLIS(nums) {
  if (nums.length === 0) return 0;

  const dp = Array(nums.length).fill(1);

  for (let i = 1; i < nums.length; i++) {
    for (let j = 0; j < i; j++) {
      if (nums[i] > nums[j]) {
        dp[i] = Math.max(dp[i], dp[j] + 1);
      }
    }
  }

  return Math.max(...dp);
}
```

### Pro Tips

- Start with recursive solution, then add memoization
- Identify the recurrence relation
- Define base cases clearly
- Draw the DP table to visualize
- Look for overlapping subproblems as signal

---

## Greedy Algorithms

### Description

Greedy makes locally optimal choices at each step.

### When to Use

- Activity/interval scheduling
- Minimum spanning tree
- Huffman coding
- Fractional knapsack

### Common Patterns

#### Interval Scheduling

```javascript
// Maximum non-overlapping intervals
function maxIntervals(intervals) {
  if (intervals.length === 0) return 0;

  intervals.sort((a, b) => a[1] - b[1]);

  let count = 1;
  let lastEnd = intervals[0][1];

  for (let i = 1; i < intervals.length; i++) {
    if (intervals[i][0] >= lastEnd) {
      count++;
      lastEnd = intervals[i][1];
    }
  }

  return count;
}
```

#### Jump Game

```javascript
// Can reach last index
function canJump(nums) {
  let maxReach = 0;

  for (let i = 0; i < nums.length; i++) {
    if (i > maxReach) return false;
    maxReach = Math.max(maxReach, i + nums[i]);
  }

  return true;
}

// Minimum jumps
function minJumps(nums) {
  let jumps = 0;
  let currentEnd = 0;
  let farthest = 0;

  for (let i = 0; i < nums.length - 1; i++) {
    farthest = Math.max(farthest, i + nums[i]);

    if (i === currentEnd) {
      jumps++;
      currentEnd = farthest;
    }
  }

  return jumps;
}
```

### Pro Tips

- Sort the input if it helps
- Greedy works when local optimum leads to global optimum
- Always verify greedy choice is correct
- Try greedy before DP (simpler if it works)
