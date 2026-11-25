# Bridgeway education consultancy

Bridgeway is a presentation prototype for managing international student applications. It uses React, TypeScript, Vite and Meta's Astryx design system. The interface switches between English and Arabic with right-to-left layout.

## Run locally

Use Node.js 24 and pnpm 10.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm build
```

## Presentation walkthrough

1. Open **Applications** in the staff workspace and select **Layla Hassan**. A transcript request is open.
2. Switch to **Student**, open the document request, and select **Use sample file**. The request changes to received, and the staff view shows the same document metadata.
3. Switch back to **Staff**, record the external university submission, then record a successful decision.
4. Record the initial deposit and the CAS or school visa invitation. The placement becomes confirmed when both checks are recorded.
5. Open **Students** to onboard a fictional applicant, **Course catalogue** to maintain programmes, and **Notifications** to see admissions events and deadline reminders. The language switch is in the header.

## Demo boundary

Use fictional input and sample files. Role switching is for the presentation, and data is stored in the current browser. File actions store metadata only. The app records external submissions and payment status as workflow events. The demo computes seven-day in-app reminders while open. It simulates the email preference without sending email.

Production use requires authentication, server-side case permissions, persistent storage for records and files, audit and retention controls, scheduled delivery, and decisions on Dropbox migration and officer sign-off. The prototype needs no keys, database or external service accounts.

[Reference inspection](REFERENCE-INSPECTION.md)
