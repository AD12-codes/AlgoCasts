# Agile, Scrum, Code Review & iGaming Concepts

## Agile Methodology

### Core Principles (Agile Manifesto)

1. **Individuals and interactions** over processes and tools
2. **Working software** over comprehensive documentation
3. **Customer collaboration** over contract negotiation
4. **Responding to change** over following a plan

### 12 Agile Principles

1. Early and continuous delivery
2. Welcome changing requirements
3. Deliver working software frequently
4. Business and developers work together
5. Build projects around motivated individuals
6. Face-to-face conversation
7. Working software is primary progress measure
8. Sustainable development pace
9. Technical excellence and good design
10. Simplicity (maximize work not done)
11. Self-organizing teams
12. Regular reflection and adjustment

---

## Scrum Framework

### Roles

**Product Owner**

- Defines product vision
- Manages product backlog
- Prioritizes features
- Accepts/rejects work

**Scrum Master**

- Facilitates Scrum process
- Removes impediments
- Shields team from interruptions
- Coaches team

**Development Team**

- Self-organizing
- Cross-functional
- 3-9 members
- Delivers potentially shippable increment

### Ceremonies

```typescript
// Sprint Timeline Example (2-week sprint)

interface SprintCeremony {
  name: string;
  duration: string;
  frequency: string;
  participants: string[];
  purpose: string;
}

const ceremonies: SprintCeremony[] = [
  {
    name: "Sprint Planning",
    duration: "4 hours (2-week sprint)",
    frequency: "Start of sprint",
    participants: ["PO", "SM", "Dev Team"],
    purpose: "Define sprint goal and select backlog items",
  },
  {
    name: "Daily Standup",
    duration: "15 minutes",
    frequency: "Daily",
    participants: ["SM", "Dev Team"],
    purpose: "Sync progress, identify blockers",
  },
  {
    name: "Sprint Review",
    duration: "2 hours",
    frequency: "End of sprint",
    participants: ["PO", "SM", "Dev Team", "Stakeholders"],
    purpose: "Demo completed work, gather feedback",
  },
  {
    name: "Sprint Retrospective",
    duration: "1.5 hours",
    frequency: "After sprint review",
    participants: ["SM", "Dev Team"],
    purpose: "Reflect on process, identify improvements",
  },
  {
    name: "Backlog Refinement",
    duration: "1-2 hours",
    frequency: "Mid-sprint",
    participants: ["PO", "Dev Team"],
    purpose: "Clarify and estimate upcoming stories",
  },
];
```

### User Stories

```typescript
// Story Template
interface UserStory {
  id: string;
  title: string;
  asA: string;
  iWant: string;
  soThat: string;
  acceptanceCriteria: string[];
  storyPoints: number;
  priority: "high" | "medium" | "low";
  status: "todo" | "in-progress" | "review" | "done";
}

// Example: Financial Transaction Feature
const story: UserStory = {
  id: "US-101",
  title: "Process Withdrawal Transaction",
  asA: "casino player",
  iWant: "to withdraw my winnings",
  soThat: "I can receive my money in my bank account",
  acceptanceCriteria: [
    "User can initiate withdrawal from account balance",
    "System validates sufficient funds",
    "System validates KYC status",
    "System processes withdrawal within 24 hours",
    "User receives email confirmation",
    "Transaction appears in transaction history",
    "System handles concurrent withdrawal attempts",
    "System logs all withdrawal attempts for audit",
  ],
  storyPoints: 5,
  priority: "high",
  status: "todo",
};

// Definition of Done
const definitionOfDone = [
  "Code written and committed",
  "Unit tests written (>80% coverage)",
  "Integration tests passing",
  "Code reviewed and approved",
  "Documentation updated",
  "No critical bugs",
  "Deployed to staging",
  "Product Owner acceptance",
  "Performance tested",
];
```

### Estimation Techniques

