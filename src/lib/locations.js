// Kenya admin hierarchy  47 counties, 290 constituencies, ~1000 wards.
// Wards marked {} need data from the IEBC 2022 register.
// To add: replace {} with {"Ward Name 1":[], "Ward Name 2":[]}
//
// TEST DATA  verify against IEBC register before production use.

export const LOCATIONS = {
  // ============ NAIROBI (17 const) ============
  "Nairobi": {
    "Westlands": {"Kitisuru":[],"Parklands/Highridge":[],"Karura":[],"Kangemi":[],"Mountain View":[]},
    "Dagoretti North": {"Kilimani":[],"Kawangware":[],"Gatina":[],"Kileleshwa":[],"Kabiro":[]},
    "Dagoretti South": {"Ngando":[],"Riruta":[],"Uthiru/Ruthimitu":[],"Waithaka":[]},
    "Langata": {"Karen":[],"Nairobi West":[],"Mugumu-ini":[],"South C":[],"Nyayo Highrise":[]},
    "Kibra": {"Laini Saba":[],"Lindi":[],"Makina":[],"Woodley/Kenyatta Golf Course":[],"Sarangombe":[]},
    "Roysambu": {"Githurai":[],"Kahawa West":[],"Zimmerman":[],"Roysambu":[],"Kahawa":[]},
    "Kasarani": {"Clay City":[],"Mwiki":[],"Kasarani":[],"Njiru":[],"Ruai":[]},
    "Ruaraka": {"Baba Dogo":[],"Utalii":[],"Mathare North":[],"Korogocho":[],"Lucky Summer":[]},
    "Embakasi South": {"Imara Daima":[],"Kwa Njenga":[],"Kwa Reuben":[],"Pipeline":[],"Kware":[]},
    "Embakasi North": {"Kariobangi North":[],"Dandora Area I":[],"Dandora Area II":[],"Dandora Area III":[],"Dandora Area IV":[]},
    "Embakasi Central": {"Kayole North":[],"Kayole Central":[],"Komarock":[],"Matopeni/Spring Valley":[],"Kayole South":[]},
    "Embakasi East": {"Upper Savannah":[],"Lower Savannah":[],"Embakasi":[],"Utawala":[],"Mihango":[]},
    "Embakasi West": {"Umoja I":[],"Umoja II":[],"Mowlem":[],"Kariobangi South":[]},
    "Makadara": {"Maringo/Hamza":[],"Harambee":[],"Makongeni":[],"Viwandani":[],"Eastleigh North":[]},
    "Kamukunji": {"Kiamaiko":[],"Ngara":[],"Pumwani":[],"Eastleigh South":[],"Airbase":[]},
    "Starehe": {"Nairobi Central":[],"Ngara":[],"Pangani":[],"Ziwani/Kariokor":[],"Landimawe":[]},
    "Mathare": {"Hospital":[],"Mabatini":[],"Huruma":[],"Ngei":[],"Mlango Kubwa":[]},
  },

  // ============ MOMBASA (6 const) ============
  "Mombasa": {
    "Changamwe": {"Port Reitz":[],"Kipevu":[],"Airport":[],"Chaani":[],"Miritini":[]},
    "Jomvu": {"Jomvu Kuu":[],"Mikindani":[],"Miritini":[]},
    "Kisauni": {"Mjambere":[],"Junda":[],"Bamburi":[],"Mwakirunge":[],"Mtopanga":[],"Magogoni":[],"Shanzu":[]},
    "Nyali": {"Frere Town":[],"Ziwa la Ng'ombe":[],"Mkomani":[],"Kongowea":[],"Kadzandani":[]},
    "Likoni": {"Mtongwe":[],"Shika Adabu":[],"Bofu":[],"Likoni":[],"Timbwani":[]},
    "Mvita": {"Mji wa Kale/Makadara":[],"Tudor":[],"Tononoka":[],"Shimanzi/Ganjoni":[],"Majengo":[]},
  },

  // ============ KWALE (4 const) ============
  "Kwale": {
    "Msambweni": {"Gombato Bongwe":[],"Ukunda":[],"Kinondo":[],"Ramisi":[]},
    "Lunga Lunga": {"Pongwe/Kikoneni":[],"Dzombo":[],"Mwereni":[],"Vanga":[]},
    "Matuga": {"Tsimba Golini":[],"Waa":[],"Tiwi":[],"Kubo South":[],"Mkongani":[]},
    "Kinango": {"Nadavaya":[],"Puma":[],"Kinango":[],"Mackinnon Road":[],"Chengoni/Samburu":[],"Mwavumbo":[],"Kasemeni":[]},
  },

  // ============ KILIFI (7 const) ============
  "Kilifi": {
    "Kilifi North": {"Tezo":[],"Sokoni":[],"Kibarani":[],"Dabaso":[],"Matsangoni":[],"Watamu":[],"Mnarani":[]},
    "Kilifi South": {"Junju":[],"Mwarakaya":[],"Shimo la Tewa":[],"Chasimba":[],"Mtepeni":[]},
    "Kaloleni": {"Mariakani":[],"Kayafungo":[],"Kaloleni":[],"Mwanamwinga":[]},
    "Rabai": {"Mwawesa":[],"Ruruma":[],"Kamarim":[],"Mwabay anyi":[],"Rabai/Kisurutini":[]},
    "Ganze": {"Ganze":[],"Bamba":[],"Jaribuni":[],"Sokoke":[]},
    "Malindi": {"Jilore":[],"Kakuyuni":[],"Ganda":[],"Malindi Town":[],"Shella":[]},
    "Magarini": {"Marafa":[],"Magarini":[],"Gongoni":[],"Adu":[],"Garashi":[],"Sabaki":[]},
  },

  // ============ TANA RIVER (3 const) ============
  "Tana River": {
    "Garsen": {"Kipini East":[],"Garsen South":[],"Kipini West":[],"Garsen Central":[],"Garsen West":[]},
    "Galole": {"Wayu":[],"Mikinduni":[],"Chewani":[],"Kinakomba":[]},
    "Bura": {"Bangale":[],"Sala":[],"Madogo":[],"Bura":[],"Chewele":[]},
  },

  // ============ LAMU (2 const) ============
  "Lamu": {
    "Lamu East": {"Faza":[],"Kiunga":[],"Basuba":[]},
    "Lamu West": {"Shella":[],"Mkomani":[],"Hindi":[],"Mkunumbi":[],"Hongwe":[],"Witu":[],"Bahari":[]},
  },

  // ============ TAITA TAVETA (4 const) ============
  "Taita Taveta": {
    "Taveta": {"Chala":[],"Mahoo":[],"Bomeni":[],"Mboghonyi":[]},
    "Wundanyi": {"Wundanyi/Mbale":[],"Werugha":[],"Wumingu/Kishushe":[],"Mwanda/Mgange":[]},
    "Mwatate": {"Rong'o":[],"Mwatate":[],"Bura":[],"Chawia":[]},
    "Voi": {"Kaloleni":[],"Sagala":[],"Mbololo":[],"Marungu":[],"Ngolia":[],"Kasigau":[]},
  },

  // ============ GARISSA (6 const) ============
  "Garissa": {
    "Garissa Township": {"Waberi":[],"Galbet":[],"Township":[],"Iftin":[]},
    "Balambala": {"Balambala":[],"Danyere":[],"Jara Jara":[],"Saka":[],"Sankuri":[]},
    "Lagdera": {"Modogashe":[],"Benane":[],"Goreale":[],"Baraki":[],"Sabena":[]},
    "Dadaab": {"Dertu":[],"Dadaab":[],"Labasigale":[],"Damajale":[],"Liboi":[],"Abakaile":[]},
    "Fafi": {"Bura":[],"Dekaharia":[],"Jarajila":[],"Fafi":[],"Nanighi":[]},
    "Ijara": {"Hulugho":[],"Sangailu":[],"Ijara":[],"Masalani":[]},
  },

  // ============ WAJIR (6 const) ============
  "Wajir": {
    "Wajir North": {"Gurar":[],"Bute":[],"Korbar":[],"Danaba":[],"Ganyure":[]},
    "Wajir East": {"Wagberi":[],"Township":[],"Barwago":[],"Khorof Harar":[],"Hadado":[]},
    "Tarbaj": {"Elben":[],"Sarman":[],"Tarbaj":[],"Wargadud":[],"Tarbaj East":[]},
    "Wajir West": {"Arbajahan":[],"Hadado/Athibohol":[],"Ademasajide":[],"Ganyure/Wagalla":[],"Griftu":[]},
    "Eldas": {"Eldas":[],"Della":[],"Lakoley South/Basir":[],"Elnur/Tula Tula":[],"Batalu":[]},
    "Wajir South": {"Benane":[],"Burder":[],"Dadaja Bula":[],"Habaswein":[],"Ibrahim Ure":[],"Dif":[]},
  },

  // ============ MANDERA (6 const) ============
  "Mandera": {
    "Mandera West": {"Takaba South":[],"Takaba":[],"Lagsure":[],"Dandu":[],"Gither":[]},
    "Banissa": {"Banissa":[],"Derkhale":[],"Guba":[],"Malkamari":[],"Kiliwehiri":[]},
    "Mandera North": {"Ashabito":[],"Guticha":[],"Morothile":[],"Rhamu":[],"Rhamu Dimtu":[]},
    "Mandera South": {"Wargadud":[],"Kutulo":[],"Elwak South":[],"Elwak North":[],"Shimbir Fatuma":[]},
    "Mandera East": {"Arabia":[],"Township":[],"Bullo":[],"Neboi":[],"Khalalio":[]},
    "Lafey": {"Libehia":[],"Lafey":[],"Warankara":[],"Sala":[],"Fino":[]},
  },

  // ============ MARSABIT (4 const) ============
  "Marsabit": {
    "Moyale": {"Butiye":[],"Sololo":[],"Heillu/Manyatta":[],"Golbo":[],"Moyale Township":[],"Uran":[],"Obbu":[]},
    "North Horr": {"Dukana":[],"Maikona":[],"Turbi":[],"North Horr":[],"Illeret":[]},
    "Saku": {"Sagante/Jaldesa":[],"Karare":[],"Marsabit Central":[]},
    "Laisamis": {"Loiyangalani":[],"Kargi/South Horr":[],"Korr/Ngurunit":[],"Logologo":[],"Laisamis":[]},
  },

  // ============ ISIOLO (2 const) ============
  "Isiolo": {
    "Isiolo North": {"Wabera":[],"Bulla Pesa":[],"Chari":[],"Cherab":[],"Ngare Mara":[],"Burat":[],"Oldo/Nyiro":[]},
    "Isiolo South": {"Garba Tula":[],"Kina":[],"Sericho":[]},
  },

  // ============ MERU (9 const) ============
  "Meru": {
    "Igembe South": {"Maua":[],"Kiegoi/Antubochiu":[],"Athiru Gaiti":[],"Akachiu":[],"Kanuni":[]},
    "Igembe Central": {"Akirang'ondu":[],"Athiru Ruujine":[],"Igembe East":[],"Njia":[],"Kangeta":[]},
    "Igembe North": {"Antuambui":[],"Ntunene":[],"Antubetwe Kiongo":[],"Naathu":[],"Amwathi":[]},
    "Tigania West": {"Athwana":[],"Akithii":[],"Kianjai":[],"Nkomo":[],"Mbeu":[]},
    "Tigania East": {"Thangatha":[],"Mikinduri":[],"Kiguchwa":[],"Muthara":[],"Karama":[]},
    "North Imenti": {"Municipality":[],"Ntima East":[],"Ntima West":[],"Nyaki West":[],"Nyaki East":[]},
    "Buuri": {"Timau":[],"Kisima":[],"Kibirichia":[],"Kiirua/Naari":[],"Ruiri/Rwarera":[]},
    "Central Imenti": {"Mwanganthia":[],"Abothuguchi Central":[],"Abothuguchi West":[],"Kiagu":[]},
    "South Imenti": {"Mitunguu":[],"Igoji East":[],"Igoji West":[],"Abogeta East":[],"Abogeta West":[],"Nkuene":[]},
  },

  // ============ THARAKA-NITHI (3 const) ============
  "Tharaka-Nithi": {
    "Maara": {"Mitheru":[],"Muthambi":[],"Mwimbi":[],"Ganga":[],"Chogoria":[]},
    "Chuka/Igambang'ombe": {"Mariani":[],"Karingani":[],"Magumoni":[],"Mugo":[],"Igambang'ombe":[]},
    "Tharaka": {"Gatunga":[],"Mukure":[],"Chiakariga":[],"Marimanti":[],"Nkondi":[]},
  },

  // ============ EMBU (4 const) ============
  "Embu": {
    "Manyatta": {"Ruguru/Ngandori":[],"Kithimu":[],"Nginda":[],"Mbeti North":[],"Kirimari":[],"Gaturi South":[]},
    "Runyenjes": {"Kagaari Central":[],"Kagaari North":[],"Kagaari South":[],"Kagaari East":[],"Central Ward":[],"Kyeni South":[]},
    "Mbeere South": {"Mwea":[],"Mbeti South":[],"Mavuria":[],"Kiambere":[]},
    "Mbeere North": {"Nthawa":[],"Muminji":[],"Evurore":[]},
  },

  // ============ KITUI (8 const) ============
  "Kitui": {
    "Mwingi North": {"Ngomeni":[],"Kyuso":[],"Mumoni":[],"Tseikuru":[],"Tharaka":[]},
    "Mwingi West": {"Kyome/Thaana":[],"Nguutani":[],"Migwani":[],"Kiomo/Kyethani":[]},
    "Mwingi Central": {"Central":[],"Kivou":[],"Nguni":[],"Nuu":[],"Mui":[],"Waita":[]},
    "Kitui West": {"Mutonguni":[],"Kauwi":[],"Matinyani":[],"Kwa Mutonga/Kithumula":[]},
    "Kitui Rural": {"Kisasi":[],"Mbitini":[],"Kwavonza/Yatta":[],"Kanyangi":[]},
    "Kitui Central": {"Miambani":[],"Township":[],"Kyangwithya West":[],"Mulango":[],"Kyangwithya East":[]},
    "Kitui East": {"Zombe/Mwitika":[],"Nzambani":[],"Chuluni":[],"Voo/Kyamatu":[],"Endau/Malalani":[],"Mutito/Kaliku":[]},
    "Kitui South": {"Ikanga/Kyatune":[],"Mutomo":[],"Mutha":[],"Ikutha":[],"Kanziko":[],"Athi":[]},
  },

  // ============ MACHAKOS (8 const) ============
  "Machakos": {
    "Masinga": {"Kivaa":[],"Masinga Central":[],"Ekalakala":[],"Muthesya":[],"Ndithini":[]},
    "Yatta": {"Ndalani":[],"Mavoloni":[],"Katangi":[],"Kithimani":[],"Ikombe":[]},
    "Kangundo": {"Kangundo North":[],"Kangundo Central":[],"Kangundo East":[],"Kangundo West":[]},
    "Matungulu": {"Tala":[],"Matungulu North":[],"Matungulu East":[],"Matungulu West":[],"Kyeleni":[]},
    "Kathiani": {"Mitaboni":[],"Kathiani Central":[],"Upper Kaewa/Iveti":[],"Lower Kaewa/Kaani":[]},
    "Mavoko": {"Athi River":[],"Kinanie":[],"Muthwani":[],"Syokimau/Mulolongo":[]},
    "Machakos Town": {"Kalama":[],"Mua":[],"Mumbuni North":[],"Machakos Central":[],"Mumbuni South":[],"Mumbuni West":[],"Kola":[]},
    "Mwala": {"Mbiuni":[],"Makutano/Mwala":[],"Masii":[],"Muthetheni":[],"Wamunyu":[],"Kibauni":[]},
  },

  // ============ MAKUENI (6 const) ============
  "Makueni": {
    "Mbooni": {"Tulimani":[],"Mbooni":[],"Kithungo/Kitundu":[],"Kisau/Kiteta":[],"Kalawa":[],"Waia/Kako":[]},
    "Kilome": {"Kasikeu":[],"Mukaa":[],"Kiima Kiu/Kalanzoni":[]},
    "Kaiti": {"Ukia":[],"Kee":[],"Kilungu":[],"Ilima":[]},
    "Makueni": {"Wote":[],"Muvau/Kikuumini":[],"Mavindini":[],"Kitise/Kithuki":[],"Kathonzweni":[],"Nzaui/Kilili/Kalamba":[],"Mbitini":[]},
    "Kibwezi West": {"Makindu":[],"Nguumo":[],"Kikumbulyu North":[],"Kikumbulyu South":[],"Nguu/Masumba":[],"Emali/Mulala":[]},
    "Kibwezi East": {"Masongaleni":[],"Mtito Andei":[],"Thange":[],"Ivingoni/Nzambani":[]},
  },

  // ============ NYANDARUA (5 const) ============
  "Nyandarua": {
    "Kinangop": {"Engineer":[],"Gathara":[],"North Kinangop":[],"Murungaru":[],"Njabini/Kiburu":[],"Nyakio":[],"Magumu":[]},
    "Kipipiri": {"Wanjohi":[],"Kipipiri":[],"Geta":[],"Githioro":[]},
    "Ol Kalou": {"Karau":[],"Kanjuiri Range":[],"Mirangine":[],"Kaimbaga":[],"Rurii":[]},
    "Ol Jorok": {"Gathanji":[],"Gatima":[],"Weru":[],"Charagita":[]},
    "Ndaragwa": {"Leshau/Pondo":[],"Kiriita":[],"Central":[],"Shamata":[]},
  },

  // ============ NYERI (6 const) ============
  "Nyeri": {
    "Tetu": {"Dedan Kimathi":[],"Wamagana":[],"Aguthi/Gaaki":[]},
    "Kieni": {"Mweiga":[],"Naromoru Kiamathaga":[],"Mugunda":[],"Gatarakwa":[],"Thegu River":[],"Kabaru":[],"Gakawa":[]},
    "Mathira": {"Ruguru":[],"Muguru":[],"Kirimukuyu":[],"Karatina Town":[],"Konyu":[],"Iriaini":[]},
    "Othaya": {"Mahiga":[],"Iriaini":[],"Chinga":[],"Karima":[]},
    "Mukurweini": {"Gikondi":[],"Rugi":[],"Mukurwe-ini West":[],"Mukurwe-ini Central":[]},
    "Nyeri Town": {"Kiganjo/Mathari":[],"Rware":[],"Gatitu/Muruguru":[],"Ruringu":[],"Kamakwa/Mukaro":[]},
  },

  // ============ KIRINYAGA (4 const) ============
  "Kirinyaga": {
    "Mwea": {"Mutithi":[],"Kangai":[],"Wamumu":[],"Nyangati":[],"Murinduko":[],"Gathigiriri":[],"Tebere":[],"Thiba":[]},
    "Gichugu": {"Kabare":[],"Baragwi":[],"Njukiini":[],"Ngariama":[],"Karumandi":[]},
    "Ndia": {"Mukure":[],"Kiine":[],"Kariti":[]},
    "Kirinyaga Central": {"Mutira":[],"Kanyekini":[],"Kerugoya":[],"Inoi":[]},
  },

  // ============ MURANG'A (7 const) ============
  "Murang'a": {
    "Kangema": {"Kanyenya-ini":[],"Muguru":[],"Rwathia":[]},
    "Mathioya": {"Kiru":[],"Kamacharia":[],"Kangema":[]},
    "Kiharu": {"Wangu":[],"Mugoiri":[],"Mbiri":[],"Township":[],"Murarandia":[],"Gaturi":[]},
    "Kigumo": {"Kahumbu":[],"Muthithi":[],"Kigumo":[],"Kangari":[],"Kinyona":[]},
    "Maragua": {"Kimorori/Wempa":[],"Makuyu":[],"Kambiti":[],"Kamahuha":[],"Ichagaki":[],"Nginda":[]},
    "Kandara": {"Ng'araria":[],"Muruka":[],"Kagundu-ini":[],"Gaichanjiru":[],"Ithiru":[],"Ruchu":[]},
    "Gatanga": {"Ithanga":[],"Kakuzi/Mitubiri":[],"Mugumo-ini":[],"Kihumbu-ini":[],"Gatanga":[],"Kariara":[]},
  },

  // ============ KIAMBU (12 const) ============
  "Kiambu": {
    "Gatundu South": {"Kiamwangi":[],"Kiganjo":[],"Ndarugu":[],"Ngenda":[]},
    "Gatundu North": {"Gituamba":[],"Githobokoni":[],"Chania":[],"Mang'u":[]},
    "Juja": {"Murera":[],"Theta":[],"Juja":[],"Witeithie":[],"Kalimoni":[]},
    "Thika Town": {"Township":[],"Kamenu":[],"Hospital":[],"Gatuanyaga":[],"Ngoliba":[]},
    "Ruiru": {"Gitothua":[],"Biashara":[],"Gatongora":[],"Kahawa Sukari":[],"Kahawa Wendani":[],"Kiuu":[],"Mwiki":[],"Mwihoko":[]},
    "Githunguri": {"Githunguri":[],"Githiga":[],"Ikinu":[],"Ngewa":[],"Komothai":[]},
    "Kiambu": {"Ting'ang'a":[],"Ndumberi":[],"Riabai":[],"Township":[]},
    "Kiambaa": {"Cianda":[],"Karuri":[],"Ndenderu":[],"Muchatha":[],"Kihara":[]},
    "Kabete": {"Gitaru":[],"Muguga":[],"Nyathuna":[],"Kabete":[],"Uthiru":[]},
    "Kikuyu": {"Kikuyu":[],"Karai":[],"Nachu":[],"Sigona":[],"Kinoo":[]},
    "Limuru": {"Bibirioni":[],"Limuru Central":[],"Ndeiya":[],"Limuru East":[],"Ngecha Tigoni":[]},
    "Lari": {"Kinale":[],"Kijabe":[],"Nyanduma":[],"Kamburu":[],"Lari/Kirenga":[]},
  },

  // ============ TURKANA (6 const) ============
  "Turkana": {
    "Turkana North": {"Kaeris":[],"Lakezone":[],"Lapur":[],"Kaaleng/Kaikor":[],"Kibish":[],"Nakalale":[]},
    "Turkana West": {"Kakuma":[],"Lopur":[],"Letea":[],"Songot":[],"Kalobeyei":[],"Lokichoggio":[],"Nanaam":[]},
    "Turkana Central": {"Kerio Delta":[],"Kang'atotha":[],"Kalokol":[],"Lodwar Township":[],"Kanamkemer":[]},
    "Loima": {"Kotaruk/Lobei":[],"Turkwel":[],"Loima":[],"Lokiriama/Lorengippi":[]},
    "Turkana South": {"Kaputir":[],"Katilu":[],"Lobokat":[],"Kalapata":[],"Lokichar":[]},
    "Turkana East": {"Kapedo/Napeitom":[],"Katilia":[],"Lokori/Kochodin":[]},
  },

  // ============ WEST POKOT (4 const) ============
  "West Pokot": {
    "Kapenguria": {"Riwo":[],"Kapenguria":[],"Mnagei":[],"Siyoi":[],"Endugh":[],"Sook":[]},
    "Sigor": {"Sekerr":[],"Masool":[],"Lomut":[],"Weiwei":[]},
    "Kacheliba": {"Suam":[],"Kodich":[],"Kasei":[],"Kapchok":[],"Kiwawa":[],"Alale":[]},
    "Pokot South": {"Chepareria":[],"Batei":[],"Lelan":[],"Tapach":[]},
  },

  // ============ SAMBURU (3 const) ============
  "Samburu": {
    "Samburu West": {"Lodokejek":[],"Suguta Marmar":[],"Maralal":[],"Loosuk":[],"Poro":[]},
    "Samburu North": {"El-Barta":[],"Nachola":[],"Ndoto":[],"Nyiro":[],"Angata Nanyokie":[],"Baawa":[]},
    "Samburu East": {"Waso":[],"Wamba West":[],"Wamba East":[],"Wamba North":[]},
  },

  // ============ TRANS NZOIA (5 const) ============
  "Trans Nzoia": {
    "Kwanza": {"Kwanza":[],"Keiyo":[],"Bidii":[],"Kapomboi":[]},
    "Endebess": {"Endebess":[],"Chepchoina":[],"Matumbei":[]},
    "Saboti": {"Kinyoro":[],"Matisi":[],"Tuwani":[],"Saboti":[],"Machewa":[]},
    "Kiminini": {"Kiminini":[],"Waitaluk":[],"Sirende":[],"Hospital":[],"Sikhendu":[]},
    "Cherangany": {"Sinyerere":[],"Kaplamai":[],"Makutano":[],"Motosiet":[],"Cherangany/Suwerwa":[],"Chepsiro/Kiptoror":[]},
  },

  // ============ UASIN GISHU (6 const) ============
  "Uasin Gishu": {
    "Soy": {"Moi's Bridge":[],"Kapkures":[],"Ziwa":[],"Segero/Barsombe":[],"Kipsomba":[],"Soy":[],"Kuinet/Kapsuswa":[]},
    "Turbo": {"Ngenyilel":[],"Tapsagoi":[],"Kamagut":[],"Kiplombe":[],"Kapsaos":[],"Huruma":[]},
    "Moiben": {"Tembelio":[],"Sergoit":[],"Karuna/Meibeki":[],"Moiben":[],"Kimumu":[]},
    "Ainabkoi": {"Kapsoya":[],"Kaptagat":[],"Ainabkoi/Olare":[]},
    "Kapseret": {"Simat/Kapseret":[],"Kipkenyo":[],"Ngeria":[],"Megun":[],"Langas":[]},
    "Kesses": {"Racecourse":[],"Cheptiret/Kipchamo":[],"Tulwet/Chuiyat":[],"Tarakat/Kesses":[]},
  },

  // ============ ELGEYO-MARAKWET (4 const) ============
  "Elgeyo-Marakwet": {
    "Marakwet East": {"Kapyego":[],"Sambirir":[],"Endo":[],"Embobut/Embulot":[]},
    "Marakwet West": {"Kapsowar":[],"Lelan":[],"Sengwer":[],"Cherang'any/Arror":[],"Moiben/Kuserwo":[],"Arror":[]},
    "Keiyo North": {"Emsoo":[],"Kamariny":[],"Kaptarakwa":[],"Chepkorio":[],"Soy North":[],"Soy South":[]},
    "Keiyo South": {"Kaboimon":[],"Kaptarakwa":[],"Meto":[],"Kocholwo":[],"Kerio Valley":[]},
  },

  // ============ NANDI (6 const) ============
  "Nandi": {
    "Tinderet": {"Songhor/Soba":[],"Tindiret":[],"Chemelil/Chemase":[],"Kapsimotwo":[]},
    "Aldai": {"Kabwareng":[],"Terik":[],"Kemeloi-Maraba":[],"Kobujoi":[],"Kaptumo-Kaboi":[],"Koyo-Ndurio":[]},
    "Nandi Hills": {"Nandi Hills":[],"Chepkunyuk":[],"Ol'Lessos":[],"Kapchorua":[]},
    "Emgwen": {"Kosirai":[],"Chepkumia":[],"Kapkangani":[],"Kapsabet":[],"Kilibwoni":[]},
    "Mosop": {"Ndalat":[],"Kabiyet":[],"Sangalo/Kebulonik":[],"Kipkaren":[],"Kurgung/Surungai":[]},
    "Chesumei": {"Chemundu/Kapng'etuny":[],"Kosirai":[],"Lelmokwo/Ngechek":[],"Kaptel/Kamoiywo":[],"Kiptuya":[]},
  },

  // ============ BARINGO (6 const) ============
  "Baringo": {
    "Tiaty": {"Tirioko":[],"Kolowa":[],"Ribkwo":[],"Silale":[],"Loiyamorock":[],"Tangulbei/Korossi":[],"Churo/Amaya":[]},
    "Baringo North": {"Barwessa":[],"Kabartonjo":[],"Saimo/Kipsaraman":[],"Saimo/Soi":[],"Bartabwa":[]},
    "Baringo Central": {"Kabarnet":[],"Sacho":[],"Tenges":[],"Ewalel/Chapchap":[],"Kapropita":[]},
    "Baringo South": {"Marigat":[],"Ilchamus":[],"Mochongoi":[],"Mukutani":[]},
    "Mogotio": {"Mogotio":[],"Emining":[],"Kisanana":[]},
    "Eldama Ravine": {"Lembus":[],"Lembus Kwen":[],"Ravine":[],"Mumberes/Maji Mazuri":[],"Lembus/Perkerra":[],"Koibatek":[]},
  },

  // ============ LAIKIPIA (3 const) ============
  "Laikipia": {
    "Laikipia West": {"Ol-Moran":[],"Rumuruti Township":[],"Githiga":[],"Marmanet":[],"Igwamiti":[],"Salama":[]},
    "Laikipia East": {"Ngobit":[],"Tigithi":[],"Thingithu":[],"Nanyuki":[],"Umande":[]},
    "Laikipia North": {"Sosian":[],"Segera":[],"Mukogodo West":[],"Mukogodo East":[]},
  },

  // ============ NAKURU (11 const) ============
  "Nakuru": {
    "Nakuru Town West": {"Barut":[],"London":[],"Kaptembwo":[],"Kapkures":[],"Rhoda":[],"Shaabab":[]},
    "Nakuru Town East": {"Biashara":[],"Kivumbini":[],"Flamingo":[],"Menengai":[],"Nakuru East":[]},
    "Gilgil": {"Gilgil":[],"Elementaita":[],"Mbaruk/Eburu":[],"Malewa West":[],"Murindati":[]},
    "Naivasha": {"Biashara":[],"Hells Gate":[],"Lake View":[],"Maiella":[],"Mai Mahiu":[],"Olkaria":[],"Naivasha East":[],"Viwandani":[]},
    "Kuresoi South": {"Amalo":[],"Keringet":[],"Kiptagich":[],"Tinet":[]},
    "Kuresoi North": {"Kiptororo":[],"Nyota":[],"Sirikwa":[],"Kamara":[]},
    "Molo": {"Molo":[],"Elburgon":[],"Turi":[],"Mariashoni":[]},
    "Rongai": {"Menengai West":[],"Soin":[],"Visoi":[],"Mosop":[],"Solai":[]},
    "Subukia": {"Subukia":[],"Waseges":[],"Kabazi":[]},
    "Njoro": {"Njoro":[],"Kihingo":[],"Nessuit":[],"Lare":[],"Mau Narok":[],"Mauche":[]},
    "Bahati": {"Dundori":[],"Kabatini":[],"Kiamaina":[],"Lanet/Umoja":[],"Bahati":[]},
  },

  // ============ NAROK (6 const) ============
  "Narok": {
    "Kilgoris": {"Kilgoris Central":[],"Keyian":[],"Angata Barikoi":[],"Shankoe":[],"Kimintet":[],"Lolgorian":[]},
    "Emurua Dikirr": {"Mogondo":[],"Kapsasian":[],"Ololmasani":[],"Kyang'eni":[]},
    "Narok North": {"Olpusimoru":[],"Olokurto":[],"Narok Town":[],"Nkareta":[],"Olorropil":[],"Melili":[]},
    "Narok East": {"Mosiro":[],"Ildamat":[],"Keekonyokie":[],"Suswa":[]},
    "Narok South": {"Majimoto/Naroosura":[],"Ololulung'a":[],"Melelo":[],"Loita":[],"Sogoo":[],"Sagamian":[]},
    "Narok West": {"Ilmotiok":[],"Mara":[],"Siana":[],"Naikara":[]},
  },

  // ============ KAJIADO (5 const) ============
  "Kajiado": {
    "Kajiado North": {"Olkeri":[],"Ongata Rongai":[],"Nkaimurunya":[],"Oloolua":[],"Ngong":[]},
    "Kajiado Central": {"Purko":[],"Ildamat":[],"Dalalekutuk":[],"Matapato North":[],"Matapato South":[]},
    "Kajiado East": {"Kaputiei North":[],"Kitengela":[],"Oloosirkon/Sholinke":[],"Kenyawa-Poka":[],"Imaroro":[]},
    "Kajiado West": {"Keekonyokie":[],"Iloodokilani":[],"Magadi":[],"Ewuaso Oo Nkidong'i":[],"Mosiro":[]},
    "Kajiado South": {"Entonet/Lenkisim":[],"Mbirikani/Eselenkei":[],"Kuku":[],"Rombo":[],"Kimana":[]},
  },

  // ============ KERICHO (6 const) ============
  "Kericho": {
    "Kipkelion East": {"Londiani":[],"Kedong":[],"Chepseon":[],"Tendeno/Sorget":[]},
    "Kipkelion West": {"Kunyak":[],"Kamasian":[],"Kipkelion":[],"Chilchila":[]},
    "Ainamoi": {"Kapsoit":[],"Ainamoi":[],"Kipchebor":[],"Kipchimchim":[],"Kapsaos":[]},
    "Bureti": {"Kisiara":[],"Tebesonik":[],"Cheboin":[],"Chemosot":[],"Litein":[],"Cheplanget":[],"Kapkatet":[]},
    "Belgut": {"Waldai":[],"Kabianga":[],"Cheptororiet/Seretut":[],"Chaik":[],"Kapsuser":[]},
    "Sigowet/Soin": {"Sigowet":[],"Kaplelartet":[],"Soliat":[],"Soin":[]},
  },

  // ============ BOMET (5 const) ============
  "Bomet": {
    "Sotik": {"Ndanai/Abosi":[],"Chemagel":[],"Kipsonoi":[],"Kapletundo":[],"Rongena/Manaret":[]},
    "Chepalungu": {"Kong'asis":[],"Nyangores":[],"Sigor":[],"Chebunyo":[],"Siongiroi":[]},
    "Bomet East": {"Merigi":[],"Kembu":[],"Longisa":[],"Kipreres":[],"Chemaner":[]},
    "Bomet Central": {"Silibwet Township":[],"Ndaraweta":[],"Singorwet":[],"Chesoen":[],"Mutarakwa":[]},
    "Konoin": {"Chepchabas":[],"Kimulot":[],"Mogogosiek":[],"Boito":[],"Embomos":[]},
  },

  // ============ KAKAMEGA (12 const) ============
  "Kakamega": {
    "Lugari": {"Mautuma":[],"Lugari":[],"Lumakanda":[],"Chekalini":[],"Chevaywa":[],"Lwandeti":[]},
    "Likuyani": {"Likuyani":[],"Sango":[],"Kongoni":[],"Nzoia":[],"Sinoko":[]},
    "Malava": {"West Kabras":[],"Chemuche":[],"South Kabras":[],"Butali/Chegulo":[],"Manda-Shivanga":[],"Shirugu-Mugai":[],"East Kabras":[]},
    "Lurambi": {"Butsotso East":[],"Butsotso South":[],"Butsotso Central":[],"Sheywe":[],"Mahiakalo":[],"Shirere":[]},
    "Navakholo": {"Ingostse-Mathia":[],"Shinoyi-Shikomari-Esumeyia":[],"Bunyala West":[],"Bunyala East":[],"Bunyala Central":[]},
    "Mumias West": {"Mumias Central":[],"Mumias North":[],"Etenje":[],"Musanda":[]},
    "Mumias East": {"Lubinu/Lusheya":[],"Isongo/Makunga":[],"East Wanga":[],"Kholera":[]},
    "Matungu": {"Koyonzo":[],"Khalaba":[],"Mayoni":[],"Namamali":[]},
    "Butere": {"Marama West":[],"Marama Central":[],"Marenyo-Shianda":[],"Marama North":[],"Marama South":[]},
    "Khwisero": {"Kisa North":[],"Kisa East":[],"Kisa West":[],"Kisa Central":[]},
    "Shinyalu": {"Isukha North":[],"Murhanda":[],"Isukha Central":[],"Isukha South":[],"Isukha East":[],"Isukha West":[]},
    "Ikolomani": {"Idakho South":[],"Idakho East":[],"Idakho North":[],"Idakho Central":[]},
  },

  // ============ VIHIGA (5 const) ============
  "Vihiga": {
    "Vihiga": {"Lugaga/Wamuluma":[],"South Maragoli":[],"Central Maragoli":[],"Mungoma":[]},
    "Sabatia": {"Lyaduywa/Izava":[],"West Sabatia":[],"Chavakali":[],"North Maragoli":[],"Wodanga":[],"Busali":[]},
    "Hamisi": {"Shiru":[],"Muhudu":[],"Gisambai":[],"Shamakhokho":[],"Banja":[],"Mudete":[],"Tambaa":[]},
    "Luanda": {"Luanda Township":[],"Wemilabi":[],"Mwibona":[],"Luanda South":[],"Emabungo":[]},
    "Emuhaya": {"North East Bunyore":[],"Central Bunyore":[],"West Bunyore":[]},
  },

  // ============ BUNGOMA (9 const) ============
  "Bungoma": {
    "Mount Elgon": {"Cheptais":[],"Chesikaki":[],"Chepyuk":[],"Kapkateny":[],"Kaptama":[],"Kopsiro":[],"Elgon":[],"Kapsokwony":[]},
    "Sirisia": {"Namwela":[],"Malakisi/South Kulisiru":[],"Lwandanyi":[]},
    "Kabuchai": {"Kabuchai/Chwele":[],"West Nalondo":[],"Bwake/Luuya":[],"Mukuyuni":[],"Musikoma":[]},
    "Bumula": {"Bumula":[],"Khasoko":[],"Kabula":[],"Kimaeti":[],"South Bukusu":[],"Siboti":[]},
    "Kanduyi": {"Bukembe West":[],"Bukembe East":[],"Township":[],"Khalaba":[],"Musikoma":[],"East Sang'alo":[],"West Sang'alo":[]},
    "Webuye East": {"Mihuu":[],"Ndivisi":[],"Maraka":[]},
    "Webuye West": {"Sitikho":[],"Matulo":[],"Bokoli":[]},
    "Kimilili": {"Kimilili":[],"Kibingei":[],"Maeni":[],"Kamukuywa":[]},
    "Tongaren": {"Naitiri/Kabuyefwe":[],"Milima":[],"Ndalu/Tabani":[],"Soysambu/Mitua":[],"Tongaren":[]},
  },

  // ============ BUSIA (7 const) ============
  "Busia": {
    "Teso South": {"Chakol South":[],"Chakol North":[],"Ang'urai East":[],"Ang'urai West":[],"Malaba Central":[],"Malaba North":[],"Malaba South":[]},
    "Teso North": {"Ang'urai South":[],"Malaba Central":[],"Malaba North":[],"Ongarai":[],"Amukura East":[],"Amukura West":[]},
    "Nambale": {"Nambale":[],"Bukhayo East":[],"Bukhayo West":[],"Bukhayo Central":[]},
    "Matayos": {"Mayenje":[],"Burumba":[],"Matayos South":[],"Busibwabo":[],"Bukhayo North/Walatsi":[]},
    "Butula": {"Marachi West":[],"Kingandole":[],"Marachi East":[],"Marachi Central":[],"Elugulu":[]},
    "Funyula": {"Namboboto Nambuku":[],"Nangina":[],"Ageng'a Nanguba":[],"Bwiri":[]},
    "Budalangi": {"Bunyala West":[],"Bunyala Central":[],"Bunyala East":[],"Bunyala North":[]},
  },

  // ============ SIAYA (6 const) ============
  "Siaya": {
    "Ugenya": {"West Ugenya":[],"North Ugenya":[],"East Ugenya":[]},
    "Ugunja": {"Ugunja":[],"Sidindi":[],"Sigomere":[]},
    "Alego Usonga": {"Usonga":[],"West Alego":[],"Central Alego":[],"Siaya Township":[],"North Alego":[],"South East Alego":[]},
    "Gem": {"North Gem":[],"West Gem":[],"Central Gem":[],"Yala Township":[],"East Gem":[],"South Gem":[]},
    "Bondo": {"West Yimbo":[],"Central Sakwa":[],"South Sakwa":[],"Yimbo East":[],"West Sakwa":[],"North Sakwa":[]},
    "Rarieda": {"East Asembo":[],"West Asembo":[],"North Uyoma":[],"South Uyoma":[],"West Uyoma":[]},
  },

  // ============ KISUMU (7 const) ============
  "Kisumu": {
    "Kisumu East": {"Kajulu":[],"Kolwa East":[],"Manyatta 'B'":[],"Nyalenda 'B'":[],"Kolwa Central":[]},
    "Kisumu West": {"South West Kisumu":[],"Central Kisumu":[],"Kisumu North":[],"West Kisumu":[],"North West Kisumu":[]},
    "Kisumu Central": {"Railways":[],"Migosi":[],"Shaurimoyo Kaloleni":[],"Market Milimani":[],"Nyalenda B":[],"Konimbi":[]},
    "Seme": {"West Seme":[],"Central Seme":[],"East Seme":[],"North Seme":[]},
    "Nyando": {"East Kano/Wawidhi":[],"Awasi/Onjiko":[],"Ahero":[],"Kabonyo/Kanyagwal":[],"Kobura":[]},
    "Muhoroni": {"Miwani":[],"Ombeyi":[],"Masogo/Nyang'oma":[],"Chemelil":[],"Muhoroni/Koru":[]},
    "Nyakach": {"South West Nyakach":[],"North Nyakach":[],"Central Nyakach":[],"West Nyakach":[],"East Nyakach":[]},
  },

  // ============ HOMA BAY (8 const) ============
  "Homa Bay": {
    "Kasipul": {"West Kasipul":[],"South Kasipul":[],"Central Kasipul":[],"East Kamagak":[],"West Kamagak":[]},
    "Kabondo Kasipul": {"Kabondo East":[],"Kabondo West":[],"Kokwanyo/Kakelo":[],"Kojwach":[]},
    "Karachuonyo": {"West Karachuonyo":[],"North Karachuonyo":[],"Central":[],"Kibiri":[],"Kanyaluo":[],"Wangchieng":[]},
    "Rangwe": {"West Gem":[],"East Gem":[],"Kagan":[],"Kochia":[]},
    "Homa Bay Town": {"Homa Bay Central":[],"Homa Bay Arujo":[],"Homa Bay West":[],"Homa Bay East":[]},
    "Ndhiwa": {"Kwabwai":[],"Kanyadoto":[],"Kanyikela":[],"Kabuoch North":[],"Kabuoch South/Pala":[],"Kanyamwa Kologi":[],"Kanyamwa Kosewe":[]},
    "Suba North": {"Mfangano Island":[],"Rusinga Island":[],"Kasgunga":[],"Gembe":[],"Lambwe":[]},
    "Suba South": {"Gwassi South":[],"Gwassi North":[],"Kaksingri West":[],"Ruma/Kaksingri East":[]},
  },

  // ============ MIGORI (8 const) ============
  "Migori": {
    "Rongo": {"North Kamagambo":[],"Central Kamagambo":[],"East Kamagambo":[],"South Kamagambo":[]},
    "Awendo": {"North Sakwa":[],"South Sakwa":[],"West Sakwa":[],"Central Sakwa":[]},
    "Suna East": {"God Jope":[],"Suna Central":[],"Kakrao":[],"Kwa":[]},
    "Suna West": {"Wiga":[],"Wasweta II":[],"Ragana-Oruba":[],"Wasimbete":[]},
    "Uriri": {"West Kanyamkago":[],"North Kanyamkago":[],"Central Kanyamkago":[],"South Kanyamkago":[],"East Kanyamkago":[]},
    "Nyatike": {"Kachien'g":[],"Kanyasa":[],"North Kadem":[],"Macalder/Kanyarwanda":[],"Kaler":[],"Got Kachola":[],"Muhuru":[]},
    "Kuria West": {"Bukira East":[],"Bukira Central/Ikerege":[],"Isibania":[],"Makerero":[],"Masaba":[],"Tagare":[],"Nyamosense/Komosoko":[]},
    "Kuria East": {"Gokeharaka/Getangweta":[],"Ntimaru West":[],"Ntimaru East":[],"Nyabasi East":[],"Nyabasi West":[]},
  },

  // ============ KISII (9 const) ============
  "Kisii": {
    "Bonchari": {"Bomariba":[],"Bogiakumu":[],"Bomorenda":[],"Riana":[]},
    "South Mugirango": {"Bogetenga":[],"Borabu/Chitago":[],"Moticho":[],"Getenga":[],"Tabaka":[],"Boikang'a":[]},
    "Bomachoge Borabu": {"Bombaba Borabu":[],"Boochi Borabu":[],"Bokimonge":[],"Magenche":[]},
    "Bobasi": {"Masige West":[],"Masige East":[],"Basi Central":[],"Nyacheki":[],"Basi Bogetaorio":[],"Bobasi Chache":[],"Sameta/Mokwerero":[],"Bobasi Boitangare":[]},
    "Bomachoge Chache": {"Majoge Basi":[],"Boochi/Tendere":[],"Bosoti/Sengera":[]},
    "Nyaribari Masaba": {"Ichuni":[],"Nyamasibi":[],"Masimba":[],"Gesusu":[],"Kiamokama":[]},
    "Nyaribari Chache": {"Bobaracho":[],"Kisii Central":[],"Keumbu":[],"Kiogoro":[],"Birongo":[],"Ibeno":[]},
    "Kitutu Chache North": {"Moningo":[],"Kegogi":[],"Marani":[],"Mwamonari":[]},
    "Kitutu Chache South": {"Bogusero":[],"Kitutu Central":[],"Nyakoe":[],"Bogeka":[]},
  },

  // ============ NYAMIRA (4 const) ============
  "Nyamira": {
    "Kitutu Masaba": {"Gachuba":[],"Kemera":[],"Magombo":[],"Manga":[],"Gesima":[]},
    "West Mugirango": {"Nyamaiya":[],"Bogichora":[],"Bosamaro":[],"Bonyamatuta":[],"Township":[]},
    "North Mugirango": {"Itibo":[],"Bomwagamo":[],"Bokeira":[],"Magwagwa":[],"Ekerenyo":[]},
    "Borabu": {"Mekenene":[],"Kiabonyoru":[],"Esise":[],"Nyansiongo":[]},
  },
};