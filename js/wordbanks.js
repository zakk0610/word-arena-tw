/* ================= WORDBANKS MODULE (★3～★6 + ★7 MOE 1,200 / 1,210 WORDS) ================= */
/* ================= BUILT-IN TRADITIONAL CHINESE WORD BANKS (依臺北市雨農國小115學年度三～六年級版本：每星全冊合輯) ================= */
export const DEFAULT_WORDBANKS = [
  // ─── ★3 青銅全集（小三・康軒 Wonder World 3 & 4 全冊合輯：46 字）───
  {
    id: 'wb-star-3',
    name: '小三・康軒 3-4 冊',
    grade: '小三',
    tag: '小學',
    builtin: true,
    words: [
      // 天候與時刻
      { en: 'cloudy', zh: '多雲的', star: true },
      { en: 'rainy', zh: '下雨的', star: false },
      { en: 'sunny', zh: '晴朗的', star: false },
      { en: 'windy', zh: '有風的', star: false },
      { en: 'cold', zh: '冷的', star: false },
      { en: 'hot', zh: '熱的', star: false },
      { en: 'fifteen', zh: '十五', star: true },
      { en: 'twenty', zh: '二十', star: false },
      { en: 'twenty-five', zh: '二十五', star: true },
      { en: 'thirty', zh: '三十', star: true },
      { en: 'forty', zh: '四十', star: true },
      { en: 'fifty', zh: '五十', star: false },
      // 文具與方位
      { en: 'book', zh: '書本', star: false },
      { en: 'eraser', zh: '橡皮擦', star: true },
      { en: 'marker', zh: '彩色筆；麥克筆', star: true },
      { en: 'pen', zh: '原子筆', star: false },
      { en: 'pencil', zh: '鉛筆', star: false },
      { en: 'ruler', zh: '尺', star: false },
      { en: 'in', zh: '在…裡面', star: false },
      { en: 'on', zh: '在…上面', star: false },
      { en: 'under', zh: '在…下面', star: true },
      { en: 'box', zh: '箱子；盒子', star: false },
      { en: 'chair', zh: '椅子', star: true },
      { en: 'desk', zh: '書桌', star: false },
      // 居家與行動
      { en: 'bathroom', zh: '浴室', star: true },
      { en: 'bedroom', zh: '臥室', star: false },
      { en: 'kitchen', zh: '廚房', star: true },
      { en: 'dining room', zh: '飯廳', star: true },
      { en: 'living room', zh: '客廳', star: true },
      { en: 'cook', zh: '煮飯', star: false },
      { en: 'eat', zh: '吃東西', star: false },
      { en: 'sleep', zh: '睡覺', star: false },
      { en: 'write', zh: '寫字', star: true },
      { en: 'run', zh: '跑步', star: false },
      { en: 'read', zh: '閱讀', star: false },
      // 美食與猛獸
      { en: 'hamburger', zh: '漢堡', star: true },
      { en: 'hot dog', zh: '熱狗', star: false },
      { en: 'milk', zh: '牛奶', star: false },
      { en: 'juice', zh: '果汁', star: true },
      { en: 'water', zh: '水', star: false },
      { en: 'ice cream', zh: '冰淇淋', star: true },
      { en: 'bears', zh: '熊', star: false },
      { en: 'lions', zh: '獅子', star: false },
      { en: 'monkeys', zh: '猴子', star: true },
      { en: 'tigers', zh: '老虎', star: false },
      { en: 'zebras', zh: '斑馬', star: true }
    ]
  },

  // ─── ★4 白銀全集（小四・康軒 Wonder World 5 & 6 全冊合輯：61 字）───
  {
    id: 'wb-star-4',
    name: '小四・康軒 5-6 冊',
    grade: '小四',
    tag: '小學',
    builtin: true,
    words: [
      // 魔飲與鮮果
      { en: 'coffee', zh: '咖啡', star: false },
      { en: 'cola', zh: '可樂', star: false },
      { en: 'soda', zh: '汽水', star: false },
      { en: 'tea', zh: '茶', star: false },
      { en: 'bubble tea', zh: '珍珠奶茶', star: true },
      { en: 'hot chocolate', zh: '熱巧克力', star: true },
      { en: 'soy milk', zh: '豆漿', star: true },
      { en: 'apples', zh: '蘋果', star: false },
      { en: 'bananas', zh: '香蕉', star: false },
      { en: 'grapes', zh: '葡萄', star: false },
      { en: 'guavas', zh: '芭樂', star: true },
      { en: 'papayas', zh: '木瓜', star: true },
      { en: 'pineapples', zh: '鳳梨', star: true },
      { en: 'oranges', zh: '柳橙', star: false },
      // 七曜與學科
      { en: 'Sunday', zh: '星期日', star: false },
      { en: 'Monday', zh: '星期一', star: false },
      { en: 'Tuesday', zh: '星期二', star: true },
      { en: 'Wednesday', zh: '星期三', star: true },
      { en: 'Thursday', zh: '星期四', star: true },
      { en: 'Friday', zh: '星期五', star: false },
      { en: 'Saturday', zh: '星期六', star: true },
      { en: 'art', zh: '美術', star: false },
      { en: 'Chinese', zh: '國語', star: false },
      { en: 'English', zh: '英語', star: false },
      { en: 'math', zh: '數學', star: false },
      { en: 'music', zh: '音樂', star: false },
      { en: 'PE', zh: '體育', star: false },
      { en: 'science', zh: '自然科學', star: true },
      { en: 'social studies', zh: '社會', star: true },
      // 城鎮與座騎
      { en: 'bank', zh: '銀行', star: false },
      { en: 'bakery', zh: '麵包店', star: true },
      { en: 'bookstore', zh: '書店', star: false },
      { en: 'hospital', zh: '醫院', star: true },
      { en: 'park', zh: '公園', star: false },
      { en: 'post office', zh: '郵局', star: true },
      { en: 'restaurant', zh: '餐廳', star: true },
      { en: 'supermarket', zh: '超市', star: true },
      { en: 'bike', zh: '腳踏車', star: false },
      { en: 'bus', zh: '公車', star: false },
      { en: 'car', zh: '汽車', star: false },
      { en: 'MRT', zh: '捷運', star: false },
      { en: 'plane', zh: '飛機', star: false },
      { en: 'scooter', zh: '機車', star: true },
      { en: 'taxi', zh: '計程車', star: false },
      { en: 'train', zh: '火車', star: false },
      // 戰袍與寶物
      { en: 'dress', zh: '洋裝', star: false },
      { en: 'skirt', zh: '裙子', star: false },
      { en: 'sweater', zh: '毛衣', star: true },
      { en: 'T-shirt', zh: 'T恤', star: false },
      { en: 'pants', zh: '長褲', star: false },
      { en: 'shorts', zh: '短褲', star: false },
      { en: 'sneakers', zh: '球鞋', star: true },
      { en: 'socks', zh: '襪子', star: false },
      { en: 'backpack', zh: '背包', star: true },
      { en: 'glasses', zh: '眼鏡', star: true },
      { en: 'jacket', zh: '夾克', star: false },
      { en: 'keys', zh: '鑰匙', star: false },
      { en: 'smartphone', zh: '智慧型手機', star: true },
      { en: 'umbrella', zh: '雨傘', star: true },
      { en: 'watch', zh: '手錶', star: false },
      { en: 'water bottle', zh: '水壺', star: true }
    ]
  },

  // ─── ★5 黃金全集（小五・康軒 Wonder World 7 & 8 全冊合輯：57 字）───
  {
    id: 'wb-star-5',
    name: '小五・康軒 7-8 冊',
    grade: '小五',
    tag: '小學',
    builtin: true,
    words: [
      // 列國與疾厄
      { en: 'Australia', zh: '澳洲', star: true },
      { en: 'Canada', zh: '加拿大', star: false },
      { en: 'France', zh: '法國', star: false },
      { en: 'India', zh: '印度', star: false },
      { en: 'Japan', zh: '日本', star: false },
      { en: 'Taiwan', zh: '臺灣', star: false },
      { en: 'the UK', zh: '英國', star: false },
      { en: 'the USA', zh: '美國', star: false },
      { en: 'a cold', zh: '感冒', star: false },
      { en: 'cough', zh: '咳嗽', star: true },
      { en: 'fever', zh: '發燒', star: true },
      { en: 'headache', zh: '頭痛', star: true },
      { en: 'stomachache', zh: '肚子痛', star: true },
      { en: 'toothache', zh: '牙痛', star: true },
      { en: 'runny nose', zh: '流鼻水', star: true },
      { en: 'sore throat', zh: '喉嚨痛', star: true },
      // 盛宴與日課
      { en: 'pizza', zh: '披薩', star: false },
      { en: 'rice', zh: '米飯', star: false },
      { en: 'soup', zh: '湯', star: false },
      { en: 'steak', zh: '牛排', star: true },
      { en: 'dumplings', zh: '水餃', star: true },
      { en: 'noodles', zh: '麵條', star: false },
      { en: 'sandwiches', zh: '三明治', star: true },
      { en: 'French fries', zh: '薯條', star: true },
      { en: 'get up', zh: '起床', star: false },
      { en: 'have breakfast', zh: '吃早餐', star: true },
      { en: 'go to school', zh: '去上學', star: false },
      { en: 'have lunch', zh: '吃午餐', star: false },
      { en: 'go home', zh: '回家', star: false },
      { en: 'have dinner', zh: '吃晚餐', star: false },
      { en: 'do my homework', zh: '寫功課', star: true },
      { en: 'go to bed', zh: '去睡覺', star: false },
      // 時光與秘境
      { en: 'two days ago', zh: '兩天前', star: true },
      { en: 'yesterday', zh: '昨天', star: true },
      { en: 'last night', zh: '昨晚', star: false },
      { en: 'two hours ago', zh: '兩小時前', star: true },
      { en: 'an hour ago', zh: '一小時前', star: true },
      { en: 'library', zh: '圖書館', star: true },
      { en: 'museum', zh: '博物館', star: true },
      { en: 'coffee shop', zh: '咖啡店', star: false },
      { en: 'movie theater', zh: '電影院', star: true },
      { en: 'night market', zh: '夜市', star: false },
      { en: 'sports center', zh: '運動中心', star: true },
      // 冒險與天職
      { en: 'listen to music', zh: '聽音樂', star: false },
      { en: 'play basketball', zh: '打籃球', star: false },
      { en: 'watch TV', zh: '看電視', star: false },
      { en: 'go camping', zh: '去露營', star: true },
      { en: 'go hiking', zh: '去健行', star: true },
      { en: 'go shopping', zh: '去購物', star: false },
      { en: 'go swimming', zh: '去游泳', star: false },
      { en: 'an artist', zh: '藝術家', star: true },
      { en: 'an engineer', zh: '工程師', star: true },
      { en: 'a dentist', zh: '牙醫', star: true },
      { en: 'a singer', zh: '歌手', star: false },
      { en: 'a writer', zh: '作家', star: false },
      { en: 'a basketball player', zh: '籃球選手', star: true },
      { en: 'a police officer', zh: '警察', star: true }
    ]
  },

  // ─── ★6 傳說全集（小六・翰林 Here we go! 9 & 10 全冊合輯：66 字）───
  {
    id: 'wb-star-6',
    name: '小六・翰林 9-10 冊',
    grade: '小六',
    tag: '小學',
    builtin: true,
    words: [
      // 週末與昨日
      { en: 'department store', zh: '百貨公司', star: true },
      { en: 'night market', zh: '夜市', star: false },
      { en: 'amusement park', zh: '遊樂園', star: true },
      { en: 'riverside park', zh: '河濱公園', star: true },
      { en: 'ate snacks', zh: '吃了點心', star: true },
      { en: 'drank juice', zh: '喝了果汁', star: false },
      { en: 'flew a kite', zh: '放了風箏', star: true },
      { en: 'rode a bike', zh: '騎了腳踏車', star: true },
      { en: 'saw a movie', zh: '看了電影', star: false },
      { en: 'went shopping', zh: '去購物了', star: false },
      { en: 'drew a picture', zh: '畫了圖', star: true },
      { en: 'had a picnic', zh: '去野餐了', star: true },
      { en: 'ran', zh: '跑了', star: false },
      { en: 'sang songs', zh: '唱了歌', star: false },
      { en: 'swam', zh: '游泳了', star: true },
      { en: 'took a walk', zh: '散步了', star: false },
      { en: 'wrote a letter', zh: '寫了信', star: true },
      { en: 'got a haircut', zh: '剪了頭髮', star: true },
      // 量詞與月曆
      { en: 'a bag of', zh: '一袋…', star: false },
      { en: 'a box of', zh: '一盒…', star: false },
      { en: 'a piece of', zh: '一片／塊…', star: true },
      { en: 'a bowl of', zh: '一碗…', star: false },
      { en: 'a plate of', zh: '一盤…', star: true },
      { en: 'a cup of', zh: '一杯（熱飲）', star: false },
      { en: 'a glass of', zh: '一杯（冷飲）', star: true },
      { en: 'a bottle of', zh: '一瓶…', star: true },
      { en: 'January', zh: '一月', star: true },
      { en: 'February', zh: '二月', star: true },
      { en: 'March', zh: '三月', star: false },
      { en: 'April', zh: '四月', star: false },
      { en: 'May', zh: '五月', star: false },
      { en: 'June', zh: '六月', star: false },
      { en: 'July', zh: '七月', star: false },
      { en: 'August', zh: '八月', star: true },
      { en: 'September', zh: '九月', star: true },
      { en: 'October', zh: '十月', star: false },
      { en: 'November', zh: '十一月', star: true },
      { en: 'December', zh: '十二月', star: true },
      // 街坊與百味
      { en: 'across from', zh: '在…對面', star: true },
      { en: 'behind', zh: '在…後面', star: false },
      { en: 'between', zh: '在兩者之間', star: true },
      { en: 'in front of', zh: '在…前面', star: true },
      { en: 'bakery', zh: '麵包店', star: false },
      { en: 'bus stop', zh: '公車站', star: false },
      { en: 'clinic', zh: '診所', star: true },
      { en: 'police station', zh: '警察局', star: true },
      { en: 'tea shop', zh: '茶飲店', star: false },
      { en: 'barbecue', zh: '烤肉', star: true },
      { en: 'grilled corn', zh: '烤玉米', star: true },
      { en: 'mochi', zh: '麻糬', star: false },
      { en: 'tea egg', zh: '茶葉蛋', star: false },
      { en: 'bitter', zh: '苦的', star: true },
      { en: 'salty', zh: '鹹的', star: false },
      { en: 'sour', zh: '酸的', star: true },
      { en: 'spicy', zh: '辣的', star: false },
      { en: 'sweet', zh: '甜的', star: false },
      // 壯遊與啟程
      { en: 'buy souvenirs', zh: '買紀念品', star: true },
      { en: 'go camping', zh: '去露營', star: false },
      { en: 'enjoy the hot springs', zh: '泡溫泉', star: true },
      { en: 'send a postcard', zh: '寄明信片', star: true },
      { en: 'take pictures', zh: '拍照', star: false },
      { en: 'clean the classroom', zh: '打掃教室', star: false },
      { en: 'give flowers', zh: '送花', star: false },
      { en: 'have a party', zh: '辦派對', star: false },
      { en: 'sign yearbooks', zh: '簽畢業紀念冊', star: true },
      { en: 'sing the graduation song', zh: '唱畢業歌', star: true }
    ]
  },

  // ─── ★7 霸王（教育部 108 課綱・國民中小學最基本 1,200 字詞完整題庫：1210 字）───
  {
    id: 'wb-moe-1200',
    name: '國中小 1,200 字',
    grade: '國中',
    tag: '進階英文',
    builtin: true,
    words: (function parseMoe1200(raw) {
      return raw.trim().split(/[\r\n;]+/).filter(Boolean).map(item => {
        const idx = item.indexOf('|');
        const en = item.slice(0, idx).trim();
        let zh = item.slice(idx + 1).trim();
        const star = zh.endsWith('*');
        if (star) zh = zh.slice(0, -1);
        return { en, zh, star };
      });
    })(`
a/an|一個;a few|一些（可數）;a little|一些（不可數）;a lot|許多;a.m.|上午;able|能夠的*;about|關於；大約;above|在…上方*;abroad|在國外*;across|在…對面；橫越*
act|表演；行動;action|行動*;actor|男演員;actress|女演員;actually|事實上*;afraid|害怕的*;after|在…之後;afternoon|下午;again|再一次;age|年齡
ago|以前;agree|同意*;ahead|在前方*;air|空氣;airplane|飛機;airport|機場;all|全部的;allow|允許*;almost|幾乎*;along|沿著*
already|已經*;also|也;always|總是;America|美國;American|美國人；美國的;and|和;angle|角度;angry|生氣的;animal|動物;another|另一個的*
answer|回答；答案;ant|螞蟻;any|任何的;anyone|任何人;anything|任何事物;apartment|公寓*;appear|出現*;apple|蘋果;April|四月;area|地區；面積*
arm|手臂;around|在…四周;arrive|到達*;art|美術;as|與…一樣；當…時;ask|問;at|在;attack|攻擊;August|八月;aunt|伯母；姑姑；阿姨
autumn|秋天*;away|遠離;baby|嬰兒;back|背部；回來;bad|壞的;badminton|羽毛球*;bag|袋子;bake|烘烤;bakery|麵包店;balcony|陽台*
banana|香蕉;band|樂團;bank|銀行;baseball|棒球;basket|籃子;basketball|籃球;bat|蝙蝠；球棒;bath|洗澡;bathroom|浴室;be|是
beach|海灘;bean|豆子;bear|熊;beautiful|美麗的;because|因為;become|變成*;bed|床;bedroom|臥室;bee|蜜蜂;beef|牛肉
before|在…之前;begin|開始;behind|在…後面;believe|相信*;bell|鈴;belong|屬於*;below|在…下方*;belt|皮帶;bench|長椅;beside|在…旁邊
between|在…之間*;bicycle|腳踏車;big|大的;bird|鳥;birthday|生日;bite|咬;black|黑色;blackboard|黑板;blank|空白;blanket|毯子*
blind|瞎的*;block|街區；阻擋;blow|吹;blue|藍色;boat|船;body|身體;boil|煮沸;book|書本;bookstore|書店;bored|感到無聊的*
boring|無聊的*;born|出生;borrow|借入*;boss|老闆;both|兩者都;bottle|瓶子;bottom|底部*;bow|敬禮；蝴蝶結;bowl|碗;box|盒子
boy|男孩;brave|勇敢的*;bread|麵包;break|打破；休息;breakfast|早餐;bridge|橋;bright|明亮的*;bring|帶來;brother|兄弟;brown|棕色
brush|刷；刷子;bug|小蟲;build|建造*;bun|小圓麵包;burn|燃燒;bus|公車;business|生意；事務*;businessman|商人;busy|忙碌的;but|但是
butter|奶油;butterfly|蝴蝶;button|按鈕；鈕扣;buy|買;by|藉著；在…旁;cake|蛋糕;call|打電話；呼叫;camera|照相機;camp|露營;can|能夠
could|能夠（過去式）;candle|蠟燭;candy|糖果;cap|鴨舌帽;car|汽車;card|卡片;care|關心；照顧;careful|仔細的*;carry|攜帶*;case|情形；箱子
castle|城堡;cat|貓;catch|趕上；接住;celebrate|慶祝*;cellphone|手機;cent|一分錢;center|中心;centimeter|公分*;chair|椅子;chalk|粉筆
chance|機會*;change|改變；零錢;cheap|便宜的;cheat|作弊；欺騙*;check|檢查;cheer|歡呼;cheese|乳酪；起司;chicken|雞肉；雞;child|小孩;China|中國
Chinese|中文；華人;chocolate|巧克力;choice|選擇（名詞）*;choose|選擇（動詞）*;chopsticks|筷子*;Christmas|聖誕節;church|教堂;circle|圓圈;city|城市;clap|拍手
class|班級；課程;classmate|同班同學;classroom|教室;clean|乾淨的；打掃;clear|清楚的*;clerk|店員;climb|爬;clock|時鐘;close|關上；靠近的;clothes|衣服
cloud|雲;cloudy|多雲的;club|社團;coat|大衣;coffee|咖啡;cold|寒冷的；感冒;collect|收集*;color|顏色;comb|梳子;come|來
comfortable|舒適的*;comic|漫畫;common|共同的；常見的*;computer|電腦;convenient|方便的*;cook|煮飯；廚師;cookie|餅乾;cool|涼爽的；酷的;copy|抄寫；複製;corner|角落
correct|正確的*;cost|花費；價值*;couch|沙發;count|計算；數數;country|國家；鄉村;course|課程*;cousin|堂表兄弟姊妹;cover|覆蓋；封面;cow|母牛;crazy|瘋狂的
cross|越過；十字;cry|哭;cup|茶杯;cut|切;cute|可愛的;dance|跳舞;dangerous|危險的*;dark|黑暗的;date|日期；約會;daughter|女兒
day|日子；白天;dead|死的;deal|處理；交易*;dear|親愛的;death|死亡*;December|十二月;decide|決定*;deep|深的;define|下定義*;delicious|美味的*
dentist|牙醫;department store|百貨公司;desk|書桌;dictionary|字典*;die|死亡;different|不同的*;difficult|困難的*;dig|挖掘;dining room|飯廳;dinner|晚餐
dirty|骯髒的;dish|盤子；菜餚;do|做;doctor|醫生;dog|狗;doll|洋娃娃;dollar|元（貨幣）;door|門;dot|點;down|向下
download|下載*;dozen|一打*;draw|畫;drawer|抽屜;dream|夢；做夢;dress|洋裝；穿著;drink|喝；飲料;drive|駕駛;driver|司機；駕駛人;drop|掉落
drum|鼓;dry|乾的;duck|鴨子;during|在…期間*;each|每一個;ear|耳朵;early|早的;earth|地球；泥土;earthquake|地震*;east|東方
Easter|復活節;easy|容易的;eat|吃;egg|蛋;eight|八;eighteen|十八;eighty|八十;either|也不；兩者之一*;elementary school|小學;elephant|大象
eleven|十一;else|其他的*;e-mail|電子郵件;end|結束；結尾;engineer|工程師*;English|英語;enjoy|喜愛；享受*;enough|足夠的*;enter|進入*;envelope|信封*
eraser|橡皮擦;error|錯誤*;eve|前夕;even|甚至*;evening|傍晚;ever|曾經*;every|每一個;everyone|每一個人;everything|每件事;example|例子*
excellent|極好的*;except|除了…之外*;excited|感到興奮的*;exciting|令人興奮的*;excuse|原諒；藉口;exercise|運動；練習;expect|期待*;expensive|昂貴的*;experience|經驗*;explain|解釋*
eye|眼睛;face|臉孔；面對;fact|事實*;factory|工廠*;fail|失敗*;fall|掉落；秋天;family|家庭;famous|有名的*;fan|扇子；迷;far|遠的
farm|農場;farmer|農夫;fast|快的;fat|胖的;father|父親;favorite|最喜愛的*;February|二月;feed|餵食;feel|覺得;festival|節慶*
fever|發燒;few|少數的;fifteen|十五;fifty|五十;fight|打架；戰鬥;file|檔案;fill|裝滿;finally|最後；終於*;find|找到;fine|很好的；晴朗的
finger|手指;finish|完成*;fire|火焰；開火;first|第一;fish|魚;fisherman|漁夫;five|五;fix|修理;floor|地板；樓層;flower|花朵
fly|飛；蒼蠅;follow|跟隨；遵循*;food|食物;fool|傻瓜；愚弄;foot|腳;for|為了;foreign|外國的*;foreigner|外國人*;forget|忘記;fork|叉子
forty|四十;four|四;fourteen|十四;fox|狐狸;free|空閒的；免費的;fresh|新鮮的;Friday|星期五;friend|朋友;friendly|友善的*;French fries|炸薯條
frog|青蛙;from|從;front|前面;fruit|水果;fry|油炸;full|滿的；飽的;fun|樂趣;funny|好笑的;future|未來*;game|比賽；遊戲
garden|花園;garbage|垃圾*;gas|瓦斯；汽油;gate|大門;get|得到;ghost|鬼;giant|巨大的；巨人;gift|禮物;girl|女孩;give|給予
glad|高興的;glass|玻璃；玻璃杯;glasses|眼鏡;glove|手套;glue|膠水;go|去;goat|山羊;god|神;good|好的;goodbye|再見
goose|鵝;grade|成績；年級;gram|公克;grandfather|祖父;grandmother|祖母;grape|葡萄;grass|草;gray|灰色;great|很棒的;green|綠色
ground|地面;group|團體;grow|種植；成長;guava|芭樂；番石榴;guess|猜想;guitar|吉他;guy|傢伙;gym|體育館;habit|習慣*;hair|頭髮
half|一半;Halloween|萬聖節;ham|火腿;hamburger|漢堡;hand|手;handsome|英俊的;hang|懸掛;happen|發生*;happy|快樂的;hard|困難的；硬的
hard-working|努力的*;hat|帽子;hate|討厭;have|有；吃;he|他;head|頭;headache|頭痛;health|健康*;healthy|健康的*;hear|聽見
heart|心臟；內心;heat|熱度；加熱;heavy|重的;height|高度*;hello|哈囉；喂;help|幫忙;helpful|有幫助的*;hen|母雞;here|這裡;hey|嘿
hi|嗨;hide|隱藏;high|高的;hike|健行;hill|小山;history|歷史*;hit|打擊;hobby|嗜好*;hold|拿著；舉辦;holiday|假日
home|家;homework|家庭作業;honest|誠實的*;honey|蜂蜜;hope|希望;horse|馬;hospital|醫院;hot|熱的;hot dog|熱狗;hotel|旅館
hour|小時;house|房屋;housewife|家庭主婦;how|如何;however|然而*;hundred|百;hungry|飢餓的;hunt|打獵;hurry|趕忙;hurt|受傷；疼痛
husband|丈夫;I|我;ice|冰;ice cream|冰淇淋;idea|主意；想法;if|如果;important|重要的*;in|在…裡面;inch|英吋;insect|昆蟲
inside|在…內部;interest|興趣；使感興趣*;interested|感興趣的*;interesting|有趣的*;Internet|網路;interview|訪問；面試*;into|進入…之內;invite|邀請*;island|島嶼*;it|它
item|項目*;jacket|夾克;January|一月;jeans|牛仔褲;job|工作;jog|慢跑;join|加入;joke|笑話;joy|歡樂;juice|果汁
July|七月;jump|跳躍;June|六月;junior high school|國中;just|只是；剛才;keep|保持;key|鑰匙；關鍵;kick|踢;kid|小孩;kill|殺死
kilogram|公斤*;kind|種類；親切的;king|國王;kiss|吻;kitchen|廚房;kite|風箏;knee|膝蓋;knife|刀子;knock|敲;know|知道
knowledge|知識*;lake|湖泊;lamp|燈;land|土地；降落;language|語言*;large|大的;last|最後的；上一個;late|晚的；遲到的;later|稍後;laugh|笑
lawyer|律師*;lazy|懶惰的;lead|引導；帶領*;leader|領導者*;learn|學習;least|最少的*;leave|離開;left|左邊;leg|腿;lemon|檸檬
lend|借出*;less|較少的*;lesson|課；教訓;let|讓;letter|信；字母;level|程度；等級*;library|圖書館;lie|說謊；躺;life|生活；生命;light|燈光；輕的
like|喜歡；像;line|隊伍；線條;lion|獅子;lip|嘴唇;list|清單；名單;listen|聽;little|小的；很少;live|居住；現場的;living room|客廳;lonely|寂寞的*
long|長的;look|看;lose|遺失；輸;loud|大聲的;love|喜愛;lovely|可愛的;low|低的;lucky|幸運的;lunch|午餐;machine|機器*
mad|瘋狂的；生氣的;magic|魔術；神奇的;mail|郵件;mailman|郵差;main|主要的*;make|製作;man|男人;many|許多的;map|地圖;March|三月
mark|記號；分數;marker|彩色筆；麥克筆;market|市場;married|已婚的*;mask|面具；口罩;math|數學;matter|事情；要緊*;may / might|可以；可能;May|五月;maybe|也許
meal|一餐;mean|意指；吝嗇的;meat|肉;medicine|藥*;medium|中號的*;meet|遇見;meeting|會議;member|成員*;menu|菜單；選單;metro|捷運*
middle|中間;mile|英里;milk|牛奶;million|百萬*;mind|介意；心智*;minute|分鐘;miss|想念；錯過；小姐;mistake|錯誤*;modern|現代化的*;moment|片刻*
Monday|星期一;money|錢;monkey|猴子;month|月份;moon|月亮;more|更多的;morning|早上;mop|拖地；拖把;most|大部分的;mother|母親
motorcycle|機車;mountain|山;mouse|老鼠；滑鼠;mouth|嘴巴;move|移動;movie|電影;Mr.|先生;Mrs.|太太;Ms.|女士;much|許多（不可數）
mud|泥巴;museum|博物館;music|音樂;must|必須;nail|釘子；指甲;name|名字;national|國家的*;nature|自然*;near|在…附近;neck|脖子
need|需要;neighbor|鄰居*;never|從不;new|新的;news|消息；新聞;newspaper|報紙;next|下一個;nice|好的；親切的;night|晚上;nine|九
nineteen|十九;ninety|九十;no|沒有；不是;nobody|沒有人;noise|噪音;noisy|吵鬧的;noodle|麵條;noon|中午;north|北方;nose|鼻子
not|不；不是;note|筆記；紙條;notebook|筆記本;nothing|沒東西；沒事;notice|注意到*;November|十一月;now|現在;number|號碼；數字;nurse|護士;o'clock|…點鐘
October|十月;of|…的;off|離開；關閉;office|辦公室;officer|官員；警官;often|時常;oil|油;OK|可以；好的;old|老的；舊的;on|在…上面
once|一次；曾經;one|一;only|只有;open|打開；開放的;or|或者;orange|柳橙；橘色;order|點餐；秩序*;other|其他的;out|在外;outside|在…外部
over|結束；在…上方;own|自己的；擁有*;p.m.|下午;pack|打包；一包;package|包裹*;page|頁;paint|繪畫；油漆;pair|一雙；一對;pants|長褲;papaya|木瓜
paper|紙;parent|父親；母親;park|公園；停車;part|部分;party|派對;pass|通過；傳遞;past|經過；過去;paste|黏貼；漿糊;pay|付錢;PE|體育
peach|桃子;pear|梨子;pen|原子筆;pencil|鉛筆;people|人們；人民;perhaps|或許*;person|人;pet|寵物;photo|相片;piano|鋼琴
pick|撿拾；挑選;picnic|野餐;picture|圖片；照片;pie|派;piece|片；塊;pig|豬;pin|大頭針;pink|粉紅色;pipe|管子;pizza|披薩
place|地方;plan|計畫;planet|行星*;plant|植物；種植;plate|盤子;play|玩；演奏;player|球員；玩家;playground|操場;please|請;pleasure|樂趣；榮幸*
pocket|口袋;point|指著；重點；得分;police|警察;polite|有禮貌的*;pond|池塘;pool|游泳池;poor|貧窮的；可憐的;pop|流行的；爆開;popcorn|爆米花;popular|受歡迎的*
pork|豬肉;possible|可能的*;post office|郵局;postcard|明信片;pot|鍋子；壺;pound|磅;power|力量；電力*;probably|可能；大概*;practice|練習*;pray|祈禱
prepare|準備*;present|禮物；現在;pretty|漂亮的；非常;price|價格*;prize|獎品；獎金*;problem|問題;program|節目；程式*;proud|驕傲的*;public|公立的；公眾的*;pull|拉
pumpkin|南瓜;puppy|小狗;purple|紫色;push|推;put|放;quarter|一刻鐘；四分之一*;queen|皇后;question|問題;quick|迅速的;quiet|安靜的
quite|相當*;quiz|小考;rabbit|兔子;race|賽跑；種族;radio|收音機;rain|下雨；雨;rainbow|彩虹;rainy|下雨的;raise|舉起；養育*;rat|大老鼠
reach|到達；伸手拿*;read|閱讀;ready|準備好的;real|真的;really|真的；非常;reason|理由*;red|紅色;refrigerator|冰箱*;relative|親戚*;remember|記得*
repeat|重複*;report|報告;reporter|記者;rest|休息；其餘;restaurant|餐廳;restroom|洗手間;rice|米飯;rich|有錢的;ride|騎;right|右邊；正確的
ring|戒指；響鈴;rise|上升*;river|河流;road|道路;robot|機器人;R.O.C.|中華民國;rock|岩石；搖滾;roll|滾動;room|房間；空間;root|根
rope|繩子;rose|玫瑰;round|圓形的;row|划船；一排;rule|規則;ruler|尺;run|跑;sad|悲傷的;safe|安全的;sail|航行
salad|沙拉;sale|特價；出售;salesman|推銷員;salt|鹽;same|相同的;sandwich|三明治;Saturday|星期六;save|節省；拯救;say|說;scared|害怕的*
school|學校;science|科學;scooter|機車;screen|螢幕;sea|海;season|季節;seat|座位;second|第二；秒;secretary|秘書*;see|看見
seed|種子;seesaw|蹺蹺板;seldom|很少*;sell|賣;send|寄送;senior high school|高中;sentence|句子*;September|九月;serious|嚴重的；認真的*;service|服務*
set|一套；設定;seven|七;seventeen|十七;seventy|七十;several|幾個的*;shake|搖動;shape|形狀;share|分享;sharp|尖銳的*;she|她
sheep|綿羊;shine|照耀;ship|船;shirt|襯衫;shoes|鞋子;shop|商店；購物;shopkeeper|店主;short|短的；矮的;shorts|短褲;should|應該
shoulder|肩膀;shout|喊叫;show|表演；展示;shower|淋浴；陣雨;shy|害羞的;sick|生病的;side|旁邊；側面;sidewalk|人行道*;sight|視力；景象*;sign|標誌；簽名
simple|簡單的*;since|自從；既然*;sing|唱歌;singer|歌手;sir|先生；長官;sister|姊妹;sit|坐;six|六;sixteen|十六;sixty|六十
size|尺寸;skirt|裙子;sky|天空;sleep|睡覺;slide|溜滑梯；滑動;slim|苗條的;slow|慢的;small|小的;smart|聰明的;smell|聞起來；氣味
smile|微笑;smoke|煙霧；抽菸;snack|點心;snake|蛇;snow|下雪；雪;snowy|下雪的;so|所以；如此;soccer|足球;socks|襪子;sofa|沙發
soldier|軍人;some|一些;someone|某人;something|某事;sometimes|有時候;somewhere|某處;son|兒子;song|歌曲;soon|不久；即將;sore|疼痛的
sorry|抱歉的;sound|聲音；聽起來;soup|湯;south|南方;space|空間；太空;speak|說;special|特別的*;spell|拼字;spend|花費（錢、時間）*;spider|蜘蛛
spoon|湯匙;sports|運動;spring|春天；泉水;square|正方形；廣場;stairs|樓梯;stamp|郵票;stand|站立;star|星星;start|開始;station|車站；站
stay|停留;steak|牛排;still|仍然;stomach|胃；肚子*;stop|停止;store|商店;story|故事;straight|直的*;strange|奇怪的*;stranger|陌生人*
strawberry|草莓;street|街道;string|細繩;strong|強壯的;student|學生;study|研讀；學習;stupid|笨的;subject|科目；主題*;successful|成功的*;sugar|糖
summer|夏天;sun|太陽;Sunday|星期日;sunny|晴朗的;supermarket|超級市場;sure|確定的;surf|衝浪;surprise|驚訝；使驚訝*;surprised|感到驚訝的*;sweater|毛衣
sweet|甜的;swim|游泳;swing|鞦韆；搖擺;table|桌子;tail|尾巴;Taiwan|臺灣;take|拿；帶走;talk|說話;tall|高的;tape|錄音帶；膠帶
taste|品嚐；味道;taxi|計程車;tea|茶;teach|教導;teacher|教師;team|團隊;teenager|青少年*;telephone|電話;television|電視;tell|告訴
temple|寺廟;ten|十;tennis|網球;terrible|可怕的；糟糕的*;test|考試；測試;than|比…;thank|謝謝;that|那個;the|這；那;theater|戲院；電影院
then|那時；然後;there|那裡;these|這些;they|他們;thick|厚的;thin|瘦的；薄的;thing|事情；東西;think|想；思考;third|第三;thirsty|口渴的
thirteen|十三;thirty|三十;this|這個;those|那些;though|雖然*;thousand|千;three|三;throat|喉嚨*;through|穿過*;throw|丟
Thursday|星期四;ticket|票券;tidy|整潔的;tie|領帶；綁;tiger|老虎;time|時間；次數;tip|小費；訣竅;tired|疲倦的;to|到；往;toast|吐司；乾杯
today|今天;toe|腳趾;together|一起;tomato|番茄;tomorrow|明天;tonight|今晚;too|也；太…;tool|工具;tooth|牙齒;top|頂端
topic|主題*;total|總計*;touch|碰觸;towel|毛巾;town|城鎮;toy|玩具;traffic|交通*;train|火車；訓練;trash|垃圾;treat|請客；對待*
tree|樹;trick|惡作劇；把戲;trip|短程旅行;trouble|麻煩*;truck|卡車;true|真實的;try|嘗試;T-shirt|T恤;Tuesday|星期二;turn|轉動；轉彎
turtle|烏龜;twelve|十二;twenty|二十;twice|兩次;two|二;type|打字；類型;typhoon|颱風*;ugly|醜的;umbrella|雨傘;uncle|伯父；叔叔；舅舅
under|在…之下;understand|了解*;unhappy|不快樂的;uniform|制服*;until|直到*;up|向上;upload|上傳*;USA|美國;use|使用;useful|有用的*
usually|通常*;vacation|假期*;vegetable|蔬菜*;very|非常;video|影片；錄影帶;violin|小提琴;visit|參觀；拜訪;visitor|訪客;voice|聲音*;wait|等待
waiter|男服務生;waitress|女服務生;wake|醒來;walk|走路;wall|牆壁;wallet|皮夾;want|想要;warm|溫暖的;wash|清洗;watch|看；手錶
water|水;watermelon|西瓜;wave|波浪；揮手;way|道路；方法;we|我們;weak|弱的;wear|穿戴;weather|天氣;Wednesday|星期三;week|星期
weekend|週末;welcome|歡迎;well|好地；井;west|西方;wet|濕的;what|什麼;when|何時;where|何處;whether|是否*;which|哪一個
while|當…的時候*;white|白色;who|誰;whose|誰的;why|為什麼;wide|寬的;wife|妻子;will|將會;win|贏;wind|風
window|窗戶;windy|多風的;winter|冬天;wise|明智的*;wish|祝福；希望;with|和；用;without|沒有*;woman|女人;wonderful|極好的*;word|字；單字
work|工作;workbook|作業本;worker|工人;world|世界;worry|擔心;write|寫;writer|作家;wrong|錯誤的;yard|庭院;year|年
yellow|黃色;yes|是;yesterday|昨天;yet|尚未*;you|你；你們;young|年輕的;yummy|好吃的;zebra|斑馬;zero|零;zoo|動物園
`)
  },

  // ─── 👟 耐吉（60 字）───
  {
    id: 'wb-naiji',
    name: '耐吉',
    grade: '美語',
    tag: '進階英文',
    builtin: true,
    words: [
      { en: 'jam', zh: '果醬', star: false },
      { en: 'mash', zh: '壓碎', star: false },
      { en: 'olive oil', zh: '橄欖油', star: false },
      { en: 'flat', zh: '平坦的', star: false },
      { en: 'bowl', zh: '碗', star: false },
      { en: 'toast', zh: '吐司', star: false },
      { en: 'different', zh: '不一樣', star: false },
      { en: 'cornflakes', zh: '玉米片', star: false },
      { en: 'early', zh: '比較早', star: false },
      { en: 'feast', zh: '盛宴', star: true },
      { en: 'sauce', zh: '醬', star: true },
      { en: 'January', zh: '一月', star: false },
      { en: 'February', zh: '二月', star: false },
      { en: 'March', zh: '三月', star: false },
      { en: 'April', zh: '四月', star: false },
      { en: 'May', zh: '五月', star: false },
      { en: 'June', zh: '六月', star: false },
      { en: 'July', zh: '七月', star: false },
      { en: 'August', zh: '八月', star: false },
      { en: 'September', zh: '九月', star: false },
      { en: 'October', zh: '十月', star: false },
      { en: 'November', zh: '十一月', star: false },
      { en: 'December', zh: '十二月', star: false },
      { en: 'pilgrim', zh: '朝聖者；朝聖', star: true },
      { en: 'native', zh: '原生的', star: false },
      { en: 'important', zh: '重要', star: false },
      { en: 'typing', zh: '打字', star: false },
      { en: 'author', zh: '作家', star: false },
      { en: 'arrive', zh: '到達', star: true },
      { en: 'sausages', zh: '香腸', star: false },
      { en: 'instead of', zh: '代替', star: true },
      { en: 'delicious', zh: '美味的', star: true },
      { en: 'appeared', zh: '出現', star: false },
      { en: 'disappeared', zh: '消失', star: true },
      { en: 'spoke', zh: '說', star: false },
      { en: 'enormous', zh: '巨大的', star: true },
      { en: 'a pile of', zh: '一堆', star: false },
      { en: 'laugh', zh: '笑', star: true },
      { en: 'thought', zh: '想法', star: false },
      { en: 'expeditions', zh: '考察', star: true },
      { en: 'record', zh: '記錄', star: false },
      { en: 'location', zh: '地點', star: true },
      { en: 'height', zh: '高度', star: false },
      { en: 'top of', zh: '最高的', star: false },
      { en: 'explorer', zh: '探險家', star: true },
      { en: 'large', zh: '大的', star: false },
      { en: 'include', zh: '包含', star: true },
      { en: 'porter', zh: '搬運工', star: false },
      { en: 'guide', zh: '領隊', star: false },
      { en: 'part of', zh: '一部分', star: false },
      { en: 'equipment', zh: '裝備', star: true },
      { en: 'enough', zh: '足夠的', star: true },
      { en: 'oxygen', zh: '氧氣', star: true },
      { en: 'continue', zh: '繼續', star: true },
      { en: 'climbers', zh: '登山者；爬山的', star: false },
      { en: 'give up', zh: '放棄', star: false },
      { en: 'summit', zh: '頂峰', star: true },
      { en: 'tent', zh: '帳篷', star: false },
      { en: 'melt', zh: '融化', star: true },
      { en: 'solid', zh: '堅固的', star: true },
      { en: 'axe', zh: '斧頭', star: true },
      { en: 'themselves', zh: '他們自己', star: true },
      { en: 'bury', zh: '埋葬', star: true },      
      { en: 'breathe', zh: '呼吸', star: true },      
      { en: 'since', zh: '自從', star: true },            
      { en: 'near', zh: '靠近', star: false },
      { en: 'slept', zh: '睡覺', star: false }
    ]
  },

  // ─── 📘 美語・American Family and Friends 4 (2nd Edition) 全冊 15 課（依 Review 1–5 拆成 5 組，課文延伸單字標記 ⭐）───
  {
    id: 'wb-aff4-u1-3',
    name: 'Family & Friends 4 U1–3',
    grade: '美語',
    tag: '進階英文',
    builtin: true,
    words: [
      // Unit 1: The food here is great! (Core)
      { en: 'server', zh: '服務生', star: false },
      { en: 'uniform', zh: '制服', star: false },
      { en: 'menu', zh: '菜單', star: false },
      { en: 'customer', zh: '顧客', star: false },
      { en: 'bottle of water', zh: '一瓶水', star: false },
      { en: 'cup of coffee', zh: '一杯咖啡', star: false },
      { en: 'glass of milk', zh: '一杯牛奶', star: false },
      { en: 'bowl of soup', zh: '一碗湯', star: false },
      { en: 'plate of salad', zh: '一盤沙拉', star: false },
      // Unit 1: Words in context
      { en: 'beans', zh: '豆子', star: true },
      { en: 'olive oil', zh: '橄欖油', star: true },
      { en: 'toast', zh: '吐司', star: true },
      { en: 'noodles', zh: '麵條', star: true },
      { en: 'coconut', zh: '椰子', star: true },
      { en: 'chili', zh: '辣椒', star: true },
      { en: 'corn', zh: '玉米', star: true },
      { en: 'pancake', zh: '煎餅；鬆餅', star: true },
      // Unit 2: We had a concert (Core)
      { en: 'concert', zh: '音樂會', star: false },
      { en: 'drums', zh: '鼓', star: false },
      { en: 'instruments', zh: '樂器', star: false },
      { en: 'violin', zh: '小提琴', star: false },
      { en: 'audience', zh: '觀眾', star: false },
      { en: 'recorder', zh: '直笛', star: false },
      { en: 'cheer', zh: '歡呼', star: false },
      { en: 'stage', zh: '舞台', star: false },
      { en: 'program', zh: '節目單', star: false },
      { en: 'trumpet', zh: '小號；喇叭', star: false },
      // Unit 2: Words in context
      { en: 'orchestra', zh: '管弦樂團', star: true },
      { en: 'treat', zh: '樂事；款待', star: true },
      { en: 'cymbals', zh: '鈸', star: true },
      { en: 'piece', zh: '樂曲；一首', star: true },
      { en: 'shining', zh: '閃耀的', star: true },
      { en: 'burst', zh: '突然響起；爆發', star: true },
      { en: 'pack up', zh: '收拾打包', star: true },
      // Unit 3: The dinosaur museum (Core)
      { en: 'dinosaur', zh: '恐龍', star: false },
      { en: 'museum', zh: '博物館', star: false },
      { en: 'model', zh: '模型', star: false },
      { en: 'skeleton', zh: '骨骼；骷髏', star: false },
      { en: 'scary', zh: '可怕的', star: false },
      { en: 'scream', zh: '尖叫', star: false },
      { en: 'roar', zh: '吼叫', star: false },
      { en: 'alive', zh: '活著的', star: false },
      { en: 'dead', zh: '死去的', star: false },
      { en: 'robot', zh: '機器人', star: false },
      // Unit 3: Words in context
      { en: 'Earth', zh: '地球', star: true },
      { en: 'scientist', zh: '科學家', star: true },
      { en: 'pattern', zh: '花紋；圖案', star: true },
      { en: 'skin', zh: '皮膚', star: true },
      { en: 'disappear', zh: '消失', star: true },
      { en: 'asteroid', zh: '小行星', star: true },
      { en: 'fall', zh: '掉落；落下', star: true }
    ]
  },

  {
    id: 'wb-aff4-u4-6',
    name: 'Family & Friends 4 U4–6',
    grade: '美語',
    tag: '進階英文',
    builtin: true,
    words: [
      // Unit 4: Whose jacket is this? (Core)
      { en: 'team', zh: '隊伍；團隊', star: false },
      { en: 'jacket', zh: '夾克；外套', star: false },
      { en: 'sneakers', zh: '球鞋；運動鞋', star: false },
      { en: 'trophy', zh: '獎盃', star: false },
      { en: 'player', zh: '選手；球員', star: false },
      { en: 'kick', zh: '踢', star: false },
      { en: 'score a goal', zh: '進球得分', star: false },
      { en: 'racket', zh: '球拍', star: false },
      { en: 'backpack', zh: '後背包', star: false },
      { en: 'win', zh: '贏得', star: false },
      // Unit 4: Words in context
      { en: 'bounce', zh: '彈跳；拍球', star: true },
      { en: 'invent', zh: '發明', star: true },
      { en: 'basket', zh: '籃子', star: true },
      { en: 'court', zh: '球場', star: true },
      { en: 'point', zh: '分數；得分', star: true },
      { en: 'hoop', zh: '籃框', star: true },
      // Unit 5: Go back to the traffic lights (Core)
      { en: 'read a map', zh: '看地圖', star: false },
      { en: 'turn left', zh: '左轉', star: false },
      { en: 'go back', zh: '回去；折返', star: false },
      { en: 'traffic lights', zh: '紅綠燈', star: false },
      { en: 'hurry', zh: '趕快；匆忙', star: false },
      { en: 'traffic circle', zh: '圓環', star: false },
      { en: 'get lost', zh: '迷路', star: false },
      { en: 'turn right', zh: '右轉', star: false },
      { en: 'go straight', zh: '直走', star: false },
      { en: 'gas station', zh: '加油站', star: false },
      // Unit 5: Words in context
      { en: 'shadow', zh: '影子', star: true },
      { en: 'puppet', zh: '木偶；戲偶', star: true },
      { en: 'popular', zh: '受歡迎的', star: true },
      { en: 'event', zh: '活動；事件', star: true },
      { en: 'stick', zh: '木棒；棍子', star: true },
      { en: 'screen', zh: '布幕；螢幕', star: true },
      { en: 'voice', zh: '聲音；嗓音', star: true },
      { en: 'lift up', zh: '舉起；抬起', star: true },
      // Unit 6: The best bed! (Core)
      { en: 'break', zh: '弄壞；打破', star: false },
      { en: 'repair', zh: '修理', star: false },
      { en: 'comfortable', zh: '舒適的', star: false },
      { en: 'hard', zh: '硬的', star: false },
      { en: 'soft', zh: '軟的', star: false },
      { en: 'expensive', zh: '昂貴的', star: false },
      { en: 'cheap', zh: '便宜的', star: false },
      { en: 'wooden', zh: '木頭的', star: false },
      { en: 'metal', zh: '金屬的', star: false },
      { en: 'modern', zh: '現代的', star: false },
      // Unit 6: Words in context
      { en: 'enormous', zh: '巨大的', star: true },
      { en: 'prepare', zh: '準備', star: true },
      { en: 'worry', zh: '擔心', star: true },
      { en: 'deep', zh: '深的', star: true },
      { en: 'share', zh: '分享', star: true },
      { en: 'lazy', zh: '懶惰的', star: true }
    ]
  },

  {
    id: 'wb-aff4-u7-9',
    name: 'Family & Friends 4 U7–9',
    grade: '美語',
    tag: '進階英文',
    builtin: true,
    words: [
      // Unit 7: Will it really happen? (Core)
      { en: 'the future', zh: '未來', star: false },
      { en: 'travel', zh: '旅行', star: false },
      { en: 'satellite', zh: '衛星', star: false },
      { en: 'the moon', zh: '月亮', star: false },
      { en: 'the sun', zh: '太陽', star: false },
      { en: 'planets', zh: '行星', star: false },
      { en: 'rocket', zh: '火箭', star: false },
      { en: 'astronaut', zh: '太空人', star: false },
      { en: 'star', zh: '星星', star: false },
      { en: 'spaceship', zh: '太空船', star: false },
      // Unit 7: Words in context
      { en: 'underwater', zh: '水下的', star: true },
      { en: 'submarines', zh: '潛水艇', star: true },
      { en: 'underground', zh: '地下的', star: true },
      { en: 'control', zh: '控制', star: true },
      { en: 'energy', zh: '能源；能量', star: true },
      { en: 'virtual reality', zh: '虛擬實境', star: true },
      { en: 'pills', zh: '藥丸', star: true },
      { en: 'power', zh: '電力；動力', star: true },
      // Unit 8: How much time do we have? (Core)
      { en: 'money', zh: '錢', star: false },
      { en: 'passenger', zh: '乘客', star: false },
      { en: 'arrivals', zh: '入境處；抵達', star: false },
      { en: 'departures', zh: '出境處；出發', star: false },
      { en: 'luggage', zh: '行李', star: false },
      { en: 'passport', zh: '護照', star: false },
      { en: 'suitcase', zh: '行李箱', star: false },
      { en: 'magazine', zh: '雜誌', star: false },
      { en: 'newspaper', zh: '報紙', star: false },
      { en: 'coin', zh: '硬幣', star: false },
      // Unit 8: Words in context
      { en: 'unusual', zh: '不尋常的', star: true },
      { en: 'journey', zh: '旅程', star: true },
      { en: 'hotel', zh: '飯店；旅館', star: true },
      { en: 'disappointed', zh: '失望的', star: true },
      { en: 'fireworks', zh: '煙火', star: true },
      { en: 'fair', zh: '遊樂市集；園遊會', star: true },
      // Unit 9: Something new to watch! (Core)
      { en: 'cartoon', zh: '卡通', star: false },
      { en: 'radio', zh: '收音機', star: false },
      { en: 'camcorder', zh: '攝影機', star: false },
      { en: 'the news', zh: '新聞', star: false },
      { en: 'documentary', zh: '紀錄片', star: false },
      { en: 'channel', zh: '頻道', star: false },
      { en: 'advertisement', zh: '廣告', star: false },
      { en: 'remote control', zh: '遙控器', star: false },
      { en: 'TV show', zh: '電視節目', star: false },
      { en: 'cell phone', zh: '手機', star: false },
      // Unit 9: Words in context
      { en: 'live', zh: '現場直播的', star: true },
      { en: 'poor', zh: '可憐的；貧窮的', star: true },
      { en: 'ticket', zh: '門票；票券', star: true },
      { en: 'stadium', zh: '體育場', star: true },
      { en: 'play tricks on', zh: '捉弄；惡作劇', star: true },
      { en: 'explore', zh: '探索', star: true }
    ]
  },

  {
    id: 'wb-aff4-u10-12',
    name: 'Family & Friends 4 U10–12',
    grade: '美語',
    tag: '進階英文',
    builtin: true,
    words: [
      // Unit 10: I've printed my homework (Core)
      { en: 'printer', zh: '印表機', star: false },
      { en: 'screen', zh: '螢幕', star: false },
      { en: 'mouse', zh: '滑鼠', star: false },
      { en: 'log on', zh: '登入', star: false },
      { en: 'speakers', zh: '喇叭；音響', star: false },
      { en: 'click on', zh: '點選；點擊', star: false },
      { en: 'save a document', zh: '儲存文件', star: false },
      { en: 'memory stick', zh: '隨身碟', star: false },
      { en: 'search the Internet', zh: '搜尋網路', star: false },
      // Unit 10: Words in context
      { en: 'type the email address', zh: '輸入電子郵件地址', star: true },
      { en: 'subject', zh: '信件主旨', star: true },
      { en: 'attach a photo', zh: '附加照片', star: true },
      { en: 'send a message', zh: '傳送訊息', star: true },
      // Unit 11: Have you ever been…? (Core)
      { en: 'town', zh: '城鎮', star: false },
      { en: 'ocean', zh: '海洋', star: false },
      { en: 'volcano', zh: '火山', star: false },
      { en: 'village', zh: '村莊', star: false },
      { en: 'oasis', zh: '綠洲', star: false },
      { en: 'rainforest', zh: '雨林', star: false },
      { en: 'capital city', zh: '首都', star: false },
      { en: 'desert', zh: '沙漠', star: false },
      { en: 'island', zh: '島嶼', star: false },
      { en: 'cave', zh: '洞穴', star: false },
      // Unit 11: Words in context
      { en: 'location', zh: '位置；地點', star: true },
      { en: 'height', zh: '高度', star: true },
      { en: 'oxygen', zh: '氧氣', star: true },
      { en: 'expedition', zh: '探險隊；遠征', star: true },
      { en: 'summit', zh: '山頂；頂峰', star: true },
      { en: 'equipment', zh: '裝備；設備', star: true },
      { en: 'frozen', zh: '結冰的；冷凍的', star: true },
      { en: 'melt', zh: '融化', star: true },
      // Unit 12: What's the matter? (Core)
      { en: 'a headache', zh: '頭痛', star: false },
      { en: 'feel sick', zh: '覺得不舒服', star: false },
      { en: 'feel dizzy', zh: '頭暈', star: false },
      { en: 'a cold', zh: '感冒', star: false },
      { en: 'a cough', zh: '咳嗽', star: false },
      { en: 'an earache', zh: '耳朵痛', star: false },
      { en: 'a stomach ache', zh: '肚子痛', star: false },
      { en: 'a sore throat', zh: '喉嚨痛', star: false },
      { en: 'take medicine', zh: '吃藥', star: false },
      // Unit 12: Words in context
      { en: 'healthy', zh: '健康的', star: true },
      { en: 'fit', zh: '健壯的；體格好的', star: true },
      { en: 'energy', zh: '活力；能量', star: true },
      { en: 'chips', zh: '洋芋片', star: true },
      { en: 'sugar', zh: '糖', star: true },
      { en: 'cabbage', zh: '高麗菜', star: true },
      { en: 'calcium', zh: '鈣質', star: true },
      { en: 'sardine', zh: '沙丁魚', star: true }
    ]
  },

  {
    id: 'wb-aff4-u13-15',
    name: 'Family & Friends 4 U13–15',
    grade: '美語',
    tag: '進階英文',
    builtin: true,
    words: [
      // Unit 13: Can you help me? (Core)
      { en: 'smoothie', zh: '果昔；冰沙', star: false },
      { en: 'milk', zh: '牛奶', star: false },
      { en: 'fridge', zh: '冰箱', star: false },
      { en: 'pour', zh: '倒（液體）', star: false },
      { en: 'blender', zh: '果汁機', star: false },
      { en: 'strawberry', zh: '草莓', star: false },
      { en: 'chop', zh: '切碎；剁', star: false },
      { en: 'lid', zh: '蓋子', star: false },
      { en: 'mango', zh: '芒果', star: false },
      { en: 'peel', zh: '削皮；剝皮', star: false },
      // Unit 13: Words in context
      { en: 'hero', zh: '英雄', star: true },
      { en: 'earthquake', zh: '地震', star: true },
      { en: 'collapse', zh: '倒塌；崩塌', star: true },
      { en: 'carry', zh: '搬運；背負', star: true },
      { en: 'smoke', zh: '煙；煙霧', star: true },
      { en: 'asleep', zh: '睡著的', star: true },
      // Unit 14: We were fishing (Core)
      { en: 'mother-in-law', zh: '婆婆；岳母', star: false },
      { en: 'father-in-law', zh: '公公；岳父', star: false },
      { en: 'wife', zh: '妻子', star: false },
      { en: 'husband', zh: '丈夫', star: false },
      { en: 'son', zh: '兒子', star: false },
      { en: 'daughter', zh: '女兒', star: false },
      { en: 'niece', zh: '姪女；外甥女', star: false },
      { en: 'nephew', zh: '姪子；外甥', star: false },
      // Unit 14: Words in context
      { en: 'relatives', zh: '親戚', star: true },
      { en: 'toddler', zh: '學步幼兒', star: true },
      { en: 'normal', zh: '正常的；平常的', star: true },
      { en: 'cute', zh: '可愛的', star: true },
      { en: 'squeeze', zh: '擠；壓緊', star: true },
      { en: 'line', zh: '排隊；隊伍', star: true },
      { en: 'stay in touch', zh: '保持聯絡', star: true },
      { en: 'miss someone', zh: '想念某人', star: true },
      // Unit 15: Good news, bad news (Core)
      { en: 'boss', zh: '老闆', star: false },
      { en: 'office', zh: '辦公室', star: false },
      { en: 'builder', zh: '建築工人', star: false },
      { en: 'vet', zh: '獸醫', star: false },
      { en: 'journalist', zh: '記者', star: false },
      { en: 'secretary', zh: '秘書', star: false },
      { en: 'dentist', zh: '牙醫', star: false },
      { en: 'receptionist', zh: '櫃台接待員', star: false },
      { en: 'mechanic', zh: '修車技師', star: false },
      { en: 'author', zh: '作家；作者', star: false },
      // Unit 15: Words in context
      { en: 'fisherman', zh: '漁夫', star: true },
      { en: 'speak', zh: '說話', star: true },
      { en: 'silly', zh: '傻的；愚蠢的', star: true },
      { en: 'surprised', zh: '驚訝的', star: true },
      { en: 'sausage', zh: '香腸', star: true },
      { en: 'delicious', zh: '美味的', star: true },
      { en: 'wish for', zh: '許願；期盼', star: true },
      { en: 'pull', zh: '拉', star: true }
    ]
  },

  // ─── 📗 美語・American Family and Friends 3 (2nd Edition) 全冊 15 課（依 Review 1–5 拆成 5 組，依官方單字表整理）───
  {
    id: 'wb-aff3-u1-3',
    name: 'Family & Friends 3 U1–3',
    grade: '美語',
    tag: '進階英文',
    builtin: true,
    words: [
      { en: 'Australia', zh: '澳洲', star: false },
      { en: 'Brazil', zh: '巴西', star: false },
      { en: 'Egypt', zh: '埃及', star: false },
      { en: 'Russia', zh: '俄羅斯', star: false },
      { en: 'Spain', zh: '西班牙', star: false },
      { en: 'Thailand', zh: '泰國', star: false },
      { en: 'the UK', zh: '英國', star: false },
      { en: 'the USA', zh: '美國', star: false },
      { en: 'season', zh: '季節', star: false },
      { en: 'spring', zh: '春天', star: false },
      { en: 'summer', zh: '夏天', star: false },
      { en: 'fall', zh: '秋天', star: false },
      { en: 'winter', zh: '冬天', star: false },
      { en: 'garden', zh: '花園', star: false },
      { en: 'ride a bike', zh: '騎腳踏車', star: false },
      { en: 'cook', zh: '烹飪；做菜', star: false },
      { en: 'do gymnastics', zh: '做體操', star: false },
      { en: 'fish', zh: '釣魚', star: false },
      { en: 'paint', zh: '畫畫', star: false },
      { en: 'play basketball', zh: '打籃球', star: false },
      { en: 'play chess', zh: '下西洋棋', star: false },
      { en: 'play the guitar', zh: '彈吉他', star: false },
      { en: 'play the piano', zh: '彈鋼琴', star: false },
      { en: 'play volleyball', zh: '打排球', star: false },
      { en: 'read comics', zh: '看漫畫', star: false },
      { en: 'shop', zh: '購物', star: false },
      { en: 'skateboard', zh: '玩滑板', star: false },
      { en: 'take photos', zh: '拍照', star: false },
      { en: 'visit family', zh: '拜訪家人', star: false },
      { en: 'badges', zh: '徽章', star: false },
      { en: 'camera', zh: '相機', star: false },
      { en: 'CD player', zh: 'CD 播放機', star: false },
      { en: 'comics', zh: '漫畫書', star: false },
      { en: 'computer', zh: '電腦', star: false },
      { en: 'DVD player', zh: 'DVD 播放機', star: false },
      { en: 'MP3 player', zh: 'MP3 播放機', star: false },
      { en: 'postcards', zh: '明信片', star: false },
      { en: 'posters', zh: '海報', star: false },
      { en: 'shells', zh: '貝殼', star: false },
      { en: 'stickers', zh: '貼紙', star: false },
      { en: 'turn on', zh: '打開', star: false },
      { en: 'turn off', zh: '關掉', star: false },
      { en: 'TV', zh: '電視', star: false },
      { en: 'park', zh: '公園', star: false }
    ]
  },

  {
    id: 'wb-aff3-u4-6',
    name: 'Family & Friends 3 U4–6',
    grade: '美語',
    tag: '進階英文',
    builtin: true,
    words: [
      { en: 'beautiful', zh: '美麗的', star: false },
      { en: 'clean', zh: '乾淨的', star: false },
      { en: 'dangerous', zh: '危險的', star: false },
      { en: 'dive', zh: '潛水', star: false },
      { en: 'kayak', zh: '划獨木舟', star: false },
      { en: 'polluted', zh: '受汙染的', star: false },
      { en: 'safe', zh: '安全的', star: false },
      { en: 'sail', zh: '航行；駕帆船', star: false },
      { en: 'snorkel', zh: '浮潛', star: false },
      { en: 'surf', zh: '衝浪', star: false },
      { en: 'swim', zh: '游泳', star: false },
      { en: 'ugly', zh: '醜陋的', star: false },
      { en: 'waterski', zh: '滑水', star: false },
      { en: 'windsurf', zh: '風帆衝浪', star: false },
      { en: 'camel', zh: '駱駝', star: false },
      { en: 'crocodile', zh: '鱷魚', star: false },
      { en: 'flamingo', zh: '紅鶴', star: false },
      { en: 'kangaroo', zh: '袋鼠', star: false },
      { en: 'lizard', zh: '蜥蜴', star: false },
      { en: 'monkey', zh: '猴子', star: false },
      { en: 'penguin', zh: '企鵝', star: false },
      { en: 'zebra', zh: '斑馬', star: false },
      { en: 'funny', zh: '好笑的', star: false },
      { en: 'scared', zh: '害怕的', star: false },
      { en: 'horse', zh: '馬', star: false },
      { en: 'shark', zh: '鯊魚', star: false },
      { en: 'yawn', zh: '打哈欠', star: false },
      { en: 'on the weekend', zh: '在週末', star: false },
      { en: 'brush my hair', zh: '梳頭髮', star: false },
      { en: 'brush my teeth', zh: '刷牙', star: false },
      { en: 'catch the bus', zh: '趕公車', star: false },
      { en: 'every day', zh: '每天', star: false },
      { en: 'finally', zh: '最後；終於', star: false },
      { en: 'first', zh: '首先', star: false },
      { en: 'get dressed', zh: '穿好衣服', star: false },
      { en: 'get up', zh: '起床', star: false },
      { en: 'take a shower', zh: '洗澡', star: false },
      { en: 'have breakfast', zh: '吃早餐', star: false },
      { en: 'next', zh: '接下來', star: false },
      { en: 'then', zh: '然後', star: false },
      { en: 'walk to school', zh: '走路上學', star: false }
    ]
  },

  {
    id: 'wb-aff3-u7-9',
    name: 'Family & Friends 3 U7–9',
    grade: '美語',
    tag: '進階英文',
    builtin: true,
    words: [
      { en: 'actor', zh: '演員', star: false },
      { en: 'café', zh: '咖啡館', star: false },
      { en: 'movie theater', zh: '電影院', star: false },
      { en: 'clown', zh: '小丑', star: false },
      { en: 'concert', zh: '音樂會', star: false },
      { en: 'cow', zh: '乳牛', star: false },
      { en: 'movie', zh: '電影', star: false },
      { en: 'flower', zh: '花', star: false },
      { en: 'library', zh: '圖書館', star: false },
      { en: 'museum', zh: '博物館', star: false },
      { en: 'playground', zh: '遊樂場', star: false },
      { en: 'shopping mall', zh: '購物中心', star: false },
      { en: 'singer', zh: '歌手', star: false },
      { en: 'sports center', zh: '運動中心', star: false },
      { en: 'swimming pool', zh: '游泳池', star: false },
      { en: 'theater', zh: '劇院', star: false },
      { en: 'pants', zh: '褲子', star: false },
      { en: 'adult', zh: '成年人', star: false },
      { en: 'belt', zh: '腰帶', star: false },
      { en: 'bread', zh: '麵包', star: false },
      { en: 'butter', zh: '奶油', star: false },
      { en: 'cereal', zh: '麥片', star: false },
      { en: 'cheese', zh: '起司', star: false },
      { en: 'child', zh: '孩童', star: false },
      { en: 'cucumber', zh: '小黃瓜', star: false },
      { en: 'lemon', zh: '檸檬', star: false },
      { en: 'meat', zh: '肉', star: false },
      { en: 'melon', zh: '甜瓜', star: false },
      { en: 'onion', zh: '洋蔥', star: false },
      { en: 'pasta', zh: '義大利麵', star: false },
      { en: 'peas', zh: '豌豆', star: false },
      { en: 'pepper', zh: '胡椒', star: false },
      { en: 'potato', zh: '馬鈴薯', star: false },
      { en: 'salt', zh: '鹽', star: false },
      { en: 'bridge', zh: '橋', star: false },
      { en: 'building', zh: '建築物', star: false },
      { en: 'camp', zh: '露營', star: false },
      { en: 'country', zh: '國家；鄉村', star: false },
      { en: 'deep', zh: '深的', star: false },
      { en: 'high', zh: '高的', star: false },
      { en: 'lake', zh: '湖', star: false },
      { en: 'long', zh: '長的', star: false },
      { en: 'mountain', zh: '山', star: false },
      { en: 'ocean', zh: '海洋', star: false },
      { en: 'old', zh: '老的；舊的', star: false },
      { en: 'plant', zh: '植物', star: false },
      { en: 'pond', zh: '池塘', star: false },
      { en: 'river', zh: '河流', star: false },
      { en: 'sand', zh: '沙子', star: false },
      { en: 'tent', zh: '帳篷', star: false },
      { en: 'waterfall', zh: '瀑布', star: false },
      { en: 'wide', zh: '寬的', star: false }
    ]
  },

  {
    id: 'wb-aff3-u10-12',
    name: 'Family & Friends 3 U10–12',
    grade: '美語',
    tag: '進階英文',
    builtin: true,
    words: [
      { en: 'trash can', zh: '垃圾桶', star: false },
      { en: 'case', zh: '箱子；盒子', star: false },
      { en: 'catch', zh: '接住；抓住', star: false },
      { en: 'chase', zh: '追逐', star: false },
      { en: 'cross', zh: '穿越；越過', star: false },
      { en: 'fountain', zh: '噴泉', star: false },
      { en: 'grass', zh: '草地', star: false },
      { en: 'laugh', zh: '大笑', star: false },
      { en: 'litter', zh: '垃圾；亂丟垃圾', star: false },
      { en: 'meet', zh: '遇見；會面', star: false },
      { en: 'path', zh: '小徑', star: false },
      { en: 'race', zh: '賽跑；比賽', star: false },
      { en: 'rain', zh: '雨', star: false },
      { en: 'shout', zh: '大喊', star: false },
      { en: 'train', zh: '火車', star: false },
      { en: 'tray', zh: '托盤', star: false },
      { en: 'trees', zh: '樹木', star: false },
      { en: 'along', zh: '沿著', star: false },
      { en: 'at the top of', zh: '在……頂端', star: false },
      { en: 'between', zh: '在……之間', star: false },
      { en: 'bus', zh: '公車', star: false },
      { en: 'dream', zh: '夢；夢想', star: false },
      { en: 'ferry', zh: '渡輪', star: false },
      { en: 'green', zh: '綠色的', star: false },
      { en: 'happy', zh: '快樂的', star: false },
      { en: 'helicopter', zh: '直升機', star: false },
      { en: 'ice cream', zh: '冰淇淋', star: false },
      { en: 'in the middle of', zh: '在……中間', star: false },
      { en: 'inside', zh: '在裡面', star: false },
      { en: 'jelly', zh: '果凍', star: false },
      { en: 'plane', zh: '飛機', star: false },
      { en: 'queen', zh: '皇后；女王', star: false },
      { en: 'taxi', zh: '計程車', star: false },
      { en: 'through', zh: '穿過', star: false },
      { en: 'tram', zh: '電車', star: false },
      { en: 'popsicle', zh: '冰棒', star: false },
      { en: 'cheerful', zh: '開朗的', star: false },
      { en: 'dry', zh: '乾的', star: false },
      { en: 'friendly', zh: '友善的', star: false },
      { en: 'generous', zh: '慷慨的', star: false },
      { en: 'handsome', zh: '英俊的', star: false },
      { en: 'light', zh: '輕的；明亮的', star: false },
      { en: 'mean', zh: '吝嗇的；刻薄的', star: false },
      { en: 'miserable', zh: '悲慘的；難過的', star: false },
      { en: 'pretty', zh: '漂亮的', star: false },
      { en: 'relaxed', zh: '放鬆的', star: false },
      { en: 'shine', zh: '照耀；發光', star: false },
      { en: 'shy', zh: '害羞的', star: false },
      { en: 'smile', zh: '微笑', star: false },
      { en: 'soft', zh: '柔軟的', star: false },
      { en: 'worried', zh: '擔心的', star: false },
      { en: 'young', zh: '年輕的', star: false }
    ]
  },

  {
    id: 'wb-aff3-u13-15',
    name: 'Family & Friends 3 U13–15',
    grade: '美語',
    tag: '進階英文',
    builtin: true,
    words: [
      { en: 'coat', zh: '外套', star: false },
      { en: 'difficult', zh: '困難的', star: false },
      { en: 'easy', zh: '容易的', star: false },
      { en: 'elbow', zh: '手肘', star: false },
      { en: 'finish', zh: '完成；結束', star: false },
      { en: 'hard', zh: '堅硬的', star: false },
      { en: 'hate', zh: '討厭', star: false },
      { en: 'heavy', zh: '重的', star: false },
      { en: 'live', zh: '居住', star: false },
      { en: 'love', zh: '愛；喜愛', star: false },
      { en: 'nose', zh: '鼻子', star: false },
      { en: 'snow', zh: '雪', star: false },
      { en: 'start', zh: '開始', star: false },
      { en: 'use', zh: '使用', star: false },
      { en: 'want', zh: '想要', star: false },
      { en: 'tune', zh: '曲調', star: false },
      { en: 'apron', zh: '圍裙', star: false },
      { en: 'backpack', zh: '後背包', star: false },
      { en: 'blue', zh: '藍色的', star: false },
      { en: 'boot', zh: '靴子', star: false },
      { en: 'calculator', zh: '計算機', star: false },
      { en: 'dictionary', zh: '字典', star: false },
      { en: 'frying pan', zh: '平底鍋', star: false },
      { en: 'glue', zh: '膠水', star: false },
      { en: 'have lessons', zh: '上課', star: false },
      { en: 'lunch box', zh: '便當盒', star: false },
      { en: 'matches', zh: '火柴', star: false },
      { en: 'moon', zh: '月亮', star: false },
      { en: 'paint (n)', zh: '顏料', star: false },
      { en: 'paintbrush', zh: '畫筆', star: false },
      { en: 'gym clothes', zh: '體育服', star: false },
      { en: 'rope', zh: '繩子', star: false },
      { en: 'sleeping bag', zh: '睡袋', star: false },
      { en: 'flashlight', zh: '手電筒', star: false },
      { en: 'book', zh: '書', star: false },
      { en: 'cook (n)', zh: '廚師', star: false },
      { en: 'good', zh: '好的', star: false },
      { en: 'hairbrush', zh: '髮梳', star: false },
      { en: 'hat', zh: '帽子', star: false },
      { en: 'hood', zh: '連帽；風帽', star: false },
      { en: 'later', zh: '稍後', star: false },
      { en: 'next week', zh: '下週', star: false },
      { en: 'shampoo', zh: '洗髮精', star: false },
      { en: 'soap', zh: '肥皂', star: false },
      { en: 'soon', zh: '很快；不久', star: false },
      { en: 'suitcase', zh: '行李箱', star: false },
      { en: 'sunscreen', zh: '防曬乳', star: false },
      { en: 'this afternoon', zh: '今天下午', star: false },
      { en: 'tomorrow', zh: '明天', star: false },
      { en: 'tonight', zh: '今晚', star: false },
      { en: 'toothbrush', zh: '牙刷', star: false },
      { en: 'toothpaste', zh: '牙膏', star: false },
      { en: 'towel', zh: '毛巾', star: false },
      { en: 'wood', zh: '木頭', star: false },
      { en: 'wool', zh: '羊毛', star: false }
    ]
  },


  // ─── 🍎 看圖學英文（50 個大圖示單字）───
  {
    id: 'wb-k-pic',
    name: '🍎 看圖學英文',
    grade: '大班',
    tag: '幼稚園',
    kind: 'picture',
    builtin: true,
    words: [
      // 可愛動物 (12)
      { en: 'cat', zh: '🐱 貓咪', icon: '🐱', star: true },
      { en: 'dog', zh: '🐶 小狗', icon: '🐶', star: true },
      { en: 'bird', zh: '🐦 小鳥', icon: '🐦', star: false },
      { en: 'fish', zh: '🐟 小魚', icon: '🐟', star: false },
      { en: 'duck', zh: '🦆 小鴨', icon: '🦆', star: false },
      { en: 'pig', zh: '🐷 小豬', icon: '🐷', star: false },
      { en: 'cow', zh: '🐮 乳牛', icon: '🐮', star: false },
      { en: 'bear', zh: '🐻 小熊', icon: '🐻', star: true },
      { en: 'lion', zh: '🦁 獅子', icon: '🦁', star: true },
      { en: 'rabbit', zh: '🐰 兔子', icon: '🐰', star: true },
      { en: 'monkey', zh: '🐵 猴子', icon: '🐵', star: false },
      { en: 'frog', zh: '🐸 青蛙', icon: '🐸', star: false },
      // 水果美食 (12)
      { en: 'apple', zh: '🍎 蘋果', icon: '🍎', star: true },
      { en: 'banana', zh: '🍌 香蕉', icon: '🍌', star: true },
      { en: 'grape', zh: '🍇 葡萄', icon: '🍇', star: false },
      { en: 'orange', zh: '🍊 橘子', icon: '🍊', star: false },
      { en: 'strawberry', zh: '🍓 草莓', icon: '🍓', star: true },
      { en: 'watermelon', zh: '🍉 西瓜', icon: '🍉', star: true },
      { en: 'cake', zh: '🎂 蛋糕', icon: '🎂', star: false },
      { en: 'pizza', zh: '🍕 披薩', icon: '🍕', star: false },
      { en: 'egg', zh: '🥚 雞蛋', icon: '🥚', star: false },
      { en: 'milk', zh: '🥛 牛奶', icon: '🥛', star: false },
      { en: 'bread', zh: '🍞 麵包', icon: '🍞', star: false },
      { en: 'cookie', zh: '🍪 餅乾', icon: '🍪', star: false },
      // 顏色與自然 (12)
      { en: 'red', zh: '🔴 紅色', icon: '🔴', star: true },
      { en: 'blue', zh: '🔵 藍色', icon: '🔵', star: true },
      { en: 'yellow', zh: '🟡 黃色', icon: '🟡', star: false },
      { en: 'green', zh: '🟢 綠色', icon: '🟢', star: false },
      { en: 'sun', zh: '☀️ 太陽', icon: '☀️', star: true },
      { en: 'moon', zh: '🌙 月亮', icon: '🌙', star: false },
      { en: 'star', zh: '🌟 星星', icon: '🌟', star: true },
      { en: 'rain', zh: '🌧️ 下雨', icon: '🌧️', star: false },
      { en: 'flower', zh: '🌸 花朵', icon: '🌸', star: false },
      { en: 'tree', zh: '🌳 大樹', icon: '🌳', star: false },
      { en: 'fire', zh: '🔥 火焰', icon: '🔥', star: false },
      { en: 'snow', zh: '❄️ 雪花', icon: '❄️', star: false },
      // 交通、日常與數字 (14)
      { en: 'car', zh: '🚗 汽車', icon: '🚗', star: true },
      { en: 'bus', zh: '🚌 公車', icon: '🚌', star: false },
      { en: 'train', zh: '🚂 火車', icon: '🚂', star: false },
      { en: 'bike', zh: '🚲 腳踏車', icon: '🚲', star: false },
      { en: 'plane', zh: '✈️ 飛機', icon: '✈️', star: true },
      { en: 'boat', zh: '⛵ 小船', icon: '⛵', star: false },
      { en: 'book', zh: '📖 書本', icon: '📖', star: false },
      { en: 'ball', zh: '⚽ 球', icon: '⚽', star: false },
      { en: 'hat', zh: '🎩 帽子', icon: '🎩', star: false },
      { en: 'shoe', zh: '👟 鞋子', icon: '👟', star: false },
      { en: 'house', zh: '🏠 房子', icon: '🏠', star: false },
      { en: 'heart', zh: '❤️ 愛心', icon: '❤️', star: false },
      { en: 'one', zh: '1️⃣ 數字一', icon: '1️⃣', star: false },
      { en: 'five', zh: '5️⃣ 數字五', icon: '5️⃣', star: false }
    ]
  },

  // ─── ➕ 1–10 加法（動態無限出題，純加法入門版）───
  {
    id: 'wb-math-add10',
    name: '➕ 1–10 加法',
    grade: '大班',
    tag: '幼稚園',
    kind: 'math',
    mathMode: 'add10',
    builtin: true,
    words: [
      { en: '1 + 2 = ?', zh: '3', star: false },
      { en: '3 + 4 = ?', zh: '7', star: false },
      { en: '5 + 3 = ?', zh: '8', star: false },
      { en: '6 + 4 = ?', zh: '10', star: false }
    ]
  },

  // ─── ➖ 10 以內減法（動態無限出題，純數字版）───
  {
    id: 'wb-math-k',
    name: '➖ 10 以內減法',
    grade: '大班',
    tag: '幼稚園',
    kind: 'math',
    mathMode: 'sub10',
    builtin: true,
    words: [
      { en: '7 - 4 = ?', zh: '3', star: false },
      { en: '10 - 2 = ?', zh: '8', star: false },
      { en: '8 - 3 = ?', zh: '5', star: false },
      { en: '9 - 4 = ?', zh: '5', star: false }
    ]
  },

  // ─── 🕐 認識時鐘（整點與半點・雙向出題）───
  {
    id: 'wb-clock-k',
    name: '🕐 認識時鐘',
    grade: '大班',
    tag: '幼稚園',
    kind: 'clock',
    clockMode: 'k30',
    builtin: true,
    words: [
      { en: '3:00', zh: '3點整', star: false },
      { en: '6:30', zh: '6點半', star: false },
      { en: '9:00', zh: '9點整', star: false },
      { en: '12:30', zh: '12點半', star: false }
    ]
  },

  // ─── 🕒 進階時鐘（5分刻度・雙向出題）───
  {
    id: 'wb-clock-5m',
    name: '🕒 進階時鐘',
    grade: '大班',
    tag: '幼稚園',
    kind: 'clock',
    clockMode: 'k5',
    builtin: true,
    words: [
      { en: '2:10', zh: '2點10分', star: false },
      { en: '5:35', zh: '5點35分', star: false },
      { en: '8:20', zh: '8點20分', star: false },
      { en: '11:45', zh: '11點45分', star: false }
    ]
  },

  // ─── ㄅ 注音符號（聽音選注音，動態無限出題）───
  {
    id: 'wb-zhuyin-k',
    name: '🔤 注音符號',
    grade: '大班',
    tag: '幼稚園',
    kind: 'math',
    mathMode: 'zhuyin',
    builtin: true,
    words: [
      { en: 'ㄅ', zh: '波', star: false },
      { en: 'ㄇ', zh: '摸', star: false },
      { en: 'ㄚ', zh: '阿', star: false },
      { en: 'ㄧ', zh: '衣', star: false }
    ]
  },

  // ─── ➕ 20 以內加法（動態無限出題，幼小銜接）───
  {
    id: 'wb-math-20',
    name: '➕ 20 以內加法',
    grade: '大班',
    tag: '幼稚園',
    kind: 'math',
    mathMode: 'add20',
    builtin: true,
    words: [
      { en: '8 + 5 = ?', zh: '13', star: false },
      { en: '9 + 6 = ?', zh: '15', star: false },
      { en: '7 + 9 = ?', zh: '16', star: false },
      { en: '12 + 5 = ?', zh: '17', star: false }
    ]
  },

  // ─── ➖ 20 以內減法（動態無限出題，幼小銜接）───
  {
    id: 'wb-math-sub20',
    name: '➖ 20 以內減法',
    grade: '大班',
    tag: '幼稚園',
    kind: 'math',
    mathMode: 'sub20',
    builtin: true,
    words: [
      { en: '14 - 6 = ?', zh: '8', star: false },
      { en: '17 - 9 = ?', zh: '8', star: false },
      { en: '12 - 5 = ?', zh: '7', star: false },
      { en: '20 - 8 = ?', zh: '12', star: false }
    ]
  }
];