```typescript
// Story Points (Fibonacci sequence)
const storyPoints = {
  1: "Trivial - few hours",
  2: "Simple - half day",
  3: "Moderate - 1 day",
  5: "Complex - 2-3 days",
  8: "Very complex - 1 week",
  13: "Too large - split story",
  21: "Epic - needs breakdown",
};

// Planning Poker
class PlanningPoker {
  async estimate(story: UserStory, teamMembers: TeamMember[]): Promise<number> {
    // 1. Product Owner explains story
    // 2. Team asks clarifying questions
    // 3. Each member selects estimate privately
    const estimates = teamMembers.map((m) => m.selectEstimate());

    // 4. Reveal simultaneously
    console.log("Estimates:", estimates);

    // 5. Discuss outliers
    const min = Math.min(...estimates);
    const max = Math.max(...estimates);

    if (max / min > 2) {
      // Large discrepancy - discuss and re-estimate
      return this.estimate(story, teamMembers);
    }

    // 6. Consensus or average
    return Math.round(estimates.reduce((a, b) => a + b) / estimates.length);
  }
}

// Velocity Tracking
interface Sprint {
  number: number;
  committed: number;
  completed: number;
}

function calculateVelocity(sprints: Sprint[]): number {
  const recentSprints = sprints.slice(-3); // Last 3 sprints
  const avgCompleted =
    recentSprints.reduce((sum, s) => sum + s.completed, 0) /
    recentSprints.length;
  return Math.round(avgCompleted);
}
```

---

## Code Review Best Practices

### Review Checklist

```typescript
interface CodeReviewChecklist {
  functionality: string[];
  codeQuality: string[];
  testing: string[];
  security: string[];
  performance: string[];
  documentation: string[];
}

const checklist: CodeReviewChecklist = {
  functionality: [
    "Does the code do what it's supposed to do?",
    "Are edge cases handled?",
    "Is error handling appropriate?",
    "Are business rules correctly implemented?",
  ],

  codeQuality: [
    "Is the code readable and maintainable?",
    "Are naming conventions followed?",
    "Is the code DRY (Don't Repeat Yourself)?",
    "Are functions/methods single-responsibility?",
    "Is complexity reasonable (cyclomatic complexity)?",
    "Are there any code smells?",
  ],

  testing: [
    "Are unit tests included?",
    "Is test coverage adequate (>80%)?",
    "Do tests cover edge cases?",
    "Are tests meaningful (not just for coverage)?",
    "Do integration tests exist where needed?",
  ],

  security: [
    "Is input validated and sanitized?",
    "Are SQL injection risks mitigated?",
    "Are authentication checks in place?",
    "Are authorization checks correct?",
    "Is sensitive data properly handled?",
    "Are secrets/credentials secure?",
  ],

  performance: [
    "Are database queries optimized?",
    "Is caching used appropriately?",
    "Are there any N+1 query problems?",
    "Is pagination implemented for large datasets?",
    "Are expensive operations async?",
  ],

  documentation: [
    "Are complex algorithms explained?",
    "Are public APIs documented?",
    "Is README updated if needed?",
    "Are breaking changes noted?",
  ],
};
```

### Review Process

```typescript
// PR Template
const prTemplate = `
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Related Issues
Fixes #123

## Testing
- [ ] Unit tests added/updated
- [ ] Integration tests added/updated
- [ ] Manual testing performed

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review performed
- [ ] Comments added for complex logic
- [ ] Documentation updated
- [ ] No new warnings generated
- [ ] Tests pass locally
- [ ] Dependent changes merged

## Screenshots (if applicable)

## Performance Impact
- [ ] No performance impact
- [ ] Performance improved
- [ ] Performance degraded (justified)
`;

// Review Comments - Be Constructive
const goodComments = [
  '✅ "Consider extracting this logic into a separate function for reusability"',
  '✅ "This might cause an N+1 query. Could we use a JOIN instead?"',
  '✅ "Great use of the repository pattern here!"',
  '✅ "Should we add a test case for when amount is negative?"',
  '✅ "This looks good, but we should handle the edge case when user is null"',
];

const badComments = [
  '❌ "This is wrong"',
  '❌ "Why did you do it this way?"',
  '❌ "I would have done this differently"',
  '❌ "This code is terrible"',
];
```

---

## iGaming Concepts

### Financial Transactions

