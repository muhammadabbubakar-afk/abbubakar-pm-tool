const admin = require('firebase-admin');

const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!raw) throw new Error('Missing FIREBASE_SERVICE_ACCOUNT secret.');
const serviceAccount = JSON.parse(raw);
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

const now = Date.now();
// GitHub scheduled runs are best-effort. Keep a generous catch-up window so a delayed
// runner can still deliver the reminder instead of silently missing it.
const catchUpWindowMs = 20 * 60 * 1000;
const appUrl = 'https://muhammadabbubakar-afk.github.io/abbubakar-pm-tool/';

async function main() {
  const workspaces = await db.collection('workspaces').get();
  let checked = 0, sent = 0;

  for (const workspace of workspaces.docs) {
    const root = workspace.ref;
    const [meetingsSnap, tokensSnap, membersSnap] = await Promise.all([
      root.collection('meetings').get(),
      root.collection('notificationTokens').get(),
      root.collection('members').get()
    ]);
    const activeMemberUids = new Set(membersSnap.docs.map(d => d.data().uid).filter(Boolean));
    const tokens = tokensSnap.docs.map(d => ({ ref: d.ref, ...d.data() }))
      .filter(x => activeMemberUids.has(x.uid) && typeof x.token === 'string' && x.token.length > 20);
    if (!tokens.length) continue;

    for (const meetingDoc of meetingsSnap.docs) {
      const meeting = meetingDoc.data();
      const reminderAt = Number(meeting.reminderAt || 0);
      if (!reminderAt || meeting.reminderSentAt || now < reminderAt || now - reminderAt > catchUpWindowMs) continue;
      checked++;

      const projectDoc = await root.collection('projects').doc(String(meeting.projectId || '')).get();
      const projectName = projectDoc.exists ? (projectDoc.data().name || 'Project') : 'Project';
      const meetingTime = meeting.time || '';
      const title = `Meeting starting: ${meeting.type || 'Meeting'}`;
      const body = `${projectName}${meetingTime ? ' · ' + meetingTime : ''}`;
      let anySuccess = false;

      for (let i = 0; i < tokens.length; i += 500) {
        const batch = tokens.slice(i, i + 500);
        const response = await admin.messaging().sendEachForMulticast({
          tokens: batch.map(x => x.token),
          data: {
            title: String(title),
            body: String(body),
            meetingId: String(meetingDoc.id),
            url: appUrl
          },
          webpush: { headers: { Urgency: 'high' } }
        });
        if (response.successCount > 0) anySuccess = true;
        const invalid = [];
        response.responses.forEach((result, index) => {
          if (!result.success && [
            'messaging/registration-token-not-registered',
            'messaging/invalid-registration-token'
          ].includes(result.error && result.error.code)) invalid.push(batch[index].ref);
        });
        await Promise.all(invalid.map(ref => ref.delete().catch(() => {})));
      }

      if (anySuccess) {
        await meetingDoc.ref.update({
          reminderSentAt: admin.firestore.FieldValue.serverTimestamp(),
          reminderSentBy: 'github-actions'
        });
        sent++;
        console.log(`Sent reminder for workspace ${workspace.id}, meeting ${meetingDoc.id}`);
      } else {
        console.log(`No successful push delivery for meeting ${meetingDoc.id}; will retry on a later run.`);
      }
    }
  }
  console.log(`Reminder scan complete. Due meetings checked: ${checked}; reminders sent: ${sent}.`);
}

main().then(() => process.exit(0)).catch(error => {
  console.error(error);
  process.exit(1);
});