function buildMathDistractors(ans, minVal, maxVal) {
  const pool = new Set([ans]);
  const deltas = [-3, -2, -1, 1, 2, 3, 4, -4];
  for (let i = deltas.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deltas[i], deltas[j]] = [deltas[j], deltas[i]];
  }
  for (const d of deltas) {
    if (pool.size >= 4) break;
    const cand = ans + d;
    if (cand >= minVal && cand <= maxVal) pool.add(cand);
  }
  let fallback = minVal;
  while (pool.size < 4) {
    if (!pool.has(fallback)) pool.add(fallback);
    fallback++;
  }
  const arr = Array.from(pool);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// 注音符號 37 個＋唸讀示範字（聲母配 ㄛ/ㄜ/ㄧ 等基本韻；TTS 唸整個字，孩子辨認開頭聲音）
export const ZHUYIN_SYMBOLS = [
  { sym: 'ㄅ', say: '波', group: 'lip' }, { sym: 'ㄆ', say: '坡', group: 'lip' },
  { sym: 'ㄇ', say: '摸', group: 'lip' }, { sym: 'ㄈ', say: '佛', group: 'lip' },
  { sym: 'ㄉ', say: '德', group: 'tip' }, { sym: 'ㄊ', say: '特', group: 'tip' },
  { sym: 'ㄋ', say: '訥', group: 'tip' }, { sym: 'ㄌ', say: '勒', group: 'tip' },
  { sym: 'ㄍ', say: '哥', group: 'back' }, { sym: 'ㄎ', say: '科', group: 'back' },
  { sym: 'ㄏ', say: '喝', group: 'back' },
  { sym: 'ㄐ', say: '雞', group: 'palate' }, { sym: 'ㄑ', say: '七', group: 'palate' },
  { sym: 'ㄒ', say: '西', group: 'palate' },
  { sym: 'ㄓ', say: '知', group: 'curl' }, { sym: 'ㄔ', say: '吃', group: 'curl' },
  { sym: 'ㄕ', say: '詩', group: 'curl' }, { sym: 'ㄖ', say: '日', group: 'curl' },
  { sym: 'ㄗ', say: '資', group: 'flat' }, { sym: 'ㄘ', say: '雌', group: 'flat' },
  { sym: 'ㄙ', say: '思', group: 'flat' },
  { sym: 'ㄧ', say: '衣', group: 'vowel' }, { sym: 'ㄨ', say: '屋', group: 'vowel' },
  { sym: 'ㄩ', say: '魚', group: 'vowel' }, { sym: 'ㄚ', say: '阿', group: 'vowel' },
  { sym: 'ㄛ', say: '喔', group: 'vowel' }, { sym: 'ㄜ', say: '鵝', group: 'vowel' },
  { sym: 'ㄝ', say: '耶', group: 'vowel' }, { sym: 'ㄞ', say: '哀', group: 'vowel' },
  { sym: 'ㄟ', say: '欸', group: 'vowel' }, { sym: 'ㄠ', say: '熬', group: 'vowel' },
  { sym: 'ㄡ', say: '歐', group: 'vowel' }, { sym: 'ㄢ', say: '安', group: 'vowel' },
  { sym: 'ㄣ', say: '恩', group: 'vowel' }, { sym: 'ㄤ', say: '昂', group: 'vowel' },
  { sym: 'ㄥ', say: '亨', group: 'vowel' }, { sym: 'ㄦ', say: '兒', group: 'vowel' }
];