```typescript
// Transaction Types in iGaming
enum TransactionType {
  // Money In
  Deposit = "DEPOSIT", // Player adds funds
  Bonus = "BONUS", // System grants bonus
  Win = "WIN", // Player wins bet
  Refund = "REFUND", // Cancelled bet refund
  Adjustment = "ADJUSTMENT", // Manual adjustment

  // Money Out
  Withdrawal = "WITHDRAWAL", // Player withdraws funds
  Bet = "BET", // Player places bet
  Fee = "FEE", // Service fees
}

interface Transaction {
  id: string;
  userId: string;
  amount: number;
  type: TransactionType;
  status: TransactionStatus;
  balanceBefore: number;
  balanceAfter: number;
  metadata: {
    gameId?: string;
    sessionId?: string;
    paymentMethod?: string;
    bonusId?: string;
    ipAddress: string;
  };
  createdAt: Date;
  processedAt?: Date;
}

// Balance Types
interface PlayerAccount {
  userId: string;
  realBalance: number; // Real money
  bonusBalance: number; // Bonus money (with wagering req)
  lockedBalance: number; // Pending transactions
  totalBalance: number; // Real + bonus available
}

// Wagering Requirements
interface Bonus {
  id: string;
  amount: number;
  wageringRequirement: number; // e.g., 30x
  wageringProgress: number;
  expiresAt: Date;
  restrictions: {
    minBet?: number;
    maxBet?: number;
    allowedGames?: string[];
    excludedGames?: string[];
  };
}

function calculateWageringProgress(bonus: Bonus, bets: Transaction[]): number {
  const requiredWagering = bonus.amount * bonus.wageringRequirement;
  const wagered = bets
    .filter((bet) => isEligibleForWagering(bet, bonus))
    .reduce((sum, bet) => sum + bet.amount, 0);

  return (wagered / requiredWagering) * 100;
}

function isEligibleForWagering(bet: Transaction, bonus: Bonus): boolean {
  // Check game eligibility
  if (bonus.restrictions.excludedGames?.includes(bet.metadata.gameId!)) {
    return false;
  }

  if (
    bonus.restrictions.allowedGames?.length > 0 &&
    !bonus.restrictions.allowedGames.includes(bet.metadata.gameId!)
  ) {
    return false;
  }

  // Check bet amount limits
  if (bonus.restrictions.minBet && bet.amount < bonus.restrictions.minBet) {
    return false;
  }

  if (bonus.restrictions.maxBet && bet.amount > bonus.restrictions.maxBet) {
    return false;
  }

  return true;
}
```

### Compliance & Regulations

