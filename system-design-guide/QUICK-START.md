# Quick Start Guide

## 🎯 I Have an Interview in...

### 1 Day
**Focus: Framework + One Problem**

**Morning (3 hours)**:
1. Read [02-interview-framework.md](./02-interview-framework.md) - The 5-phase approach
2. Skim [05-capacity-estimation.md](./05-capacity-estimation.md) - Key formulas
3. Review numbers every engineer should know

**Afternoon (3 hours)**:
1. Work through URL Shortener in [06-common-problems.md](./06-common-problems.md)
2. Practice explaining it out loud
3. Do a 45-minute mock interview with yourself

**Evening (2 hours)**:
1. Review [01a-cap-theorem.md](./01a-cap-theorem.md) - Quick read
2. Review [01c-scaling-patterns.md](./01c-scaling-patterns.md) - Focus on key patterns
3. Get good sleep!

---

### 3 Days
**Focus: Framework + Fundamentals + Practice**

**Day 1: Framework & Fundamentals**
- Morning: [02-interview-framework.md](./02-interview-framework.md)
- Afternoon: [01a-cap-theorem.md](./01a-cap-theorem.md) + [01b-consistency-models.md](./01b-consistency-models.md)
- Evening: [05-capacity-estimation.md](./05-capacity-estimation.md) - Practice calculations

**Day 2: Deep Dive & Practice**
- Morning: [03-data-modeling.md](./03-data-modeling.md)
- Afternoon: [04-scalability-reliability.md](./04-scalability-reliability.md)
- Evening: Work through 2 problems from [06-common-problems.md](./06-common-problems.md)

**Day 3: Mock & Review**
- Morning: Mock interview (URL Shortener or Rate Limiter)
- Afternoon: Review weak areas
- Evening: One more mock interview, then rest

---

### 1 Week
**Focus: Comprehensive Preparation**

**Day 1-2: Fundamentals**
- CAP Theorem (01a)
- Consistency Models (01b)
- Scaling Patterns (01c)
- Replication (01d)
- Partitioning (01e)

**Day 3-4: Interview Skills**
- Interview Framework (02)
- Data Modeling (03)
- Capacity Estimation (05)
- Practice calculations

**Day 5-6: Practice Problems**
- URL Shortener
- Rate Limiter
- News Feed
- Chat System
- Mock interviews

**Day 7: Polish**
- Review weak areas
- Final mock interview
- Rest and prepare mentally

---

### 2-4 Weeks
**Focus: Mastery**

Follow the detailed plan in [README.md](./README.md)

---

## 📋 Pre-Interview Checklist

### Knowledge Check
- [ ] Can explain CAP theorem with examples
- [ ] Know when to use SQL vs NoSQL
- [ ] Can calculate QPS, storage, bandwidth
- [ ] Understand replication strategies
- [ ] Know partitioning approaches
- [ ] Can explain caching strategies
- [ ] Understand failure handling patterns

### Practice Check
- [ ] Worked through at least 3 problems
- [ ] Did at least 2 mock interviews
- [ ] Can complete design in 45 minutes
- [ ] Comfortable thinking out loud
- [ ] Can draw clear diagrams

### Technical Setup
- [ ] Camera works
- [ ] Microphone works
- [ ] Internet stable
- [ ] Whiteboard tool ready (Excalidraw, etc.)
- [ ] Quiet environment prepared

---

## 🎓 Key Concepts Cheat Sheet

### The 5-Phase Framework
1. **Scope** (5-10 min): Clarify functional & non-functional requirements
2. **Capacity** (5 min): Back-of-the-envelope calculations
3. **High-Level** (10-15 min): Draw architecture diagram
4. **Deep Dive** (10-15 min): Zoom into 1-2 components
5. **Bottlenecks** (5-10 min): Identify failures and solutions

### Quick Calculations
```
Requests/sec = (DAU × Actions/day) / 86,400
Storage = Items × Size × Time
Bandwidth = Requests/sec × Data size
Cache = Hot data (20%) × Size

1 day = 86,400 seconds ≈ 100,000
1 month = 2.6M seconds
1 year = 31.5M seconds
```