// 示範字音節內另含的同池符號（不可當干擾項）：耶 ＝ ㄧ＋ㄝ
const ZHUYIN_HIDDEN = { 'ㄝ': ['ㄧ'] };

export function generateZhuyinQuestion(forceSym = null) {
  const target = ZHUYIN_SYMBOLS.find(z => z.sym === forceSym)
    || ZHUYIN_SYMBOLS[Math.floor(Math.random() * ZHUYIN_SYMBOLS.length)];
  // 先挑同組（聲音／形狀相近）的混淆選項，不足再補其他符號
  // 聲母題只放聲母、韻母題只放韻母，避免示範字音節內含的另一符號也成為「合理答案」
  const isVowel = (z) => z.group === 'vowel';
  const hidden = ZHUYIN_HIDDEN[target.sym] || [];
  const pool = ZHUYIN_SYMBOLS.filter(z => isVowel(z) === isVowel(target) && z.sym !== target.sym && !hidden.includes(z.sym));
  const same = pool.filter(z => z.group === target.group);
  const other = pool.filter(z => z.group !== target.group);
  const shuf = (a) => {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [r[i], r[j]] = [r[j], r[i]];
    }
    return r;
  };
  const sameShuf = shuf(same);
  const picks = [...sameShuf.slice(0, 2), ...shuf([...sameShuf.slice(2), ...other])].slice(0, 3);
  const opts = shuf([target, ...picks]);
  const prompt = '🔊 聽聲音，選注音';
  const speechZh = target.say;
  return {
    isMath: true,
    isZhuyin: true,
    prompt,
    promptStyle: 'zhuyin',
    speechZh,
    choices: opts.map(o => ({ en: o.sym, zh: o.sym })),
    correctIdx: opts.indexOf(target),
    word: { en: target.sym, zh: target.say, isMath: true, isZhuyin: true, prompt, promptStyle: 'zhuyin', speechZh, ans: target.sym }
  };
}