```typescript
// KYC (Know Your Customer)
enum KYCStatus {
  NotStarted = "NOT_STARTED",
  Pending = "PENDING",
  Verified = "VERIFIED",
  Rejected = "REJECTED",
}

interface KYCData {
  userId: string;
  status: KYCStatus;
  documents: {
    type: "ID" | "PROOF_OF_ADDRESS" | "PAYMENT_METHOD";
    url: string;
    uploadedAt: Date;
    verifiedAt?: Date;
    rejectionReason?: string;
  }[];
  verificationDate?: Date;
  limits: {
    dailyDeposit: number;
    weeklyDeposit: number;
    monthlyDeposit: number;
    dailyWithdrawal: number;
  };
}

// AML (Anti-Money Laundering)
interface AMLCheck {
  userId: string;
  riskScore: number; // 0-100
  flags: AMLFlag[];
  lastChecked: Date;
}

enum AMLFlag {
  HighValueTransactions = "HIGH_VALUE_TRANSACTIONS",
  RapidDepositsWithdrawals = "RAPID_DEPOSITS_WITHDRAWALS",
  MultipleAccounts = "MULTIPLE_ACCOUNTS",
  SuspiciousPattern = "SUSPICIOUS_PATTERN",
  PEP = "POLITICALLY_EXPOSED_PERSON", // Politically Exposed Person
  SanctionedCountry = "SANCTIONED_COUNTRY",
}

async function performAMLCheck(userId: string): Promise<AMLCheck> {
  const transactions = await getRecentTransactions(userId, 30); // Last 30 days
  const flags: AMLFlag[] = [];
  let riskScore = 0;

  // Check for high-value transactions
  const highValueTxs = transactions.filter((tx) => tx.amount > 10000);
  if (highValueTxs.length > 0) {
    flags.push(AMLFlag.HighValueTransactions);
    riskScore += 30;
  }

  // Check for rapid deposits followed by withdrawals
  const deposits = transactions.filter(
    (tx) => tx.type === TransactionType.Deposit
  );
  const withdrawals = transactions.filter(
    (tx) => tx.type === TransactionType.Withdrawal
  );

  if (deposits.length > 10 && withdrawals.length > 10) {
    const avgTimeBetween = calculateAvgTimeBetween(deposits, withdrawals);
    if (avgTimeBetween < 24 * 60 * 60 * 1000) {
      // Less than 24 hours
      flags.push(AMLFlag.RapidDepositsWithdrawals);
      riskScore += 50;
    }
  }

  return { userId, riskScore, flags, lastChecked: new Date() };
}

// Responsible Gaming
interface ResponsibleGamingLimits {
  userId: string;
  limits: {
    dailyDepositLimit?: number;
    weeklyDepositLimit?: number;
    monthlyDepositLimit?: number;
    dailyLossLimit?: number;
    sessionDurationLimit?: number; // minutes
  };
  selfExclusion?: {
    startDate: Date;
    endDate: Date;
    type: "temporary" | "permanent";
  };
  realityChecks: {
    intervalMinutes: number;
    enabled: boolean;
  };
}

async function enforceResponsibleGaming(
  userId: string,
  transaction: Transaction
): Promise<boolean> {
  const limits = await getResponsibleGamingLimits(userId);

  // Check self-exclusion
  if (limits.selfExclusion) {
    const now = new Date();
    if (
      now >= limits.selfExclusion.startDate &&
      now <= limits.selfExclusion.endDate
    ) {
      throw new Error("Account is self-excluded");
    }
  }

  // Check deposit limits
  if (transaction.type === TransactionType.Deposit) {
    const todayDeposits = await getTodayDeposits(userId);

    if (
      limits.limits.dailyDepositLimit &&
      todayDeposits + transaction.amount > limits.limits.dailyDepositLimit
    ) {
      throw new Error("Daily deposit limit exceeded");
    }
  }

  // Check session duration
  const sessionStart = await getSessionStart(userId);
  const sessionDuration = Date.now() - sessionStart.getTime();

  if (
    limits.limits.sessionDurationLimit &&
    sessionDuration > limits.limits.sessionDurationLimit * 60 * 1000
  ) {
    throw new Error("Session duration limit reached");
  }

  return true;
}
```

### Game Integration

```typescript
// Game Round (Bet/Win cycle)
interface GameRound {
  roundId: string;
  gameId: string;
  userId: string;
  betTransaction: Transaction;
  winTransaction?: Transaction;
  status: "pending" | "completed" | "cancelled";
  startedAt: Date;
  completedAt?: Date;
}

// RTP (Return to Player)
interface GameMetrics {
  gameId: string;
  rtp: number; // e.g., 96.5% (96.5)
  volatility: "low" | "medium" | "high";
  totalBets: number;
  totalWins: number;
  actualRTP: number; // Calculated from actual play
  rounds: number;
}

function calculateActualRTP(gameId: string, period: number): number {
  const transactions = getGameTransactions(gameId, period);

  const totalBets = transactions
    .filter((tx) => tx.type === TransactionType.Bet)
    .reduce((sum, tx) => sum + tx.amount, 0);

  const totalWins = transactions
    .filter((tx) => tx.type === TransactionType.Win)
    .reduce((sum, tx) => sum + tx.amount, 0);

  return (totalWins / totalBets) * 100;
}

// Session Management
interface GamingSession {
  sessionId: string;
  userId: string;
  ipAddress: string;
  userAgent: string;
  startedAt: Date;
  lastActivity: Date;
  gamesPlayed: string[];
  totalBets: number;
  totalWins: number;
  netProfit: number;
}
```

### Fraud Detection

