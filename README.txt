DAY BY DAY — Local planner

Open this extracted folder in VS Code, then open index.html using Live Server. No npm install, server-side database, or build step is required. Use HTTPS or localhost for password verification.

Set up your username and password once per website and browser profile. The password is checked using a salted PBKDF2 verifier. The app does not provide account changes or password recovery. No credentials or planner data are synced across devices. Clearing site data removes the account and may erase existing planner data. This is a convenience lock, not secure authentication: local planner data is not encrypted and can be accessed or changed through browser tools. Avoid storing sensitive data. Existing planner data in the same website/browser is retained.

To deploy to your existing GitHub Pages repository, copy the extracted folder contents (including login.html, login.js and account.js) into its existing root and push the changes. Keep your .git directory and any domain configuration.