export function generateMathQuestion(mathMode = 'sub10') {
  let prompt = '';
  const promptStyle = 'math';
  let ans = 0;
  let speechZh = '';
  let exprKey = '';
  let minOpt = 0;
  let maxOpt = 10;

  if (mathMode === 'zhuyin') return generateZhuyinQuestion();
  if (mathMode === 'add10') {
    // add10: 幼兒 1–10 純加法（答案 2..10，不含減法）
    minOpt = 1;
    maxOpt = 10;
    const a = 1 + Math.floor(Math.random() * 9); // 1..9
    const b = 1 + Math.floor(Math.random() * (10 - a)); // 1..(10-a)
    ans = a + b;
    prompt = `${a} + ${b} = ?`;
    exprKey = `${a} + ${b}`;
    speechZh = `${a} 加 ${b} 等於多少？`;
  } else if (mathMode === 'add20') {
    // add20: 20 以內純加法（答案 5..20）
    maxOpt = 20;
    const a = 3 + Math.floor(Math.random() * 12); // 3..14
    const maxB = Math.min(12, 20 - a);
    const b = 2 + Math.floor(Math.random() * Math.max(1, maxB - 1));
    ans = a + b;
    prompt = `${a} + ${b} = ?`;
    exprKey = `${a} + ${b}`;
    speechZh = `${a} 加 ${b} 等於多少？`;
  } else if (mathMode === 'sub20') {
    // sub20: 20 以內純減法（被減數 8..20，答案 ≥ 1）
    maxOpt = 20;
    const a = 8 + Math.floor(Math.random() * 13); // 8..20
    const b = 2 + Math.floor(Math.random() * (a - 2)); // 2..a-1
    ans = a - b;
    prompt = `${a} - ${b} = ?`;
    exprKey = `${a} - ${b}`;
    speechZh = `${a} 減 ${b} 等於多少？`;
  } else {
    // sub10: 10 以內純減法（被減數 2..10，答案 ≥ 1）
    const a = 2 + Math.floor(Math.random() * 9); // 2..10
    const b = 1 + Math.floor(Math.random() * (a - 1)); // 1..(a-1)
    ans = a - b;
    prompt = `${a} - ${b} = ?`;
    exprKey = `${a} - ${b}`;
    speechZh = `${a} 減 ${b} 等於多少？`;
  }

  const nums = buildMathDistractors(ans, minOpt, maxOpt);
  const choices = nums.map(n => ({ en: String(n), zh: String(n) }));
  return {
    isMath: true,
    prompt,
    promptStyle,
    speechZh,
    choices,
    correctIdx: nums.indexOf(ans),
    word: {
      en: exprKey,
      zh: String(ans),
      isMath: true,
      prompt,
      promptStyle,
      speechZh,
      ans,
      minOpt,
      maxOpt
    }
  };
}

