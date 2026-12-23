# StayProof | One payment, one booking

A rental host can receive the same receipt twice. StayProof checks direct native XLM payment operations and flags a repeated assignment on the same device. Designed for a single reservation desk and fictional reservations. Built with AI assistance for Stellar Hacks Full Orbit.

## Run in one minute

Serve this directory with Python 3 by running `python -m http.server 8080 --bind 127.0.0.1`. Open http://127.0.0.1:8080 in a current browser. Alternatively serve index.html on any static HTTPS host. No package installation, wallet or secret is required. The offline example also works by opening index.html directly.

1. Select **Check example**, **Assign to booking**, then **Try the same receipt on another booking**. The second booking should display **Receipt already used**.
2. Reset the demo. Change 0.0000010 to 0.0000011 and check again. A one-stroop difference blocks assignment.
3. **Find live example** reads the latest 100 Testnet payment records and selects an eligible public payment, if available. It copies the comparison values from that record to demonstrate the lookup. Inspect the Horizon record. Change the expected amount and select **Check Testnet** to see the mismatch.
4. For an independent check, enter a fictional booking reference, known amount and recipient plus the operation ID. Optionally require an exact text memo from the parent transaction. Select **Check Testnet**. Use no private guest information.

## Stellar integration

Read-only Horizon Testnet endpoints under https://horizon-testnet.stellar.org/ include payments, operations/{id} and transactions/{hash}. Only successful direct native payments to plain G addresses pass. Self payments and muxed recipients are excluded. IDs stay strings. Decimal amounts become integer stroops using BigInt. Edits invalidate pending results. Live assignment uses Web Locks and localStorage scoped to the same browser profile and origin. The demo uses a separate temporary map.

[Saved example operation](https://horizon-testnet.stellar.org/operations/27146014376869889) from a third party on Testnet, unrelated to the team or any booking. Transaction hash 9f5542dbab9b74f077a6bc1da1a4c90a4c1ea95ef548304c3ec273982d311d1f. Historical records may expire. This is sample data, not a transaction created by the project.

## Tests and limits

Run `node test.mjs` with Node 22 or later. It runs the embedded script against simulated browser APIs and Horizon responses. Browser and live network verification are separate checks. No mainnet, custody or contract deployment. A matching receipt does not prove payer identity or booking intent. A memo applies to the transaction and can cover multiple operations. Cleared storage, different devices and Testnet resets limit replay detection. Never release keys based on this prototype. A production service would need trusted booking data, authentication and shared atomic assignment records.
