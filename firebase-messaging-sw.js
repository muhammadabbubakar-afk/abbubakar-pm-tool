/* Firebase Cloud Messaging service worker for the PM Tool. */
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyC4wugohHF2N7OjpeBCqRG_kES4JG3McEM',
  authDomain: 'muhammad-abbubakar-pm-tool.firebaseapp.com',
  databaseURL: 'https://muhammad-abbubakar-pm-tool-default-rtdb.firebaseio.com',
  projectId: 'muhammad-abbubakar-pm-tool',
  storageBucket: 'muhammad-abbubakar-pm-tool.firebasestorage.app',
  messagingSenderId: '1023848951904',
  appId: '1:1023848951904:web:981ee915ae8cd8a4d41305'
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const data = payload.data || {};
  const title = data.title || 'Meeting reminder';
  const options = {
    body: data.body || 'Your meeting is starting.',
    data: { url: data.url || './' },
    tag: data.meetingId || 'pm-tool-meeting',
    renotify: true
  };
  self.registration.showNotification(title, options);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || './', self.location.origin).href;
  event.waitUntil((async () => {
    const clientsList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of clientsList) {
      if ('focus' in client) {
        await client.focus();
        if ('navigate' in client) await client.navigate(target);
        return;
      }
    }
    if (self.clients.openWindow) await self.clients.openWindow(target);
  })());
});
