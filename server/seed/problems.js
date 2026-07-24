require('dotenv').config({ path: '../.env' });
const mongoose = require('mongoose');
const Problem  = require('../models/Problem');
const User     = require('../models/User');

const PROBLEMS = [
  {
    title: 'Two Sum', difficulty: 'easy', difficultyRating: 900,
    tags: ['arrays','hash-map'],
    description: 'Given an array of integers `nums` and an integer `target`, return indices of the two numbers that add up to `target`. Each input has exactly one solution. You may not use the same element twice.',
    constraints: '2 ≤ nums.length ≤ 10⁴\n-10⁹ ≤ nums[i] ≤ 10⁹\n-10⁹ ≤ target ≤ 10⁹',
    inputFormat: 'Line 1: space-separated integers\nLine 2: target',
    outputFormat: 'Two space-separated 0-indexed positions',
    examples: [
      { input: '2 7 11 15\n9',  output: '0 1', explanation: 'nums[0]+nums[1]=2+7=9' },
      { input: '3 2 4\n6',      output: '1 2', explanation: 'nums[1]+nums[2]=2+4=6' },
    ],
    testCases: [
      { input: '2 7 11 15\n9', output: '0 1', isHidden: false },
      { input: '3 2 4\n6',     output: '1 2', isHidden: false },
      { input: '3 3\n6',       output: '0 1', isHidden: true  },
      { input: '1 2 3 4 5\n9', output: '3 4', isHidden: true  },
    ],
    hints: [
      { level: 1, content: 'Can you use extra space to speed up the lookup?' },
      { level: 2, content: 'A hash map storing {value → index} lets you check complement in O(1).' },
      { level: 3, content: 'Iterate once. For each nums[i], check if (target - nums[i]) is in map. If yes, return. Else insert nums[i] → i.' },
    ],
    timeLimit: 1000, memoryLimit: 256, isPublished: true,
  },
  {
    title: 'Maximum Subarray', difficulty: 'easy', difficultyRating: 1000,
    tags: ['arrays','dynamic-programming','kadane'],
    description: 'Given an integer array `nums`, find the subarray with the largest sum and return its sum.',
    constraints: '1 ≤ nums.length ≤ 10⁵\n-10⁴ ≤ nums[i] ≤ 10⁴',
    inputFormat: 'Space-separated integers',
    outputFormat: 'One integer: maximum subarray sum',
    examples: [
      { input: '-2 1 -3 4 -1 2 1 -5 4', output: '6', explanation: '[4,-1,2,1] = 6' },
      { input: '1',                      output: '1' },
      { input: '5 4 -1 7 8',             output: '23' },
    ],
    testCases: [
      { input: '-2 1 -3 4 -1 2 1 -5 4', output: '6',  isHidden: false },
      { input: '1',                      output: '1',  isHidden: false },
      { input: '5 4 -1 7 8',            output: '23', isHidden: true  },
      { input: '-1 -2 -3',              output: '-1', isHidden: true  },
    ],
    hints: [
      { level: 1, content: 'Can you make a local decision at each position about whether to extend the current subarray or start fresh?' },
      { level: 2, content: "Kadane's Algorithm: at each index decide: max(nums[i], curr + nums[i])." },
      { level: 3, content: 'curr = max(nums[i], curr + nums[i]); ans = max(ans, curr). O(n) time, O(1) space.' },
    ],
    timeLimit: 1000, memoryLimit: 256, isPublished: true,
  },
  {
    title: 'Reverse Linked List', difficulty: 'easy', difficultyRating: 850,
    tags: ['linked-list'],
    description: 'Given the head of a singly linked list, reverse the list and return the reversed list.',
    constraints: '0 ≤ nodes ≤ 5000\n-5000 ≤ Node.val ≤ 5000',
    inputFormat: 'Space-separated integers representing node values',
    outputFormat: 'Space-separated integers of the reversed list',
    examples: [
      { input: '1 2 3 4 5', output: '5 4 3 2 1' },
      { input: '1 2',       output: '2 1' },
    ],
    testCases: [
      { input: '1 2 3 4 5', output: '5 4 3 2 1', isHidden: false },
      { input: '1 2',       output: '2 1',        isHidden: false },
      { input: '1',         output: '1',          isHidden: true  },
      { input: '5 4 3 2 1', output: '1 2 3 4 5', isHidden: true  },
    ],
    hints: [
      { level: 1, content: 'You need to change the direction of every next pointer.' },
      { level: 2, content: 'Use three pointers: prev, curr, next. Traverse changing each .next.' },
      { level: 3, content: 'prev=null, curr=head. Loop: next=curr.next, curr.next=prev, prev=curr, curr=next. Return prev.' },
    ],
    timeLimit: 1000, memoryLimit: 128, isPublished: true,
  },
  {
    title: 'Merge Intervals', difficulty: 'medium', difficultyRating: 1400,
    tags: ['arrays','sorting','greedy'],
    description: 'Given an array of intervals where `intervals[i] = [start_i, end_i]`, merge all overlapping intervals and return the result.',
    constraints: '1 ≤ intervals.length ≤ 10⁴\n0 ≤ start_i ≤ end_i ≤ 10⁴',
    inputFormat: 'Line 1: n\nNext n lines: start end',
    outputFormat: 'Each merged interval on a new line: start end',
    examples: [
      { input: '4\n1 3\n2 6\n8 10\n15 18', output: '1 6\n8 10\n15 18' },
      { input: '2\n1 4\n4 5',              output: '1 5' },
    ],
    testCases: [
      { input: '4\n1 3\n2 6\n8 10\n15 18', output: '1 6\n8 10\n15 18', isHidden: false },
      { input: '2\n1 4\n4 5',              output: '1 5',               isHidden: false },
      { input: '1\n1 1',                   output: '1 1',               isHidden: true  },
      { input: '3\n1 10\n2 3\n4 5',        output: '1 10',              isHidden: true  },
    ],
    hints: [
      { level: 1, content: 'Try sorting the intervals first — what property does sorting by start give you?' },
      { level: 2, content: 'After sorting, two intervals [a,b] and [c,d] overlap iff c ≤ b.' },
      { level: 3, content: 'Sort by start. Maintain result list. For each interval: if it overlaps last in result, extend end. Else append.' },
    ],
    timeLimit: 1000, memoryLimit: 256, isPublished: true,
  },
  {
    title: 'Longest Common Subsequence', difficulty: 'medium', difficultyRating: 1500,
    tags: ['dynamic-programming','strings'],
    description: 'Given two strings `text1` and `text2`, return the length of their longest common subsequence. A subsequence is formed by deleting some characters without changing relative order.',
    constraints: '1 ≤ text1.length, text2.length ≤ 1000\nLowercase English letters only.',
    inputFormat: 'Two lines, each a string',
    outputFormat: 'One integer: LCS length',
    examples: [
      { input: 'abcde\nace',  output: '3', explanation: 'LCS is "ace"' },
      { input: 'abc\nabc',    output: '3' },
      { input: 'abc\ndef',    output: '0' },
    ],
    testCases: [
      { input: 'abcde\nace',       output: '3', isHidden: false },
      { input: 'abc\nabc',         output: '3', isHidden: false },
      { input: 'abc\ndef',         output: '0', isHidden: true  },
      { input: 'bsbininm\njmjkbkjkv', output: '1', isHidden: true },
    ],
    hints: [
      { level: 1, content: 'Think about what happens when last characters match vs. when they do not.' },
      { level: 2, content: 'Define dp[i][j] = LCS of text1[0..i-1] and text2[0..j-1].' },
      { level: 3, content: 'If text1[i-1]==text2[j-1]: dp[i][j]=dp[i-1][j-1]+1. Else: dp[i][j]=max(dp[i-1][j], dp[i][j-1]).' },
    ],
    timeLimit: 2000, memoryLimit: 256, isPublished: true,
  },
  {
    title: 'Number of Islands', difficulty: 'medium', difficultyRating: 1600,
    tags: ['graphs','bfs','dfs','union-find'],
    description: 'Given an m×n binary grid where 1=land and 0=water, return the number of islands. An island is surrounded by water and formed by connecting adjacent land horizontally or vertically.',
    constraints: '1 ≤ m, n ≤ 300',
    inputFormat: 'Line 1: m n\nNext m lines: n space-separated 0s and 1s',
    outputFormat: 'One integer: number of islands',
    examples: [
      { input: '4 5\n1 1 1 1 0\n1 1 0 1 0\n1 1 0 0 0\n0 0 0 0 0', output: '1' },
      { input: '4 5\n1 1 0 0 0\n1 1 0 0 0\n0 0 1 0 0\n0 0 0 1 1', output: '3' },
    ],
    testCases: [
      { input: '4 5\n1 1 1 1 0\n1 1 0 1 0\n1 1 0 0 0\n0 0 0 0 0', output: '1', isHidden: false },
      { input: '4 5\n1 1 0 0 0\n1 1 0 0 0\n0 0 1 0 0\n0 0 0 1 1', output: '3', isHidden: false },
      { input: '1 1\n1', output: '1', isHidden: true },
      { input: '1 1\n0', output: '0', isHidden: true },
    ],
    hints: [
      { level: 1, content: 'When you find a land cell, can you mark all connected land cells to avoid double-counting?' },
      { level: 2, content: 'DFS/BFS: each time you find unvisited 1, increment count and DFS to mark all connected 1s as visited.' },
      { level: 3, content: 'Iterate grid. If grid[i][j]==1: islands++, then DFS in 4 directions setting visited cells to 0.' },
    ],
    timeLimit: 1000, memoryLimit: 256, isPublished: true,
  },
  {
    title: 'Trapping Rain Water', difficulty: 'hard', difficultyRating: 2000,
    tags: ['arrays','two-pointer','dynamic-programming'],
    description: 'Given n non-negative integers representing an elevation map where the width of each bar is 1, compute how much water it can trap after raining.',
    constraints: 'n == height.length\n1 ≤ n ≤ 2×10⁴\n0 ≤ height[i] ≤ 10⁵',
    inputFormat: 'Space-separated integers representing heights',
    outputFormat: 'One integer: total water trapped',
    examples: [
      { input: '0 1 0 2 1 0 1 3 2 1 2 1', output: '6' },
      { input: '4 2 0 3 2 5',             output: '9' },
    ],
    testCases: [
      { input: '0 1 0 2 1 0 1 3 2 1 2 1', output: '6', isHidden: false },
      { input: '4 2 0 3 2 5',             output: '9', isHidden: false },
      { input: '3 0 2 0 4',               output: '7', isHidden: true  },
      { input: '1 0 1',                   output: '1', isHidden: true  },
    ],
    hints: [
      { level: 1, content: 'Water at position i = min(maxLeft[i], maxRight[i]) - height[i]. Can you precompute these?' },
      { level: 2, content: 'Two-pointer: maintain left_max and right_max. The smaller side determines water at that pointer.' },
      { level: 3, content: 'If height[l] < height[r]: water += left_max - height[l], move l. Else: water += right_max - height[r], move r.' },
    ],
    timeLimit: 1000, memoryLimit: 256, isPublished: true,
  },
  {
    title: 'Minimum Window Substring', difficulty: 'hard', difficultyRating: 2100,
    tags: ['sliding-window','hash-map','strings','two-pointer'],
    description: 'Given strings s and t, return the minimum window substring of s such that every character in t (including duplicates) is included. If no such window, return "".',
    constraints: '1 ≤ s.length, t.length ≤ 10⁵\nUppercase and lowercase English letters.',
    inputFormat: 'Line 1: string s\nLine 2: string t',
    outputFormat: 'Minimum window substring or empty string',
    examples: [
      { input: 'ADOBECODEBANC\nABC', output: 'BANC', explanation: 'BANC contains A, B, C' },
      { input: 'a\na',              output: 'a' },
      { input: 'a\naa',             output: '', explanation: 'No window contains two a\'s' },
    ],
    testCases: [
      { input: 'ADOBECODEBANC\nABC', output: 'BANC', isHidden: false },
      { input: 'a\na',              output: 'a',    isHidden: false },
      { input: 'a\naa',             output: '',     isHidden: true  },
      { input: 'aa\naa',            output: 'aa',   isHidden: true  },
    ],
    hints: [
      { level: 1, content: 'Sliding window: expand right until valid, shrink left to minimize.' },
      { level: 2, content: 'Track freq map of t. "formed" count = chars satisfied. Expand until formed==required, then shrink.' },
      { level: 3, content: 'r expands: decrement freq, if freq[c]==0 formed++. l shrinks while formed==required: update ans, if freq[c] rises above 0 formed--.' },
    ],
    timeLimit: 1000, memoryLimit: 256, isPublished: true,
  },
  {
    title: 'Edit Distance', difficulty: 'hard', difficultyRating: 1900,
    tags: ['dynamic-programming','strings'],
    description: 'Given two strings word1 and word2, return the minimum number of operations (insert, delete, replace) to convert word1 to word2.',
    constraints: '0 ≤ word1.length, word2.length ≤ 500\nLowercase English letters.',
    inputFormat: 'Two lines, each a string',
    outputFormat: 'One integer: minimum edit distance',
    examples: [
      { input: 'horse\nros',         output: '3', explanation: 'horse→rorse→rose→ros' },
      { input: 'intention\nexecution', output: '5' },
    ],
    testCases: [
      { input: 'horse\nros',           output: '3', isHidden: false },
      { input: 'intention\nexecution', output: '5', isHidden: false },
      { input: 'abc\nabc',             output: '0', isHidden: true  },
      { input: 'a\n',                  output: '1', isHidden: true  },
    ],
    hints: [
      { level: 1, content: 'Classic 2D DP. Define dp[i][j] = edit distance between word1[0..i-1] and word2[0..j-1].' },
      { level: 2, content: 'Base cases: dp[i][0]=i, dp[0][j]=j. Transition depends on whether chars match.' },
      { level: 3, content: 'If chars match: dp[i][j]=dp[i-1][j-1]. Else: 1+min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1]) = delete, insert, replace.' },
    ],
    timeLimit: 2000, memoryLimit: 256, isPublished: true,
  },
  {
    title: 'Word Break', difficulty: 'medium', difficultyRating: 1700,
    tags: ['dynamic-programming','strings','hash-set'],
    description: 'Given a string s and a dictionary of strings wordDict, return true if s can be segmented into a space-separated sequence of one or more dictionary words.',
    constraints: '1 ≤ s.length ≤ 300\n1 ≤ wordDict.length ≤ 1000\n1 ≤ wordDict[i].length ≤ 20',
    inputFormat: 'Line 1: string s\nLine 2: space-separated words in dictionary',
    outputFormat: 'true or false',
    examples: [
      { input: 'leetcode\nleet code',   output: 'true',  explanation: '"leet code"' },
      { input: 'applepenapple\napple pen', output: 'true', explanation: '"apple pen apple"' },
      { input: 'catsandog\ncats dog sand and cat', output: 'false' },
    ],
    testCases: [
      { input: 'leetcode\nleet code',          output: 'true',  isHidden: false },
      { input: 'applepenapple\napple pen',     output: 'true',  isHidden: false },
      { input: 'catsandog\ncats dog sand and cat', output: 'false', isHidden: true },
      { input: 'a\na',                         output: 'true',  isHidden: true  },
    ],
    hints: [
      { level: 1, content: 'Can you define a dp array where dp[i] = "can s[0..i-1] be segmented?"' },
      { level: 2, content: 'dp[0]=true. For each i: check all j<i where dp[j]=true and s[j..i-1] is in dict.' },
      { level: 3, content: 'Put words in a set. For i=1 to n: for j=0 to i-1: if dp[j] and s[j:i] in wordSet: dp[i]=true, break.' },
    ],
    timeLimit: 1000, memoryLimit: 256, isPublished: true,
  },
];

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/neojudge');
    console.log('Connected to MongoDB');
    await Problem.deleteMany({});
    console.log('Cleared existing problems');

    let admin = await User.findOne({ email: 'admin@neojudge.com' });
    if (!admin) {
      admin = await User.create({
        username: 'neojudge_admin',
        email:    'admin@neojudge.com',
        password: 'Admin@12345',
        role:     'admin',
      });
      console.log('Admin: admin@neojudge.com / Admin@12345');
    }

        const formattedProblems = PROBLEMS.map((p, index) => {
      // Safely generate slug from the title, fallback to index if title is missing
      const baseTitle = p.title || `problem-${index + 1}`;
      const uniqueSlug = baseTitle
        .toLowerCase()
        .replace(/[^a-z0-9 ]/g, '')
        .replace(/\s+/g, '-')
        .slice(0, 60);

      return {
        ...p,
        author: admin._id,
        slug: uniqueSlug,
        problemNumber: index + 1
      };
    });

    const created = await Problem.insertMany(formattedProblems);
    console.log(`Seeded ${created.length} problems successfully!`);
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
  }
};
seed();