export function renderClockSvg(hour, minute) {
  const h = ((Number(hour) || 12) % 12) || 12;
  const m = Number(minute) || 0;
  const hAngle = (h % 12) * 30 + m * 0.5;
  const mAngle = m * 6;

  let ticks = '';
  let nums = '';
  for (let i = 1; i <= 12; i++) {
    const rad = (i * 30 - 90) * (Math.PI / 180);
    const isMajor = i % 3 === 0;
    const r1 = isMajor ? 40 : 42.5;
    const r2 = 46;
    const x1 = (50 + Math.cos(rad) * r1).toFixed(1);
    const y1 = (50 + Math.sin(rad) * r1).toFixed(1);
    const x2 = (50 + Math.cos(rad) * r2).toFixed(1);
    const y2 = (50 + Math.sin(rad) * r2).toFixed(1);
    ticks += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${isMajor ? '#0f172a' : '#64748b'}" stroke-width="${isMajor ? '2.4' : '1.4'}" stroke-linecap="round"/>`;

    const nr = 32.8;
    const nx = (50 + Math.cos(rad) * nr).toFixed(1);
    const ny = (50 + Math.sin(rad) * nr + (isMajor ? 3.8 : 3.2)).toFixed(1);
    nums += `<text x="${nx}" y="${ny}" text-anchor="middle" fill="${isMajor ? '#0f172a' : '#334155'}" font-size="${isMajor ? '11.2' : '9.2'}" font-weight="${isMajor ? '900' : '700'}" font-family="system-ui, -apple-system, sans-serif">${i}</text>`;
  }

  return `<svg class="clock-svg" viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="47.5" fill="#ffffff" stroke="#1e293b" stroke-width="3.6"/>
    <circle cx="50" cy="50" r="45.2" fill="none" stroke="#e2e8f0" stroke-width="1"/>
    ${ticks}
    ${nums}
    <g transform="rotate(${mAngle} 50 50)">
      <line x1="50" y1="53" x2="50" y2="17" stroke="#2563eb" stroke-width="3.4" stroke-linecap="round"/>
    </g>
    <g transform="rotate(${hAngle} 50 50)">
      <line x1="50" y1="53" x2="50" y2="27" stroke="#dc2626" stroke-width="4.8" stroke-linecap="round"/>
    </g>
    <circle cx="50" cy="50" r="4.2" fill="#0f172a"/>
    <circle cx="50" cy="50" r="1.8" fill="#facc15"/>
  </svg>`;
}

