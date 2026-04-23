# FitAI Security Specification

## 1. Data Invariants
- A `FoodEntry` must belong to a registered `User`.
- `Post` content cannot exceed 500 characters.
- `dailyCalorieGoal` must be between 500 and 5000.
- `weight` must be a positive number.
- `userId` in `Post` and `Comment` must strictly match `request.auth.uid`.

## 2. The Dirty Dozen Payloads (Rejection Targets)
1. **Identity Spoofing**: Create a post with `userId: "attacker_id"` while logged in as `victim_id`.
2. **Shadow Field Injection**: Update a user profile with `isAdmin: true` or `role: "owner"`.
3. **Identity Impersonation**: Read another user's `weightHistory` or `foodEntries`.
4. **Denial of Wallet (ID Junk)**: Attempt to create a document with a 2MB string as ID.
5. **Denial of Wallet (Huge Array)**: Attempt to inject a 10,000 element array into a post.
6. **State Hijacking**: Update `calories` of a meal logged 3 days ago if the app logic assumes logs are final.
7. **PII Leak**: Read a user's private email from their profile collection as another user.
8. **Orphaned Writes**: Create a `FoodEntry` for a `userId` that doesn't exist in the `/users` collection.
9. **Timestamp Spoofing**: Sending a post with `createdAt: "2000-01-01"` to appear first.
10. **Unverified Write**: Writing to the database without a verified email (if strict verification is enabled).
11. **Negative Calories**: Logging a meal with `-500` calories.
12. **Blanket Read Attack**: Querying the `/users` collection without any filters to scrape all user names.

## 3. Test Plan
- Verify `FoodEntry` creation fails if `calories < 0`.
- Verify `weight` update fails if `weight < 1`.
- Verify `Post` deletion fails if `request.auth.uid != resource.data.userId`.
- Verify profile update fails if `email` is changed after creation.
