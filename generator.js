/* Sinatra's Ocean: turns an Exportify export (CSV files) into an ocean.
   Runs in a Web Worker in the browser, or under Node for testing (module.exports.build).
   A port of the Python pipeline that built Sinatra's Ocean. */
const TABLES = {"seas":[{"n":"Bass & Dubstep","g":["dubstep","riddim","deathstep","bass music","drumstep","dub","melodic bass","future bass","chillstep","edm trap","bassline","brazilian bass","glitch","trap"]},{"n":"Hardcore & Rave","g":["hardcore","happy hardcore","speedcore","hardcore techno","frenchcore","hardstyle","j-dance","breakcore","gabber","nightcore","hypertechno","tekno","new rave","techengue","jersey club","hard house","melbourne bounce"]},{"n":"House & Techno","g":["edm","bass house","tech house","techno","house","hard techno","big room","electro house","acid techno","g-house","slap house","french house","moombahton","electronic","electro","trance","eurodance","italo dance","big beat","uk garage","drum and bass","breakbeat","jungle","liquid funk","electronica","future house","progressive house","tribal house","stutter house","melodic techno","afro house","latin house","uk funky","psytrance","tropical house","melodic house","disco house","rally house","electroclash","synthwave","hip house","minimal techno","ebm","idm","trip hop","downtempo","ambient","vaporwave","acid house","deep house","organic house","afro tech","chicago house","funky house","progressive trance","nu disco"]},{"n":"Classical","g":["classical","classical piano","concerto","chamber music","opera","orchestral","baroque","early music","impressionism","neoclassical","ballet","choral","minimalism","contemporary classical","classical crossover","lullaby","expressionism","medieval","gregorian chant","japanese classical","brass band"]},{"n":"Screen & Stage","g":["soundtrack","score","musicals","christmas","children's music","japanese vgm","comedy","sea shanties"]},{"n":"Anime & J-Music","g":["anime","j-pop","j-rock","vocaloid","visual kei","j-rap","city pop","kayōkyoku","j-r&b","anime rap","shibuya-kei","japanese indie"]},{"n":"K-Pop & Asian Pop","g":["k-pop","k-ballad","k-rap","k-rock","c-pop","mandopop","cantopop","chinese r&b","chinese hip hop","taiwanese pop","gufeng","indonesian r&b","indonesian hip hop","indonesian indie","indonesian jazz","opm","p-pop","pinoy indie","harana","chinese indie","chinese rock","taiwanese indie","marathi pop","bhajan","devotional","desi hip hop","hindi hip hop"]},{"n":"Hip Hop","g":["hip hop","rap","east coast hip hop","old school hip hop","alternative hip hop","underground hip hop","southern hip hop","jazz rap","west coast hip hop","horrorcore","experimental hip hop","hardcore hip hop","phonk","drift phonk","gangster rap","boom bap","g-funk","crunk","grime","uk grime","emo rap","melodic rap","christian hip hop","hyphy","cloud rap","uk drill","drill","country hip hop","lo-fi hip hop","rage rap","bounce","new orleans bounce","brazilian phonk","plunderphonics","norwegian hip hop","sexy drill","baltimore club"]},{"n":"Metal","g":["metal","alternative metal","groove metal","heavy metal","rap metal","nu metal","progressive metal","sludge metal","stoner metal","metalcore","trap metal","thrash metal","doom metal","speed metal","glam metal","djent","industrial metal","death metal","deathcore","power metal","folk metal","symphonic metal","grindcore","melodic death metal"]},{"n":"Rock & Punk","g":["rock","alternative rock","hard rock","stoner rock","emo","pop punk","classic rock","post-grunge","punk","garage rock","rap rock","grunge","blues rock","post-hardcore","screamo","glam rock","indie rock","psychedelic rock","soft rock","funk rock","industrial rock","skate punk","neo-psychedelic","rock and roll","christian alternative rock","art rock","hardcore punk","rockabilly","surf rock","christian rock","new wave","shoegaze","reggae rock","progressive rock","folk rock","southern rock","ska punk","psychobilly","acid rock","yacht rock","aor","riot grrrl","folk punk","industrial","noise music","drone","slowcore","jam band","darkwave","norsk rock","brazilian rock","latin rock","rock en español"]},{"n":"Jazz, Soul & Funk","g":["jazz","big band","swing music","vocal jazz","hard bop","nu jazz","jazz pop","bebop","adult standards","jazz ballads","r&b","classic soul","soul","motown","retro soul","neo soul","funk","ragtime","electro swing","cool jazz","acid jazz","jazz funk","french jazz","alternative r&b","trap soul","jazz beats","latin jazz","disco","doo-wop","post-disco","quiet storm","new jack swing","boogie-woogie","philly soul","smooth jazz","free jazz","indie soul","indie jazz","northern soul","soul blues","blues","classic blues","modern blues","christian jazz","uk r&b","indie r&b","funk pop","brazilian jazz","lo-fi","lo-fi beats","chanson","variété française"]},{"n":"Pop, Indie & Folk","g":["pop","bedroom pop","soft pop","art pop","hyperpop","acoustic pop","folk pop","dream pop","indie","singer-songwriter","indie pop","indie folk","anti-folk","baroque pop","europop","dance pop","synthpop","french pop","norwegian pop","dansk pop","brazilian pop","country","classic country","alt country","acoustic country","americana","honky tonk","red dirt","bluegrass","folk","country rock","country christian","jangle pop","lo-fi indie","christian","christian pop","ccm","worship","hymns","christian folk","spoken word","experimental","avant-garde","space music","ballroom vogue","southern gothic"]},{"n":"Latin & World","g":["reggaeton","latin","trap latino","urbano latino","latin pop","afrobeats","dancehall","brazilian funk","funk carioca","soca","reggae","roots reggae","ragga","ska","música mexicana","banda","corrido","corridos tumbados","norteño","mariachi","sad sierreño","bolero","tango","bossa nova","mpb","tecnobrega","afrobeat","afropop","afro r&b","afropiano","alté","mizrahi","latin hip hop","latin indie","latin alternative"]}],"genEn":{"variété française":"french variety","música mexicana":"mexican music","kayōkyoku":"kayokyoku (showa-era japanese pop)","mpb":"brazilian popular music","alté":"alte (nigerian alternative)","rock en español":"spanish-language rock","chanson":"french chanson","norteño":"norteno","sad sierreño":"sad sierreno","corridos tumbados":"corridos tumbados","opm":"filipino pop","harana":"filipino serenade","gufeng":"chinese traditional-style pop","techengue":"techengue (colombian dance)","tecnobrega":"tecnobrega (brazilian dance)","dansk pop":"danish pop","norsk rock":"norwegian rock","marathi pop":"marathi pop","bhajan":"bhajan (hindu devotional)","mizrahi":"mizrahi (israeli pop)"},"know":{"Billie Eilish":"art pop","Taylor Swift":"pop","Bruno Major":"singer-songwriter","Labrinth":"r&b","Olivia Rodrigo":"pop","Childish Gambino":"alternative hip hop","Laufey":"jazz pop","EDEN":"indie","FINNEAS":"pop","Joseph Vincent":"acoustic pop","Coast Contra":"underground hip hop","Noga Erez":"art pop","Bruno Mars":"pop","RichaadEB":"metal","Lana Del Rey":"art pop","Stephen Sanchez":"singer-songwriter","Isaiah Rashad":"southern hip hop","Houndmouth":"indie rock","grandson":"alternative metal","JID":"southern hip hop","The Wrecks":"pop punk","String Tribute Players":"classical","khai dreams":"bedroom pop","Paris Paloma":"indie folk","Mittsies":"dubstep","Bazzi":"pop","Chappell Roan":"pop","Ski Mask The Slump God":"rap","IDK":"alternative hip hop","Ava Max":"pop","Randy Newman":"soundtrack","Lil Nas X":"pop","Ashe":"soft pop","HYBS":"indie","Demi Lovato":"pop","Alanis Morissette":"rock","Måneskin":"rock","The Last Dinner Party":"art pop","Chlara":"acoustic pop","Plain White T's":"pop punk","MIKA":"pop","the Blue Devils":"musicals","Flo Rida":"rap","Lenka":"pop","Frank Ocean":"alternative r&b","Imagine Dragons":"rock","Black Eyed Peas":"pop","VoicePlay":"pop","Die Antwoord":"rap","MARINA":"art pop","Lyrics Born":"underground hip hop","JVKE":"pop","Miracle Musical":"art pop","grentperez":"bedroom pop","Guster":"indie rock","ZAYN":"r&b","Mitski":"indie rock","Globus":"soundtrack","London Music Works":"soundtrack","Madison Beer":"pop","keshi":"bedroom pop","BØRNS":"indie","Shawn Mendes":"pop","Lauv":"pop","Johnny Stimson":"pop","AJR":"pop","Ingrid Michaelson":"singer-songwriter","Harry Styles":"pop","Alabama Shakes":"blues rock","Phantogram":"electronic","Video Games Live":"soundtrack","Khalid":"r&b","Karma Fields":"edm","Avril Lavigne":"pop punk","The Macarons Project":"acoustic pop","Glass Animals":"indie","wave to earth":"indie","Raury":"alternative hip hop","UMI":"neo soul","The Script":"rock","Rae Sremmurd":"trap","Colbie Caillat":"acoustic pop","Ashnikko":"hyperpop","Soul Khan":"underground hip hop","Zack Fox":"rap","Malcolm Todd":"bedroom pop","George Michael":"pop","OOHYO":"k-pop","Owl City":"pop","Lenny Kravitz":"rock","UPSAHL":"pop","Post Malone":"melodic rap","Hozier":"indie folk","Cage The Elephant":"indie rock","Karmin":"pop","Beyoncé":"r&b","yung kai":"bedroom pop","Jack Harlow":"rap","Sixpence None The Richer":"rock","Glee Cast":"musicals","Victorious Cast":"musicals","Poppy":"hyperpop","5 Seconds of Summer":"pop punk","Mina Okabe":"acoustic pop","Maggie Rogers":"indie","Kevin Abstract":"alternative hip hop","Les Misérables-Original London Cast":"musicals","Anna Nalick":"singer-songwriter","Sleeping At Last":"singer-songwriter","Mick Gordon":"industrial metal","Elena Siegman":"soundtrack","Lea Salonga":"musicals","Snow Patrol":"rock","Dido":"pop","Mac Miller":"alternative hip hop","The Neighbourhood":"indie","Don Toliver":"melodic rap","Penelope Scott":"indie","Steven Universe":"soundtrack","Lily Allen":"pop","Sheryl Crow":"rock","Yael Naim":"singer-songwriter","I DONT KNOW HOW BUT THEY FOUND ME":"indie rock","RAYE":"r&b","Galantis":"edm","GAYLE":"pop","Pomplamoose":"indie","Howie Day":"singer-songwriter","WALK THE MOON":"rock","Jonas Brothers":"pop","No Doubt":"rock","Joyner Lucas":"rap","Fitz and The Tantrums":"indie","Del The Funky Homosapien":"alternative hip hop","Mark Ronson":"funk","Disney Studio Chorus":"soundtrack","Young the Giant":"indie rock","The Police":"classic rock","JP Saxe":"singer-songwriter","Backstreet Boys":"pop","Logic":"rap","Neon Trees":"rock","George Ezra":"folk pop","Mac Ayres":"neo soul","Abel Korzeniowski":"score","Julia Michaels":"pop","The Fray":"rock","Pusha T":"hip hop","Imogen Heap":"art pop","Sylvan Esso":"electronic","James Bay":"singer-songwriter","FSU Marching Chiefs":"musicals","SYML":"indie folk","Birdy":"singer-songwriter","Nessa Barrett":"pop","Edward Sharpe & The Magnetic Zeros":"indie folk","The Veronicas":"pop","Noah Cyrus":"pop","Seal":"r&b","Carly Rae Jepsen":"pop","The Heavy":"blues rock","Hopsin":"underground hip hop","The Japanese House":"dream pop","Andy Grammer":"pop","Ryan Gosling":"soundtrack","Genevieve Stokes":"singer-songwriter","Bon Iver":"indie folk","Miley Cyrus":"pop","NEIKED":"edm","Nathan Lane":"musicals","Uncle Kracker":"rock","Lyn Lapid":"bedroom pop","Aloe Blacc":"retro soul","Rixton":"pop","LP":"pop","The Fratellis":"indie rock","bülow":"pop","The Goo Goo Dolls":"rock","PUBLIC":"indie","Curtis Waters":"bedroom pop","Waka Flocka Flame":"trap","Saving Abel":"rock","Electric Guest":"indie","Madonna":"pop","Ellie Goulding":"pop","3OH!3":"pop punk","Fetty Wap":"trap","Lupe Fiasco":"hip hop","Alec Benjamin":"singer-songwriter","Selena Gomez & The Scene":"pop","The Score":"rock","Vanessa Carlton":"singer-songwriter","Far East Movement":"edm","Ameer Vann":"alternative hip hop","Spark Master Tape":"underground hip hop","Cemetery Drive":"emo","Sunday Scaries":"edm","Michael Andrews":"soundtrack","Nathaniel Rateliff & The Night Sweats":"retro soul","Jet":"garage rock","Gym Class Heroes":"pop punk","BONES UK":"rock","Louis The Child":"future bass","99 Neighbors":"alternative hip hop","Elley Duhé":"pop","Amy Winehouse":"retro soul","MisterWives":"indie","Rob Thomas":"rock","Sara Bareilles":"singer-songwriter","Harvey Danger":"rock","*NSYNC":"pop","Smash Mouth":"rock","Cyndi Lauper":"pop","The Brook & The Bluff":"indie folk","Toploader":"rock","Macklemore":"hip hop","Stella Jang":"k-pop","tobi lou":"alternative hip hop","Anika Noni Rose":"musicals","Alice Phoebe Lou":"singer-songwriter","Jordana":"bedroom pop","T-Pain":"r&b","Kiana Ledé":"r&b","Cordae":"hip hop","AUDREY NUNA":"r&b","Jaden":"alternative hip hop","The Protomen":"rock","Unicorn Kid":"electronic","Thirty Seconds To Mars":"rock","Jealous of the Birds":"indie folk","cupcakKe":"rap","Third Eye Blind":"rock","Cobra Starship":"pop punk","TV Girl":"indie","Lido":"future bass","Five For Fighting":"singer-songwriter","The Walters":"indie","Keith David":"soundtrack"},"en":{"+♂(Plus Danshi)":"+♂ (Plus Danshi)","AR刘夫阳":"AR Liu Fuyang","All I Wanna Do (feat. Hoody & 로꼬 Loco) [Korean Version]":"All I Wanna Do (feat. Hoody & Loco) [Korean Version]","Before spring ends（在春天消失之前）":"Before Spring Ends","COALAMODE．":"COALAMODE.","Chu! Future Express! (feat. 初音ミク)":"Chu! Future Express! (feat. Hatsune Miku)","DAOKO × ドラガリアロスト":"DAOKO × Dragalia Lost","Dxrk ダーク":"Dxrk","Epik High Is Here 上 (Part 1)":"Epik High Is Here (Part 1)","GOTOU寄生獣":"GOTOU Kiseijuu","Ghost（王琳凯）":"Ghost (Wang Linkai)","Hard To Love 나만 안되는 연애":"Hard To Love","Hayrul海力":"Hayrul Haili","Lambert凌":"Lambert Ling","M@GICAL CURE! LOVE SHOT! (feat. 初音ミク)":"M@GICAL CURE! LOVE SHOT! (feat. Hatsune Miku)","MYTH & ROID ベストアルバム「MUSEUM-THE BEST OF MYTH & ROID-」":"MYTH & ROID Best Album: MUSEUM – The Best of MYTH & ROID","NANIMONO (feat. 米津玄師)":"NANIMONO (feat. Kenshi Yonezu)","Panty & Stocking with Garterbelt　\"THE WORST ALBUM\"":"Panty & Stocking with Garterbelt \"THE WORST ALBUM\"","Panty & Stocking with Garterbelt　The Original Soundtrack":"Panty & Stocking with Garterbelt: The Original Soundtrack","P丸様｡":"P-Maru-sama","SILENT PLANET 2 EP vol.4 feat. アイナ・ジ・エンド":"SILENT PLANET 2 EP vol.4 feat. AiNA THE END","Swang多雷":"Swang Duolei","TO THE END feat. アイナ・ジ・エンド":"TO THE END feat. AiNA THE END","TVアニメ「Re:ゼロから始める異世界生活」2nd season 後期オープニングテーマ「Long shot」":"Long shot (Re:Zero Season 2, Part 2 Opening)","TVアニメ「オーバーロードⅡ」エンディングテーマ「HYDRA」":"HYDRA (Overlord II Ending Theme)","TVアニメ「オーバーロードⅢ」オープニングテーマ「VORACITY」":"VORACITY (Overlord III Opening Theme)","Take Me To Beijing (一起回北京)":"Take Me To Beijing","Tiki-Taka 티격태격 (Feat. DPR LIVE)":"Tiki-Taka (Feat. DPR LIVE)","ULTIMA<通常盤>":"ULTIMA (Standard Edition)","WACCA テーマソングセレクション":"WACCA Theme Song Selection","drop pop candy (feat. ギガ)":"drop pop candy (feat. Giga)","eau de parfum ～extended play～":"eau de parfum ~extended play~","maximum the hormone Ⅱ〜これからの麺カタコッテリの話をしよう〜":"maximum the hormone II: Let's Talk About Firm, Rich Noodles From Here On","Валерия Курнушкина":"Valeriya Kurnushkina","Игорь Раевский":"Igor Raevsky","「THE NEET EP」":"THE NEET EP","「ありがとうございます。助かりました」":"\"Thank You, You Saved Me\"","「ただいまっ、帰りましたっ」":"\"I'm Home, I'm Back!\"","「ようこそ暦お兄ちゃん。可愛がってあげるね。」":"\"Welcome, Big Brother Koyomi. I'll Take Good Care of You.\"","「プラチナむかつく」":"\"Platinum Annoying\"","「兄ちゃん。あとは、任せた」":"\"Big Brother, I'll Leave the Rest to You\"","「劇場版 幼女戦記」オリジナルサウンドトラック":"Saga of Tanya the Evil: The Movie – Original Soundtrack","「戦場ヶ原、蕩れ」":"\"Senjougahara, Moe\"","「戦場ヶ原先輩」":"\"Senjougahara-senpai\"","「私、嘘なんかついたことがないもの」":"\"I've Never Told a Lie\"","いとうかなこ":"Kanako Itou","うさぎ the MEGAMI!!":"Rabbit the MEGAMI!!","えいぷ":"Ape","おともだち":"Friends","お月さま交響曲":"Moon Symphony","きらり":"Kirari","これからの麺カタコッテリの話をしよう":"Let's Talk About Firm, Rich Noodles From Here On","しでの鳥":"Bird of the Underworld","ちるちる":"Chiru Chiru","はろける":"Haroke","ぺこみこ大戦争！！":"The Great Peko-Miko War!!","もうそう☆えくすぷれす":"Delusion☆Express","アイドル":"Idol","アグレッシブガール":"Aggressive Girl","アグレッシブ烈子":"Aggretsuko","アドレナ":"Adrena","アンドロイドガール":"Android Girl","エンドレスEP":"Endless EP","オオエドランヴ (feat. nqrse)":"Oedo Rave (feat. nqrse)","オオエドランヴ -十年物 Edition-":"Oedo Rave (Ten-Year Edition)","オトナHIT PARADE":"Grown-Up HIT PARADE","オトノケ - Otonoke":"Otonoke","オレンジミント":"Orange Mint","オーバーライド":"Override","カイコ":"Silkworm","カイコ (feat. 初音ミク)":"Silkworm (feat. Hatsune Miku)","キエンセラ":"Quién Será","ギミアブレスタッナウ":"Gimme a Break Stand Now","クラスメイト":"Classmate","グルーヴコースター オリジナルサウンドトラック ブースト":"Groove Coaster Original Soundtrack: Boost","コノヨLoading...":"This World Loading...","サイサキ":"Saisaki","サマーホラーパーティ":"Summer Horror Party","スプリットダンス":"Split Dance","セツナ":"Setsuna","ソルファ":"Solfa","ダイダイダイダイダイキライ":"I Hate Hate Hate Hate Hate You","チェリーポップ":"Cherry Pop","チェリーポップ (feat. 初音ミク)":"Cherry Pop (feat. Hatsune Miku)","ツキヨミ":"Tsukuyomi","テレパシ":"Telepathy","テレパシ (feat. 初音ミク)":"Telepathy (feat. Hatsune Miku)","デスぺレート":"Desperate","デナイアルミュトラ":"Denial Mutra","デビルじゃないもん":"I'm Not a Devil","デビルじゃないもん (feat. 初音ミク)":"I'm Not a Devil (feat. Hatsune Miku)","デビルトリラトル":"Devil Trill Rattle","ニュータイプトーキョー":"New Type Tokyo","ハイテンポで激しいデスメタル":"Fierce High-Tempo Death Metal","ハートに火をつけて - Album Ver.":"Light My Heart on Fire (Album Version)","ヒアソビ":"Fire Play","ヒアソビ (feat. 初音ミク)":"Fire Play (feat. Hatsune Miku)","ヒバナ -Reloaded-":"Hibana (Reloaded)","ヒビカセ":"Hibikase","ピアノ・ソナタ 第16(15)番 ハ長調 K.545 第1楽章：アレグロ":"Piano Sonata No. 16 in C Major, K. 545: I. Allegro","ファイアーエムブレムメインテーマ - Ver. Heroes":"Fire Emblem Main Theme (Heroes Version)","ファティマ":"Fatima","ファティマ(TVアニメ「シュタインズ･ゲート ゼロ」OPテーマ)":"Fatima (Steins;Gate 0 Opening Theme)","ペガサス幻想":"Pegasus Fantasy","ホラークイーン":"Horror Queen","ボカロ三昧":"Vocaloid Binge","マシュマロ":"Marshmallow","マシュマロ (feat. 初音ミク)":"Marshmallow (feat. Hatsune Miku)","ミュージック":"Music","ミユキ":"Miyuki","ミラージュ":"Mirage","モニタリング":"Monitoring","モニタリング (feat. 初音ミク)":"Monitoring (feat. Hatsune Miku)","モーツァルト：ピアノ・ソナタ全集":"Mozart: Complete Piano Sonatas","ヤラララ(YARARARA)":"YARARARA","ラビットホール":"Rabbit Hole","ラビットホール (feat. 初音ミク)":"Rabbit Hole (feat. Hatsune Miku)","リリィ(CV:青木志貴)":"Lily (CV: Shiki Aoki)","レイニー・デヴィル":"Rainy Devil","レイメイ":"Reimei (Dawn)","ヱヴァンゲリヲン新劇場版:破 オリジナルサウンドトラック":"Evangelion 2.0 You Can (Not) Advance – Original Soundtrack","七色シンフォニー":"Seven-Colored Symphony","中央芭蕾舞團交響樂隊":"Central Ballet Orchestra of China","中村さんそ":"Sanso Nakamura","中迫酒菜":"Sakana Nakasako","事実上(Special edition)":"De Facto (Special Edition)","二口魔菜 Futakuchi Mana":"Futakuchi Mana","兎田ぺこら":"Usada Pekora","八方來財(Stacks from All Sides)":"Stacks from All Sides","六兆年と一夜物語":"A Tale of Six Trillion Years and a Night","初音ミク":"Hatsune Miku","别叫我达芬奇 (Punk Version)":"Don't Call Me Da Vinci (Punk Version)","别叫我达芬奇 - Punk Version":"Don't Call Me Da Vinci (Punk Version)","刻俄柏號, 出發!":"Ceobe, Set Sail!","前島麻由":"Mayu Maeshima","劉伃芳":"Liu Yufang","劉炫廷":"Liu Hsuan-ting","勇者":"The Brave","十音":"Shiyin","危機合約 黃鐵·利刃·燃灰 (Original Soundtrack)":"Contingency Contract: Pyrite, Blade, Ember (Original Soundtrack)","危機合約塵環行動OST":"Contingency Contract: Operation Dustring (OST)","危機合約淨罪作戰OST":"Contingency Contract: Operation Purification (OST)","危機合約潮曦作戰OST":"Contingency Contract: Operation Tidal Dawn (OST)","原田萌喜":"Moeki Harada","友人A君を私の伴奏者に任命します":"I Appoint My Friend A as My Accompanist","君の知らない物語":"The Story You Don't Know","四月は君の嘘 ORIGINAL SONG & SOUNDTRACK":"Your Lie in April: Original Song & Soundtrack","四面楚歌":"Surrounded on All Sides","城市覺醒":"City Awakening","夕立方程式":"Sudden Shower Equation","夜に駆ける":"Racing Into the Night","大展鴻圖(Blueprint Supreme)":"Blueprint Supreme","天井の街":"Ceiling City","天井の街 - CEILING CITY":"Ceiling City","天天天国地獄国":"Heaven Heaven Heaven, Hell Land","天天天国地獄国 - Extended Mix":"Heaven Heaven Heaven, Hell Land (Extended Mix)","太陽甩在身後OST":"Leaving the Sun Behind (OST)","失楽園":"Paradise Lost","妖艶魔女 -trappola bewitching-":"Bewitching Witch (trappola bewitching)","妖艶魔女 -trappola bewitching- (Extended ver.)":"Bewitching Witch (trappola bewitching) (Extended Version)","孤星OST":"Lone Trail (OST)","宋柏":"Song Bai","宵々古今":"Night After Night, Then and Now","容 : FACE":"FACE","小刻的畫圖寫話OST":"Little Kroos's Picture Diary (OST)","小提琴協奏曲《梁山伯與祝英台》":"The Butterfly Lovers Violin Concerto","少女の日の思い出":"Memories of Girlhood","崔林特爾梅之金OST":"Gold of Trimount (OST)","左乙":"Zuo Yi","巴別塔OST":"Babel (OST)","帰り道":"The Way Home","怪物":"Monster","恋愛サーキュレーション":"Love Circulation","悲しみがとまらない　I CAN'T STOP THE LONELINESS":"I Can't Stop the Loneliness","想说":"Want to Say","慈悲燈塔OST":"Lighthouse of Mercy (OST)","成都":"Chengdu","戦争":"War","揭幕者們OST":"The Unveilers (OST)","攬佬SKAI ISYOURGOD":"SKAI ISYOURGOD","敘拉古人OST":"Il Siracusano (OST)","文明EP":"Civilization EP","新・仁義なき戦い。 そしてその映画音楽":"Another Battle: And Its Film Music","新・仁義なき戦いのテーマ":"Battle Without Honor or Humanity","斷水流":"Cutting Flowing Water","日本アニメ(ーター)見本市":"Japan Animator Expo","日本アニメ(ーター)見本市 「ME!ME!ME!」":"Japan Animator Expo: ME!ME!ME!","最強女神†ウーサペコラ":"Strongest Goddess † Usapekora","月亮代表我的心":"The Moon Represents My Heart","李天责":"Li Tianze","柊マグネタイト":"Hiiragi Magnetite","極彩色":"Vivid Colors","極悪なリフのデスメタル":"Death Metal With Vicious Riffs","次回、まよいマイマイ":"Next Time: Mayoi Snail","水樂男孩":"Water Music Boys","池袋電音部":"Ikebukuro Denonbu","沙一汀EL":"Sha Yiting EL","法老":"Pharaoh","浸春蕪":"Spring-Soaked Wilds","潭利華":"Tan Lihua","瀨田裕子":"Yuko Seta","火山旅夢OST":"Volcanic Journey Dream (OST)","無法長大":"Can't Grow Up","無理な相談":"Impossible Request","照井順政":"Junmasa Terui","煩悩遊戯":"Game of Desires","爱 - I Love You 3000 Chinese Version":"I Love You 3000 (Chinese Version)","片山修志":"Shuji Katayama","物語シリーズ":"Monogatari Series","狼之主":"Lord of Wolves","獨一無二":"One of a Kind","王琪":"Wang Qi","生命性シンドロウム":"Life Syndrome","生命性シンドロウム (feat. 初音ミク)":"Life Syndrome (feat. Hatsune Miku)","異聞伝承アラカルト":"Strange Legends à la Carte","白金ディスコ":"Platinum Disco","盛中國":"Sheng Zhongguo","盛中國-梁山伯與祝英台小提琴演奏":"Sheng Zhongguo: The Butterfly Lovers on Violin","祝福":"Blessing","神様になった日":"The Day I Became a God","福克斯":"Fox","站着等你三千年":"Standing and Waiting for You for 3,000 Years","第六感":"Sixth Sense","精神分裂":"Schizophrenia","紅蓮華":"Gurenge","紅蓮華 -TV ver.-":"Gurenge (TV Version)","終曲:BATTLER(｢悪魔組曲作品666番二短調｣より)～荒涼たる新世界":"Finale: BATTLER (from \"Devil Suite Op. 666 in D Minor\") – A Desolate New World","絢爛喧騒オリエント":"Dazzling, Noisy Orient","綺羅綺羅":"Kira Kira","美辞学":"Rhetoric","艾熱AIR":"AIR","說了再見":"Said Goodbye","跨時代":"Across the Ages","这样很好 (Isha's Song) (from the series Arcane League of Legends)":"This Is Good (Isha's Song) (from Arcane)","遥か彼方":"Far, Far Away","鄧麗君15週年":"Teresa Teng 15th Anniversary","重音テト":"Kasane Teto","金字塔":"Pyramid","阿沙薙 帯 (CV: 和久野愛佳)":"Obi Asanagi (CV: Aika Wakuno)","陳珩":"Chen Heng","陳雪燃":"Chen Xueran","雅賀烈賀 (CV: 矢吹真央)":"Retsuga Gaga (CV: Mao Yabuki)","雫來叉手毬 (CV: 中村さんそ)":"Temari Shizukusa (CV: Sanso Nakamura)","雷鳴ブレイカー":"Thunder Breaker","革命道中 - On The Way":"On The Way","風起":"Rising Wind","고슴도치의 기도 Prayers Of A Hedgehog":"Prayers of a Hedgehog","넘어와 (Feat. 백예린)":"Come Over (Feat. Baek Yerin)","로봇이 아니야, Pt. 2 Original Television Soundtrack":"I'm Not a Robot, Pt. 2 (Original Television Soundtrack)","소녀감성 Girl Sense":"Girl Sense","어드벤처 Adventure":"Adventure","첫 사랑니 (Rum Pum Pum Pum)":"Rum Pum Pum Pum","하루살이":"Mayfly"}};

