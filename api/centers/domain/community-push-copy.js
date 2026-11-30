const copy={
 en:['New message in Community','New achievement shared in Community','Someone congratulated you in Community'],
 es:['Nuevo mensaje en Comunidad','Nuevo logro compartido en Comunidad','Te han felicitado en Comunidad'],
 fr:['Nouveau message dans la communauté','Nouvelle réussite partagée dans la communauté','Vous avez reçu des félicitations dans la communauté'],
 de:['Neue Nachricht in der Community','Neuer Erfolg in der Community geteilt','Jemand hat dir in der Community gratuliert'],
 it:['Nuovo messaggio nella community','Nuovo traguardo condiviso nella community','Hai ricevuto complimenti nella community'],
 pt:['Nova mensagem na comunidade','Nova conquista partilhada na comunidade','Recebeste felicitações na comunidade'],
 'pt-BR':['Nova mensagem na comunidade','Nova conquista compartilhada na comunidade','Você recebeu felicitações na comunidade'],
 pl:['Nowa wiadomość w społeczności','Nowe osiągnięcie udostępnione w społeczności','Ktoś pogratulował Ci w społeczności'],
 ru:['Новое сообщение в сообществе','Новое достижение в сообществе','Вас поздравили в сообществе'],
 tr:['Toplulukta yeni mesaj','Toplulukta yeni başarı paylaşıldı','Toplulukta biri seni tebrik etti'],
 ar:['رسالة جديدة في المجتمع','إنجاز جديد تمت مشاركته في المجتمع','تلقيت تهنئة في المجتمع'],
 hi:['समुदाय में नया संदेश','समुदाय में नई उपलब्धि साझा की गई','समुदाय में किसी ने आपको बधाई दी'],
 bn:['কমিউনিটিতে নতুন বার্তা','কমিউনিটিতে নতুন অর্জন শেয়ার করা হয়েছে','কমিউনিটিতে কেউ আপনাকে অভিনন্দন জানিয়েছে'],
 uk:['Нове повідомлення у спільноті','Нове досягнення у спільноті','Вас привітали у спільноті'],
 th:['ข้อความใหม่ในชุมชน','มีการแชร์ความสำเร็จใหม่ในชุมชน','มีคนแสดงความยินดีกับคุณในชุมชน'],
 ko:['커뮤니티에 새 메시지가 있습니다','커뮤니티에 새로운 성취가 공유되었습니다','커뮤니티에서 축하 메시지를 받았습니다'],
 zh:['社区有新消息','社区分享了新成就','有人在社区向你表示祝贺'],
 'zh-TW':['社群有新訊息','社群分享了新成就','有人在社群向你表示祝賀'],
 hu:['Új üzenet a közösségben','Új eredményt osztottak meg a közösségben','Valaki gratulált neked a közösségben']
};
export const communityPushCopy=(lang,kind)=>(copy[lang]||copy[lang==='de-CH'?'de':'es'])[kind==='thread'?0:kind==='congratulation'?2:1];
