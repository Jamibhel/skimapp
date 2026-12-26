export default function manifest() {
  return {
    id: '/',
    name: 'Skim',
    short_name: 'Skim',
    description: 'Photograph or upload a contract and see what to watch for, in plain words.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#12141c',
    theme_color: '#12141c',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    // Android only: puts Skim in the share menu of other apps, such as WhatsApp.
    share_target: {
      action: '/share',
      method: 'POST',
      enctype: 'multipart/form-data',
      params: { files: [{ name: 'files', accept: ['application/pdf', '.pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', '.docx', 'text/plain', '.txt', 'image/*'] }] },
    },
  }
}