function makeClockEntry(hour, minute) {
  const h = ((Number(hour) % 12) + 12) % 12 || 12;
  const m = ((Math.round(Number(minute) || 0) % 60) + 60) % 60;
  const mm = String(m).padStart(2, '0');
  const timeStr = `${h}:${mm}`;
  const zhShort = m === 0 ? `${h}點` : (m === 30 ? `${h}點半` : `${h}點${mm}分`);
  const zhFull = m === 0 ? `${h}點整` : (m === 30 ? `${h}點半` : `${h}點${mm}分`);
  return {
    hour: h,
    minute: m,
    key: `${h}:${m}`,
    timeStr,
    zhShort,
    zhFull,
    label: `${timeStr}（${zhShort}）`
  };
}

export function generateClockQuestion(dir = 'clock2time', fixedTime = null, clockMode = 'k30') {
  const target = fixedTime
    ? makeClockEntry(fixedTime.hour, fixedTime.minute)
    : clockMode === 'k5'
      ? makeClockEntry(1 + Math.floor(Math.random() * 12), Math.floor(Math.random() * 12) * 5)
      : makeClockEntry(1 + Math.floor(Math.random() * 12), Math.random() < 0.5 ? 0 : 30);

  const resolvedMode = (clockMode === 'k5' || target.minute % 30 !== 0) ? 'k5' : 'k30';
  const chosen = new Map([[target.key, target]]);
  let candidateList;
  if (resolvedMode === 'k5') {
    // Plausible 5-minute distractors: ±5m, ±1h (hour-hand confusion), ±10m, ±1h±5m, mirror minute, ±2h
    candidateList = [
      makeClockEntry(target.hour, target.minute + 5),
      makeClockEntry(target.hour, target.minute - 5),
      makeClockEntry(target.hour + 1, target.minute),
      makeClockEntry(target.hour - 1, target.minute),
      makeClockEntry(target.hour, target.minute + 10),
      makeClockEntry(target.hour, target.minute - 10),
      makeClockEntry(target.hour + 1, target.minute + 5),
      makeClockEntry(target.hour - 1, target.minute - 5),
      makeClockEntry(target.hour, (60 - target.minute) % 60),
      makeClockEntry(target.hour + 2, target.minute)
    ];
  } else {
    const totalHalfHours = (target.hour % 12) * 2 + (target.minute === 30 ? 1 : 0);
    // Plausible nearby distractors: same hour other half, ±1h, ±30m, ±2h, ±3h
    candidateList = [
      makeClockEntry(target.hour, target.minute === 0 ? 30 : 0),
      makeClockEntry(target.hour + 1, target.minute),
      makeClockEntry(target.hour - 1, target.minute),
      makeClockEntry(Math.floor(((totalHalfHours + 1) % 24) / 2) || 12, ((totalHalfHours + 1) % 2) * 30),
      makeClockEntry(Math.floor(((totalHalfHours + 23) % 24) / 2) || 12, ((totalHalfHours + 23) % 2) * 30),
      makeClockEntry(target.hour + 2, target.minute),
      makeClockEntry(target.hour - 2, target.minute),
      makeClockEntry(target.hour + 1, target.minute === 0 ? 30 : 0),
      makeClockEntry(target.hour - 1, target.minute === 0 ? 30 : 0),
      makeClockEntry(target.hour + 3, target.minute)
    ];
  }
  for (let i = candidateList.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidateList[i], candidateList[j]] = [candidateList[j], candidateList[i]];
  }
  for (const cand of candidateList) {
    if (chosen.size >= 4) break;
    if (!chosen.has(cand.key)) chosen.set(cand.key, cand);
  }
  const choices = Array.from(chosen.values());
  for (let i = choices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }

  const clockDir = dir === 'time2clock' ? 'time2clock' : 'clock2time';
  const speechZh = clockDir === 'time2clock' ? target.zhFull : '請問時鐘現在是幾點幾分？';

  return {
    isClock: true,
    isMath: false,
    clockDir,
    clockMode: resolvedMode,
    speechZh,
    choices: choices.map(c => ({
      en: c.timeStr,
      zh: c.label,
      hour: c.hour,
      minute: c.minute,
      timeStr: c.timeStr,
      zhShort: c.zhShort
    })),
    correctIdx: choices.findIndex(c => c.key === target.key),
    word: {
      en: `🕐 ${target.timeStr}`,
      zh: target.zhFull,
      isClock: true,
      hour: target.hour,
      minute: target.minute,
      timeStr: target.timeStr,
      zhShort: target.zhShort,
      zhFull: target.zhFull,
      clockDir,
      clockMode: resolvedMode
    }
  };
}

