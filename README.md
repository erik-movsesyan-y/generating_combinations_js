# Test Task: Generate Combinations and Store in MySQL

### Objective
Create an API using Node.js and MySQL to generate combinations from a list
of items and store them in the database. The API should respect a rule where
items starting with the same letter cannot be combined.

### Problem Description
You are given a list of items of different types. Each item type is identified by a
prefix letter, and items with the same prefix (starting letter) cannot be selected
together in a combination. Your task is to build an API that receives a list of
numbers representing item types and a required combination length, generates
all valid combinations, stores them in a MySQL database, and returns the results
in the response.

### Example Input
You are given an input array like [1, 2, 1], which corresponds to items A1,
B1, B2, C1. The condition is that no two items with the same starting letter
(prefix) can be part of the same combination.
For a combination length of 2, the valid combinations would be:
["A1", "B1"], ["A1", "B2"], ["A1", "C1"],
["B1", "C1"], ["B2", "C1"]

### API Task
Create a POST request that receives an input array (like [1, 2, 1]) and a
combination length (e.g., 2). The API should generate valid combinations and
store them in a MySQL database. Each combination should be associated with
a unique ID.

### Requirements
### Request:
• POST /generate
• Body:
{
"items": [1, 2, 1],
"length": 2
}


### Database Schema
• MySQL (without ORMs)
• Insertions should be done using MySQL transactions.
• The following tables should be created:
– items: Stores the items (e.g., A1, B1, etc.).
– combinations: Stores the generated combinations with their unique
IDs.
– responses: Stores the responses sent to the client.

### Response
The API should return the stored combinations with their unique IDs in the
following format:
{
"id": 1,
"combination": [
["A1","B1"], ["A1", "B2"], ["A1", "C1"],
["B1", "C1"], ["B2", "C1"]
]
}

### Rules
• Items with the same starting letter (e.g., A1 and A2) cannot be combined
together.
• Insertions into the database must be done using MySQL transactions to
ensure consistency.

### Evaluation Criteria
1. Correctness: The API should return the correct combinations and store
them in the database.
2. Database Design: Ensure that the items, combinations, and responses
are stored in separate tables.
3. Use of Transactions: Ensure that insertions are wrapped in MySQL
transactions.
4. Code Quality: Code should be clean, modular, and well-documented.
5. Efficiency: Handle database operations and combination generation efficiently.
Additional Information
• You can use mysql2 for MySQL connections.
• Do not use any ORM stick to raw SQL queries.
2

## Solution - Run (Docker)
```bash
docker compose up --build
curl http://localhost:3000/health
curl -X POST http://localhost:3000/generate -H "Content-Type: application/json" -d '{"items":[1,2,1],"length":2}'
```

### what I built

Take the input [1,2,1] and length = 2.

This means:

A has A1

B has B1, B2

C has C1

We must choose 2 distinct groups and pick one item from each (no same starting letter in a combo).

All 2-group choices are: (A,B), (A,C), (B,C).
For each choice, take one item per group

(A,B) → ["A1","B1"], ["A1","B2"]

(A,C) → ["A1","C1"]

(B,C) → ["B1","C1"], ["B2","C1"]

#### Final result 5 combinations
["A1","B1"], ["A1","B2"], ["A1","C1"], ["B1","C1"], ["B2","C1"]


## Database design

### items table

id (PK), 

code (UNIQUE, e.g. "B2"),

prefix ("B"),

type_index (A=0,B=1,…),

seq_num (1..N),

created_at

By this way I deduplicate and persist each possible item label once.

### responses table

id (PK),

request_body (JSON),

created_at

Purpose: audit trail of exactly what client requested (e.g., {items:[1,2,1],length:2}).

### combinations table

id (PK),

response_id (FK → responses.id),

items_json (JSON array of strings),

hash (UNIQUE sha256),

created_at

By this way I store the generated combos for a specific response.

I used FK (foreign key) rule - ON DELETE CASCADE — deleting a response auto-deletes its combos.

I used hash = sha256(response_id + "|" + JSON.stringify(items_json)) to enforce idempotency:

If the same response generates the same combo again, the UNIQUE(hash) prevents duplicates.

Different response_ids can store identical item lists independently.

## API part 

Starts a transaction.

Upserts the items A1, B1, B2, C1 into items.

Inserts the request { "items":[1,2,1], "length":2 } into responses and gets response_id.

Insert all generated combos in one query into combinations as items_json, and include a hash = sha256(response_id + "|" + JSON.stringify(items_json)) so duplicates are rejected by UNIQUE(hash).

Commits and returns:


## Validation and safety

I used Zod for request validation. On my side, I wanted to check three things: correct types, sensible limits, and early failure if the input would explode the result size.

### Shape and types
items must be an array of non-negative integers and length a positive integer. I coerce numeric strings (e.g. "2") to numbers, but still reject NaN, floats, or negative values with clear messages.

### Logical constraints:
length can’t exceed the count of non-empty groups (e.g., if [1,0,3], the max length is 2).

### Reasonable caps
I cap the number of groups to 26 (A–Z), items per group (e.g., 100), and the requested length (e.g., 10) to keep the problem bounded.

### Size check before generating
before generating, I estimate the total combination count by summing the products of the chosen group sizes. If it’s above a threshold (e.g., 100,000), I return a 400 with a clear message instead of trying to generate a massive payload.

### Consistent JSON errors
there is a small middleware that can catch invalid JSON and return a predictable 400 response.