```typescript
interface FraudDetectionSystem {
  checkTransaction(tx: Transaction): Promise<FraudResult>;
  checkSession(session: GamingSession): Promise<FraudResult>;
  checkUser(userId: string): Promise<FraudResult>;
}

interface FraudResult {
  isSuspicious: boolean;
  riskScore: number; // 0-100
  reasons: string[];
  action: "allow" | "review" | "block";
}

class BasicFraudDetection implements FraudDetectionSystem {
  async checkTransaction(tx: Transaction): Promise<FraudResult> {
    const reasons: string[] = [];
    let riskScore = 0;

    // Check transaction amount
    if (tx.amount > 10000) {
      reasons.push("High-value transaction");
      riskScore += 30;
    }

    // Check velocity (transactions per hour)
    const recentTxs = await getRecentTransactions(tx.userId, 1); // Last hour
    if (recentTxs.length > 50) {
      reasons.push("High transaction velocity");
      riskScore += 40;
    }

    // Check for duplicate transactions
    const duplicates = recentTxs.filter(
      (t) =>
        t.amount === tx.amount &&
        t.type === tx.type &&
        Date.now() - t.createdAt.getTime() < 60000 // Within 1 minute
    );

    if (duplicates.length > 0) {
      reasons.push("Potential duplicate transaction");
      riskScore += 50;
    }

    // Check IP address reputation
    const ipReputation = await checkIPReputation(tx.metadata.ipAddress);
    if (ipReputation.isVPN || ipReputation.isProxy) {
      reasons.push("VPN/Proxy detected");
      riskScore += 25;
    }

    // Determine action
    let action: "allow" | "review" | "block";
    if (riskScore >= 80) {
      action = "block";
    } else if (riskScore >= 50) {
      action = "review";
    } else {
      action = "allow";
    }

    return {
      isSuspicious: riskScore >= 50,
      riskScore,
      reasons,
      action,
    };
  }

  async checkSession(session: GamingSession): Promise<FraudResult> {
    const reasons: string[] = [];
    let riskScore = 0;

    // Check for bot-like behavior
    if (
      session.totalBets > 1000 &&
      Date.now() - session.startedAt.getTime() < 60 * 60 * 1000
    ) {
      // 1000 bets in 1 hour
      reasons.push("Automated betting pattern detected");
      riskScore += 70;
    }

    // Check for unusual win rate
    const winRate = session.totalWins / session.totalBets;
    if (winRate > 0.95) {
      // Winning 95% of bets
      reasons.push("Unusually high win rate");
      riskScore += 60;
    }

    return {
      isSuspicious: riskScore >= 50,
      riskScore,
      reasons,
      action: riskScore >= 80 ? "block" : riskScore >= 50 ? "review" : "allow",
    };
  }

  async checkUser(userId: string): Promise<FraudResult> {
    // Implement user-level checks
    return { isSuspicious: false, riskScore: 0, reasons: [], action: "allow" };
  }
}
```

---

## Interview Questions

**Q: Explain Scrum roles and their responsibilities.**

- **Product Owner**: Prioritizes backlog, defines acceptance criteria, represents stakeholders
- **Scrum Master**: Facilitates ceremonies, removes blockers, coaches team
- **Dev Team**: Self-organizing, cross-functional, delivers increments

**Q: How do you handle code review feedback?**

- Review objectively, not personally
- Ask clarifying questions
- Discuss trade-offs
- Learn from feedback
- Approve when satisfied
- Don't block on minor issues (nits)

**Q: What are key iGaming compliance requirements?**

- **KYC**: Identity verification, age verification
- **AML**: Transaction monitoring, suspicious activity reporting
- **Responsible Gaming**: Deposit limits, self-exclusion, reality checks
- **License Compliance**: Jurisdiction-specific regulations
- **Audit Trail**: Complete transaction logging

**Q: How would you design a transaction system for an online casino?**

- ACID compliance for financial operations
- Idempotency for duplicate prevention
- Audit logging for compliance
- Real-time fraud detection
- Balance segregation (real/bonus)
- Wagering requirement tracking
- Integration with payment providers
- High availability and disaster recovery

---

**Key Takeaways:**

- Agile emphasizes flexibility and collaboration
- Scrum provides structure for iterative development
- Code reviews improve quality and knowledge sharing
- iGaming requires strict compliance and security
- Financial transactions need atomicity and auditability

**This completes the comprehensive interview guide!**