/* ---------- small utilities ---------- */
function mulberry32(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function hashStr(s){ let h=2166136261>>>0; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }
function counter(){ return new Map(); }
function inc(m,k,v=1){ m.set(k,(m.get(k)||0)+v); }
function mostCommon(m){ let best=null,bv=-Infinity; for(const [k,v] of m) if(v>bv){ bv=v; best=k; } return best; }
const TAU=Math.PI*2;

/* RFC 4180 CSV parser */
function parseCSV(text){
  if(text.charCodeAt(0)===0xFEFF) text=text.slice(1);
  const rows=[]; let row=[], f='', q=false;
  for(let i=0;i<text.length;i++){ const c=text[i];
    if(q){ if(c==='"'){ if(text[i+1]==='"'){ f+='"'; i++; } else q=false; } else f+=c; }
    else if(c==='"') q=true;
    else if(c===','){ row.push(f); f=''; }
    else if(c==='\n'||c==='\r'){ if(c==='\r'&&text[i+1]==='\n') i++; row.push(f); f=''; if(row.length>1||row[0]!=='') rows.push(row); row=[]; }
    else f+=c; }
  if(f!==''||row.length){ row.push(f); rows.push(row); }
  if(!rows.length) return [];
  const head=rows[0].map(h=>h.trim());
  return rows.slice(1).map(r=>{ const o={}; head.forEach((h,i)=>o[h]=r[i]!==undefined?r[i]:''); return o; });
}

/* symmetric eigen-decomposition (Jacobi), small matrices only */
function jacobiEigen(A){ const n=A.length; const a=A.map(r=>r.slice()); const V=a.map((_,i)=>a.map((_,j)=>i===j?1:0));
  for(let sweep=0;sweep<100;sweep++){ let off=0; for(let i=0;i<n;i++) for(let j=i+1;j<n;j++) off+=a[i][j]*a[i][j]; if(off<1e-12) break;
    for(let p=0;p<n;p++) for(let q=p+1;q<n;q++){ if(Math.abs(a[p][q])<1e-15) continue;
      const th=(a[q][q]-a[p][p])/(2*a[p][q]); const t=Math.sign(th||1)/(Math.abs(th)+Math.sqrt(th*th+1)); const c=1/Math.sqrt(t*t+1), s=t*c;
      for(let k=0;k<n;k++){ const akp=a[k][p], akq=a[k][q]; a[k][p]=c*akp-s*akq; a[k][q]=s*akp+c*akq; }
      for(let k=0;k<n;k++){ const apk=a[p][k], aqk=a[q][k]; a[p][k]=c*apk-s*aqk; a[q][k]=s*apk+c*aqk; }
      for(let k=0;k<n;k++){ const vkp=V[k][p], vkq=V[k][q]; V[k][p]=c*vkp-s*vkq; V[k][q]=s*vkp+c*vkq; } } }
  return {w:a.map((r,i)=>r[i]), V}; }

/* ---------- genre → sea ---------- */
const SEA_DEFS=TABLES.seas;                       /* [{n, g:[genres]}] — the 13 seas of Sinatra's Ocean */
const EXACT=new Map(); SEA_DEFS.forEach((s,i)=>s.g.forEach(g=>{ if(!EXACT.has(g)) EXACT.set(g,i); }));
const SI=Object.fromEntries(SEA_DEFS.map((s,i)=>[s.n,i]));
/* keyword rules for genres the exact table doesn't know, most specific first */
const RULES=[
  [/\b(j-|japanese|anime|vocaloid|visual kei|kayo|enka|city pop|shibuya)/, 'Anime & J-Music'],
  [/\b(k-|korean|c-pop|mandopop|cantopop|chinese|taiwan|hong kong|thai|vietnam|v-pop|t-pop|indonesia|malay|filipino|pinoy|opm|p-pop|bollywood|filmi|desi|hindi|punjabi|bhangra|tamil|telugu|kannada|malayalam|bengali|marathi|urdu|pakistani|nepali|sinhala)/, 'K-Pop & Asian Pop'],
  [/(latin|reggaeton|cumbia|salsa|bachata|merengue|samba|pagode|forr|sertanejo|axé|bossa|tango|mexican|mexicana|corrido|banda|ranchera|norte|grupera|afro|amapiano|highlife|naija|bongo|kuduro|kizomba|zouk|reggae|dancehall|soca|calypso|fado|flamenco|rumba|arabic|arab|khaleeji|rai\b|turkish|persian|kurdish|greek|balkan|klezmer|celtic|irish|polka|african|brazil|portug|world|israeli|mizrahi|gnawa|mbalax|soukous|kwaito|gqom)/, 'Latin & World'],
  [/(dubstep|riddim|bass music|future bass|wave\b|glitch|wonky|drumstep|chillstep|brostep)/, 'Bass & Dubstep'],
  [/(hardstyle|hardcore|gabber|frenchcore|speedcore|rave|breakcore|nightcore|jersey club|uptempo|terrorcore|happy hard)/, 'Hardcore & Rave'],
  [/(metal|grind|djent|deathcore|core$|doom|sludge|thrash|black ambient)/, 'Metal'],
  [/(hip hop|hip-hop|rap|drill|grime|phonk|trap|boom bap|bounce|crunk|hyphy|g-funk)/, 'Hip Hop'],
  [/(house|techno|trance|edm|electro|garage|drum and bass|dnb|jungle|breakbeat|ambient|downtempo|synthwave|idm|dance\b|club|disco house|eurobeat|chillwave|vaporwave|lo-fi house|footwork|minimal)/, 'House & Techno'],
  [/(classical|orchestr|baroque|opera|piano|choral|choir|chamber|symphon|romantic|string quartet|minimalis|composer|early music|renaissance|medieval|chant)/, 'Classical'],
  [/(soundtrack|score|musical|broadway|video game|vgm|disney|show tunes|children|kids|christmas|holiday|comedy|cabaret|theme)/, 'Screen & Stage'],
  [/(jazz|soul|funk|r&b|rnb|blues|swing|motown|disco|gospel|doo-wop|lounge|exotica|crooner|standards|bebop|chanson)/, 'Jazz, Soul & Funk'],
  [/(rock|punk|grunge|emo|shoegaze|post-|psych|surf|goth|industrial|noise|new wave|mod\b|britpop|krautrock|math)/, 'Rock & Punk'],
  [/(pop|indie|folk|country|singer|songwriter|acoustic|americana|bluegrass|worship|christian|ccm|cantautor|schlager|chanson|ballad|bedroom)/, 'Pop, Indie & Folk'],
];
function ruleSea(g){ for(const [re,n] of RULES) if(re.test(g)) return SI[n]; return -1; }
function genEn(x){ return TABLES.genEn[x]||x; }
function en(x){ return TABLES.en[x]||x; }
function titleCase(s){ return s.replace(/(^|[\s\-\/(])([a-zà-ÿ])/g,(m,a,b)=>a+b.toUpperCase()).replace(/\bAnd\b/g,'&').replace(/\bR&b\b/g,'R&B').replace(/\bEdm\b/g,'EDM').replace(/\bUk\b/g,'UK').replace(/\bLo-Fi\b/g,'Lo-fi'); }

/* ---------- main ---------- */
function build(files, progress=()=>{}){
  const t0=Date.now();
  /* 1. read the Liked Songs export (one Exportify CSV). If several files arrive, use the liked-songs one. */
  progress('read',0);
  const isLiked=n=>/liked|saved/i.test(n);
  let pickFile=files.length===1?files[0]:files.find(f=>isLiked(f.name));
  if(!pickFile) throw new Error('Drop just your Liked Songs export (one CSV file from Exportify).');
  const byKey=new Map(); const rows=[];
  for(const r of parseCSV(pickFile.text)){
    if(!('Track Name' in r)) break;
    const uri=(r['Track URI']||'').trim(); const isrc=(r['ISRC']||'').trim();
    if(uri && !uri.startsWith('spotify:track:')) continue;             /* skip local files, episodes */
    const key=isrc||uri||(r['Track Name']+'|'+r['Artist Name(s)']);
    if(byKey.has(key)||(uri&&byKey.has(uri))) continue;
    byKey.set(key,rows.length); if(uri) byKey.set(uri,rows.length); rows.push(r);
  }
  const N=rows.length;
  if(N<20) throw new Error(N?`Only ${N} songs found. An ocean needs at least 20.`:'No songs found. Make sure these are Exportify CSV files.');
  if(N>20000) throw new Error(`This library has ${N.toLocaleString()} songs. The limit is 20,000.`);
  if(!('Energy' in rows[0])||!('Genres' in rows[0])) throw new Error('These files are missing the Genres and Energy columns. Export them from exportify.net (not Spotify’s own data download).');
  const rng=mulberry32(hashStr(rows.map(r=>r['Track URI']).sort().join('')));
  const ru=(a,b)=>a+(b-a)*rng();

  /* 2. genres and seas */
  progress('genres',.1);
  const T=rows.map(r=>[...new Set((r['Genres']||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean))]);
  const cnt=counter(); T.forEach(t=>t.forEach(g=>inc(cnt,g)));
  const co=counter(); const ck=(a,b)=>a+'\u0001'+b;
  T.forEach(t=>{ for(const a of t) for(const b of t) if(a!==b) inc(co,ck(a,b)); });
  const coget=(a,b)=>co.get(ck(a,b))||0;
  const g2sea=new Map();
  for(const g of cnt.keys()){ if(EXACT.has(g)) g2sea.set(g,EXACT.get(g)); }
  const unmapped=[...cnt.keys()].filter(g=>!g2sea.has(g)).sort((a,b)=>cnt.get(b)-cnt.get(a));
  for(const g of unmapped){ const r=ruleSea(g); if(r>=0) g2sea.set(g,r); }
  for(const g of unmapped){ if(g2sea.has(g)) continue; const votes=counter();
    for(const h of cnt.keys()) if(g2sea.has(h)){ const c=coget(g,h); if(c) inc(votes,g2sea.get(h),c); }
    g2sea.set(g, votes.size?mostCommon(votes):SI['Pop, Indie & Folk']); }

  /* 3. synonyms, parents, pockets */
  progress('pockets',.25);
  const byCnt=[...cnt.keys()].sort((a,b)=>cnt.get(b)-cnt.get(a));
  const alias=new Map();
  for(const g of byCnt){ if(alias.has(g)) continue;
    for(const h of byCnt){ if(h===g||alias.has(h)||alias.has(g)) continue;
      if(cnt.get(h)<=cnt.get(g) && g2sea.get(h)===g2sea.get(g) && coget(h,g)/cnt.get(h)>=.8 && coget(g,h)/cnt.get(g)>=.8) alias.set(h,g); } }
  const canon=g=>alias.get(g)||g;
  const T2=T.map(t=>[...new Set(t.map(canon))].sort());
  const C=counter(); T2.forEach(t=>t.forEach(g=>inc(C,g)));
  const co2=counter(); T2.forEach(t=>{ for(const a of t) for(const b of t) if(a!==b) inc(co2,ck(a,b)); });
  const co2get=(a,b)=>co2.get(ck(a,b))||0;
  const MIN=Math.max(5,Math.min(12,Math.round(N/900)+3));
  const Cg=g=>C.get(g)||0;
  const parent=new Map();
  const gl=[...C.keys()];
  for(const g of gl){ let best=null;
    for(const p of gl){ if(p===g||g2sea.get(p)!==g2sea.get(g)||Cg(p)<MIN||Cg(g)>.7*Cg(p)||co2get(g,p)/Cg(g)<.6) continue;
      if(best===null||Cg(p)<Cg(best)) best=p; }
    if(best!==null) parent.set(g,best); }
  const depth=g=>{ let d=0; const seen=new Set(); while(parent.has(g)&&!seen.has(g)){ seen.add(g); g=parent.get(g); d++; } return d; };
  const pocketGenres=gl.filter(g=>Cg(g)>=MIN);
  const pocketOf=g=>{ const seen=new Set(); while(g!=null && Cg(g)<MIN && !seen.has(g)){ seen.add(g); g=parent.get(g); } return g!=null&&Cg(g)>=MIN?g:null; };
  const syn=new Map(); for(const [h,g] of alias){ if(!syn.has(g)) syn.set(g,[]); syn.get(g).push(h); }

  /* 4. each song's home pocket */
  const firstArtist=rows.map(r=>(r['Artist Name(s)']||'').split(/;|, (?=[A-Z])/)[0].trim());
  const home=new Array(N).fill(null);
  T2.forEach((t,i)=>{ if(!t.length) return; const sv=counter(); t.forEach(g=>inc(sv,g2sea.get(g)));
    let s=null,sb=-1; for(const [k,v] of sv) if(v>sb||(v===sb&&k<s)){ sb=v; s=k; }
    let cands=t.filter(g=>g2sea.get(g)===s).map(pocketOf).filter(Boolean);
    if(!cands.length){ const roots=pocketGenres.filter(g=>g2sea.get(g)===s&&!parent.has(g)); if(roots.length) cands=[roots.reduce((a,b)=>Cg(a)>=Cg(b)?a:b)]; }
    if(!cands.length){ /* a sea with no pocket big enough: make the biggest tag a pocket */ const g=t.filter(g=>g2sea.get(g)===s).reduce((a,b)=>Cg(a)>=Cg(b)?a:b); if(!pocketGenres.includes(g)) pocketGenres.push(g); C.set(g,Math.max(Cg(g),MIN)); cands=[g]; }
    home[i]=cands.reduce((a,b)=>{ const da=depth(a),db=depth(b); return da>db||(da===db&&Cg(a)<=Cg(b))?a:b; }); });

  /* 5. songs with no genre: same artist, then known artists, then nearest by sound */
  progress('infer',.4);
  const FEATS=['Energy','Valence','Danceability','Acousticness','Instrumentalness','Speechiness','Loudness','Tempo'];
  const X=rows.map(r=>FEATS.map(k=>{ const v=parseFloat(r[k]); return isFinite(v)?v:0; }));
  const mu=FEATS.map((_,j)=>X.reduce((s,x)=>s+x[j],0)/N), sd=FEATS.map((_,j)=>Math.sqrt(X.reduce((s,x)=>s+(x[j]-mu[j])**2,0)/N)+1e-9);
  const Xn=X.map(x=>x.map((v,j)=>(v-mu[j])/sd[j]));
  const inferred=new Array(N).fill(0);
  const artHome=new Map(); home.forEach((h,i)=>{ if(!h) return; const a=firstArtist[i]; if(!artHome.has(a)) artHome.set(a,counter()); inc(artHome.get(a),h); });
  const tagged=[]; home.forEach((h,i)=>{ if(h) tagged.push(i); });
  const rootOf=h=>{ let g=h; const seen=new Set(); while(parent.get(g)&&pocketOf(parent.get(g))&&!seen.has(g)){ seen.add(g); g=pocketOf(parent.get(g)); } return g; };
  if(!tagged.length) throw new Error('None of these songs have genres. Exportify adds genres when its “Genres” option is on.');
  for(let i=0;i<N;i++){ if(home[i]) continue; inferred[i]=1; const a=firstArtist[i];
    if(artHome.has(a)){ home[i]=mostCommon(artHome.get(a)); continue; }
    const kg=TABLES.know[a]; if(kg && Cg(kg)>=MIN && pocketGenres.includes(kg)){ home[i]=kg; inferred[i]=3; continue; }
    const d=[]; for(const j of tagged){ let s=0; const xi=Xn[i], xj=Xn[j]; for(let k=0;k<xi.length;k++){ const e=xi[k]-xj[k]; s+=e*e; } d.push([s,j]); }
    d.sort((p,q)=>p[0]-q[0]); const v=counter(); d.slice(0,15).forEach(([,j])=>inc(v,rootOf(home[j]))); home[i]=mostCommon(v); inferred[i]=2; }

  /* 6. seas: split a dominant sea into its biggest genres, merge tiny ones into "Other shores" */
  progress('seas',.55);
  let seaDefs=SEA_DEFS.map(s=>({n:s.n}));
  const pocketSea=new Map(); pocketGenres.forEach(g=>pocketSea.set(g,g2sea.get(g)));
  const pp=g=>{ const p=parent.get(g); return p?pocketOf(p):null; };
  const members=new Map(); home.forEach((h,i)=>{ if(!members.has(h)) members.set(h,[]); members.get(h).push(i); });
  const kidsMap=new Map(); pocketGenres.forEach(g=>{ const p=pp(g); if(p&&p!==g){ if(!kidsMap.has(p)) kidsMap.set(p,[]); kidsMap.get(p).push(g); } });
  const kids=g=>(kidsMap.get(g)||[]).slice().sort((a,b)=>Cg(b)-Cg(a));
  const subMemo=new Map();
  const subtotal=g=>{ if(subMemo.has(g)) return subMemo.get(g); subMemo.set(g,0); const v=(members.get(g)||[]).length+kids(g).reduce((s,k)=>s+subtotal(k),0); subMemo.set(g,v); return v; };
  const seaCountOf=()=>{ const c=new Array(seaDefs.length).fill(0); home.forEach(h=>c[pocketSea.get(h)]++); return c; };
  let sc=seaCountOf();
  const big=sc.map((c,s)=>[c,s]).filter(([c])=>c>.4*N&&N>=300);
  for(const [count,s] of big){
    let cands=pocketGenres.filter(g=>pocketSea.get(g)===s&&!pp(g)).map(g=>({g,n:subtotal(g)}));
    for(let guard=0;guard<4;guard++){ cands.sort((a,b)=>b.n-a.n); const top=cands[0]; if(!top||top.n<.6*count||!kids(top.g).length) break;
      cands=cands.slice(1).concat(kids(top.g).map(k=>({g:k,n:subtotal(k)})), [{g:top.g,n:(members.get(top.g)||[]).length,own:true}]); }
    cands.sort((a,b)=>b.n-a.n);
    const pick=cands.filter(c=>!c.own&&c.n>=.12*count).slice(0,4);
    if(pick.length<2) continue;
    pick.slice(1).forEach(c=>{ const ns=seaDefs.length;   /* the biggest piece keeps the original sea */ seaDefs.push({n:titleCase(genEn(c.g)),from:s});
      const stack=[c.g]; while(stack.length){ const g=stack.pop(); pocketSea.set(g,ns); kids(g).forEach(k=>stack.push(k)); }
      parent.delete(c.g); kidsMap.forEach(arr=>{ const k=arr.indexOf(c.g); if(k>=0) arr.splice(k,1); }); });
  }
  subMemo.clear(); sc=seaCountOf();
  const small=Math.max(12,Math.round(N*.008));
  const tiny=sc.map((c,s)=>[c,s]).filter(([c])=>c>0&&c<small).map(([,s])=>s);
  if(tiny.length>=2){ const ns=seaDefs.length; seaDefs.push({n:'Other shores'}); pocketGenres.forEach(g=>{ if(tiny.includes(pocketSea.get(g))) pocketSea.set(g,ns); }); }
  sc=seaCountOf();
  /* keep only seas with songs, renumber */
  const keep=sc.map((c,s)=>c>0?s:-1).filter(s=>s>=0); const remap=new Map(keep.map((s,i)=>[s,i]));
  seaDefs=keep.map(s=>seaDefs[s]); pocketGenres.forEach(g=>pocketSea.set(g,remap.has(pocketSea.get(g))?remap.get(pocketSea.get(g)):null));
  const S=seaDefs.length;
  const seaOf=home.map(h=>pocketSea.get(h));
  const seaCount=new Array(S).fill(0); seaOf.forEach(s=>seaCount[s]++);
  /* which sea each genre tag belongs to now (through its pocket if it has one) */
  const tagSea=g=>{ const p=pocketOf(g); if(p&&pocketSea.get(p)!=null) return pocketSea.get(p); const o=g2sea.get(g); for(let s=0;s<S;s++) if(seaDefs[s].n===SEA_DEFS[o].n) return s; return null; };
  const xseas=T2.map((t,i)=>[...new Set(t.map(tagSea).filter(s=>s!=null&&s!==seaOf[i]))].sort((a,b)=>a-b));

  /* 7. lay the seas out by how much they share (classical MDS), then push apart */
  progress('layout',.65);
  const M=[...Array(S)].map(()=>new Array(S).fill(0));
  xseas.forEach((xs,i)=>xs.forEach(x=>{ M[seaOf[i]][x]++; M[x][seaOf[i]]++; }));
  const Dm=M.map((r,a)=>r.map((v,b)=>a===b?0:1/(.05+v/(Math.sqrt(seaCount[a]*seaCount[b])+1e-9)*6)));
  let P;
  if(S>=3){ const J=(i,j)=>(i===j?1:0)-1/S; const D2=Dm.map(r=>r.map(v=>v*v));
    const B=[...Array(S)].map((_,i)=>[...Array(S)].map((_,j)=>{ let s=0; for(let k=0;k<S;k++) for(let l=0;l<S;l++) s+=J(i,k)*D2[k][l]*J(l,j); return -.5*s; }));
    const {w,V}=jacobiEigen(B); const idx=w.map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]).slice(0,2).map(x=>x[1]);
    P=[...Array(S)].map((_,i)=>idx.map(k=>V[i][k]*Math.sqrt(Math.max(w[k],1e-9)))); }
  else P=[...Array(S)].map((_,i)=>[i*2-1,0]);
  const mx=Math.max(...P.flat().map(Math.abs))+1e-9; P=P.map(p=>[p[0]/mx*900+ru(-1,1),p[1]/mx*900+ru(-1,1)]);

  /* 8. pockets: circle-pack each sea's root genres, nest children below */
  progress('pockets2',.72);
  const LAYER=150;
  const prad=g=>10+7.5*Math.sqrt(subtotal(g));
  const pack=rads=>{ const out=[]; for(const r of rads){ let t=0; for(;;){ const rr=2.2*t, x=Math.cos(t)*rr, z=Math.sin(t)*rr; if(out.every(([ox,oz,or])=>Math.hypot(x-ox,z-oz)>=r+or+12)){ out.push([x,z,r]); break; } t+=.05; } } return out; };
  const seaR=new Array(S).fill(100), seaRoots=[];
  for(let s=0;s<S;s++){ const roots=pocketGenres.filter(g=>pocketSea.get(g)===s&&!pp(g)&&subtotal(g)>0).sort((a,b)=>subtotal(b)-subtotal(a));
    const lay=pack(roots.map(prad)); seaRoots.push([roots,lay]); seaR[s]=Math.max(60,...lay.map(([x,z,r])=>Math.hypot(x,z)+r))+30; }
  for(let it=0;it<600;it++){ let moved=false;
    for(let a=0;a<S;a++) for(let b=a+1;b<S;b++){ const dx=P[b][0]-P[a][0], dz=P[b][1]-P[a][1]; const L=Math.hypot(dx,dz)+1e-9; const need=seaR[a]+seaR[b]+220;
      if(L<need){ const k=(need-L)/2/L; P[a][0]-=dx*k; P[a][1]-=dz*k; P[b][0]+=dx*k; P[b][1]+=dz*k; moved=true; } }
    const cx=P.reduce((s,p)=>s+p[0],0)/S, cz=P.reduce((s,p)=>s+p[1],0)/S; P.forEach(p=>{ p[0]-=cx; p[1]-=cz; }); if(!moved) break; }
  const pockets=[], pid=new Map();
  const label=g=>{ const ss=(syn.get(g)||[]).slice().sort().slice(0,2); return [g,...ss].map(genEn).join(' / '); };
  const place=(g,cx,cz,topY,rad,sea,par,d)=>{ const i=pockets.length; pid.set(g,i);
    pockets.push({n:label(g),s:sea,p:par,d,x:+cx.toFixed(1),y:+topY.toFixed(1),z:+cz.toFixed(1),r:+rad.toFixed(1),c:subtotal(g),own:(members.get(g)||[]).length});
    const ks=kids(g).filter(k=>subtotal(k)>0&&pocketSea.get(k)===sea); const ang=rng()*TAU;
    ks.forEach((k,j)=>{ const kr=prad(k), dist=rad*.35+kr*.6, a=ang+j*TAU/Math.max(1,ks.length); place(k,cx+Math.cos(a)*dist,cz+Math.sin(a)*dist,topY-LAYER,kr,sea,i,d+1); }); };
  for(let s=0;s<S;s++){ const [roots,lay]=seaRoots[s]; roots.forEach((g,k)=>place(g,P[s][0]+lay[k][0],P[s][1]+lay[k][1],-60,lay[k][2],s,-1,0)); }
  /* any home pocket not reached (detached by a split) gets placed as a root of its sea */
  home.forEach(h=>{ if(!pid.has(h)){ const s=pocketSea.get(h); place(h,P[s][0]+ru(-seaR[s],seaR[s])*.5,P[s][1]+ru(-seaR[s],seaR[s])*.5,-60,prad(h),s,-1,0); } });

  /* 9. songs: artists cluster within their pocket, louder songs higher */
  progress('songs',.82);
  const num=(r,k,d=0)=>{ const v=parseFloat(r[k]); return isFinite(v)?v:d; };
  const energy=rows.map(r=>num(r,'Energy')), valence=rows.map(r=>num(r,'Valence'));
  const pos=new Array(N);
  for(const [g,mem] of members){ const pk=pockets[pid.get(g)]; const byArt=new Map();
    mem.forEach(i=>{ const a=firstArtist[i]; if(!byArt.has(a)) byArt.set(a,[]); byArt.get(a).push(i); });
    const arts=[...byArt.keys()].sort((a,b)=>byArt.get(b).length-byArt.get(a).length); const golden=Math.PI*(3-Math.sqrt(5));
    arts.forEach((a,k)=>{ const rr=pk.r*.9*Math.sqrt((k+.5)/arts.length), ang=k*golden+rng()*.3; const ax=pk.x+Math.cos(ang)*rr, az=pk.z+Math.sin(ang)*rr; const sr=3+3*Math.sqrt(byArt.get(a).length);
      byArt.get(a).forEach(i=>{ const t=rng()*TAU, q=sr*Math.sqrt(rng()); const y=pk.y-(1-energy[i])*(LAYER*.8)+ru(-4,4); pos[i]=[+(ax+Math.cos(t)*q).toFixed(1),+y.toFixed(1),+(az+Math.sin(t)*q).toFixed(1)]; }); }); }

  progress('done',1);
  const enArtists=x=>(x||'').split(';').map(a=>en(a.trim())).join(', ');
  return {
    v:2, meta:{songs:N, seas:S, built:new Date().toISOString().slice(0,10), ms:Date.now()-t0},
    seas:seaDefs.map((s,i)=>({n:s.n,x:+P[i][0].toFixed(1),z:+P[i][1].toFixed(1),r:+seaR[i].toFixed(1),c:seaCount[i]})),
    pockets, playlists:[],
    songs:{
      id:rows.map(r=>(r['Track URI']||'').split(':').pop()),
      t:rows.map(r=>en(r['Track Name']||'')), a:rows.map(r=>enArtists(r['Artist Name(s)'])), al:rows.map(r=>en(r['Album Name']||'')),
      g:T.map(t=>t.map(genEn).join(', ')), pk:home.map(h=>pid.get(h)), inf:inferred,
      e:energy.map(x=>Math.round(x*100)), v:valence.map(x=>Math.round(x*100)),
      bpm:rows.map(r=>Math.round(num(r,'Tempo'))), dn:rows.map(r=>Math.round(num(r,'Danceability')*100)), ac:rows.map(r=>Math.round(num(r,'Acousticness')*100)),
      sp:rows.map(r=>Math.round(Math.min(1,num(r,'Speechiness')*2.5)*100)), ins:rows.map(r=>Math.round(num(r,'Instrumentalness')*100)),
      ld:rows.map(r=>Math.round(Math.min(1,Math.max(0,(num(r,'Loudness',-30)+30)/28))*100)),
      xs:xseas, p:pos,
    }};
}

if(typeof module!=='undefined') module.exports={build,parseCSV};
if(typeof self!=='undefined' && typeof WorkerGlobalScope!=='undefined' && self instanceof WorkerGlobalScope){
  self.onmessage=e=>{ try{ const o=build(e.data.files,(step,f)=>self.postMessage({type:'progress',step,f})); self.postMessage({type:'done',ocean:o}); }
    catch(err){ self.postMessage({type:'error',message:err.message||String(err)}); } };
}