### CAP Theorem
```
CP (Consistency + Partition Tolerance):
- Banking, inventory
- RDS Multi-AZ, DynamoDB strong reads

AP (Availability + Partition Tolerance):
- Social media, caching
- DynamoDB eventual reads, Cassandra
```

### Scaling Decision
```
Vertical (Scale Up):
- Simple, limited
- Single point of failure
- Good for: Databases, early stage

Horizontal (Scale Out):
- Complex, unlimited
- High availability
- Good for: Web servers, APIs
```

### Database Choice
```
SQL (RDS, Aurora):
- ACID transactions
- Complex queries
- Structured data

NoSQL (DynamoDB):
- High scale
- Flexible schema
- Simple queries
```

---

## 💡 Common Mistakes to Avoid

### During Requirements Phase
❌ Jumping to solution without clarifying
❌ Not asking about scale
❌ Ignoring non-functional requirements
✅ Spend 5-10 minutes clarifying
✅ Write down requirements
✅ Get explicit confirmation

### During Design Phase
❌ Designing in silence
❌ Drawing every detail
❌ Using buzzwords without explanation
✅ Think out loud
✅ Start simple, iterate
✅ Explain the "why"

### During Deep Dive
❌ Staying too high-level
❌ Going too deep too early
❌ Ignoring interviewer hints
✅ Follow interviewer's lead
✅ Show technical depth
✅ Listen and adapt

---

## 🎯 Interview Day Tips

### Before Interview
1. Review the 5-phase framework
2. Review capacity estimation formulas
3. Do a quick warm-up problem
4. Test your setup 30 minutes early
5. Have water nearby
6. Take a few deep breaths

### During Interview
1. **Listen carefully** to the problem
2. **Ask clarifying questions** before designing
3. **Think out loud** throughout
4. **Draw diagrams** to visualize
5. **Explain trade-offs** for decisions
6. **Check in** with interviewer regularly
7. **Stay calm** if stuck - ask for hints

### After Interview
1. Don't overthink it
2. Note what went well
3. Note what to improve
4. Rest and move on

---

## 📚 Quick Reference by Topic

### Need to understand...

**Consistency?**
→ [01b-consistency-models.md](./01b-consistency-models.md)

**Scaling?**
→ [01c-scaling-patterns.md](./01c-scaling-patterns.md)

**Replication?**
→ [01d-replication-strategies.md](./01d-replication-strategies.md)

**Partitioning?**
→ [01e-partitioning-sharding.md](./01e-partitioning-sharding.md)

**Data Modeling?**
→ [03-data-modeling.md](./03-data-modeling.md)

**Reliability Patterns?**
→ [04-scalability-reliability.md](./04-scalability-reliability.md)

**How to calculate?**
→ [05-capacity-estimation.md](./05-capacity-estimation.md)

**Example problems?**
→ [06-common-problems.md](./06-common-problems.md)

**AWS services?**
→ [07-aws-reference.md](./07-aws-reference.md)

---

## 🚀 You're Ready When...

- [ ] You can explain CAP theorem to a friend
- [ ] You can design a URL shortener in 45 minutes
- [ ] You can calculate storage/bandwidth quickly
- [ ] You understand when to use SQL vs NoSQL
- [ ] You can identify and fix bottlenecks
- [ ] You can think out loud comfortably
- [ ] You've done at least 2 mock interviews

---

## 💪 Final Pep Talk

**Remember**:
1. There's no single "right" answer
2. The process matters more than the result
3. Thinking out loud is crucial
4. It's okay to ask for hints
5. Trade-offs are more important than perfect solutions

**You've prepared well. Trust your preparation. You've got this!** 🎉

---

## 📞 Need Help?

If you're stuck on a concept:
1. Re-read the relevant section slowly
2. Draw it out on paper
3. Explain it out loud to yourself
4. Look for real-world examples
5. Practice with a peer

**The best way to learn is by doing. Start practicing now!**