export const WORDBANK_TAGS = ['全部', '小學', '進階英文', '幼稚園'];

export function getWordbankTag(wb) {
  if (!wb) return '小學';
  if (wb.tag) return wb.tag;
  const g = wb.grade;
  if (g === '大班' || g === '幼稚園') return '幼稚園';
  if (g === '美語' || g === '國中' || g === '進階英文') return '進階英文';
  if (g === '小三' || g === '小四' || g === '小五' || g === '小六' || g === '小學') return '小學';
  return '自訂';
}

export const GRADE_LABELS = { '全部': '全部', '大班': '大班', '小三': '小三', '小四': '小四', '小五': '小五', '小六': '小六', '國中': '國中', '美語': '美語', '自訂': '自訂' };
export const gradeLabel = (g) => GRADE_LABELS[g] || g;

export function formatWordbankBadge(wb, visibleWbs = null, activeFilter = '全部') {
  if (!wb || wb.isWeakVirtual) return '';
  const label = gradeLabel(wb.grade);
  if (!label) return '';
  if (String(wb.name || '').includes(label)) return '';
  if (
    activeFilter &&
    activeFilter !== '全部' &&
    Array.isArray(visibleWbs) &&
    visibleWbs.length > 0 &&
    visibleWbs.every(item => gradeLabel(item?.grade) === label)
  ) {
    return '';
  }
  return label;
}

