import {useEffect,useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useFocusEffect} from 'expo-router';
import {useCallback} from 'react';
export type TKey='following'|'forYou'|'trending'|'comment'|'save'|'saved'|'share'|'follow'|'home'|'explore'|'profile'|'create'|'videos';
const D:Record<string,Record<TKey,string>>={
hu:{following:'Követed',forYou:'Neked',trending:'Trending',comment:'Komment',save:'Mentés',saved:'Mentve',share:'Megosztás',follow:'Követés',home:'Kezdőlap',explore:'Felfedezés',profile:'Profil',create:'Létrehozás',videos:'Videók'},
en:{following:'Following',forYou:'For You',trending:'Trending',comment:'Comment',save:'Save',saved:'Saved',share:'Share',follow:'Follow',home:'Home',explore:'Explore',profile:'Profile',create:'Create',videos:'Videos'},
de:{following:'Gefolgt',forYou:'Für dich',trending:'Trending',comment:'Kommentar',save:'Speichern',saved:'Gespeichert',share:'Teilen',follow:'Folgen',home:'Start',explore:'Entdecken',profile:'Profil',create:'Erstellen',videos:'Videos'},
fr:{following:'Suivis',forYou:'Pour toi',trending:'Tendances',comment:'Commenter',save:'Enregistrer',saved:'Enregistré',share:'Partager',follow:'Suivre',home:'Accueil',explore:'Découvrir',profile:'Profil',create:'Créer',videos:'Vidéos'},
es:{following:'Siguiendo',forYou:'Para ti',trending:'Tendencias',comment:'Comentar',save:'Guardar',saved:'Guardado',share:'Compartir',follow:'Seguir',home:'Inicio',explore:'Explorar',profile:'Perfil',create:'Crear',videos:'Videos'},
it:{following:'Seguiti',forYou:'Per te',trending:'Tendenze',comment:'Commenta',save:'Salva',saved:'Salvato',share:'Condividi',follow:'Segui',home:'Home',explore:'Esplora',profile:'Profilo',create:'Crea',videos:'Video'},
pt:{following:'A seguir',forYou:'Para ti',trending:'Tendências',comment:'Comentar',save:'Guardar',saved:'Guardado',share:'Partilhar',follow:'Seguir',home:'Início',explore:'Explorar',profile:'Perfil',create:'Criar',videos:'Vídeos'},
nl:{following:'Volgend',forYou:'Voor jou',trending:'Trending',comment:'Reageren',save:'Opslaan',saved:'Opgeslagen',share:'Delen',follow:'Volgen',home:'Home',explore:'Ontdekken',profile:'Profiel',create:'Maken',videos:'Video’s'},
pl:{following:'Obserwowani',forYou:'Dla Ciebie',trending:'Na czasie',comment:'Komentarz',save:'Zapisz',saved:'Zapisano',share:'Udostępnij',follow:'Obserwuj',home:'Główna',explore:'Odkrywaj',profile:'Profil',create:'Utwórz',videos:'Filmy'},
cs:{following:'Sleduji',forYou:'Pro tebe',trending:'Trendy',comment:'Komentář',save:'Uložit',saved:'Uloženo',share:'Sdílet',follow:'Sledovat',home:'Domů',explore:'Objevovat',profile:'Profil',create:'Vytvořit',videos:'Videa'},
sk:{following:'Sledujem',forYou:'Pre teba',trending:'Trendy',comment:'Komentár',save:'Uložiť',saved:'Uložené',share:'Zdieľať',follow:'Sledovať',home:'Domov',explore:'Objavovať',profile:'Profil',create:'Vytvoriť',videos:'Videá'},
ro:{following:'Urmăriți',forYou:'Pentru tine',trending:'În tendințe',comment:'Comentează',save:'Salvează',saved:'Salvat',share:'Distribuie',follow:'Urmărește',home:'Acasă',explore:'Explorează',profile:'Profil',create:'Creează',videos:'Videoclipuri'},
bg:{following:'Последвани',forYou:'За теб',trending:'Тренд',comment:'Коментар',save:'Запази',saved:'Запазено',share:'Сподели',follow:'Последвай',home:'Начало',explore:'Разгледай',profile:'Профил',create:'Създай',videos:'Видеа'},
hr:{following:'Praćeni',forYou:'Za tebe',trending:'U trendu',comment:'Komentiraj',save:'Spremi',saved:'Spremljeno',share:'Podijeli',follow:'Prati',home:'Početna',explore:'Istraži',profile:'Profil',create:'Stvori',videos:'Videozapisi'},
sr:{following:'Праћени',forYou:'За тебе',trending:'У тренду',comment:'Коментар',save:'Сачувај',saved:'Сачувано',share:'Подели',follow:'Прати',home:'Почетна',explore:'Истражи',profile:'Профил',create:'Направи',videos:'Видео'},
sl:{following:'Sledim',forYou:'Zate',trending:'V trendu',comment:'Komentiraj',save:'Shrani',saved:'Shranjeno',share:'Deli',follow:'Sledi',home:'Domov',explore:'Razišči',profile:'Profil',create:'Ustvari',videos:'Videoposnetki'},
uk:{following:'Підписки',forYou:'Для тебе',trending:'У тренді',comment:'Коментар',save:'Зберегти',saved:'Збережено',share:'Поділитися',follow:'Підписатися',home:'Головна',explore:'Огляд',profile:'Профіль',create:'Створити',videos:'Відео'},
ru:{following:'Подписки',forYou:'Для тебя',trending:'В тренде',comment:'Комментарий',save:'Сохранить',saved:'Сохранено',share:'Поделиться',follow:'Подписаться',home:'Главная',explore:'Обзор',profile:'Профиль',create:'Создать',videos:'Видео'},
el:{following:'Ακολουθείς',forYou:'Για εσένα',trending:'Τάσεις',comment:'Σχόλιο',save:'Αποθήκευση',saved:'Αποθηκεύτηκε',share:'Κοινή χρήση',follow:'Ακολούθησε',home:'Αρχική',explore:'Εξερεύνηση',profile:'Προφίλ',create:'Δημιουργία',videos:'Βίντεο'},
sv:{following:'Följer',forYou:'För dig',trending:'Trendar',comment:'Kommentera',save:'Spara',saved:'Sparad',share:'Dela',follow:'Följ',home:'Hem',explore:'Utforska',profile:'Profil',create:'Skapa',videos:'Videor'},
da:{following:'Følger',forYou:'Til dig',trending:'Trender',comment:'Kommenter',save:'Gem',saved:'Gemt',share:'Del',follow:'Følg',home:'Hjem',explore:'Udforsk',profile:'Profil',create:'Opret',videos:'Videoer'},
fi:{following:'Seuraat',forYou:'Sinulle',trending:'Trendaava',comment:'Kommentoi',save:'Tallenna',saved:'Tallennettu',share:'Jaa',follow:'Seuraa',home:'Koti',explore:'Tutki',profile:'Profiili',create:'Luo',videos:'Videot'},
nb:{following:'Følger',forYou:'For deg',trending:'Trender',comment:'Kommenter',save:'Lagre',saved:'Lagret',share:'Del',follow:'Følg',home:'Hjem',explore:'Utforsk',profile:'Profil',create:'Opprett',videos:'Videoer'},
et:{following:'Jälgid',forYou:'Sulle',trending:'Trendikas',comment:'Kommenteeri',save:'Salvesta',saved:'Salvestatud',share:'Jaga',follow:'Jälgi',home:'Avaleht',explore:'Avasta',profile:'Profiil',create:'Loo',videos:'Videod'},
lv:{following:'Sekoju',forYou:'Tev',trending:'Tendences',comment:'Komentēt',save:'Saglabāt',saved:'Saglabāts',share:'Kopīgot',follow:'Sekot',home:'Sākums',explore:'Izpētīt',profile:'Profils',create:'Izveidot',videos:'Video'},
lt:{following:'Sekami',forYou:'Tau',trending:'Tendencijos',comment:'Komentuoti',save:'Išsaugoti',saved:'Išsaugota',share:'Dalintis',follow:'Sekti',home:'Pradžia',explore:'Atrasti',profile:'Profilis',create:'Sukurti',videos:'Vaizdo įrašai'},
ga:{following:'Á leanúint',forYou:'Duitse',trending:'Ag treocht',comment:'Trácht',save:'Sábháil',saved:'Sábháilte',share:'Roinn',follow:'Lean',home:'Baile',explore:'Fiosraigh',profile:'Próifíl',create:'Cruthaigh',videos:'Físeáin'},
mt:{following:'Qed issegwi',forYou:'Għalik',trending:'Trending',comment:'Kumment',save:'Salva',saved:'Salvat',share:'Aqsam',follow:'Segwi',home:'Dar',explore:'Esplora',profile:'Profil',create:'Oħloq',videos:'Vidjows'},
sq:{following:'Po ndjek',forYou:'Për ty',trending:'Në trend',comment:'Komento',save:'Ruaj',saved:'Ruajtur',share:'Shpërnda',follow:'Ndiq',home:'Kryefaqja',explore:'Eksploro',profile:'Profili',create:'Krijo',videos:'Video'},
mk:{following:'Следам',forYou:'За тебе',trending:'Во тренд',comment:'Коментар',save:'Зачувај',saved:'Зачувано',share:'Сподели',follow:'Следи',home:'Почетна',explore:'Истражи',profile:'Профил',create:'Креирај',videos:'Видеа'},
bs:{following:'Praćeni',forYou:'Za tebe',trending:'U trendu',comment:'Komentiraj',save:'Sačuvaj',saved:'Sačuvano',share:'Podijeli',follow:'Prati',home:'Početna',explore:'Istraži',profile:'Profil',create:'Napravi',videos:'Videozapisi'},
is:{following:'Fylgir',forYou:'Fyrir þig',trending:'Í tísku',comment:'Athugasemd',save:'Vista',saved:'Vistað',share:'Deila',follow:'Fylgja',home:'Heim',explore:'Kanna',profile:'Prófíll',create:'Búa til',videos:'Myndbönd'},
};
export function useT(){
 const [lang,setLang]=useState('hu');
 useFocusEffect(useCallback(()=>{AsyncStorage.getItem('@vorqyne/language').then(v=>setLang(v||'hu'));},[]));
 return (key:TKey)=>(D[lang]||D.en)[key]||D.en[key];
}
