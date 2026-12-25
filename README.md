# Sheka Green Land Hotel

Use Node 24. Run npm ci and npm run dev. Open the local URL printed by Vite. Without Supabase configuration the preview uses sample rooms and simulated references only. Do not enter real guest details in preview.

## Live setup

1. Use a dedicated Supabase project. Run supabase/migrations/001_booking.sql once in the SQL editor. The schema starts empty. Each room represents one physical unit. Pending and confirmed reservations block dates until rejected or cancelled.
2. Create an administrator in Supabase Authentication. In the SQL editor replace the placeholder with that user's UUID and run

    update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb where id = 'USER_UUID';

3. Copy .env.example to .env.local. Set the project URL, publishable key and verified contact text. Never use secret or service role keys. Restart Vite. Sign in at /admin/login and add rooms with public photo URLs (for example from Supabase Storage).
4. Replace the three illustrative Unsplash room photos with approved photos and verify permission to publish the hotel video. Verify facility information and contact details.
5. Run npm test for local PostgreSQL checks and npm run build for dist. Configure SPA fallback to index.html. Test Auth, availability, submission and approvals on staging before going live. Add abuse protection before opening anonymous requests to the public. Pending holds require manual review.

Navigation uses homepage sections and a room dialog. Full content editing, guest history, check-in operations and contact inquiries are outside this first pass.