export function formatWordbankMeta(wb, { showBadge = true, activeFilter = '全部' } = {}) {
  if (!wb) return '';
  if (wb.isWeakVirtual) return `${wb.words.length} 字 · 自動彙整`;
  if (wb.kind === 'clock') return wb.clockMode === 'k5' ? '隨機出題 · 5分刻度' : '隨機出題 · 整點／半點';
  if (wb.kind === 'math') return '隨機出題';
  if (wb.kind === 'picture') return `${wb.words.length} 字 · 圖示配對`;
  const words = Array.isArray(wb.words) ? wb.words : [];
  const starCount = words.filter(w => w.star).length;
  const parts = [`${words.length} 字`];
  if (starCount) parts.push(`⭐ ${starCount} 重點`);
  if (!wb.builtin && activeFilter !== '自訂' && !(showBadge && gradeLabel(wb.grade) === '自訂') && !String(wb.name || '').includes('自訂')) {
    parts.push('自訂');
  }
  return parts.join(' · ');
}

export function formatEditorHeading(wb) {
  return wb?.builtin ? '內建題庫（唯讀）' : '編輯題庫';
}

export function formatEditorListLabel(wb) {
  if (wb?.kind === 'math' || wb?.kind === 'clock') return '範例題目';
  if (wb?.builtin) return '單字列表';
  return '單字列表（可貼上 Excel 兩欄；行尾加 * 為重點）';
}

export function formatEditorCount(wb, parsed) {
  if (wb?.kind === 'math' || wb?.kind === 'clock') return '隨機出題（以下為範例）';
  const list = Array.isArray(parsed) ? parsed : [];
  const starCount = list.filter(w => w.star).length;
  return `共 ${list.length} 字${starCount ? ` · ⭐ ${starCount} 重點` : ''}${list.length < 4 ? '（至少需 4 字）' : ''}`;
}

export function parseWordLines(raw) {
  const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const out = [];
  const seen = new Set();
  for (let line of lines) {
    let star = false;
    if (/\*$|⭐$/.test(line)) {
      star = true;
      line = line.replace(/[\*⭐]+$/g, '').trim();
    }
    let parts = line.split(/\t+/);
    if (parts.length < 2) parts = line.split(/[,，]+/);
    if (parts.length < 2) {
      const m = line.match(/^([A-Za-z][A-Za-z\s'\-]*?)\s+([^\x00-\x7F].*)$/);
      if (m) parts = [m[1], m[2]];
      else {
        const idx = line.indexOf(' ');
        if (idx > 0) parts = [line.slice(0, idx), line.slice(idx + 1)];
      }
    }
    if (parts.length >= 2) {
      const en = parts[0].trim();
      const zh = parts.slice(1).join(' ').trim();
      if (en && zh && !seen.has(en.toLowerCase())) {
        seen.add(en.toLowerCase());
        out.push({ en, zh, star });
      }
    }
  }
  return out;
}
