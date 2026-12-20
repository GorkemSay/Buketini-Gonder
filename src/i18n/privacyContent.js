// Privacy policy / KVKK information notice. Plain strings only: rendered with textContent.
export const PRIVACY_CONTACT_EMAIL = 'saygorkem150@gmail.com';
export const PRIVACY_UPDATED = '2026-12-21';

const TR = {
  title: 'Gizlilik Politikası ve KVKK Aydınlatma Metni',
  updated: 'Son güncelleme: 21 Aralık 2026',
  intro: 'Buketini Gönder, ticari olmayan, ücretsiz bir hediye sitesidir. Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında hangi verileri neden işlediğimizi ve haklarını açıklar. Reklam, analiz veya takip aracı kullanmıyoruz ve verilerini kimseye satmıyoruz.',
  sections: [
    {
      heading: 'Veri sorumlusu',
      paragraphs: ['Veri sorumlusu, projeyi bireysel olarak yürüten Görkem Say\'dır. İletişim: {email}']
    },
    {
      heading: 'Hangi verileri işliyoruz?',
      items: [
        'Google ile giriş yaparsan: Google hesabındaki adın, e-posta adresin, profil fotoğrafı bağlantın ve Google hesap kimliğin. Giriş yapmak isteğe bağlıdır; siteyi giriş yapmadan da kullanabilirsin.',
        'Oluşturduğun hediyeler: zarf ve mektup metinleri, notlar, seçtiğin buketler, varsa PIN kilidinin ipucu ve hediyenin kaç kez açıldığı. PIN\'ler yalnızca geri çevrilemez (hash) biçimde saklanır.',
        'Güvenlik kayıtları: kötüye kullanımı önlemek için IP adresin, hız sınırı kayıtlarında en fazla bir saat tutulur. Kötüye kullanım bildirimlerinde IP adresi yalnızca karma (hash) olarak saklanır.',
        'Tarayıcında saklananlar: oturum çerezi (30 gün), giriş sırasında kullanılan geçici güvenlik çerezi (10 dakika) ile taslak hediyen, hediye sepetin ve dil tercihin (yalnızca kendi tarayıcında, localStorage).'
      ]
    },
    {
      heading: 'Verileri neden işliyoruz?',
      paragraphs: ['Hediyeni oluşturmak, paylaşılan bağlantıda göstermek, giriş yaptığında gönderdiğin hediyeleri yönetmeni sağlamak ve siteyi spam ile kötüye kullanıma karşı korumak için. Hukuki sebep: hizmetin sunulması (KVKK m.5/2-c) ve siteyi güvende tutmaya yönelik meşru menfaat (KVKK m.5/2-f).']
    },
    {
      heading: 'Kimlerle paylaşılıyor?',
      items: [
        'Cloudflare: site ve veritabanı Cloudflare altyapısında barındırılır; bot koruması için Cloudflare Turnstile kullanılır.',
        'Google: yalnızca Google ile giriş yapmayı seçersen, kimliğini doğrulamak için.',
        'Hediye bağlantısına sahip olan herkes: hediyenin içeriğini görebilir. Bağlantıyı yalnızca güvendiğin kişilerle paylaş veya PIN kilidi kullan.'
      ],
      paragraphs: ['Bu hizmet sağlayıcıların sunucuları yurt dışında olabilir; verilerin bu nedenle yurt dışına aktarılabilir. "Projeyi Destekle" bağlantısı seni ayrı bir site olan Kreosus\'a götürür ve oradaki ödemeler Kreosus\'un kendi gizlilik politikasına tabidir.']
    },
    {
      heading: 'Ne kadar süre saklıyoruz?',
      paragraphs: ['Hesap bilgilerin, hesabını silmemizi isteyene kadar saklanır. Hediyeler, sen silene kadar (giriş yaptıysan Hesabım sayfasından) veya silinmesini isteyene kadar saklanır. Güvenlik kayıtları en fazla bir saat tutulur.']
    },
    {
      heading: 'Hakların',
      paragraphs: ['KVKK\'nın 11. maddesi uyarınca verilerinin işlenip işlenmediğini öğrenme, bilgi isteme, düzeltilmesini veya silinmesini isteme ve itiraz etme hakların vardır. Hesabının veya bir hediyenin silinmesi dahil her talep için {email} adresine yazabilirsin; en geç 30 gün içinde yanıt veririz.']
    }
  ]
};

const EN = {
  title: 'Privacy Policy',
  updated: 'Last updated: 21 December 2026',
  intro: 'Buketini Gönder is a free, non-commercial gift site. This page explains what data we process, why, and your rights, including under Turkey\'s Personal Data Protection Law (KVKK). We use no ads, analytics or trackers, and we never sell your data.',
  sections: [
    {
      heading: 'Who is responsible',
      paragraphs: ['The data controller is Görkem Say, who runs the project as an individual. Contact: {email}']
    },
    {
      heading: 'What we process',
      items: [
        'If you sign in with Google: the name, email address, profile picture link and account ID from your Google account. Signing in is optional; you can use the site without it.',
        'The gifts you create: envelope and letter text, notes, chosen bouquets, the hint of an optional PIN lock and how often the gift was opened. PINs are stored only as one-way hashes.',
        'Security records: your IP address is kept in rate-limit records for at most one hour to prevent abuse. Abuse reports store only a hash of the reporter\'s IP.',
        'Stored in your browser: a session cookie (30 days), a short-lived security cookie used during sign-in (10 minutes), and your gift draft, bouquet tray and language choice (in your own browser\'s localStorage only).'
      ]
    },
    {
      heading: 'Why we process it',
      paragraphs: ['To create your gift, show it at the shared link, let you manage your sent gifts when signed in, and protect the site against spam and abuse. Legal basis: providing the service (KVKK art. 5/2-c) and our legitimate interest in keeping the site safe (art. 5/2-f).']
    },
    {
      heading: 'Who it is shared with',
      items: [
        'Cloudflare hosts the site and database and provides the Turnstile bot check.',
        'Google, only if you choose to sign in with Google, to verify your identity.',
        'Anyone with a gift link can see that gift. Share links only with people you trust, or use a PIN lock.'
      ],
      paragraphs: ['These providers may run servers outside Turkey, so your data may be transferred abroad. The "Support the Project" link takes you to Kreosus, a separate site; payments there follow Kreosus\'s own privacy policy.']
    },
    {
      heading: 'How long we keep it',
      paragraphs: ['Account details are kept until you ask us to delete your account. Gifts are kept until you delete them (on the My Account page when signed in) or ask us to. Security records are kept for at most one hour.']
    },
    {
      heading: 'Your rights',
      paragraphs: ['You can ask whether we process your data, request a copy, correction or deletion, and object to processing (KVKK art. 11). For any request, including deleting your account or a gift, email {email}; we reply within 30 days.']
    }
  ]
};

export function getPrivacyContent(locale) {
  return locale === 'en' ? EN : TR;
}
