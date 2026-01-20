# JavaScript Data Structures Guide - Part 1

## Table of Contents

1. [Arrays](#arrays)
2. [Objects (Hash Maps)](#objects-hash-maps)
3. [Sets](#sets)
4. [Maps](#maps)

---

## Arrays

### Description

Arrays are ordered, indexed collections that can hold any type of data. They are the most fundamental and versatile data structure in JavaScript.

### When to Use

- When you need ordered data with index-based access
- When you need to iterate through elements sequentially
- When the size of the collection can change dynamically
- For implementing stacks and queues
- When you need to sort data

### Benefits

- **O(1)** access time by index
- Built-in methods for common operations
- Dynamic sizing (auto-resizing)
- Cache-friendly (contiguous memory)

### Common Operations & Performance

| Operation            | Time Complexity | Method                    |
| -------------------- | --------------- | ------------------------- |
| Access               | O(1)            | `arr[i]`                  |
| Push (end)           | O(1)            | `push()`                  |
| Pop (end)            | O(1)            | `pop()`                   |
| Unshift (start)      | O(n)            | `unshift()`               |
| Shift (start)        | O(n)            | `shift()`                 |
| Search               | O(n)            | `indexOf()`, `includes()` |
| Insert/Delete middle | O(n)            | `splice()`                |

### Essential Array Methods

#### Transformation Methods

```javascript
// map() - Transform each element (O(n))
const doubled = [1, 2, 3].map((x) => x * 2); // [2, 4, 6]

// filter() - Keep elements that pass test (O(n))
const evens = [1, 2, 3, 4].filter((x) => x % 2 === 0); // [2, 4]

// reduce() - Reduce to single value (O(n))
const sum = [1, 2, 3, 4].reduce((acc, x) => acc + x, 0); // 10

// flatMap() - Map and flatten (O(n))
const nested = [1, 2, 3].flatMap((x) => [x, x * 2]); // [1, 2, 2, 4, 3, 6]

// flat() - Flatten nested arrays (O(n))
const flattened = [
  [1, 2],
  [3, 4],
].flat(); // [1, 2, 3, 4]
```

#### Search Methods

```javascript
// find() - First element matching condition (O(n))
const found = [1, 2, 3, 4].find((x) => x > 2); // 3

// findIndex() - Index of first match (O(n))
const index = [1, 2, 3, 4].findIndex((x) => x > 2); // 2

// indexOf() - First index of value (O(n))
const idx = [1, 2, 3, 2].indexOf(2); // 1

// includes() - Check if value exists (O(n))
const has = [1, 2, 3].includes(2); // true

// some() - Check if any element passes test (O(n))
const hasEven = [1, 2, 3].some((x) => x % 2 === 0); // true

// every() - Check if all elements pass test (O(n))
const allEven = [2, 4, 6].every((x) => x % 2 === 0); // true
```

#### Modification Methods

```javascript
// push() - Add to end (O(1))
arr.push(item);

// pop() - Remove from end (O(1))
const last = arr.pop();

// unshift() - Add to start (O(n))
arr.unshift(item);

// shift() - Remove from start (O(n))
const first = arr.shift();

// splice() - Add/remove at any position (O(n))
arr.splice(2, 1, "new"); // At index 2, remove 1, add 'new'

// slice() - Create shallow copy of portion (O(n))
const portion = arr.slice(1, 3); // From index 1 to 3 (exclusive)
```

#### Sorting & Ordering

```javascript
// sort() - Sort in place (O(n log n))
arr.sort((a, b) => a - b); // Ascending numbers
arr.sort((a, b) => b - a); // Descending numbers

// reverse() - Reverse in place (O(n))
arr.reverse();
```

#### Iteration Methods

```javascript
// forEach() - Execute function for each element (O(n))
arr.forEach((item, index) => console.log(item, index));

// entries() - Get iterator of [index, value] pairs
for (const [index, value] of arr.entries()) {
  console.log(index, value);
}
```

### Pro Tips

- Use `push()`/`pop()` for stack operations (LIFO)
- Use `push()`/`shift()` for queue operations (FIFO)
- Pre-allocate with `new Array(n).fill(0)` for known sizes
- Use `Array.from()` to convert iterables to arrays
- Use spread operator `[...arr]` for shallow copies
- For 2D arrays: `Array.from({length: rows}, () => Array(cols).fill(0))`

---

## Objects (Hash Maps)

### Description

Objects are key-value pairs where keys are strings (or Symbols) and values can be any type. They provide constant-time lookup and are the foundation of JavaScript.

### When to Use

- When you need key-value associations
- For counting frequencies (character count, word count)
- For caching/memoization
- For grouping data by categories
- When you need fast lookups by identifier

### Benefits

- **O(1)** average lookup, insert, and delete
- Natural way to represent structured data
- Keys are automatically converted to strings
- Very memory efficient for sparse data

### Common Operations & Performance

| Operation        | Time Complexity | Method                                    |
| ---------------- | --------------- | ----------------------------------------- |
| Access           | O(1)            | `obj[key]` or `obj.key`                   |
| Insert           | O(1)            | `obj[key] = value`                        |
| Delete           | O(1)            | `delete obj[key]`                         |
| Check key exists | O(1)            | `key in obj` or `obj.hasOwnProperty(key)` |
| Get all keys     | O(n)            | `Object.keys()`                           |
| Get all values   | O(n)            | `Object.values()`                         |
| Get entries      | O(n)            | `Object.entries()`                        |

### Essential Object Methods

```javascript
// Creating objects
const obj = {}; // Literal notation
const obj2 = Object.create(null); // No prototype (pure hash map)

// Object.keys() - Get array of keys (O(n))
const keys = Object.keys({ a: 1, b: 2 }); // ['a', 'b']

// Object.values() - Get array of values (O(n))
const values = Object.values({ a: 1, b: 2 }); // [1, 2]

// Object.entries() - Get array of [key, value] pairs (O(n))
const entries = Object.entries({ a: 1, b: 2 }); // [['a', 1], ['b', 2]]

// Object.fromEntries() - Create object from entries (O(n))
const obj = Object.fromEntries([
  ["a", 1],
  ["b", 2],
]); // {a: 1, b: 2}

// Object.assign() - Merge objects (O(n))
const merged = Object.assign({}, obj1, obj2);
// Or use spread: const merged = {...obj1, ...obj2};

// hasOwnProperty() - Check if key exists (O(1))
const has = obj.hasOwnProperty("key");

// 'in' operator - Check if key exists (O(1))
const exists = "key" in obj;
```

### Common Patterns

#### Frequency Counter

```javascript
function countFrequency(arr) {
  const freq = {};
  for (const item of arr) {
    freq[item] = (freq[item] || 0) + 1;
  }
  return freq;
}
// countFrequency(['a', 'b', 'a', 'c', 'b', 'a']) => {a: 3, b: 2, c: 1}
```

#### Grouping

```javascript
function groupBy(arr, key) {
  return arr.reduce((groups, item) => {
    const groupKey = item[key];
    groups[groupKey] = groups[groupKey] || [];
    groups[groupKey].push(item);
    return groups;
  }, {});
}
```

#### Memoization

```javascript
function memoize(fn) {
  const cache = {};
  return (...args) => {
    const key = JSON.stringify(args);
    if (key in cache) return cache[key];
    cache[key] = fn(...args);
    return cache[key];
  };
}
```

### Pro Tips

- Use `Object.create(null)` for pure hash maps without prototype chain
- For numeric keys or need to maintain insertion order, consider Map
- Use optional chaining `obj?.key` to safely access nested properties
- Use nullish coalescing `obj[key] ?? default` for default values
- Destructuring: `const {key1, key2} = obj`

---

## Sets

### Description

Sets are collections of **unique values** of any type. They automatically handle duplicates, making them perfect for uniqueness operations.

### When to Use

- **When you need unique values only** (removing duplicates)
- When you need to check if a value exists quickly
- For set operations (union, intersection, difference)
- When order doesn't matter but uniqueness does
- For tracking visited nodes in graphs

### Benefits

- **O(1)** add, delete, and lookup operations
- Automatic duplicate removal
- Maintains insertion order (unlike mathematical sets)
- Any value type (primitives and objects)

### Common Operations & Performance

| Operation          | Time Complexity | Method                  |
| ------------------ | --------------- | ----------------------- |
| Add                | O(1)            | `add()`                 |
| Delete             | O(1)            | `delete()`              |
| Has (check exists) | O(1)            | `has()`                 |
| Clear all          | O(n)            | `clear()`               |
| Get size           | O(1)            | `.size`                 |
| Iterate            | O(n)            | `forEach()`, `for...of` |

### Essential Set Methods

```javascript
// Creating sets
const set = new Set(); // Empty set
const set2 = new Set([1, 2, 3, 2, 1]); // {1, 2, 3} - duplicates removed

// add() - Add element (O(1))
set.add(1);
set.add(2);
set.add(1); // Won't add duplicate

// has() - Check if element exists (O(1))
const exists = set.has(1); // true

// delete() - Remove element (O(1))
set.delete(1); // Returns true if existed

// clear() - Remove all elements (O(n))
set.clear();

// size - Get number of elements (O(1))
const count = set.size;

// Iteration
set.forEach((value) => console.log(value));
for (const value of set) {
  console.log(value);
}

// Convert to array
const arr = [...set]; // or Array.from(set)

// values(), keys(), entries()
for (const value of set.values()) {
  /* ... */
}
```

### Common Patterns

#### Remove Duplicates from Array

```javascript
const unique = [...new Set([1, 2, 2, 3, 1, 4])]; // [1, 2, 3, 4]
```

#### Set Operations

```javascript
// Union (A ∪ B)
const union = new Set([...setA, ...setB]);

// Intersection (A ∩ B)
const intersection = new Set([...setA].filter((x) => setB.has(x)));

// Difference (A - B)
const difference = new Set([...setA].filter((x) => !setB.has(x)));

// Symmetric Difference (A Δ B)
const symDiff = new Set([
  ...[...setA].filter((x) => !setB.has(x)),
  ...[...setB].filter((x) => !setA.has(x)),
]);

// Subset check (A ⊆ B)
const isSubset = [...setA].every((x) => setB.has(x));
```

#### Track Visited in Graph

```javascript
function dfs(node, visited = new Set()) {
  if (visited.has(node)) return;
  visited.add(node);
  for (const neighbor of node.neighbors) {
    dfs(neighbor, visited);
  }
}
```

### Pro Tips

- Use Sets when the problem mentions "unique", "distinct", or "no duplicates"
- Convert array to Set and back for quick deduplication
- Sets are iterable, so they work with spread operator and destructuring
- For object uniqueness, consider using Map with object keys
- WeakSet exists for garbage-collection-friendly object storage

---

## Maps

### Description

Maps are key-value pairs where keys can be **any type** (not just strings). They maintain insertion order and provide better performance than objects for frequent additions/deletions.

### When to Use

- When keys are not strings (objects, numbers, functions)
- When you need to maintain insertion order
- When you need frequent additions and deletions
- When you need to iterate over keys in insertion order
- For caching with non-string keys

### Benefits

- **O(1)** average lookup, insert, and delete
- Keys can be any type (objects, functions, primitives)
- Maintains insertion order
- Built-in size property
- Better performance for frequent add/remove operations

### Common Operations & Performance

| Operation | Time Complexity | Method     |
| --------- | --------------- | ---------- |
| Get       | O(1)            | `get()`    |
| Set       | O(1)            | `set()`    |
| Delete    | O(1)            | `delete()` |
| Has       | O(1)            | `has()`    |
| Clear     | O(n)            | `clear()`  |
| Get size  | O(1)            | `.size`    |

### Essential Map Methods

```javascript
// Creating maps
const map = new Map(); // Empty map
const map2 = new Map([
  ["key1", "val1"],
  ["key2", "val2"],
]);

// set() - Add/update key-value pair (O(1))
map.set("key", "value");
map.set(42, "number key");
map.set({ id: 1 }, "object key");
// Chainable: map.set('a', 1).set('b', 2).set('c', 3)

// get() - Retrieve value by key (O(1))
const value = map.get("key");

// has() - Check if key exists (O(1))
const exists = map.has("key");

// delete() - Remove key-value pair (O(1))
map.delete("key"); // Returns true if existed

// clear() - Remove all entries (O(n))
map.clear();

// size - Get number of entries (O(1))
const count = map.size;

// Iteration (in insertion order)
map.forEach((value, key) => console.log(key, value));

for (const [key, value] of map) {
  console.log(key, value);
}

// keys(), values(), entries()
for (const key of map.keys()) {
  /* ... */
}
for (const value of map.values()) {
  /* ... */
}
for (const [key, value] of map.entries()) {
  /* ... */
}
```

### Common Patterns

#### LRU Cache (Basic)

```javascript
class LRUCache {
  constructor(capacity) {
    this.capacity = capacity;
    this.cache = new Map();
  }

  get(key) {
    if (!this.cache.has(key)) return -1;
    const value = this.cache.get(key);
    this.cache.delete(key);
    this.cache.set(key, value); // Move to end (most recent)
    return value;
  }

  put(key, value) {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.capacity) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }
    this.cache.set(key, value);
  }
}
```

#### Graph Adjacency List

```javascript
const graph = new Map();
graph.set(node1, [neighbor1, neighbor2]);
graph.set(node2, [neighbor3]);
```

### Pro Tips

- Use Map over Object when keys are not strings
- Map maintains insertion order, Object doesn't guarantee it (though modern JS engines do)
- Map has better performance for frequent additions/deletions
- WeakMap exists for garbage-collection-friendly object key storage
- Convert to object: `Object.fromEntries(map)`
