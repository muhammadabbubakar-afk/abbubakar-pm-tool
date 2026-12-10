PM TOOL — FREE MEETING PUSH NOTIFICATIONS

Files:
- index.html: updated PM Tool with meeting date/time and notification permission/token registration.
- firebase-messaging-sw.js: service worker for background browser notifications.
- .github/workflows/meeting-reminders.yml: scheduled GitHub Actions workflow (every 5 minutes).
- scripts/send-meeting-reminders.js: scans Firestore meetings and sends FCM push notifications.
- firestore.rules: current shared-workspace rules plus secure per-user notification token access.

IMPORTANT
1. This is a GitHub Pages static app. The GitHub Actions workflow must be committed to the repository's default branch.
2. Add GitHub repository Actions secrets:
   FIREBASE_SERVICE_ACCOUNT = complete JSON content of Firebase service-account key
   VAPID_PUBLIC_KEY = public VAPID key (not a private key; only used by the web app build if needed)
3. The public VAPID key is embedded in index.html because browser code cannot read GitHub Actions secrets. This is expected: VAPID public keys are public. Replace the constant if your key changes.
4. Publish firestore.rules in Firebase Console > Firestore Database > Rules.
5. Deploy index.html and firebase-messaging-sw.js to the GitHub Pages root.
6. HTTPS is required. Users must open the site, sign in, and click “Enable meeting notifications” once on every device/browser.
7. Existing meetings without a time have no reminder. Edit them and set a meeting time.
8. GitHub scheduled workflows are best-effort and may run late. A meeting reminder can be delayed; this is not guaranteed exact-to-the-minute delivery.
9. Do not commit the service-account JSON file. It must exist only as a GitHub Actions secret.
