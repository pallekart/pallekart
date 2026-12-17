/* Firebase Cloud Messaging service worker.
 * The Firebase config comes in the registration URL, so no key is written
 * into this file. See src/lib/push.ts and NOTIFICATIONS.md.
 */
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js')

const p = new URL(self.location.href).searchParams
const config = {
  apiKey: p.get('apiKey'),
  authDomain: p.get('authDomain'),
  projectId: p.get('projectId'),
  storageBucket: p.get('storageBucket'),
  messagingSenderId: p.get('messagingSenderId'),
  appId: p.get('appId'),
}

if (config.apiKey && config.projectId && config.messagingSenderId && config.appId) {
  firebase.initializeApp(config)
  const messaging = firebase.messaging()

  messaging.onBackgroundMessage((payload) => {
    const n = payload.notification || {}
    const link = (payload.data && payload.data.link) || '/'
    const isNewRequest = /^\/s\/request\//.test(link)
    self.registration.showNotification(n.title || 'Village Agri Connect', {
      body: n.body || '',
      icon: '/icon.svg',
      tag: link,
      requireInteraction: isNewRequest,
      vibrate: isNewRequest ? [200, 100, 200] : undefined,
      actions: isNewRequest
        ? [
            { action: 'accept', title: 'Accept' },
            { action: 'reject', title: 'Reject' },
          ]
        : [],
      data: { link },
    })
  })

  self.addEventListener('notificationclick', (event) => {
    event.notification.close()
    let link = (event.notification.data && event.notification.data.link) || '/'
    if (event.action === 'accept' || event.action === 'reject') {
      link += (link.includes('?') ? '&' : '?') + 'quick=' + event.action
    }
    event.waitUntil(clients.openWindow(link))
  })
}
