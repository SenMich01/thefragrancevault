# The Fragrance Vault: Vercel setup

1. Put this folder on GitHub (or run `vercel --prod` inside it with the Vercel CLI) and import it as a Vercel project.
2. In the Vercel project: Storage -> Create -> Blob -> choose PUBLIC -> connect it to this project.
3. Project Settings -> Environment Variables -> add ADMIN_PASSWORD (a long password only you know), for all environments.
4. Redeploy the project (Deployments -> ... -> Redeploy).
5. Open https://YOUR-SITE.vercel.app/#admin, tap Admin, type the password, edit, tap "Save to live shop".

Until the first save, the shop shows the products stored inside index.html. That copy is also the backup if storage is unreachable.
