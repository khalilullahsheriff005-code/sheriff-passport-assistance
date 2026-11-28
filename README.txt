SHERIFF PASSPORT ASSISTANCE — ADVANCED WEBSITE

FILES
- index.html: complete website, service details popup, customer portal and admin portal markup
- styles.css: responsive premium navy / warm-gold design
- app.js: service filtering, popups, Supabase authentication, customer requests and admin status updates
- supabase-config.js: your Supabase project URL and browser-safe Publishable key
- supabase-setup.sql: database schema and Row Level Security policies

IMPORTANT BEFORE OPENING
1. Open supabase-config.js in Notepad.
2. Confirm the URL is:
   https://vkjxqvgjrattgyjvarua.supabase.co
3. Replace PASTE_YOUR_SUPABASE_PUBLISHABLE_KEY_HERE with your sb_publishable_ key.
   Do NOT use an sb_secret_ key in browser code.
4. Save the file.

DATABASE
The earlier setup used spa_admins and spa_requests. This SQL file is provided for reference / a fresh setup.
Because your current project already ran the matching setup and added your admin user, do not run this SQL again unless you intentionally need to repair/recreate the portal schema. It drops and recreates only policies and the updated_at trigger on these spa_ tables.

ADMIN
Your admin account is registered in spa_admins. Admin access is based on that database row, not on a public sign-up option. Do not expose admin credentials.

TEST
1. Open index.html in Chrome.
2. Click any service card. A details popup should open.
3. Click Apply now. If signed out, sign in first; after login the request form opens.
4. Submit a test request. It should appear under My requests.
5. In the admin account, open Admin overview and change the status.

SECURITY / SCOPE
- This starter uses Supabase Auth and RLS for customer-owned requests and admin status updates.
- It does not yet include document uploads, payments, Razorpay, WhatsApp/SMS/email notifications, profile editing, fee management or revenue analytics.
- Do not collect passport numbers, Aadhaar numbers, OTPs or passwords in the enquiry description.
- Use a private storage bucket and explicit access policies before adding document uploads.
- Government fees must be paid through the official Passport Seva portal.
- Sheriff Passport Assistance is independent and is not affiliated with or authorised by the Government of India / Passport Seva.
- Official appointments, approvals, verification and processing decisions remain with government authorities.

RUNNING
For a simple first test, double-click index.html. For a more reliable browser setup, use a local static web server.
