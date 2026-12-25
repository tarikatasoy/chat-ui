# chat-ui

Gerçek zamanlı sohbet uygulamasının arayüzü: kayıt/giriş, arkadaşlık istekleri, birebir mesajlaşma, çevrimiçi ve "yazıyor" bilgisi, açık/koyu tema. Backend'i: [chat-backend](https://github.com/tarikatasoy/chat-backend).

**Teknolojiler:** React 19, TypeScript, Vite, Redux Toolkit, Socket.IO, Tailwind CSS 4, shadcn/ui

## Kurulum

Node.js 22.12 veya üstü gerekir.

```bash
cp .env.example .env     # yerel backend adresi (http://localhost:4000)
npm install
npm run dev              # http://localhost:5173
```

`.env` oluşturmazsanız arayüz yayındaki sunucuya (`https://chat.tarikatasoy.com`) bağlanır.

| Komut | Ne yapar |
| --- | --- |
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` | Tip kontrolü ve üretim derlemesi (`dist/`) |
| `npm run lint` | ESLint |
| `npm test` | Testler |

## Docker

```bash
docker build --build-arg VITE_API_URL=https://chat.example.com -t chat-ui .
docker run -p 8080:80 chat-ui
```

`VITE_API_URL` derleme sırasında koda gömülür; değiştirince yeniden derlemek gerekir.

## Klasörler

```
src/
  components/      ortak parçalar (ui/ shadcn bileşenleri)
  context/         socket bağlantısı, sunucu olaylarını store'a aktarır
  features/
    auth/          giriş, kayıt, oturum
    chat/          sohbet listesi, mesajlar
    friends/       arkadaşlar, istekler, kullanıcı arama
  lib/             API istemcisi, tema, tarih biçimleri
```
