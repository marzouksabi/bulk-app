// Génère la paire de clés VAPID (à faire une seule fois).
//  - clé publique  → config/push.json (publique, lue par le site)
//  - clé privée    → .secrets/vapid-private-key.txt (jamais commitée) à coller dans le
//                    secret GitHub VAPID_PRIVATE_KEY
// Si tu régénères les clés, il faut réactiver les notifications dans l'appli.
import { mkdirSync, writeFileSync } from 'node:fs';
import * as webpush from 'web-push';

const root = new URL('..', import.meta.url);
const { publicKey, privateKey } = webpush.generateVAPIDKeys();

writeFileSync(new URL('config/push.json', root), `${JSON.stringify({ vapidPublicKey: publicKey }, null, 2)}\n`);
mkdirSync(new URL('.secrets/', root), { recursive: true });
writeFileSync(new URL('.secrets/vapid-private-key.txt', root), privateKey);

console.log('Clé publique écrite dans config/push.json');
console.log('Clé privée écrite dans .secrets/vapid-private-key.txt (à mettre dans le secret VAPID_PRIVATE_KEY)');
