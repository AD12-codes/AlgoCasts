/**
 * PROBLEM: Reverse Linked List
 * DIFFICULTY: Easy
 *
 * DESCRIPTION:
 * Given the head of a singly linked list, reverse the list, and return the reversed list.
 *
 * EXAMPLES:
 * Input: head = [1,2,3,4,5]
 * Output: [5,4,3,2,1]
 *
 * Input: head = [1,2]
 * Output: [2,1]
 *
 * Input: head = []
 * Output: []
 *
 * CONSTRAINTS:
 * - The number of nodes in the list is in the range [0, 5000]
 * - -5000 <= Node.val <= 5000
 *
 * CONCEPTS BEING TESTED:
 * - Linked List manipulation
 * - Pointer manipulation
 * - Iterative vs recursive approach
 *
 * HELPFUL JS DATA STRUCTURES & CONCEPTS:
 * - Three pointers: prev, current, next
 * - Iteratively reverse the 'next' pointers
 * - Linked list node structure: {val, next}
 * - Time Complexity: O(n)
 * - Space Complexity: O(1) iterative, O(n) recursive (call stack)
 *
 * HINTS:
 * - Use three pointers: prev (null initially), current (head), and next
 * - Save next node before changing current.next
 * - Reverse the pointer: current.next = prev
 * - Move all pointers one step forward
 * - Can also be solved recursively
 */

// Definition for singly-linked list node
class ListNode {
  constructor(val = 0, next = null) {
    this.val = val;
    this.next = next;
  }
}

// Helper function to create linked list from array
function createLinkedList(arr) {
  if (arr.length === 0) return null;
  const head = new ListNode(arr[0]);
  let current = head;
  for (let i = 1; i < arr.length; i++) {
    current.next = new ListNode(arr[i]);
    current = current.next;
  }
  return head;
}

// Helper function to convert linked list to array
function linkedListToArray(head) {
  const result = [];
  let current = head;
  while (current) {
    result.push(current.val);
    current = current.next;
  }
  return result;
}

function reverseList(head) {
  // Iterative approach with three pointers
  let prev = null;
  let current = head;

  while (current !== null) {
    // Save next node before we change the pointer
    const next = current.next;

    // Reverse the pointer
    current.next = prev;

    // Move pointers forward
    prev = current;
    current = next;
  }

  // prev is now the new head
  return prev;
}

// Test cases
console.log(linkedListToArray(reverseList(createLinkedList([1, 2, 3, 4, 5])))); // [5, 4, 3, 2, 1]
console.log(linkedListToArray(reverseList(createLinkedList([1, 2])))); // [2, 1]
console.log(linkedListToArray(reverseList(createLinkedList([])))); // []
console.log(linkedListToArray(reverseList(createLinkedList([1])))); // [1]
console.log(linkedListToArray(reverseList(createLinkedList([1, 2, 3])))); // [3, 2, 1]
