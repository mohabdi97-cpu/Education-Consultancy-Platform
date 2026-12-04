# Bridgeway staging

Staging adds a server-backed case workspace to Bridgeway's React, TypeScript and Astryx codebase. It uses fictional identities and two seeded cases for the EN Education walkthrough. Anyone with access to the staging site can select a demo account. Use fictional notes and references in this workspace.

## Run and test

Use Node.js 24 and pnpm 10.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm dev
pnpm build
```

The local server uses SQLite in `.bridgeway/staging.sqlite`. Set `BRIDGEWAY_STAGING_DB` to isolate test runs. Vercel uses a connected **private** Blob store, with either `BLOB_STORE_ID` and built-in OIDC or `BLOB_READ_WRITE_TOKEN`. The function only supports local SQLite outside Vercel. Writes use a revision check in SQLite and an ETag check in Blob to avoid losing simultaneous updates.

Deploy this branch in a separate Vercel project and connect the staging project's private store. The configured `pnpm run vercel-build` command builds the Vite frontend and packages the self-contained `/api/staging` function in `.vercel/output`. The default URL is the main showcase. Add `?demo=qa` to use a separate seeded workspace for rehearsal and testing.

## Walkthrough

1. **Handoff.** Open the university case as Sarah Mitchell. Hand an action to Omar Rahman with a date and note. Switch to Omar, open the handoff, and mark it complete. Switch back to Sarah to see the actor, completion time and history.
2. **University.** Switch to Layla Hassan and attach the sample transcript. As Sarah, review documents, record an external submission reference, and record the offer. As Layla, accept the offer. As Sarah, record the deposit, the CAS or invitation, and the separate visa outcome. As Layla, confirm arrival. As Finance, record a commission invoice and a partial receipt. The case stays completed while the commission remains outstanding.
3. **English and homestay.** As Mariam Saleh, complete onboarding and attach the sample passport. As qualified officer Reem Malik, take ownership, review documents, record submission and offer, and record safeguarding. As Mariam, accept the offer and request a homestay. As Willow Homestay, quote, then switch back to Mariam to accept the quote and decline pickup. As Reem, record the visa exemption. As Willow, confirm the booking and check-in details. As Mariam, confirm arrival. As Finance, record a supplier invoice. As Reem, request a booking change, then as Willow reconfirm it. Finance can now see the adjusted supplier balance.
4. **Override.** As Nadia Khan, set a case to Completed with a reason. The calculated status, remaining actions and evidence stay visible and the audit records who changed it. Clear the override to restore the calculated display.

The demo uses named accounts and server-enforced case permissions, along with sample document records and simulated finance references. Institution submission, identity checks, messaging and cash movement are represented by staff actions. The app does not send external messages or process payments. The staging rules treat arrival as part of automatic completion and require the qualified officer for safeguarding. Confirm these workflow rules and provision production identity, storage and communications with the owner before live data is collected.

[Original prototype reference inspection](REFERENCE-INSPECTION.md)
