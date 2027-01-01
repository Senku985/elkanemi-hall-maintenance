# Decisions

Short notes on why the project works the way it does. They feed the study guide at the end.

## The database enforces who can see what

Every table has Row Level Security. The website hides what you can't use, but anyone can call the Supabase API directly, so the real check is in Postgres. `tests/database/access-rules.test.ts` attacks the API as different people to prove it.

Permissions are also granted per column. Residents may only send a category, title, description, location and photo, so the API refuses a request that arrives already marked "fixed".

## The app never uses the Supabase secret key

The secret key skips every access rule. All pages act as the signed-in user instead, so a mistake in a page can't leak another resident's data.

## Role and approval can't come from the sign-up form

Sign-up data is written by the user, so a trigger creates the profile and copies only the name and room number. Everyone starts as a pending resident.

## Admin approval instead of email confirmation

Supabase's built-in email only reaches the project's own team. An admin checking a name against a room is also a better test of who lives in the hall.

The cost: nobody has proved they own the email address, so a typing mistake means a password reset email never arrives.

## Password reset emails go through Gmail

Supabase needs an outside mail server to write to residents. Gmail is free and needs no domain name, while most email services ask you to own one. The password for it is kept only in the Supabase dashboard.

The link in the email opens a page with a form, and is used up only when the form is sent. Some email services open every link to check it for viruses, which would otherwise spend the link before the person taps it. The page gives the same answer for every email address, so it can't be used to find out who has an account. Choosing a new password logs out every other device.

## History is written by a trigger

Any change of status adds a row to `request_events`, whoever makes it. The app can't forget to record a change, and nobody can rewrite the past.

## Photos are resized in the browser

Phone photos are often 5 MB or more. Shrinking them to 1600 pixels first saves residents' data and the free 1 GB of storage. Redrawing the photo also removes hidden details such as GPS location. The server then checks the size and the real file type, because the browser's word can't be trusted.

Photos are private. Pressing "View photo" asks the server for a link that stops working after ten minutes. Nothing is downloaded until then, which also saves data for anyone who only wants the status.

## Limits are checked by a trigger

A resident can have 3 unfinished requests at a time and send 5 in 24 hours. The page explains the limit, but the trigger enforces it, so calling the API directly doesn't get around it. The trigger locks the resident's profile first. Without that, several requests sent at the same moment would each count the others as not there yet. `tests/database/request-limits.test.ts` sends eight at once to prove it.

## Next.js "Cache Components" is off

It speeds up pages that are partly the same for everyone. Almost every page here is personal, so it would add complexity for little gain.

## TypeScript stays on version 6

The lint tools (`typescript-eslint`) don't support TypeScript 7 yet.

## Admins are made by hand

No page or API call can change someone's role, so there is no "make admin" button to attack. It is one line of SQL, and it is rarely needed.

## Admins change requests through one database function

`admin_update_request` saves the status, worker and note together, or saves nothing. It also means the `worker_id` column needs no update permission at all, so a resident can't touch it. The function runs with raised rights, so its first line checks that the caller is an admin.

## Workers are switched off, not deleted

Old requests keep the name of the person who did the job. Residents see that a worker was assigned, but not the name or phone number.

## Filters live in the web address

`/admin?status=open&room=B12` can be bookmarked or shared, and the back button works. "To do" is the default and lists the oldest first, so nobody waits forever.

## The site runs in London

The database is in London (`eu-west-2`), and most pages ask it several questions. `vercel.json` puts the site's code in the same city, so each question takes a few milliseconds instead of crossing the Atlantic from Vercel's default region.
