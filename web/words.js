'use strict';
let language='en';
const hebrew={
  'Sssnake':'נחששש','Who’s playing?':'מי משחק עכשיו?',Sound:'צליל',Settings:'הגדרות',
  'Previous players':'שחקנים קודמים','More players':'עוד שחקנים','New player':'שחקן חדש',
  'How to play':'איך משחקים?',Play:'לשחק',Continue:'להמשיך',Back:'חזרה',Done:'סיום',
  'Get Android app':'הורדה לאנדרואיד',
  'Drag to steer':'גוררים כדי לכוון','Eat smaller or equal numbers':'אוכלים מספרים קטנים יותר או שווים',
  'Touch anywhere and drag from that spot. Lift to keep going.':'נוגעים במסך וגוררים מאותה נקודה. כשמרימים את האצבע הנחש ממשיך לנוע.',
  'Eat and grow':'אוכלים וגדלים','Eat numbers up to yours. Bigger animals can charge!':'אוכלים מספרים עד המספר שלכם. חיות גדולות יותר עלולות להסתער!',
  'Math magic':'קסמי חשבון','+5 grows you now. ×2 and ×3 multiply your next bite.':'\u2066+5\u2069 מגדיל אתכם מיד. \u2066×2\u2069 ו־\u2066×3\u2069 מכפילים את הביס הבא.',
  'Jump or sprint':'קפיצה או זינוק','Hold Jump to glide. Sprint to catch fleeing animals.':'מחזיקים את כפתור הקפיצה כדי לדאות. מזנקים כדי לתפוס חיות שבורחות.',
  'Pace birds':'ציפורי מרוץ','Follow the blue bird until it pants. It matches your speed, then stops for a rest.':'רודפים אחרי הציפור הכחולה עד שהיא מתנשפת. היא רצה במהירות שלכם ואז עוצרת לנוח.',
  'Mind your tail':'זהירות מהזנב','Cross your body and the tail breaks off. Scoop up gold to grow some back.':'אם חוצים את הגוף, הזנב נחתך. אוספים מטבעות כדי להחזיר חלק ממנו.',
  'Bump into danger without losing growth.':'אפשר להתנגש בסכנות בלי להתכווץ.',
  'Race ahead, just like on arrow pads.':'מגבירים מהירות כמו על משטחי החצים.',
  'Pull in nearby food and dropped gold.':'שואבים אוכל ומטבעות שנמצאים בקרבתכם.',
  'Meet the bosses':'פוגשים את הבוסים','Every 100 levels, eat three correct answers. Break through any golden wall!':'בכל 100 רמות אוכלים שלוש תשובות נכונות. אחר כך אפשר לפרוץ דרך כל קיר זהוב!',
  'Got it!':'הבנתי!',Language:'שפה','Sprint & jump':'זינוק וקפיצה',Left:'שמאל',Right:'ימין',
  'Sound effects':'אפקטים קוליים',Music:'מוזיקה','Reduced motion':'פחות תנועה','Battery saver · 30 fps':'חיסכון בסוללה · 30 תמונות בשנייה',
  On:'פעיל',Off:'כבוי','Saved on this device':'נשמר במכשיר הזה','Can’t save here. Progress will last only this session.':'אי אפשר לשמור כאן. ההתקדמות לא תישמר אחרי היציאה.',
  'Adventure of %':'ההרפתקה של %','Edit %':'עריכה: %','Bosses beaten':'בוסים שנוצחו',
  'Edit player':'עריכת שחקן','Your name':'השם שלך','Enter a name':'כאן כותבים שם',Save:'שמירה','Create & play':'ליצור ולשחק',
  'Remove player':'מחיקת שחקן','Pick a different emoji or name.':'יש לבחור שם או סמל אחר.','Enter your name.':'יש למלא שם.',
  'Remove %?':'למחוק את %?','This removes this player’s progress and all their skins from this device.':'כל ההתקדמות והעיצובים של השחקן יימחקו מהמכשיר הזה.',
  'Keep player':'לא למחוק','Remove permanently':'מחיקה לצמיתות',Level:'רמה',Best:'שיא',Snacks:'ביסים',Bosses:'בוסים',
  'My skins':'העיצובים שלי','Wearing %':'העיצוב שלי: %','New game':'משחק חדש','Start new game':'התחלת משחק חדש',
  'Choose one skin for the whole game.':'בוחרים עיצוב אחד לכל המשחק.',
  'Start % at level 1? This replaces the current game but keeps skins and records.':'להתחיל משחק חדש עבור % ברמה 1? המשחק הנוכחי יוחלף, אבל העיצובים והשיאים יישמרו.',
  'Spike treasure':'אוצר על הקוצים','Take the gold for +10 while the spikes are down. Red means jump!':'אוספים את הזהב כשהקוצים למטה ומקבלים ⁦+10⁩. כשאדום, קופצים!',
  'Bolt bunnies':'ארנבי ברק','Ride the arrows, then steer toward the golden bunny for +12.':'עולים על החצים ואז מכוונים אל ארנב הזהב כדי לקבל ⁦+12⁩.',
  'Snake chase':'מרדף נחשים','A red ring means a chase! Turn away, jump or lead the hunter into a tree. Match its number to eat it.':'טבעת אדומה מסמנת מרדף! מתרחקים, קופצים או מובילים את הנחש לעץ. כשהמספר שלכם מגיע לשלו, אפשר לאכול אותו.',
  'New skin!':'עיצוב חדש!','Dragon Champion!':'אלופי הדרקונים!','All ten bosses beaten!':'ניצחתם את כל עשרת הבוסים!',
  'Boss beaten!':'ניצחתם את הבוס!','Available when you start a new game.':'העיצוב יופיע בבחירה בתחילת משחק חדש.',
  'Taking a break?':'הפסקה קצרה?',Resume:'להמשיך','Save & home':'שמירה וחזרה הביתה','Next: % at #':'הבא: % ברמה #',
  'Break any gold wall!':'פרצו דרך כל קיר זהוב!',Exit:'יציאה',Pause:'השהיה',Sprint:'זינוק',Jump:'קפיצה',Glide:'דאייה',
  'Next bite':'הביס הבא','Eat the smaller number':'אכלו את המספר הקטן','Eat the bigger number':'אכלו את המספר הגדול',Find:'מצאו את',
  'Try the other one!':'נסו את השני!','Dodge the charge!':'התחמקו מההסתערות!','Great!':'כל הכבוד!',
  'Spikes!':'קוצים!','Tail cut!':'הזנב נחתך!','Whoosh!':'וווש!','Smash!':'פרצתם!',
  Shield:'מגן',Magnet:'מגנט',Speed:'מהירות',Slow:'האטה','1000 MAX':'רמה מרבית 1000',
  'Buttercup Bowl':'עמק הנוריות','Lily Lagoon':'לגונת השושנים','Berry Orchard':'בוסתן הפירות','Mushroom Hollow':'עמק הפטריות',
  'Sunstone Sands':'חולות השמש','Frostberry Falls':'מפלי הקרח','Cloudtop Gardens':'גני העננים','Ember Springs':'מעיינות האש','Moonlit Ruins':'עתיקות הירח','Dragon Peak':'פסגת הדרקון',
  Sprout:'ניצן',Bumble:'דבורון',Ripple:'אדווה',Cherry:'דובדבן',Spore:'פטרייה',Sol:'שמש',Flurry:'פתית שלג',Nimbus:'ענן',Cinder:'גחל',Prism:'קשת','Black Dragon':'דרקון שחור',
  'Sprint recharges faster':'הזינוק נטען מהר יותר','Glide farther':'דאייה ארוכה יותר','Bigger magnet range':'טווח מגנט מוגדל','Longer shields':'המגן מחזיק יותר זמן',
  'Sprint farther':'זינוק ארוך יותר','Jump recharges faster':'הקפיצה נטענת מהר יותר','Longer magnet power':'המגנט מחזיק יותר זמן',
  'Extra recovery time':'יותר זמן לאסוף מטבעות','Stronger suction':'שאיבה חזקה יותר','Free roam at level 1000':'חקירה חופשית ברמה 1000',
  fox:'שועל',panda:'פנדה',tiger_face:'טיגריס',rabbit_face:'ארנב',frog:'צפרדע',lion:'אריה',unicorn:'חד־קרן',bear:'דוב',monkey_face:'קוף',koala:'קואלה',cat_face:'חתול',dog_face:'כלב'
};
function tr(key,name,number) {
  let text=language==='he' && Object.hasOwnProperty.call(hebrew,key)?hebrew[key]:key;
  if(number!==undefined) text=text.replace('#',number);
  if(name!==undefined) text=text.replace('%',()=>'\u2068'+name+'\u2069');
  return text;
}
const mathText=value=>'\u2066'+value+'\u2069';

function bossPrompt({prompt,answer}) {
  if(prompt==='Find') return tr(prompt)+' '+answer;
  return prompt.includes('=')?mathText(prompt):tr(prompt);
}
function spokenPrompt(challenge) {
  const sum=/^(\d+) ([+×]) (\d+) = \?$/.exec(challenge.prompt);
  if(!sum) return bossPrompt(challenge);
  const [,left,op,right]=sum;
  if(language==='he') return `כמה זה ${left} ${op==='+'?'ועוד':'כפול'} ${right}?`;
  return `What is ${left} ${op==='+'?'plus':'times'} ${right}?`;
}
