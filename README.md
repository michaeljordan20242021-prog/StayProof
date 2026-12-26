# StayProof · Two hosts, one deposit

[Open the live reservation desk](https://stayproof-xabia-18d.maroonmount128.chatgpt.site/) · [MIT license](LICENSE)

A guest sends the same receipt to two co-hosts. Both see a valid payment. Who has already credited it?

StayProof demonstrates that distinction with an actual Stellar Testnet deposit and a shared reservation desk. The ledger confirms the transfer. A database constraint makes one credit per payment and one payment per booking possible within a desk, even when two people click simultaneously.

## Why this matters at check-in

In Jávea, the person answering guest messages and the person at the door can be different people. A screenshot forwarded to both is easy to count twice. Even checking the recipient and amount leaves two plausible bookings here. Stellar supplies the operation identity and booking memo. The shared desk resolves which host recorded the deposit.

**Try the [saved replay](https://stayproof-xabia-18d.maroonmount128.chatgpt.site/replay)** if Horizon is unavailable. It uses selected public fields captured from the operation and transaction linked below. The replay label stays visible in the page header. Replay and live records are isolated even with the same desk ID. No replay counts as fresh network evidence.

## Judge walkthrough · 45 seconds

1. Open the desk and select **Verify on Stellar**. The server fetches the operation and its parent transaction directly from Horizon. The comparison below shows why JAV-203 fails on amount and JAV-205 fails on memo. Only JAV-204 matches.
2. Select **Try booking 205**. The same payment fails because its transaction memo belongs to 204.
3. Select **Run both claims**. Two independent HTTP requests race. One returns 201 and the duplicate returns 409. Either host can win.
4. Repeat on the same desk. The original assignment stays intact. Use **New desk** for an isolated test.
5. For independent clients, open the same **Copy desk link** on two devices. Under **Test on two devices**, claim as Ana on one and Leo on the other. Refresh the record. Anyone with the link and site access can use that sandbox.

## How to run

Use Node 24 or later. No environment variables are required. No package installation, seed phrase, wallet, API key or balance is needed.

    node desk/local.mjs

Open http://127.0.0.1:8080 in a browser. The local server uses an in-memory SQLite database that resets on restart. Hosted sessions use Cloudflare D1. Live checks require network access to horizon-testnet.stellar.org. If history expires or the network fails, live claims fail closed. Use /replay to exercise the same code locally without network access. Use /classic for a separate browser-only checker with an offline example. The classic tool never writes to the shared desk. Its offline example uses unrelated public data for practice only. The project evidence below is from our own Testnet payment.

## Project payment

StayProof created this 12.5000000 XLM payment on **Stellar Testnet** between ephemeral accounts with funds from Friendbot. No real funds were used. Replaying the demo makes read requests and sandbox assignments only.

- [Payment operation 27501809467658241](https://horizon-testnet.stellar.org/operations/27501809467658241)
- [Transaction 53b5552899c36506b73dac3842aee8b059a79935934092d5d02d3104bedc3d42](https://horizon-testnet.stellar.org/transactions/53b5552899c36506b73dac3842aee8b059a79935934092d5d02d3104bedc3d42)
- Ledger 6403264 · 2026-12-23 15:32:58 UTC · text memo SP-JAV-204

The server pins the expected booking, XLM amount, recipient, sender, hash and operation ID. It checks a single-operation successful payment with the exact text memo. The ID stays a string. The amount must match the canonical seven-place Horizon value. Memo validation and duplicate handling are separate checks. SQL enforces both uniqueness constraints on insert. No smart contract or custody is involved.

## Reproduce the tests

    node desk/test.mjs
    node test.mjs

The desk suite uses real SQLite and mocked Horizon records. It submits 100 concurrent requests and asserts one accepted credit and 99 conflicts. It checks a one-stroop difference, invalid sender or asset, incorrect memo, failed network, separate desks and more. The second suite covers the classic checker. Live preview testing separately confirmed the correct memo, rejected booking 205, one accepted claim and rejection of both retries.

## Scope

This is an AI-assisted hackathon prototype for a fictional rental in Jávea. Each desk compares one pinned payment against three fictional reservations. Only JAV-204 can be credited. This is not a live booking feed. Identical payments can be tested independently across desks. Links are bearer access to a sandbox, host names are simulated and the receipt cannot identify a guest. Never use it to release keys or process real bookings. Production would require authenticated staff, trusted reservation records, stable tenant scope and retention policies.
